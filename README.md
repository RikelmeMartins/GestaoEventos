<p align="center">
  <img src="Frontend/public/favicon.svg" width="72" alt="Logo do Pauta">
</p>

<h1 align="center">Pauta</h1>

<p align="center">Sistema web para gestão de eventos acadêmicos: da inscrição ao certificado.</p>

<p align="center">
  <img src="https://github.com/RikelmeMartins/GestaoEventos/actions/workflows/testes.yml/badge.svg?branch=main" alt="Situação dos testes">
</p>

![Página de eventos do Pauta](docs/telas/eventos.png)

## Sobre

O Pauta reúne os eventos de uma instituição em um só lugar: palestras, minicursos, workshops e semanas acadêmicas.

- **Participantes** encontram eventos, se inscrevem, acompanham a frequência e emitem o certificado.
- **Organizadores** publicam eventos, montam a programação, registram a presença e acompanham os resultados.
- **Administradores** cuidam dos usuários e dos cursos.

O projeto tem uma **API REST em Flask** com PostgreSQL e uma **interface em React**.

## Telas

| Evento e programação | Dashboard | Validação de certificado |
|---|---|---|
| ![Página de um evento](docs/telas/evento.png) | ![Dashboard do organizador](docs/telas/dashboard.png) | ![Validação de certificado](docs/telas/validar.png) |

## Funcionalidades

**Eventos**
- Indicadores do semestre e faixa com os próximos 7 dias
- Filtros por busca, categoria, período, vagas disponíveis e curso
- Página do evento com a programação por dia e o botão **Salvar na agenda** (arquivo `.ics`)

**Participante**
- Inscrição com controle de vagas e bloqueio de duplicidade
- "Minhas inscrições" com histórico, frequência e certificado
- Escolha do próprio curso e filtro de eventos do seu curso

**Organizador**
- Criação, edição e cancelamento de eventos, e gestão das atividades
- Lista de inscritos e registro de presença por atividade
- Frequência mínima definida em cada evento
- Dashboard com indicadores, inscrições por mês, inscrições por curso e desempenho de cada evento

**Certificados**
- Emissão em PDF para quem atingiu a frequência mínima
- Código de validação e página pública em `/validar`
- Conferência do arquivo por hash SHA-256, feita no navegador: o PDF não é enviado a lugar nenhum

**Administrador**
- Busca de usuários, mudança de perfil e encerramento de sessões
- Cadastro de cursos (não deixa excluir um curso em uso)

**Segurança**
- Verificação em duas etapas (TOTP) com códigos de recuperação
- Recuperação de senha por e-mail com link de uso único
- Controle de acesso por perfil
- Limite de tentativas de login, cabeçalhos de segurança e limite de tamanho das requisições

## Versões

| Versão | Destaques |
|---|---|
| v1.0 | Login com três perfis, eventos, atividades e agenda |
| v2.0 | Inscrições, presença, certificados, dashboard, administração e 2FA |
| v3.0 | Nova interface com menu lateral, nova logo e testes automatizados com integração contínua |

**Próximos passos**
- v2.1 (segurança): sair de todos os aparelhos, alertas por e-mail, bloqueio por conta, registro de auditoria e token em cookie HttpOnly
- Publicação com Docker e HTTPS

## Tecnologias

| Parte | Tecnologias |
|---|---|
| Backend | Python, Flask, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-Limiter, Marshmallow, Flask-CORS, PyOTP, fpdf2 |
| Banco de dados | PostgreSQL (driver psycopg 3) |
| Frontend | React 19, Vite, React Router, Axios, lucide-react, qrcode.react |
| Qualidade | pytest, oxlint, GitHub Actions |

## Como rodar

### Pré-requisitos

- Python 3.12+
- PostgreSQL
- Node.js LTS

### 1. Banco de dados

No PostgreSQL, crie um usuário e um banco para o projeto:

```sql
CREATE USER eventos_user WITH PASSWORD 'sua_senha';
CREATE DATABASE eventos_db OWNER eventos_user;
```

### 2. Backend

```bash
cd Backend
py -m venv .venv                   # Linux/Mac: python3 -m venv .venv
source .venv/Scripts/activate      # Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env               # depois edite o .env com os seus dados
flask db upgrade
python run.py
```

