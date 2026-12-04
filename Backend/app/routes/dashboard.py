from flask import Blueprint, jsonify
from app.auth import perfil_requerido
from app.services import dashboard_service

bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")

@bp.get("/")
@perfil_requerido("organizador")
def resumo():
    return jsonify(dashboard_service.resumo())