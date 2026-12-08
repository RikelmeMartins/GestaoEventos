import random
import unicodedata
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash
from app.extensions import db
from app.models import Atividade, Curso, Evento, Inscricao, Presenca, Usuario

CURSOS = [
    ("Ciência da Computação", "CC"),
    ("Direito", "DIR"),
    ("Educação Física", "EF"),
    ("Filosofia", "FIL"),
]

EQUIPE = [
    ("admin", "Rikelme Martins", "admin@example.com", "administrador", None),
    ("org", "Prof. Carlos Mendes", "org@example.com", "organizador", "CC"),
    ("org_hum", "Profa. Marina Lopes", "marina@example.com", "organizador", "DIR"),
    ("org_ef", "Prof. Renato Silva", "renato@example.com", "organizador", "EF"),
    ("aluna", "Bruna Almeida", "aluno@example.com", "participante", "CC"),
]

PARTICIPANTES = [
    ("Caio Ferreira", "CC"), ("Daniela Souza", "CC"), ("Eduardo Lima", "CC"),
    ("Fernanda Rocha", "CC"), ("Tiago Moreira", "CC"),
    ("Gabriel Martins", "DIR"), ("Helena Costa", "DIR"), ("Igor Barbosa", "DIR"),
    ("Juliana Ribeiro", "DIR"), ("Vitória Cardoso", "DIR"),
    ("Kevin Araújo", "EF"), ("Larissa Gomes", "EF"), ("Mateus Carvalho", "EF"),
    ("William Santos", "EF"),
    ("Natália Pereira", "FIL"), ("Otávio Mendes", "FIL"), ("Paula Teixeira", "FIL"),
    ("Rafael Nunes", None), ("Sabrina Dias", None),
]

HORARIOS = [(9, 11), (14, 17)]

