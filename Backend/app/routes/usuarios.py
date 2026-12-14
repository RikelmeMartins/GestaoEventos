from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.schemas.usuario_schemas import UsuarioSchema
from app.services import usuario_services, dois_fatores_service
from app.auth import perfil_requerido
from app.extensions import limiter

bp = Blueprint("usuarios", __name__, url_prefix="/api/usuarios")
usuario_schema = UsuarioSchema()
usuarios_schema = UsuarioSchema(many=True)

@bp.post("/")
@limiter.limit("10 per hour")
def cadastrar_usuario():
    usuario = usuario_services.cadastrar_usuario(request.get_json())
    return jsonify(usuario_schema.dump(usuario)), 201

@bp.post("/login")
@limiter.limit("5 per minute")
def login():
    usuario = usuario_services.autenticar(request.get_json())

    if usuario.dois_fatores_ativo:
        return jsonify({"requer_2fa": True, "token_temporario": dois_fatores_service.token_temporario(usuario)})

    return jsonify({"token": usuario_services.gerar_token(usuario), "usuario": usuario_schema.dump(usuario)})

@bp.post("/login/2fa")
@limiter.limit("5 per 5 minutes")
@jwt_required()
def login_2fa():
    usuario = dois_fatores_service.concluir_login(request.get_json(silent=True))
    return jsonify({"token": usuario_services.gerar_token(usuario), "usuario": usuario_schema.dump(usuario)})

@bp.get("/me")
@jwt_required()
def eu():
    usuario = usuario_services.buscar_usuario(int(get_jwt_identity()))
    return jsonify(usuario_schema.dump(usuario))

@bp.get("/")
@perfil_requerido("administrador")
def listar():
    return jsonify(usuarios_schema.dump(usuario_services.listar_usuarios(request.args)))

@bp.post("/<int:id>/encerrar-sessoes")
@perfil_requerido("administrador")
def encerrar_sessoes(id):
    usuario_services.encerrar_sessoes_de(id)
    return jsonify({"mensagem": "Sessões encerradas. A pessoa precisará entrar de novo."})

@bp.patch("/<int:id>/perfil")
@perfil_requerido("administrador")
def alterar_perfil(id):
    usuario = usuario_services.alterar_perfil(id, request.get_json())
    return jsonify(usuario_schema.dump(usuario))

@bp.post("/esqueci-senha")
@limiter.limit("5 per hour")
def esqueci_senha():
    usuario_services.solicitar_redefinicao(request.get_json())
    return jsonify({"mensagem": "Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha."})

@bp.post("/redefinir-senha")
@limiter.limit("10 per hour")
def redefinir_senha():
    usuario_services.redefinir_senha(request.get_json())
    return jsonify({"mensagem": "Senha alterada. Entre com a nova senha."})

@bp.post("/me/redefinir-senha")
@limiter.limit("3 per hour")
@jwt_required()
def pedir_minha_redefinicao():
    usuario_services.solicitar_minha_redefinicao()
    return jsonify({
        "mensagem": f"Enviamos um link para o seu e-mail. Ele vale por "
                    f"{usuario_services.MINUTOS_VALIDADE} minutos."
    })

@bp.post("/2fa/iniciar")
@jwt_required()
def iniciar_2fa():
    return jsonify(dois_fatores_service.iniciar())

@bp.post("/2fa/confirmar")
@limiter.limit("10 per 15 minutes")
@jwt_required()
def confirmar_2fa():
    codigos = dois_fatores_service.confirmar(request.get_json(silent=True))
    return jsonify({"codigos_recuperacao": codigos})

@bp.post("/2fa/desativar")
@limiter.limit("5 per 15 minutes")
@jwt_required()
def desativar_2fa():
    dois_fatores_service.desativar(request.get_json(silent=True))
    return jsonify({"mensagem": "Verificação em duas etapas desativada."})

@bp.patch("/me/curso")
@jwt_required()
def alterar_meu_curso():
    usuario = usuario_services.alterar_meu_curso(request.get_json(silent=True))
    return jsonify(usuario_schema.dump(usuario))