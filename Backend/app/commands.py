import click
from sqlalchemy import func, or_
from app.extensions import db
from app.models.usuario import Usuario
from app.models.curso import Curso
from app import demo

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

    @app.cli.command("popular-demo")
    @click.option("--senha", prompt="Senha das contas de demonstração", hide_input=True, confirmation_prompt=True)
    def popular_demo(senha):
        if len(senha) < 8:
            raise click.ClickException("Use uma senha com pelo menos 8 caracteres.")

        if db.session.scalar(db.select(func.count(Usuario.id))):
            raise click.ClickException(
                "Este banco já tem usuários. Rode em um banco vazio (ex.: eventos_demo)."
            )

        resumo = demo.popular(senha)
        click.echo(f"{resumo['cursos']} cursos, {resumo['usuarios']} usuários "
                    f"e {resumo['eventos']} eventos criados.")
        click.echo("Contas para a demonstração:")
        for email, perfil in resumo["contas"]:
            click.echo(f"  {email:<22} {perfil}")