EVENTOS = [
    {
        "titulo": "Semana Acadêmica de Computação",
        "categoria": "Semana acadêmica", "curso": "CC", "organizador": "org",
        "dia": -135, "vagas": 60, "inscritos": 18, "local": "Auditório Central",
        "descricao": "Palestras, minicursos e oficinas sobre carreira e tecnologia.",
        "atividades": [
            ("Abertura: carreiras em tecnologia", "palestra", "Prof. Carlos Mendes"),
            ("Introdução ao React", "minicursos", "Bruno Tavares"),
            ("Segurança em aplicações web", "palestra", "Juliana Prado"),
            ("Banco de dados na prática", "workshop", "Felipe Ramos"),
            ("Encerramento e premiação", "outro", None),
        ],
        "aluna": "completa",
    },
    {
        "titulo": "Seminário de Direito Digital",
        "categoria": "Seminário", "curso": "DIR", "organizador": "org_hum",
        "dia": -110, "vagas": 40, "inscritos": 12, "local": "Sala 204 - Bloco B",
        "descricao": "LGPD, crimes cibernéticos e provas digitais.",
        "atividades": [
            ("LGPD na prática", "palestra", "Dra. Renata Alves"),
            ("Provas digitais no processo", "palestra", "Dr. Paulo Viana"),
        ],
        "aluna": "cancelada",
    },
    {
        "titulo": "Workshop de Treinamento Funcional",
        "categoria": "Workshop", "curso": "EF", "organizador": "org_ef",
        "dia": -90, "vagas": 25, "inscritos": 11, "local": "Ginásio Poliesportivo",
        "descricao": "Fundamentos e montagem de treinos funcionais.",
        "atividades": [
            ("Fundamentos do treino funcional", "workshop", "Prof. Renato Silva"),
            ("Montagem de circuitos", "workshop", "Camila Freitas"),
        ],
    },
    {
        "titulo": "Ciclo de Debates: Ética e Tecnologia",
        "categoria": "Palestra", "curso": "FIL", "organizador": "org_hum",
        "dia": -70, "vagas": 50, "inscritos": 13, "local": "Auditório Central",
        "descricao": "Inteligência artificial, privacidade e responsabilidade.",
        "atividades": [
            ("Ética das máquinas", "palestra", "Prof. André Lacerda"),
            ("Mesa-redonda: privacidade", "outro", None),
        ],
    },
    {
        "titulo": "Minicurso de Python para Análise de Dados",
        "categoria": "Minicurso", "curso": "CC", "organizador": "org",
        "dia": -45, "vagas": 30, "inscritos": 15, "local": "Laboratório 3",
        "descricao": "Pandas e gráficos para iniciantes, em dois dias.",
        "atividades": [
            ("Python básico", "minicursos", "Prof. Carlos Mendes"),
            ("Lendo dados com pandas", "minicursos", "Prof. Carlos Mendes"),
            ("Limpeza de dados", "minicursos", "Ana Beatriz Rocha"),
            ("Gráficos e relatórios", "minicursos", "Ana Beatriz Rocha"),
        ],
        "aluna": "parcial",
    },
    {
        "titulo": "Jornada de Saúde e Esporte",
        "categoria": "Semana acadêmica", "curso": None, "organizador": "org_ef",
        "dia": -20, "vagas": 50, "inscritos": 16, "local": "Ginásio Poliesportivo",
        "descricao": "Aberta a todos os cursos: saúde, esporte e qualidade de vida.",
        "atividades": [
            ("Saúde mental na universidade", "palestra", "Dra. Luana Prates"),
            ("Alongamento e postura", "workshop", "Prof. Renato Silva"),
            ("Nutrição esportiva", "palestra", "Marcos Vidal"),
        ],
    },
    {
        "titulo": "Palestra: Mercado de Trabalho em Direito",
        "categoria": "Palestra", "curso": "DIR", "organizador": "org_hum",
        "dia": -10, "vagas": 80, "inscritos": 7, "local": "Auditório Central",
        "descricao": "Evento cancelado por indisponibilidade do palestrante.",
        "atividades": [("Carreiras jurídicas", "palestra", "Dr. Hugo Matos")],
        "status": "cancelado",
    },
    {
        "titulo": "Oficina de Git e GitHub",
        "categoria": "Workshop", "curso": "CC", "organizador": "org",
        "dia": -1, "vagas": 20, "inscritos": 8, "local": "Laboratório 3",
        "descricao": "Versionamento, branches e pull requests na prática.",
        "atividades": [
            ("Git do zero", "workshop", "Prof. Carlos Mendes"),
            ("Branches e pull requests", "workshop", "Prof. Carlos Mendes"),
        ],
        "aluna": "inscrita",
        "presencas": False, 
    },
    {
        "titulo": "Hackathon de Soluções Acadêmicas",
        "categoria": "Competição", "curso": "CC", "organizador": "org",
        "dia": 7, "vagas": 10, "inscritos": 10, "local": "Laboratório 1",
        "descricao": "Equipes criam soluções para problemas do campus em dois dias.",
        "atividades": [
            ("Apresentação dos desafios", "outro", None),
            ("Desenvolvimento", "workshop", None),
            ("Mentorias", "workshop", "Prof. Carlos Mendes"),
            ("Apresentação final", "outro", None),
        ],
        "aluna": "inscrita",
    },
    {
        "titulo": "Congresso de Filosofia Contemporânea",
        "categoria": "Congresso", "curso": "FIL", "organizador": "org_hum",
        "dia": 15, "vagas": 80, "inscritos": 9, "local": "Auditório Central",
        "descricao": "Comunicações e conferências sobre filosofia contemporânea.",
        "atividades": [
            ("Conferência de abertura", "palestra", "Profa. Marina Lopes"),
            ("Comunicações orais", "outro", None),
            ("Filosofia e linguagem", "palestra", "Prof. Davi Correia"),
        ],
    },
    {
        "titulo": "Semana de Integração dos Calouros",
        "categoria": "Semana acadêmica", "curso": None, "organizador": "org",
        "dia": 25, "vagas": 100, "inscritos": 6, "local": "Campus - Área de Convivência",
        "descricao": "Boas-vindas para os calouros de todos os cursos.",
        "atividades": [
            ("Boas-vindas", "palestra", "Ana Ribeiro"),
            ("Tour pelo campus", "outro", None),
            ("Gincana de integração", "outro", None),
        ],
    },
    {
        "titulo": "Simulação de Júri",
        "categoria": "Workshop", "curso": "DIR", "organizador": "org_hum",
        "dia": 40, "vagas": 35, "inscritos": 4, "local": "Sala do Júri Simulado",
        "descricao": "Os participantes atuam como defesa, acusação e jurados.",
        "atividades": [
            ("Preparação dos casos", "workshop", "Dr. Paulo Viana"),
            ("Sessão do júri", "workshop", "Dr. Paulo Viana"),
        ],
    },
]


def email_de(nome):
    sem_acento = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode()
    return sem_acento.lower().replace(" ", ".") + "@example.com"


