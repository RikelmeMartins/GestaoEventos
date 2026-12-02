from flask import Blueprint, jsonify
from app.schemas.curso_schemas import CursoSchema
from app.services import curso_service

bp = Blueprint("cursos", __name__, url_prefix="/api/cursos")
cursos_schema = CursoSchema(many=True)

@bp.get("/")
def listar():
    return jsonify(cursos_schema.dump(curso_service.listar_cursos()))