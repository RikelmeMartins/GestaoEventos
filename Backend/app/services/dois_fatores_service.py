import secrets
from datetime import datetime, timedelta
import pyotp
from flask import abort
from flask_jwt_extended import create_access_token, get_jwt
from marshmallow import ValidationError
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db
from app.models.codigo_recuperacao import CodigoRecuperacao
from app.auth import usuario_logado

QUANTIDADE_CODIGOS = 8
VALIDADE_TOKEN_TEMPORARIO = timedelta(minutes=5)

def ler_codigo(dados):
    codigo = str((dados or {}).get("codigo", "")).replace(" ", "").replace("-", "").lower()
    if not codigo:
        raise ValidationError({"codigo": ["Informe o código."]})
    return codigo

def totp_valido(usuario, codigo):
    return pyotp.TOTP(usuario.totp_secreto).verify(codigo, valid_window=1)

def codigo_valido(usuario, codigo):
    if codigo.isdigit() and len(codigo) == 6:
        return totp_valido(usuario, codigo)

    for recuperacao in usuario.codigos_recuperacao:
        if recuperacao.usado_em is None and check_password_hash(recuperacao.codigo_hash, codigo):
            recuperacao.usado_em = datetime.now()
            return True
    return False

def iniciar():
    usuario = usuario_logado()
    if usuario.dois_fatores_ativo:
        abort(409, description="A verificação em duas etapas já está ativa.")

    usuario.totp_secreto = pyotp.random_base32()
    db.session.commit()

    uri = pyotp.TOTP(usuario.totp_secreto).provisioning_uri(name=usuario.email, issuer_name="Pauta")
    return {"segredo": usuario.totp_secreto, "uri": uri}

def confirmar(dados):
    usuario = usuario_logado()
    codigo = ler_codigo(dados)

    if usuario.dois_fatores_ativo:
        abort(409, description="A verificação em duas etapas já está ativa.")
    if not usuario.totp_secreto:
        abort(400, description="Comece a ativação de novo.")
    if not totp_valido(usuario, codigo):
        abort(400, description="Código incorreto. Confira se a hora do celular está certa e tente de novo.")

    codigos = [secrets.token_hex(5) for _ in range(QUANTIDADE_CODIGOS)]
    usuario.codigos_recuperacao = [CodigoRecuperacao(codigo_hash=generate_password_hash(c)) for c in codigos]
    usuario.dois_fatores_ativo = True
    db.session.commit()

    return [f"{c[:5]}-{c[5:]}" for c in codigos]

def desativar(dados):
    usuario = usuario_logado()
    if not usuario.dois_fatores_ativo:
        abort(409, description="A verificação em duas etapas não está ativa.")

    senha = (dados or {}).get("senha") or ""
    codigo = ler_codigo(dados)
    if not usuario.verificar_senha(senha) or not codigo_valido(usuario, codigo):
        abort(400, description="Senha ou código incorreto.")

    usuario.dois_fatores_ativo = False
    usuario.totp_secreto = None
    usuario.codigos_recuperacao = []
    db.session.commit()

def token_temporario(usuario):
    return create_access_token(
        identity=str(usuario.id),
        additional_claims={"etapa": "2fa", "versao": usuario.token_versao},
        expires_delta=VALIDADE_TOKEN_TEMPORARIO,
    )

def concluir_login(dados):
    if get_jwt().get("etapa") != "2fa":
        abort(400, description="Este token não é de verificação.")

    usuario = usuario_logado()
    codigo = ler_codigo(dados)

    if not usuario.dois_fatores_ativo or not codigo_valido(usuario, codigo):
        abort(400, description="Código incorreto.")

    db.session.commit()
    return usuario