def criar_evento(dados, hoje, cursos, equipe):
    inicio = hoje + timedelta(days=dados["dia"])
    atividades = []
    for i, (titulo, tipo, palestrante) in enumerate(dados["atividades"]):
        dia = inicio + timedelta(days=i // 2)
        hora_inicio, hora_fim = HORARIOS[i % 2]
        atividades.append(Atividade(
            titulo=titulo,
            tipo=tipo,
            palestrante=palestrante,
            local=dados["local"],
            data_inicio=dia + timedelta(hours=hora_inicio),
            data_fim=dia + timedelta(hours=hora_fim),
        ))

    return Evento(
        titulo=dados["titulo"],
        descricao=dados["descricao"],
        categoria=dados["categoria"],
        local=dados["local"],
        vagas=dados["vagas"],
        frequencia_minima=75,
        status=dados.get("status", "ativo"),
        curso=cursos.get(dados["curso"]),
        organizador=equipe[dados["organizador"]],
        data_inicial=atividades[0].data_inicio,
        data_fim=atividades[-1].data_fim,
        criado_em=min(inicio - timedelta(days=30), hoje - timedelta(days=1)),
        atividades=atividades,
    )


def foi_na_atividade(situacao, indice, rnd):
    if situacao == "completa":
        return True
    if situacao == "parcial":
        return indice < 2  # só o primeiro dia
    if situacao == "inscrita":
        return False
    return rnd.random() < 0.85


def inscrever(evento, dados, aluna, participantes, rnd, agora):
    situacao_aluna = dados.get("aluna")
    encerrado = evento.data_fim < agora

    mesmo_curso = [p for p in participantes if evento.curso is not None and p.curso is evento.curso]
    outros = [p for p in participantes if p not in mesmo_curso]
    rnd.shuffle(mesmo_curso)
    rnd.shuffle(outros)

    quantidade = dados["inscritos"] - (1 if situacao_aluna else 0)
    escolhidos = (mesmo_curso + outros)[:quantidade]
    if situacao_aluna:
        escolhidos.append(aluna)

    for usuario in escolhidos:
        if usuario is aluna:
            situacao = situacao_aluna
        elif encerrado and rnd.random() < 0.1:
            situacao = "cancelada"
        else:
            situacao = "normal"

        criada = min(
            evento.data_inicial - timedelta(days=rnd.randint(2, 15), hours=rnd.randint(0, 12)),
            agora - timedelta(hours=rnd.randint(1, 72)),
        )
        inscricao = Inscricao(usuario=usuario, evento=evento, criada_em=criada)

        if situacao == "cancelada":
            inscricao.status = "cancelada"
            inscricao.cancelada_em = min(criada + timedelta(days=1), agora)
        elif encerrado and evento.status == "ativo" and dados.get("presencas", True):
            for i, atividade in enumerate(evento.atividades):
                if foi_na_atividade(situacao, i, rnd):
                    inscricao.presencas.append(
                        Presenca(atividade=atividade, registrado_em=atividade.data_fim)
                    )

        db.session.add(inscricao)


def popular(senha, semente=42):
    rnd = random.Random(semente)
    agora = datetime.now()
    hoje = agora.replace(hour=0, minute=0, second=0, microsecond=0)
    senha_hash = generate_password_hash(senha)

    cursos = {sigla: Curso(nome=nome, sigla=sigla) for nome, sigla in CURSOS}
    db.session.add_all(cursos.values())

    equipe = {
        chave: Usuario(nome=nome, email=email, perfil=perfil, senha_hash=senha_hash, curso=cursos.get(sigla))
        for chave, nome, email, perfil, sigla in EQUIPE
    }
    participantes = [
        Usuario(nome=nome, email=email_de(nome), perfil="participante",
                senha_hash=senha_hash, curso=cursos.get(sigla))
        for nome, sigla in PARTICIPANTES
    ]
    db.session.add_all([*equipe.values(), *participantes])

    for dados in EVENTOS:
        evento = criar_evento(dados, hoje, cursos, equipe)
        db.session.add(evento)
        inscrever(evento, dados, equipe["aluna"], participantes, rnd, agora)

    db.session.commit()
    return {
        "cursos": len(cursos),
        "usuarios": len(equipe) + len(participantes),
        "eventos": len(EVENTOS),
        "contas": [(email, perfil) for _, _, email, perfil, _ in EQUIPE],
    }