def test_health(client):
    resposta = client.get("/api/health")
    assert resposta.status_code == 200
    assert resposta.get_json() == {"status": "ok"}


def test_cabecalhos_de_seguranca(client):
    resposta = client.get("/api/health")
    assert resposta.headers["X-Content-Type-Options"] == "nosniff"
    assert resposta.headers["X-Frame-Options"] == "DENY"