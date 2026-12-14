def _organizador(criar_usuario, cabecalho):
    criar_usuario(email="org@exemplo.com", nome="Org", perfil="organizador")
    return cabecalho("org@exemplo.com")


def test_participante_nao_cria_evento(client, criar_usuario, cabecalho, dados_evento):
    criar_usuario()
    resposta = client.post("/api/eventos/", json=dados_evento(), headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 403


def test_organizador_cria_evento(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    resposta = client.post("/api/eventos/", json=dados_evento(), headers=org)
    assert resposta.status_code == 201
    corpo = resposta.get_json()
    assert corpo["titulo"] == "Semana de Tecnologia"
    assert corpo["vagas_disponiveis"] == 2
    assert corpo["organizador"]["nome"] == "Org"


def test_evento_com_data_fim_antes_do_inicio(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    dados = dados_evento()
    dados["data_fim"] = "2000-01-01T10:00:00"
    resposta = client.post("/api/eventos/", json=dados, headers=org)
    assert resposta.status_code == 400
    assert "data_fim" in resposta.get_json()["detalhes"]


def test_listar_eventos_e_filtros(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    client.post("/api/eventos/", json=dados_evento(), headers=org)
    client.post("/api/eventos/", json=dados_evento(titulo="Feira de Artes", categoria="Cultura", local="Biblioteca"), headers=org)

    assert len(client.get("/api/eventos/").get_json()) == 2
    assert [e["titulo"] for e in client.get("/api/eventos/?busca=feira").get_json()] == ["Feira de Artes"]
    assert [e["titulo"] for e in client.get("/api/eventos/?categoria=cultura").get_json()] == ["Feira de Artes"]
    assert [e["titulo"] for e in client.get("/api/eventos/?busca=biblioteca").get_json()] == ["Feira de Artes"]


def test_filtro_com_periodo_invalido(client):
    resposta = client.get("/api/eventos/?de=2030-02-01&ate=2030-01-01")
    assert resposta.status_code == 400


def test_detalhar_evento_inexistente(client):
    assert client.get("/api/eventos/999").status_code == 404


def test_outro_organizador_nao_edita_evento(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    evento = client.post("/api/eventos/", json=dados_evento(), headers=org).get_json()
    criar_usuario(email="outro@exemplo.com", nome="Outro", perfil="organizador")
    resposta = client.patch(f"/api/eventos/{evento['id']}", json={"titulo": "Roubado"}, headers=cabecalho("outro@exemplo.com"))
    assert resposta.status_code == 403


def test_patch_altera_so_o_campo_enviado(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    evento = client.post("/api/eventos/", json=dados_evento(), headers=org).get_json()
    resposta = client.patch(f"/api/eventos/{evento['id']}", json={"titulo": "Novo título"}, headers=org)
    assert resposta.status_code == 200
    assert resposta.get_json()["titulo"] == "Novo título"
    assert resposta.get_json()["local"] == "Auditório Central"


def test_cancelar_evento_e_nao_editar_depois(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    evento = client.post("/api/eventos/", json=dados_evento(), headers=org).get_json()
    assert client.post(f"/api/eventos/{evento['id']}/cancelar", headers=org).get_json()["status"] == "cancelado"
    assert client.post(f"/api/eventos/{evento['id']}/cancelar", headers=org).status_code == 409
    assert client.patch(f"/api/eventos/{evento['id']}", json={"titulo": "X"}, headers=org).status_code == 409

def test_filtro_por_local(client, criar_usuario, cabecalho, dados_evento):
    org = _organizador(criar_usuario, cabecalho)
    client.post("/api/eventos/", json=dados_evento(), headers=org)
    client.post("/api/eventos/", json=dados_evento(titulo="Feira de Artes", local="Biblioteca"), headers=org)

    resposta = client.get("/api/eventos/?local=biblio").get_json()
    assert [e["titulo"] for e in resposta] == ["Feira de Artes"]
    assert client.get("/api/eventos/?local=ginasio").get_json() == []