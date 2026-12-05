from flask import abort
from marshmallow import ValidationError
from sqlalchemy import func, or_
from app.extensions import db
from app.models.curso import Curso
from app.models.evento import Evento
from app.models.usuario import Usuario
from app.schemas.curso_schemas import CursoEntradaSchema

curso_entrada_schema = CursoEntradaSchema()

def listar_cursos():
    return db.session.scalars(db.select(Curso).order_by(Curso.nome)).all()

def validar_curso(curso_id):
    if curso_id is not None and db.session.get(Curso, curso_id) is None:
        raise ValidationError({"curso_id": ["Curso não encontrado."]})
    
def buscar_curso(id):
    return db.get_or_404(Curso, id, description="Curso não encontrado.")

def checar_duplicado(nome, sigla, ignorar_id=None):
    consulta = db.select(Curso).where(or_(func.lower(Curso.nome) == nome.lower(), Curso.sigla == sigla))
    if ignorar_id is not None:
        consulta = consulta.where(Curso.id != ignorar_id)
    existente = db.session.scalar(consulta)
    if existente:
        abort(409, description=f"Já existe o curso {existente.nome} ({existente.sigla}).")

def criar_curso(dados):
    dados = curso_entrada_schema.load(dados or {})
    checar_duplicado(dados["nome"], dados["sigla"])
    curso = Curso(**dados)
    db.session.add(curso)
    db.session.commit()
    return curso

def atualizar_curso(id, dados):
    curso = buscar_curso(id)
    dados = curso_entrada_schema.load(dados or {})
    checar_duplicado(dados["nome"], dados["sigla"], ignorar_id=curso.id)
    curso.nome = dados["nome"]
    curso.sigla = dados["sigla"]
    db.session.commit()
    return curso

def excluir_curso(id):
    curso = buscar_curso(id)
    eventos = db.session.scalar(db.select(func.count(Evento.id)).where(Evento.curso_id == curso.id))
    usuarios = db.session.scalar(db.select(func.count(Usuario.id)).where(Usuario.curso_id == curso.id))
    if eventos or usuarios:
        abort(409, description=(
            f"O curso está ligado a {eventos} evento(s) e {usuarios} usuário(s). "
            "Mude-os de curso antes de excluir."
        ))
    db.session.delete(curso)
    db.session.commit()