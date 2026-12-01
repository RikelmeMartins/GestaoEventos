from datetime import datetime
from app.extensions import db


class Certificado(db.Model):
    __tablename__ = "certificados"

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(14), nullable=False, unique=True)
    emitido_em = db.Column(db.DateTime, nullable=False, default=datetime.now)
    conteudo = db.Column(db.Text)
    pdf = db.Column(db.LargeBinary)
    hash_sha256 = db.Column(db.String(64))
    inscricao_id = db.Column(db.Integer, db.ForeignKey("inscricoes.id"), nullable=False, unique=True)

    inscricao = db.relationship("Inscricao", back_populates="certificado")