A API fica disponível em http://localhost:5000/api

### 3. Frontend

Em outro terminal:

```bash
cd Frontend
npm install
npm run dev
```

Acesse http://localhost:5173

### 4. Dados iniciais

Escolha **uma** das opções. Rode os comandos na pasta `Backend`, com a venv ativada.

**Opção A: dados de demonstração.** Cria cursos, usuários e eventos fictícios. Só funciona em um banco sem usuários:

```bash
flask popular-demo
```

O comando pede uma senha para as contas e mostra a lista de e-mails no final.

**Opção B: começar do zero.** Crie uma conta pelo site, promova-a a administrador e cadastre os cursos:

```bash
flask criar-admin seu@email.com
flask criar-curso "Ciência da Computação" CC
```

Depois de mudar o perfil, saia e entre de novo no site. Os cursos também podem ser cadastrados em `/admin`.

### Problemas comuns

- **`ModuleNotFoundError: No module named 'flask'`**: a venv não está ativada no terminal. Rode `source .venv/Scripts/activate` na pasta `Backend`.
- **`DLL load failed ... Uma política de Controle de Aplicativo bloqueou este arquivo`** (Windows 11): o Controle Inteligente de Aplicativos bloqueou um arquivo compilado do SQLAlchemy. Reinstale-o sem as partes compiladas:
  ```bash
  DISABLE_SQLALCHEMY_CEXT=1 pip install --force-reinstall --no-deps --no-binary sqlalchemy SQLAlchemy==2.1.4
  ```

## Variáveis de ambiente

Ficam no arquivo `Backend/.env` (use o `.env.example` como modelo). Esse arquivo nunca deve ir para o GitHub.

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | conexão do PostgreSQL, ex.: `postgresql+psycopg://eventos_user:sua_senha@localhost:5432/eventos_db` |
| `JWT_SECRET_KEY` | chave secreta dos tokens de login (gere com `py -c "import secrets; print(secrets.token_hex(32))"`) |
| `FLASK_APP` | `run.py` |
| `FLASK_DEBUG` | `1` em desenvolvimento, `0` em produção |
| `FRONTEND_URL` | endereço do site, usado nos links dos e-mails e no CORS |
| `MAIL_SERVER`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | envio de e-mail; com `MAIL_SERVER` vazio, os e-mails aparecem no terminal |
| `INSTITUICAO_NOME` | nome que aparece nos certificados |

## Testes

Os testes do backend usam `pytest` e um banco SQLite em memória, sem mexer no PostgreSQL de desenvolvimento. Eles também rodam no GitHub Actions em pushes e pull requests para `main` e `develop`.

```bash
cd Backend
python -m pytest -q
```

Para verificar o código do frontend:

```bash
cd Frontend
npm run lint
```

## Estrutura

```
├── .github/workflows/   → testes automáticos
├── docs/telas/          → imagens deste README
├── Backend/
│   ├── app/
│   │   ├── models/      → tabelas do banco
│   │   ├── schemas/     → validação e formato do JSON (Marshmallow)
│   │   ├── services/    → regras de negócio
│   │   ├── routes/      → rotas da API
│   │   ├── auth.py      → controle de acesso por perfil
│   │   ├── commands.py  → comandos do terminal
│   │   └── demo.py      → dados de demonstração
│   ├── migrations/      → histórico do banco (Alembic)
│   ├── tests/           → testes automatizados
│   └── run.py
└── Frontend/
    └── src/
        ├── pages/       → telas
        ├── components/  → partes reutilizáveis (Layout, BarraLateral, BarraTopo, Logo, ...)
        ├── contexts/    → login guardado (AuthContext)
        ├── services/    → conexão com a API (axios)
        └── utils/       → funções de datas, eventos e texto
```

## Páginas

| Endereço | Página | Acesso |
|---|---|---|
| `/` | Eventos | público |
| `/eventos/<id>` | Detalhe do evento | público |
| `/validar/<codigo>` | Validação de certificado | público |
| `/inscricoes` | Minhas inscrições | logado |
| `/conta` | Minha conta (curso, senha e 2FA) | logado |
| `/painel` | Meus eventos (o administrador vê todos) | organizador |
| `/painel/novo` | Criar evento | organizador |
| `/painel/eventos/<id>/editar` | Editar evento | organizador |
| `/painel/eventos/<id>/inscritos` | Inscritos e presença | organizador |
| `/painel/eventos/<id>/atividades/nova` | Adicionar atividade | organizador |
| `/painel/dashboard` | Visão geral | organizador |
| `/admin` | Usuários e cursos | administrador |

