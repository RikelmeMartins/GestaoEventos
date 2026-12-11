from flask import abort
from app.extensions import db
from app.models.evento import Evento
from app.schemas.evento_schemas import EventoSchema, FiltroEventosSchema
from app.auth import admin, usuario_atual
from marshmallow import ValidationError
from app.services.inscricao_service import contar_ativas
from app.models.inscricao import Inscricao
from app.models.usuario import Usuario
from app.services.curso_service import validar_curso
from datetime import datetime, time, timedelta
from sqlalchemy import func, or_
from sqlalchemy.orm import selectinload

evento_schema = EventoSchema()
filtro_schema = FiltroEventosSchema()

def listar_eventos(args=None):
    filtros = filtro_schema.load(args or {})
    consulta = db.select(Evento).options(
        selectinload(Evento.atividades),
        selectinload(Evento.organizador),
    )

    termo = filtros.get("busca", "").strip()
    if termo:
        consulta = consulta.where(or_(
            Evento.titulo.icontains(termo, autoescape=True),
            Evento.local.icontains(termo, autoescape=True),
            Evento.categoria.icontains(termo, autoescape=True),
        ))

    if filtros.get("categoria"):
        consulta = consulta.where(func.lower(Evento.categoria) == filtros["categoria"].lower())

    local = filtros.get("local", "").strip()
    if local:
        consulta = consulta.where(Evento.local.icontains(local, autoescape=True))

    if filtros.get("de"):
        consulta = consulta.where(Evento.data_fim >= datetime.combine(filtros["de"], time.min))

    if filtros.get("ate"):
        dia_seguinte = datetime.combine(filtros["ate"] + timedelta(days=1), time.min)
        consulta = consulta.where(Evento.data_inicial < dia_seguinte)

    if filtros.get("vagas"):
        ativas = (
            db.select(func.count(Inscricao.id))
            .where(Inscricao.evento_id == Evento.id, Inscricao.status == "ativa")
            .scalar_subquery()
        )
        consulta = consulta.where(
            Evento.status != "cancelado",
            Evento.data_fim >= datetime.now(),
            ativas < Evento.vagas,
        )

    if filtros.get("curso"):
        consulta = consulta.where(or_(Evento.curso_id == filtros["curso"], Evento.curso_id.is_(None)))

    return db.session.scalars(consulta.order_by(Evento.data_inicial)).all()

def listar_categoria():
    consulta = (
        db.select(func.min(Evento.categoria))
        .group_by(func.lower(Evento.categoria))
        .order_by(func.lower(Evento.categoria))
    )
    return db.session.scalars(consulta).all()

def buscar_evento(id):
    return db.get_or_404(Evento, id, description="Evento não encontrado.")

def criar_evento(dados):
    novos = evento_schema.load(dados)
    validar_curso(novos.get("curso_id"))
    evento = Evento(**novos, organizador_id=usuario_atual())
    db.session.add(evento)
    db.session.commit()
    return evento

def atualizar_evento(id, dados, parcial=False):
    evento = buscar_evento_gerenciavel(id)
    if evento.status == 'cancelado':
        abort(409, description="Não é possivel editar um evento cancelado.")

    if parcial and isinstance(dados, dict):
        atuais = {
            campo: valor
            for campo, valor in evento_schema.dump(evento).items()
            if campo in evento_schema.load_fields
        }
        dados = {**atuais, **dados}

    novos = evento_schema.load(dados)
    validar_curso(novos.get("curso_id"))
    validar_mudancas(evento, novos)

    for campo, valor in novos.items():
        setattr(evento, campo, valor)

    db.session.commit()
    return evento

def cancelar_evento(id):
    evento = buscar_evento_gerenciavel(id)

    if evento.status == "cancelado":
        abort(409, description="O evento já está cancelado.")

    evento.status = "cancelado"
    db.session.commit()
    return evento

def buscar_evento_gerenciavel(id):
    evento = buscar_evento(id)

    if not admin() and evento.organizador_id != usuario_atual():
        abort(403, description="Apenas o responsável pelo evento pode gerenciá-lo.")

    return evento

def validar_mudancas(evento, novos):
    erros = {}

    if any(a.data_inicio < novos["data_inicial"] for a in evento.atividades):
        erros["data_inicial"] = ["Há atividades antes deste início. Ajuste a programação primeiro."]
    if any(a.data_fim > novos["data_fim"] for a in evento.atividades):
        erros["data_fim"] = ["Há atividades depois deste término. Ajuste a programação primeiro."]

    inscritos = contar_ativas(evento.id)
    if novos["vagas"] < inscritos:
        erros["vagas"] = [f"Já existem {inscritos} inscritos; as vagas não podem ser menos que isso."]

    if erros:
        raise ValidationError(erros)

def listar_inscritos(id):
    evento = buscar_evento_gerenciavel(id)
    consulta = (
        db.select(Inscricao)
        .join(Inscricao.usuario)
        .where(Inscricao.evento_id == evento.id, Inscricao.status == "ativa")
        .order_by(Usuario.nome)
    )

    return db.session.scalars(consulta).all()