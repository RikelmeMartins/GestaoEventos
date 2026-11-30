from io import BytesIO
from flask import Blueprint, jsonify, send_file
from flask_jwt_extended import jwt_required
from app.extensions import limiter
from app.schemas.inscricao_schemas import InscricaoSchema
from app.services import inscricao_service, certificado_service

bp = Blueprint("inscricoes", __name__, url_prefix="/api")

inscricao_schema = InscricaoSchema()
inscricoes_schema = InscricaoSchema(many=True)


@bp.post("/eventos/<int:evento_id>/inscricao")
@jwt_required()
def inscrever(evento_id):
    inscricao = inscricao_service.inscrever(evento_id)
    return jsonify(inscricao_schema.dump(inscricao)), 201


@bp.delete("/eventos/<int:evento_id>/inscricao")
@jwt_required()
def cancelar(evento_id):
    inscricao = inscricao_service.cancelar_inscricao(evento_id)
    return jsonify(inscricao_schema.dump(inscricao))


@bp.get("/inscricoes/minhas")
@jwt_required()
def minhas():
    return jsonify(inscricoes_schema.dump(inscricao_service.listar_minhas()))

@bp.get("/inscricoes/<int:id>/certificado")
@jwt_required()
def certificado(id):
    inscricao, frequencia, carga = certificado_service.emitir(id)
    pdf = certificado_service.gerar_pdf(inscricao, frequencia, carga)
    return send_file(
        BytesIO(pdf),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"certificado-{inscricao.certificado.codigo}.pdf",
    )

@bp.get("/certificados/<codigo>")
@limiter.limit("30 per minute")
def validar_certificado(codigo):
    return jsonify(certificado_service.validar(codigo))