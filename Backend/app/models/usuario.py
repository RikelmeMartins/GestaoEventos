from app.extensions import db
from werkzeug.security import generate_password_hash, check_password_hash

PERFIL = ("administrador", "organizador", "participante")

class Usuario(db.Model):
    __tablename__ = "usuarios"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(200), nullable=False, unique=True)
    senha_hash = db.Column(db.String(255), nullable=False)
    perfil = db.Column(db.String(200), nullable=False, default="participante")
    token_versao = db.Column(db.Integer, nullable=False, default=0, server_default="0")
    totp_secreto = db.Column(db.String(32))
    dois_fatores_ativo = db.Column(db.Boolean, nullable=False, default=False, server_default="false")
    curso_id = db.Column(db.Integer, db.ForeignKey("cursos.id"), index=True)
    curso = db.relationship("Curso")
    codigos_recuperacao = db.relationship("CodigoRecuperacao", cascade="all, delete-orphan")
    inscricoes = db.relationship("Inscricao", back_populates="usuario")

    eventos_organizados = db.relationship("Evento", back_populates="organizador")

    def definir_senha(self, senha):
        self.senha_hash = generate_password_hash(senha)

    def verificar_senha(self, senha):
        return check_password_hash(self.senha_hash, senha)

    def encerrar_sessoes(self):
        self.token_versao += 1
