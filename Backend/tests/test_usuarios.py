def test_cadastrar_usuario(client):
    resposta = client.post("/api/usuarios/", json={"nome": "Ana", "email": "Ana@Exemplo.com", "senha": "senha-segura-1"})
    assert resposta.status_code == 201
    corpo = resposta.get_json()
    assert corpo["email"] == "ana@exemplo.com"
    assert corpo["perfil"] == "participante"
    assert "senha" not in corpo and "senha_hash" not in corpo


def test_cadastrar_email_duplicado(client):
    dados = {"nome": "Ana", "email": "ana@exemplo.com", "senha": "senha-segura-1"}
    client.post("/api/usuarios/", json=dados)
    resposta = client.post("/api/usuarios/", json=dados)
    assert resposta.status_code == 409


def test_cadastrar_senha_curta(client):
    resposta = client.post("/api/usuarios/", json={"nome": "Ana", "email": "ana@exemplo.com", "senha": "123"})
    assert resposta.status_code == 400
    assert "senha" in resposta.get_json()["detalhes"]


def test_login_correto_devolve_token(client, criar_usuario):
    criar_usuario()
    resposta = client.post("/api/usuarios/login", json={"email": "ana@exemplo.com", "senha": "senha-segura-1"})
    assert resposta.status_code == 200
    assert "token" in resposta.get_json()


def test_login_senha_errada(client, criar_usuario):
    criar_usuario()
    resposta = client.post("/api/usuarios/login", json={"email": "ana@exemplo.com", "senha": "errada-errada"})
    assert resposta.status_code == 401


def test_me_exige_token(client):
    assert client.get("/api/usuarios/me").status_code == 401


def test_me_com_token(client, criar_usuario, cabecalho):
    criar_usuario()
    resposta = client.get("/api/usuarios/me", headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 200
    assert resposta.get_json()["email"] == "ana@exemplo.com"


def test_listar_usuarios_so_para_admin(client, criar_usuario, cabecalho):
    criar_usuario()
    resposta = client.get("/api/usuarios/", headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 403


def test_encerrar_sessoes_invalida_token_antigo(client, criar_usuario, cabecalho):
    criar_usuario()
    criar_usuario(email="adm@exemplo.com", nome="Adm", perfil="administrador")
    antigo = cabecalho("ana@exemplo.com")
    admin = cabecalho("adm@exemplo.com")
    assert client.post("/api/usuarios/1/encerrar-sessoes", headers=admin).status_code == 200
    assert client.get("/api/usuarios/me", headers=antigo).status_code == 401