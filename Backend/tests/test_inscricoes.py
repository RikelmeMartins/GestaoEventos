def _evento(client, criar_usuario, cabecalho, dados_evento, **extra):
    criar_usuario(email="org@exemplo.com", nome="Org", perfil="organizador")
    org = cabecalho("org@exemplo.com")
    return client.post("/api/eventos/", json=dados_evento(**extra), headers=org).get_json(), org


def test_inscrever_e_listar_minhas(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento)
    criar_usuario()
    ana = cabecalho("ana@exemplo.com")

    resposta = client.post(f"/api/eventos/{evento['id']}/inscricao", headers=ana)
    assert resposta.status_code == 201
    assert resposta.get_json()["status"] == "ativa"

    minhas = client.get("/api/inscricoes/minhas", headers=ana).get_json()
    assert len(minhas) == 1
    assert client.get(f"/api/eventos/{evento['id']}").get_json()["vagas_disponiveis"] == 1


def test_inscricao_duplicada(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento)
    criar_usuario()
    ana = cabecalho("ana@exemplo.com")
    client.post(f"/api/eventos/{evento['id']}/inscricao", headers=ana)
    assert client.post(f"/api/eventos/{evento['id']}/inscricao", headers=ana).status_code == 409


def test_evento_lotado(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento, vagas=1)
    criar_usuario(email="a@exemplo.com", nome="A")
    criar_usuario(email="b@exemplo.com", nome="B")
    assert client.post(f"/api/eventos/{evento['id']}/inscricao", headers=cabecalho("a@exemplo.com")).status_code == 201
    resposta = client.post(f"/api/eventos/{evento['id']}/inscricao", headers=cabecalho("b@exemplo.com"))
    assert resposta.status_code == 409
    assert "vagas" in resposta.get_json()["erro"]


def test_cancelar_inscricao_libera_vaga_e_permite_reinscrever(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento, vagas=1)
    criar_usuario()
    ana = cabecalho("ana@exemplo.com")
    url = f"/api/eventos/{evento['id']}/inscricao"
    client.post(url, headers=ana)

    assert client.delete(url, headers=ana).get_json()["status"] == "cancelada"
    assert client.get(f"/api/eventos/{evento['id']}").get_json()["vagas_disponiveis"] == 1
    assert client.post(url, headers=ana).status_code == 201


def test_cancelar_sem_inscricao(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento)
    criar_usuario()
    resposta = client.delete(f"/api/eventos/{evento['id']}/inscricao", headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 404


def test_nao_inscreve_em_evento_cancelado(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento(client, criar_usuario, cabecalho, dados_evento)
    client.post(f"/api/eventos/{evento['id']}/cancelar", headers=org)
    criar_usuario()
    resposta = client.post(f"/api/eventos/{evento['id']}/inscricao", headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 409


def test_inscricao_exige_login(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento(client, criar_usuario, cabecalho, dados_evento)
    assert client.post(f"/api/eventos/{evento['id']}/inscricao").status_code == 401


def test_organizador_lista_inscritos(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento(client, criar_usuario, cabecalho, dados_evento)
    criar_usuario()
    ana = cabecalho("ana@exemplo.com")
    client.post(f"/api/eventos/{evento['id']}/inscricao", headers=ana)

    assert len(client.get(f"/api/eventos/{evento['id']}/inscritos", headers=org).get_json()) == 1
    assert client.get(f"/api/eventos/{evento['id']}/inscritos", headers=ana).status_code == 403