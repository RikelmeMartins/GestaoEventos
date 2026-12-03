import click
from sqlalchemy import func, or_
from app.extensions import db
from app.models.usuario import Usuario
from app.models.curso import Curso

def registrar_comandos(app):
    @app.cli.command("criar-admin")
    @click.argument("email")
    def criar_admin(email):
        usuario = db.session.scalar(db.select(Usuario).filter_by(email=email.strip().lower()))
        if usuario is None:
            raise click.ClickException(f"Nenhum usuário com o e-mail {email}")

        if usuario.perfil == "administrador":
            click.echo(f"{email} já é administrador.")
            return

        usuario.perfil = "administrador"
        db.session.commit()
        click.echo(f"{email} agora é administrador. Faça login novamente.")

    @app.cli.command("criar-curso")
    @click.argument("nome")
    @click.argument("sigla")
    def criar_curso(nome, sigla):
        nome, sigla = nome.strip(), sigla.strip().upper()
        existente = db.session.scalar(db.select(Curso).where(or_(func.lower(Curso.nome) == nome.lower(), Curso.sigla == sigla)))

        if existente:
            raise click.ClickException(f"Já existe o curso {existente.nome} ({existente.sigla}).")

        db.session.add(Curso(nome=nome, sigla=sigla))
        db.session.commit()
        click.echo(f"Curso {nome} ({sigla}) criado.")