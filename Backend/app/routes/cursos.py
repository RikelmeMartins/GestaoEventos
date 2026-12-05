from flask import Blueprint, jsonify, request
from app.auth import perfil_requerido
from app.schemas.curso_schemas import CursoSchema
from app.services import curso_service

bp = Blueprint("cursos", __name__, url_prefix="/api/cursos")
curso_schema = CursoSchema()
cursos_schema = CursoSchema(many=True)

@bp.get("/")
def listar():
    return jsonify(cursos_schema.dump(curso_service.listar_cursos()))

@bp.post("/")
@perfil_requerido("administrador")
def criar():
    curso = curso_service.criar_curso(request.get_json(silent=True))
    return jsonify(curso_schema.dump(curso)), 201

@bp.put("/<int:id>")
@perfil_requerido("administrador")
def atualizar(id):
    curso = curso_service.atualizar_curso(id, request.get_json(silent=True))
    return jsonify(curso_schema.dump(curso))

@bp.delete("/<int:id>")
@perfil_requerido("administrador")
def excluir(id):
    curso_service.excluir_curso(id)
    return "", 204