## API

Todas as rotas começam com `/api`. As rotas protegidas pedem o cabeçalho `Authorization: Bearer <token>`.

<details>
<summary><strong>Ver todas as rotas</strong></summary>

### Usuários

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/usuarios/` | público | cria uma conta (participante) |
| POST | `/usuarios/login` | público | devolve `token`, ou pede o código do 2FA |
| POST | `/usuarios/login/2fa` | público | conclui o login com o código do 2FA |
| POST | `/usuarios/esqueci-senha` | público | envia o link de redefinição |
| POST | `/usuarios/redefinir-senha` | público | troca a senha com o link |
| GET | `/usuarios/me` | logado | dados do usuário do token |
| POST | `/usuarios/me/redefinir-senha` | logado | envia o link de redefinição para o próprio e-mail |
| PATCH | `/usuarios/me/curso` | logado | escolhe o próprio curso |
| POST | `/usuarios/2fa/iniciar`, `/usuarios/2fa/confirmar`, `/usuarios/2fa/desativar` | logado | gerencia o 2FA |
| GET | `/usuarios/?busca=&perfil=` | administrador | lista e busca usuários |
| PATCH | `/usuarios/<id>/perfil` | administrador | muda o perfil de um usuário |
| POST | `/usuarios/<id>/encerrar-sessoes` | administrador | desconecta o usuário de todos os aparelhos |

### Cursos

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/cursos/` | público | lista os cursos |
| POST | `/cursos/` | administrador | cria um curso |
| PUT | `/cursos/<id>` | administrador | edita um curso |
| DELETE | `/cursos/<id>` | administrador | exclui (se não estiver em uso) |

### Eventos

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/eventos/` | público | lista os eventos; filtros: `busca`, `categoria`, `de`, `ate`, `vagas`, `curso` |
| GET | `/eventos/categorias` | público | categorias usadas |
| GET | `/eventos/<id>` | público | detalhe com organizador, curso e atividades |
| POST | `/eventos/` | organizador | cria um evento |
| PUT/PATCH | `/eventos/<id>` | organizador dono ou admin | edita um evento |
| POST | `/eventos/<id>/cancelar` | organizador dono ou admin | cancela um evento |
| GET | `/eventos/<id>/inscritos` | organizador dono ou admin | inscritos e presenças |

### Atividades

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/eventos/<id>/atividades` | público | atividades de um evento |
| POST | `/eventos/<id>/atividades` | organizador dono ou admin | cria uma atividade |
| GET | `/atividades/<id>` | público | detalhe de uma atividade |
| PUT/PATCH | `/atividades/<id>` | organizador dono ou admin | edita uma atividade |
| DELETE | `/atividades/<id>` | organizador dono ou admin | exclui uma atividade |
| PUT | `/atividades/<id>/presencas/<inscricaoId>` | organizador dono ou admin | marca ou desmarca presença |

Os tipos de atividade aceitos são `palestra`, `minicursos`, `workshop` e `outro`.

### Inscrições e certificados

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/eventos/<id>/inscricao` | logado | inscreve o usuário (respeita vagas) |
| DELETE | `/eventos/<id>/inscricao` | logado | cancela a inscrição |
| GET | `/inscricoes/minhas` | logado | inscrições com frequência e situação do certificado |
| GET | `/inscricoes/<id>/certificado` | dono da inscrição | baixa o certificado em PDF |
| GET | `/certificados/<codigo>` | público | valida um certificado |

### Dashboard

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/dashboard/` | organizador | indicadores dos seus eventos (admin vê todos) |

</details>

Os erros têm sempre o mesmo formato:

```json
{ "erro": "Dados inválidos", "detalhes": { "campo": ["mensagem"] } }
```

## Autores

- Rikelme Martins: [GitHub](https://github.com/RikelmeMartins)
- Lucas Moreira: [GitHub](https://github.com/lucasm3)