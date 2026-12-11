from datetime import datetime, timedelta


def _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento):
    criar_usuario(email="org@exemplo.com", nome="Org", perfil="organizador")
    org = cabecalho("org@exemplo.com")
    return client.post("/api/eventos/", json=dados_evento(), headers=org).get_json(), org


def _dados_atividade(evento, **extra):
    inicio = datetime.fromisoformat(evento["data_inicial"]) + timedelta(hours=1)
    base = {
        "titulo": "Abertura",
        "tipo": "palestra",
        "data_inicio": inicio.isoformat(),
        "data_fim": (inicio + timedelta(hours=2)).isoformat(),
    }
    base.update(extra)
    return base


def test_criar_atividade(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento)
    resposta = client.post(f"/api/eventos/{evento['id']}/atividades", json=_dados_atividade(evento), headers=org)
    assert resposta.status_code == 201
    assert len(client.get(f"/api/eventos/{evento['id']}/atividades").get_json()) == 1


def test_atividade_fora_do_periodo_do_evento(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento)
    dados = _dados_atividade(evento, data_inicio="2000-01-01T08:00:00", data_fim="2000-01-01T09:00:00")
    resposta = client.post(f"/api/eventos/{evento['id']}/atividades", json=dados, headers=org)
    assert resposta.status_code == 400


def test_atividade_com_tipo_invalido(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento)
    resposta = client.post(f"/api/eventos/{evento['id']}/atividades", json=_dados_atividade(evento, tipo="show"), headers=org)
    assert resposta.status_code == 400
    assert "tipo" in resposta.get_json()["detalhes"]


def test_participante_nao_cria_atividade(client, criar_usuario, cabecalho, dados_evento):
    evento, _ = _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento)
    criar_usuario()
    resposta = client.post(f"/api/eventos/{evento['id']}/atividades", json=_dados_atividade(evento), headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 403


def test_presenca_so_depois_do_inicio_da_atividade(client, criar_usuario, cabecalho, dados_evento):
    evento, org = _evento_com_organizador(client, criar_usuario, cabecalho, dados_evento)
    atividade = client.post(f"/api/eventos/{evento['id']}/atividades", json=_dados_atividade(evento), headers=org).get_json()
    criar_usuario()
    ana = cabecalho("ana@exemplo.com")
    inscricao = client.post(f"/api/eventos/{evento['id']}/inscricao", headers=ana).get_json()

    resposta = client.put(f"/api/atividades/{atividade['id']}/presencas/{inscricao['id']}", json={"presente": True}, headers=org)
    assert resposta.status_code == 409