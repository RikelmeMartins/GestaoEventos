from flask import abort, current_app
from flask_jwt_extended import create_access_token
import hashlib
import secrets
from datetime import datetime, timedelta
from app.extensions import db
from app.models.usuario import Usuario
from app.auth import usuario_atual
from app.models.redefinicao_senha import RedefinicaoSenha
from app.services.email_service import enviar_email
from app.schemas.usuario_schemas import UsuarioSchema, LoginSchema, AlterarPerfilSchema, EsqueciSenhaSchema, RedefinirSenhaSchema, FiltroUsuarioSchema
from app.schemas.curso_schemas import AlterarCursoSchema
from app.services.curso_service import validar_curso
from sqlalchemy import or_
from sqlalchemy.orm import selectinload

usuario_schema = UsuarioSchema()
login_schema = LoginSchema()
alterar_perfil_schema = AlterarPerfilSchema()
esqueci_senha_schema = EsqueciSenhaSchema()
redefinir_senha_schema = RedefinirSenhaSchema()
alterar_curso_schema = AlterarCursoSchema()
filtro_usuarios_schema = FiltroUsuarioSchema()

VALIDADE_REDEFINICAO = timedelta(minutes=15)
MINUTOS_VALIDADE = int(VALIDADE_REDEFINICAO.total_seconds() // 60)

def buscar_usuario(id):
    return db.get_or_404(Usuario, id, description="Usuário não encontrado.")

def buscar_usuario_email(email):
    return db.session.scalar(db.select(Usuario).filter_by(email=email))

def cadastrar_usuario(dados):
    dados = usuario_schema.load(dados)
    email = dados["email"].strip().lower()
    if buscar_usuario_email(email):
        abort(409, description="E-mail já cadastrado.")  

    usuario = Usuario(nome=dados["nome"], email=email)
    usuario.definir_senha(dados["senha"])
    db.session.add(usuario)
    db.session.commit()
    return usuario

def gerar_token(usuario):
    return create_access_token(
        identity=str(usuario.id),
        additional_claims={"perfil": usuario.perfil, "versao": usuario.token_versao},
    )

def autenticar(dados):
    dados = login_schema.load(dados)
    usuario = buscar_usuario_email(dados["email"].strip().lower())

    if not usuario or not usuario.verificar_senha(dados["senha"]):
        abort(401, description="E-mail ou senha inválidos.")
    return usuario

def listar_usuarios(args=None):
    filtros = filtro_usuarios_schema.load(args or {})
    consulta = db.select(Usuario).options(selectinload(Usuario.curso)).order_by(Usuario.nome)

    termo = filtros.get("busca", "").strip()
    if termo:
        consulta = consulta.where(or_(
            Usuario.nome.icontains(termo, autoescape=True),
            Usuario.email.icontains(termo, autoescape=True),
        ))

    if filtros.get("perfil"):
        consulta = consulta.where(Usuario.perfil == filtros["perfil"])

    return db.session.scalars(consulta).all()

def encerrar_sessoes_de(id):
    usuario = buscar_usuario(id)
    usuario.encerrar_sessoes()
    db.session.commit()

def alterar_perfil(id, dados):
    perfil = alterar_perfil_schema.load(dados)["perfil"]    
    usuario = buscar_usuario(id)

    if usuario.id == usuario_atual() and perfil != "administrador":
        abort(400, description="Você não pode remover seu próprio perfil de administrador.")

    usuario.perfil = perfil
    usuario.encerrar_sessoes()
    db.session.commit()
    return usuario

def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()

def enviar_link_redefinicao(usuario):
    agora = datetime.now()
    pendentes = db.select(RedefinicaoSenha).filter_by(usuario_id=usuario.id, usado_em=None)
    for pedido in db.session.scalars(pendentes):
        pedido.usado_em = agora

    token = secrets.token_urlsafe(32)
    db.session.add(RedefinicaoSenha(
        usuario_id=usuario.id,
        token_hash=hash_token(token),
        expira_em=agora + VALIDADE_REDEFINICAO,
    ))
    db.session.commit()

    link = f"{current_app.config['FRONTEND_URL']}/redefinir-senha#token={token}"
    enviar_email(
        usuario.email,
        "Redefinição de senha - Pauta",
        f"Olá, {usuario.nome}!\n\n"
        "Recebemos um pedido para redefinir a senha da sua conta no Pauta.\n"
        f"Para criar uma nova senha, acesse o link abaixo. Ele vale por {MINUTOS_VALIDADE} minutos "
        "e só pode ser usado uma vez:\n\n"
        f"{link}\n\n"
        "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
    )


def solicitar_redefinicao(dados):
    email = esqueci_senha_schema.load(dados)["email"].strip().lower()
    usuario = buscar_usuario_email(email)
    if usuario is not None:
        enviar_link_redefinicao(usuario)


def solicitar_minha_redefinicao():
    enviar_link_redefinicao(buscar_usuario(usuario_atual()))


def avisar_senha_alterada(usuario):
    quando = datetime.now().strftime("%d/%m/%Y às %H:%M")
    url = current_app.config["FRONTEND_URL"]
    enviar_email(
        usuario.email,
        "Sua senha foi alterada - Pauta",
        f"Olá, {usuario.nome}!\n\n"
        f"A senha da sua conta no Pauta foi alterada em {quando}.\n"
        "Por segurança, todas as sessões abertas foram encerradas.\n\n"
        "Se foi você, não precisa fazer nada.\n"
        f"Se NÃO foi você, peça uma nova senha agora em {url}/esqueci-senha "
        "e avise a administração do sistema.",
    )


def redefinir_senha(dados):
    dados = redefinir_senha_schema.load(dados)
    pedido = db.session.scalar(
        db.select(RedefinicaoSenha)
        .filter_by(token_hash=hash_token(dados["token"]))
        .with_for_update()
    )

    if pedido is None or pedido.usado_em is not None or pedido.expira_em < datetime.now():
        abort(400, description="Este link é inválido ou expirou. Peça um novo.")

    usuario = pedido.usuario
    usuario.definir_senha(dados["senha"])
    usuario.encerrar_sessoes()
    pedido.usado_em = datetime.now()
    db.session.commit()
    avisar_senha_alterada(usuario)

def alterar_meu_curso(dados):
    curso_id = alterar_curso_schema.load(dados or {})["curso_id"]
    validar_curso(curso_id)
    usuario = buscar_usuario(usuario_atual())
    usuario.curso_id = curso_id
    db.session.commit()
    return usuario