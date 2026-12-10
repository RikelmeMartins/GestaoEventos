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