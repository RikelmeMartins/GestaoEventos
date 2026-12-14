from app.extensions import db
from app.models.curso import Curso
from app.models.usuario import Usuario


def _admin(criar_usuario, cabecalho):
    criar_usuario(email="adm@exemplo.com", nome="Adm", perfil="administrador")
    return cabecalho("adm@exemplo.com")


def test_criar_e_listar_curso(client, criar_usuario, cabecalho):
    admin = _admin(criar_usuario, cabecalho)
    resposta = client.post("/api/cursos/", json={"nome": "Sistemas de Informação", "sigla": "SI"}, headers=admin)
    assert resposta.status_code == 201
    lista = client.get("/api/cursos/").get_json()
    assert [c["sigla"] for c in lista] == ["SI"]


def test_curso_duplicado(client, criar_usuario, cabecalho):
    admin = _admin(criar_usuario, cabecalho)
    dados = {"nome": "Sistemas de Informação", "sigla": "SI"}
    client.post("/api/cursos/", json=dados, headers=admin)
    assert client.post("/api/cursos/", json=dados, headers=admin).status_code == 409


def test_participante_nao_cria_curso(client, criar_usuario, cabecalho):
    criar_usuario()
    resposta = client.post("/api/cursos/", json={"nome": "X", "sigla": "X"}, headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 403

def test_alterar_meu_curso_persiste_no_banco(client, criar_usuario, cabecalho):
    criar_usuario()
    curso = Curso(nome="Sistemas de Informação", sigla="SI")
    db.session.add(curso)
    db.session.commit()

    resposta = client.patch("/api/usuarios/me/curso", json={"curso_id": curso.id}, headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 200

    # descarta qualquer mudança que não foi commitada e relê do banco
    db.session.rollback()
    db.session.expire_all()
    usuario = db.session.scalar(db.select(Usuario).filter_by(email="ana@exemplo.com"))
    assert usuario.curso_id == curso.id