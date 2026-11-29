from app.extensions import db

class CodigoRecuperacao(db.Model):
    __tablename__ = "codigos_recuperacao"

    id = db.Column(db.Integer, primary_key=True)
    codigo_hash = db.Column(db.String(255), nullable=False)
    usado_em = db.Column(db.DateTime)
    usuario_id = db.Column(db.Integer, db.ForeignKey("usuarios.id"), nullable=False, index=True)