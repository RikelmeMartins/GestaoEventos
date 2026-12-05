import secrets
import hashlib
from datetime import datetime
from flask import abort, current_app
from fpdf import FPDF
from app.extensions import db
from app.models.certificado import Certificado
from app.models.inscricao import Inscricao
from app.auth import usuario_atual

def horas(atividade):
    return (atividade.data_fim - atividade.data_inicio).total_seconds() / 3600

def resumo_frequencia(inscricao):
    atividades = inscricao.evento.atividades
    total = sum(horas(a) for a in atividades)
    presentes = {p.atividade_id for p in inscricao.presencas}
    carga = sum(horas(a) for a in atividades if a.id in presentes)
    frequencia = int(carga / total * 100 + 0.5) if total else 0
    return frequencia, carga

def formatar_horas(valor):
    h, m = divmod(round(valor * 60), 60)
    return f"{h}h{m:02d}" if m else f"{h}h"

def motivo_sem_direito(inscricao, frequencia):
    evento = inscricao.evento
    if inscricao.status != "ativa":
        return "Esta inscrição foi cancelada."
    if evento.status == "cancelado":
        return "Este evento foi cancelado."
    if evento.data_fim > datetime.now():
        return "O certificado fica disponível depois que o evento terminar."
    if frequencia == 0 or frequencia < evento.frequencia_minima:
        return f"Sua frequência foi de {frequencia}%. O mínimo para o certificado é {evento.frequencia_minima}%."
    return None

def resumo_inscricao(inscricao):
    frequencia, carga = resumo_frequencia(inscricao)
    motivo = motivo_sem_direito(inscricao, frequencia)
    return {
        "frequencia": frequencia,
        "carga_horaria": formatar_horas(carga),
        "frequencia_minima": inscricao.evento.frequencia_minima,
        "certificado_disponivel": motivo is None,
        "motivo": motivo,
        "codigo_certificado": inscricao.certificado.codigo if inscricao.certificado else None,
    }

def novo_codigo():
    bruto = secrets.token_hex(6).upper()
    return f"{bruto[:4]}-{bruto[4:8]}-{bruto[8:]}"

def normalizar_codigo(codigo):
    limpo = "".join(c for c in codigo if c.isalnum()).upper()
    return f"{limpo[:4]}-{limpo[4:8]}-{limpo[8:]}"

def emitir(inscricao_id):
    inscricao = db.session.get(Inscricao, inscricao_id)
    if inscricao is None or inscricao.usuario_id != usuario_atual():
        abort(404, description="Inscrição não encontrada.")

    frequencia, carga = resumo_frequencia(inscricao)
    motivo = motivo_sem_direito(inscricao, frequencia)
    if motivo:
        abort(409, description=motivo)

    texto = montar_texto(inscricao, frequencia, carga)
    certificado = inscricao.certificado
    if certificado is None:
        certificado = Certificado(codigo=novo_codigo())
        inscricao.certificado = certificado

    if certificado.pdf is None or certificado.conteudo != texto:
        certificado.conteudo = texto
        certificado.emitido_em = datetime.now()
        certificado.pdf = gerar_pdf(inscricao, certificado)
        certificado.hash_sha256 = hashlib.sha256(certificado.pdf).hexdigest()
        db.session.commit()

    return certificado

def validar(codigo):
    certificado = db.session.scalar(db.select(Certificado).filter_by(codigo=normalizar_codigo(codigo)))
    if certificado is None:
        abort(404, description="Certificado não encontrado ou não é mais válido.")

    inscricao = certificado.inscricao
    frequencia, carga = resumo_frequencia(inscricao)
    if motivo_sem_direito(inscricao, frequencia):
        abort(404, description="Certificado não encontrado ou não é mais válido.")

    evento = inscricao.evento
    return {
        "codigo": certificado.codigo,
        "participante": inscricao.usuario.nome,
        "evento": evento.titulo,
        "local": evento.local,
        "data_inicial": evento.data_inicial.isoformat(),
        "data_fim": evento.data_fim.isoformat(),
        "carga_horaria": formatar_horas(carga),
        "frequencia": frequencia,
        "emitido_em": certificado.emitido_em.isoformat(),
        "instituicao": current_app.config["INSTITUICAO_NOME"],
        "hash_sha256": certificado.hash_sha256,
    }

def texto_pdf(texto):
    return texto.encode("latin-1", "replace").decode("latin-1")

def montar_texto(inscricao, frequencia, carga):
    evento = inscricao.evento
    if evento.data_inicial.date() == evento.data_fim.date():
        quando = f"em {evento.data_inicial:%d/%m/%Y}"
    else:
        quando = f"de {evento.data_inicial:%d/%m/%Y} a {evento.data_fim:%d/%m/%Y}"
    return (
        f"Certificamos que {inscricao.usuario.nome} participou do evento "
        f"\"{evento.titulo}\", realizado em {evento.local}, {quando}, "
        f"com carga horária de {formatar_horas(carga)} e frequência de {frequencia}%."
    )


def gerar_pdf(inscricao, certificado):
    evento = inscricao.evento
    instituicao = current_app.config["INSTITUICAO_NOME"]

    pdf = FPDF(orientation="L", format="A4")
    pdf.set_title(f"Certificado - {evento.titulo}")
    pdf.set_author(instituicao)
    pdf.set_subject("Certificado de participação")
    pdf.set_creator("Pauta")
    pdf.set_lang("pt-BR")
    pdf.set_auto_page_break(False)
    pdf.add_page()

    pdf.set_draw_color(184, 51, 106)
    pdf.set_line_width(1.5)
    pdf.rect(10, 10, 277, 190)

    pdf.set_y(40)
    pdf.set_font("Helvetica", "B", 32)
    pdf.cell(0, 16, "CERTIFICADO", align="C", new_x="LMARGIN", new_y="NEXT")

    pdf.ln(14)
    pdf.set_font("Helvetica", size=15)
    pdf.set_x(35)
    pdf.multi_cell(227, 9, texto_pdf(certificado.conteudo), align="C")

    pdf.set_draw_color(17, 24, 39)
    pdf.set_line_width(0.3)
    pdf.line(108, 143, 189, 143)

    pdf.set_y(145)
    pdf.set_font("Helvetica", size=12)
    organizador = evento.organizador.nome if evento.organizador else ""
    pdf.cell(0, 8, texto_pdf(organizador), align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", size=10)
    pdf.cell(0, 6, "Organização do evento", align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, texto_pdf(f"Emitido por {instituicao} em {certificado.emitido_em:%d/%m/%Y}"), align="C")

    endereco = f"{current_app.config['FRONTEND_URL']}/validar/{certificado.codigo}"
    pdf.set_y(180)
    pdf.set_font("Helvetica", size=9)
    pdf.set_text_color(95, 102, 114)
    pdf.cell(0, 5, f"Código de validação: {certificado.codigo}", align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 5, f"Confira a autenticidade e a integridade deste arquivo em {endereco}", align="C")

    return bytes(pdf.output())