from datetime import datetime, timedelta
from app.extensions import db
from app.models.atividade import Atividade
from app.models.evento import Evento
from app.models.inscricao import Inscricao
from app.models.presenca import Presenca
from app.services import certificado_service


def _cenario(criar_usuario, presente=True, frequencia_minima=75):
    org = criar_usuario(email="org@exemplo.com", nome="Org", perfil="organizador")
    ana = criar_usuario()
    inicio = datetime.now() - timedelta(days=5)
    evento = Evento(
        titulo="Semana Passada", categoria="Tecnologia", local="Sala 1", vagas=10,
        data_inicial=inicio, data_fim=inicio + timedelta(hours=4),
        frequencia_minima=frequencia_minima, organizador_id=org.id,
    )
    db.session.add(evento)
    db.session.flush()
    atividade = Atividade(evento_id=evento.id, titulo="Palestra", tipo="palestra",
                          data_inicio=inicio, data_fim=inicio + timedelta(hours=4))
    inscricao = Inscricao(usuario_id=ana.id, evento_id=evento.id)
    db.session.add_all([atividade, inscricao])
    db.session.flush()
    if presente:
        db.session.add(Presenca(inscricao_id=inscricao.id, atividade_id=atividade.id))
    db.session.commit()
    return inscricao


def test_formatar_horas():
    assert certificado_service.formatar_horas(2) == "2h"
    assert certificado_service.formatar_horas(1.5) == "1h30"


def test_normalizar_codigo():
    assert certificado_service.normalizar_codigo("abcd1234ef56") == "ABCD-1234-EF56"


def test_novo_codigo_tem_formato_esperado():
    partes = certificado_service.novo_codigo().split("-")
    assert [len(p) for p in partes] == [4, 4, 4]


def test_emitir_certificado_em_pdf_e_validar(client, criar_usuario, cabecalho):
    inscricao = _cenario(criar_usuario)
    ana = cabecalho("ana@exemplo.com")

    resposta = client.get(f"/api/inscricoes/{inscricao.id}/certificado", headers=ana)
    assert resposta.status_code == 200
    assert resposta.mimetype == "application/pdf"
    assert resposta.data.startswith(b"%PDF")

    codigo = db.session.get(Inscricao, inscricao.id).certificado.codigo
    validacao = client.get(f"/api/certificados/{codigo.lower()}")
    assert validacao.status_code == 200
    assert validacao.get_json()["participante"] == "Ana"
    assert validacao.get_json()["frequencia"] == 100


def test_sem_presenca_nao_tem_direito(client, criar_usuario, cabecalho):
    inscricao = _cenario(criar_usuario, presente=False)
    resposta = client.get(f"/api/inscricoes/{inscricao.id}/certificado", headers=cabecalho("ana@exemplo.com"))
    assert resposta.status_code == 409
    assert "frequência" in resposta.get_json()["erro"]


def test_certificado_de_outra_pessoa_da_404(client, criar_usuario, cabecalho):
    inscricao = _cenario(criar_usuario)
    criar_usuario(email="bia@exemplo.com", nome="Bia")
    resposta = client.get(f"/api/inscricoes/{inscricao.id}/certificado", headers=cabecalho("bia@exemplo.com"))
    assert resposta.status_code == 404


def test_validar_codigo_inexistente(client):
    assert client.get("/api/certificados/AAAA-BBBB-CCCC").status_code == 404