import pytest
from app import create_app
from app.extensions import db, limiter


class ConfigTeste:
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "chave-de-teste-com-mais-de-32-caracteres"
    RATELIMIT_ENABLED = False
    RATELIMIT_STORAGE_URI = "memory://"
    FRONTEND_URL = "http://localhost:5173"
    MAIL_SERVER = None
    MAIL_PORT = 587
    MAIL_USERNAME = None
    MAIL_PASSWORD = None
    MAIL_FROM = "Pauta <nao-responda@pauta.local>"
    INSTITUICAO_NOME = "Pauta"
    MAX_CONTENT_LENGTH = 1 * 1024 * 1024
    TESTING = True


@pytest.fixture()
def app():
    app = create_app(ConfigTeste)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()

@pytest.fixture()
def criar_usuario(app):
    from app.models.usuario import Usuario

    def _criar(email="ana@exemplo.com", senha="senha-segura-1", nome="Ana", perfil="participante"):
        usuario = Usuario(nome=nome, email=email, perfil=perfil)
        usuario.definir_senha(senha)
        db.session.add(usuario)
        db.session.commit()
        return usuario

    return _criar

@pytest.fixture()
def cabecalho(client):
    def _cabecalho(email, senha="senha-segura-1"):
        resposta = client.post("/api/usuarios/login", json={"email": email, "senha": senha})
        assert resposta.status_code == 200, resposta.get_json()
        return {"Authorization": f"Bearer {resposta.get_json()['token']}"}

    return _cabecalho

@pytest.fixture()
def dados_evento():
    from datetime import datetime, timedelta

    def _dados(**extra):
        inicio = datetime.now() + timedelta(days=10)
        base ={
            "titulo": "Semana de Tecnologia",
            "descricao": "Palestras e oficinas",
            "categoria": "Tecnologia",
            "data_inicial": inicio.isoformat(),
            "data_fim": (inicio + timedelta(days=2)).isoformat(),
            "local": "Auditório Central",
            "vagas": 2,
        }
        base.update(extra)
        return base

    return _dados