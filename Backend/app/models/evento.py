from app.extensions import db
from datetime import datetime

STATUS_EVENTO = ("ativo", "cancelado")

class Evento(db.Model):
    __tablename__ = "eventos"

    id = db.Column(db.Integer, primary_key=True)
    titulo = db.Column(db.String(200), nullable=False)
    descricao = db.Column(db.Text)
    categoria = db.Column(db.String(50), nullable=False, index=True)
    data_inicial = db.Column(db.DateTime, nullable=False, index=True)
    data_fim = db.Column(db.DateTime, nullable=False)
    local = db.Column(db.String(200), nullable=False)
    vagas = db.Column(db.Integer, nullable=False)
    frequencia_minima = db.Column(db.Integer, nullable=False, default=0, server_default="0")
    status = db.Column(db.String(20), nullable=False, default="ativo")
    criado_em = db.Column(db.DateTime, nullable=False, default=datetime.now)
    organizador_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False, index=True)
    organizador = db.relationship("Usuario",  back_populates="eventos_organizados")
    curso_id = db.Column(db.Integer, db.ForeignKey("cursos.id"), index=True)
    curso = db.relationship("Curso")
    atividades = db.relationship("Atividade", back_populates="evento", cascade="all, delete-orphan", order_by="Atividade.data_inicio")
    inscricoes = db.relationship("Inscricao", back_populates="evento")