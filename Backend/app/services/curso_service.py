from marshmallow import ValidationError
from app.extensions import db
from app.models.curso import Curso

def listar_cursos():
    return db.session.scalars(db.select(Curso).order_by(Curso.nome)).all()

def validar_curso(curso_id):
    if curso_id is not None and db.session.get(Curso, curso_id) is None:
        raise ValidationError({"curso_id": ["Curso não encontrado."]})