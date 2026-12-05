from datetime import date, datetime
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from app.extensions import db
from app.auth import admin, usuario_atual
from app.models.curso import Curso
from app.models.evento import Evento
from app.models.inscricao import Inscricao
from app.models.usuario import Usuario
from app.services.certificado_service import motivo_sem_direito, resumo_frequencia

MESES_GRAFICO = 6

def porcentagem(parte, total):
    return round(parte / total * 100) if total else 0

def situação(evento, agora):
    if evento.status == "cancelado":
        return "cancelado"
    if evento.data_fim < agora:
        return "encerrado"
    if evento.data_inicial <= agora:
        return "acontecendo"
    return "proximo"

def resumo_evento(evento, agora):
    ativas = [i for i in evento.inscricoes if i.status == "ativa"]
    s = situação(evento, agora)
    linha = {
        "id": evento.id,
        "titulo": evento.titulo,
        "data_inicial": evento.data_inicial.isoformat(),
        "data_fim": evento.data_fim.isoformat(),
        "status": evento.status,
        "situacao": s,
        "curso": evento.curso.sigla if evento.curso else None,
        "vagas": evento.vagas,
        "inscritos": len(ativas),
        "ocupacao": porcentagem(len(ativas), evento.vagas),
        "frequencia_media": None,
        "certificados": None,
    }

    frequencias = []
    if s == "encerrado" and ativas:
        frequencias = [resumo_frequencia(i)[0] for i in ativas]
        linha["frequencia_media"] = round(sum(frequencias) / len(frequencias))
        linha["certificados"] = sum(
            1 for inscricao, f in zip(ativas, frequencias) if motivo_sem_direito(inscricao, f) is None
        )
    return linha, frequencias

def inscricoes_por_mes(ids, agora):
    ano, mes = agora.year, agora.month - (MESES_GRAFICO - 1)
    while mes < 1:
        mes += 12
        ano -= 1
    inicio = datetime(ano, mes, 1)

    mes_da_inscricao = func.date_trunc("month", Inscricao.criada_em)
    consulta = (
        db.select(mes_da_inscricao, func.count(Inscricao.id))
        .where(Inscricao.evento_id.in_(ids), Inscricao.status == "ativa", Inscricao.criada_em >= inicio)
        .group_by(mes_da_inscricao)
    )
    contagem = {m.date(): total for m, total in db.session.execute(consulta)}

    resultado = []
    for _ in range(MESES_GRAFICO):
        resultado.append({"mes": f"{ano}-{mes:02d}", "inscricoes": contagem.get(date(ano, mes, 1), 0)})
        mes += 1
        if mes > 12:
            mes, ano = 1, ano + 1
    return resultado

def inscricoes_por_curso(ids):
    total = func.count(Inscricao.id)
    consulta = (
        db.select(Curso.nome, total)
        .select_from(Inscricao)
        .join(Inscricao.usuario)
        .outerjoin(Curso, Usuario.curso_id == Curso.id)
        .where(Inscricao.evento_id.in_(ids), Inscricao.status == "ativa")
        .group_by(Curso.nome)
        .order_by(total.desc())
    )
    return [{"curso": nome or "Não informado", "inscricoes": n} for nome, n in db.session.execute(consulta)]

def resumo():
    agora = datetime.now()
    consulta = (
        db.select(Evento)
        .options(
            selectinload(Evento.atividades),
            selectinload(Evento.curso),
            selectinload(Evento.inscricoes).selectinload(Inscricao.presencas),
        )
        .order_by(Evento.data_inicial.desc())
    )
    if not admin():
        consulta = consulta.where(Evento.organizador_id == usuario_atual())
    eventos = db.session.scalars(consulta).all()

    linhas, todas_frequencias = [], []
    for evento in eventos:
        linha, frequencias = resumo_evento(evento, agora)
        linhas.append(linha)
        todas_frequencias.extend(frequencias)

    validos = [l for l in linhas if l["situacao"] != "cancelado"]
    ids = [l["id"] for l in validos]
    inscritos = sum(l["inscritos"] for l in validos)

    indicadores = {
        "eventos": len(validos),
        "proximos": sum(1 for l in validos if l["situacao"] in ("proximo", "acontecendo")),
        "encerrados": sum(1 for l in validos if l["situacao"] == "encerrado"),
        "cancelados": len(linhas) - len(validos),
        "inscricoes": inscritos,
        "ocupacao": porcentagem(inscritos, sum(l["vagas"] for l in validos)),
        "frequencia_media": round(sum(todas_frequencias) / len(todas_frequencias)) if todas_frequencias else None,
        "comparecimento": porcentagem(sum(1 for f in todas_frequencias if f > 0), len(todas_frequencias)) if todas_frequencias else None,
        "certificados": sum(l["certificados"] or 0 for l in validos),
    }

    return {
        "indicadores": indicadores,
        "por_mes": inscricoes_por_mes(ids, agora),
        "por_curso": inscricoes_por_curso(ids),
        "eventos": linhas,
    }