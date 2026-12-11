<p align="center">
  <img src="Frontend/public/favicon.svg" width="72" alt="Logo do Pauta">
</p>

<h1 align="center">Pauta</h1>

<p align="center">Sistema web para gestão de eventos acadêmicos: palestras, minicursos, workshops e semanas acadêmicas.</p>

---

## Sobre

O Pauta reúne os eventos de uma instituição em um só lugar. Participantes encontram os eventos do semestre e a programação de cada um. Organizadores publicam eventos e as atividades de cada dia.

O projeto tem uma **API REST em Flask** com PostgreSQL e uma **interface em React**.

## Funcionalidades

### v1.0

- Cadastro e login com três perfis: participante, organizador e administrador (JWT)
- API de eventos: criar, editar e cancelar (organizador dono do evento ou administrador)
- API de atividades de cada evento, com validação para ficarem dentro do período do evento
- Lista de eventos com abas (Próximos, Encerrados, Todos) e busca por título, local ou categoria
- Calendário do semestre com todos os eventos numa linha do tempo
- Página do evento com a programação por dia e o botão **Salvar na agenda** (arquivo `.ics`)
- Layout adaptado para celular

### v2.0

**Organizador**
- Painel "Meus eventos": criar, editar e cancelar eventos e atividades pelo site
- Lista de inscritos por evento e registro de presença por atividade
- Dashboard com indicadores, inscrições por mês, inscrições por curso e desempenho de cada evento

**Participante**
- Inscrição em eventos com controle de vagas, bloqueio de duplicidade e histórico
- "Minhas inscrições" com abas (próximas, encerradas, canceladas), frequência e certificado
- Filtros de eventos por busca, categoria, período, vagas disponíveis e curso
- Escolha do próprio curso em "Minha conta" e o atalho "Do meu curso"

**Certificados**
- Emissão em PDF para quem atingiu a frequência mínima
- Código de validação público em `/validar`
- PDF guardado no banco com hash SHA-256: a página de validação confere se o arquivo enviado é idêntico ao emitido

**Administrador**
- Painel `/admin`: busca de usuários, mudança de perfil e encerramento de sessões
- Cadastro de cursos (não deixa excluir curso em uso)

**Segurança**
- Verificação em duas etapas (TOTP) com códigos de recuperação
- Recuperação de senha por e-mail com link de uso único
- Limite de tentativas de login, cabeçalhos de segurança e limite de tamanho das requisições

### Próximas versões

- v2.1: sair de todos os aparelhos, alertas por e-mail, bloqueio por conta, registro de auditoria, token em cookie HttpOnly
- Publicação com Docker e HTTPS

## Tecnologias

| Parte | Tecnologias |
|---|---|
| Backend | Python, Flask, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-Limiter, Marshmallow, Flask-CORS, PyOTP, fpdf2 |
| Banco de dados | PostgreSQL (driver psycopg 3) |
| Frontend | React 19, Vite, React Router, Axios, qrcode.react |

## Estrutura

```
├── Backend/
│   ├── app/
│   │   ├── models/      → tabelas do banco (Usuario, Curso, Evento, Atividade, Inscricao, Presenca, Certificado, ...)
│   │   ├── schemas/     → validação e formato do JSON (Marshmallow)
│   │   ├── services/    → regras de negócio
│   │   ├── routes/      → rotas da API
│   │   ├── auth.py      → controle de acesso por perfil
│   │   └── commands.py  → comandos do terminal (flask criar-admin,  flask criar-curso)
│   ├── migrations/      → histórico do banco (Alembic)
│   └── run.py
└── Frontend/
    └── src/
        ├── pages/       → telas (Eventos, EventoDetalhe, Painel, Dashboard, Inscritos, MinhasInscricoes, MinhaConta, Admin, Validar, ...)
        ├── components/  → partes reutilizáveis (Topo, FaixaSemestre, RotaProtegida, ...)
        ├── contexts/    → login guardado (AuthContext)
        ├── services/    → conexão com a API (axios)
        └── utils/       → funções de datas
```

## Telas (v2)

| Endereço | Tela | Acesso |
|---|---|---|
| `/inscricoes` | Minhas inscrições | logado |
| `/conta` | Minha conta (2FA e curso) | logado |
| `/validar/<codigo>` | Validação de certificado | público |
| `/painel` | Meus eventos (o administrador vê todos) | organizador |
| `/painel/novo` | Criar evento | organizador |
| `/painel/eventos/<id>/editar` | Editar evento | organizador |
| `/painel/eventos/<id>/inscritos` | Inscritos e presença | organizador |
| `/painel/eventos/<id>/atividades/nova` | Adicionar atividade | organizador |
| `/painel/dashboard` | Dashboard | organizador |
| `/admin` | Usuários e cursos | administrador |

Cancelar o evento e excluir atividades são feitos pela página do evento. Os dois pedem confirmação.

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
py -m venv .venv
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

### 4. Criar o primeiro administrador

Crie uma conta pelo site e depois promova essa conta a administrador:

```bash
cd Backend
flask criar-admin seu@email.com
```

Depois de mudar o perfil, saia e entre de novo no site: o perfil fica guardado no token de login.


### 5. Cadastrar os cursos

Pelo site, em `/admin` → aba **Cursos**, ou pelo terminal:

```bash
flask criar-curso "Ciência da Computação" CC
```

### Problemas comuns

- **`ModuleNotFoundError: No module named 'flask'`**: a venv não está ativada no terminal. Rode `source .venv/Scripts/activate` na pasta `Backend`.
- **`DLL load failed ... Uma política de Controle de Aplicativo bloqueou este arquivo`** (Windows 11): o Controle Inteligente de Aplicativos bloqueou um arquivo compilado do SQLAlchemy. Reinstale-o sem as partes compiladas:
  ```bash
  DISABLE_SQLALCHEMY_CEXT=1 pip install --force-reinstall --no-deps --no-binary sqlalchemy SQLAlchemy==2.1.4
  ```

## Variáveis de ambiente

Ficam no arquivo `Backend/.env` (use o `.env.example` como modelo):

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | conexão do PostgreSQL, ex.: `postgresql+psycopg://eventos_user:senha@localhost:5432/eventos_db` |
| `JWT_SECRET_KEY` | chave secreta dos tokens de login (gere com `py -c "import secrets; print(secrets.token_hex(32))"`) |
| `FLASK_APP` | `run.py` |
| `FLASK_DEBUG` | `1` em desenvolvimento, `0` em produção |
| `FRONTEND_URL` | endereço do site, usado nos links dos e-mails e no CORS |
| `MAIL_SERVER`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | envio de e-mail; com `MAIL_SERVER` vazio, os e-mails aparecem no terminal |
| `INSTITUICAO_NOME` | nome que aparece nos certificados |

## API

Todas as rotas começam com `/api`. As rotas protegidas pedem o cabeçalho `Authorization: Bearer <token>`.

### Usuários

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/usuarios/` | público | cria uma conta (participante) |
| POST | `/usuarios/login` | público | devolve `token`, ou pede o código do 2FA |
| POST | `/usuarios/login/2fa` | público | conclui o login com o código do 2FA |
| POST | `/usuarios/esqueci-senha` | público | envia o link de redefinição |
| POST | `/usuarios/redefinir-senha` | público | troca a senha com o link |
| GET | `/usuarios/me` | logado | dados do usuário do token |
| PATCH | `/usuarios/me/curso` | logado | escolhe o próprio curso |
| POST | `/usuarios/2fa/iniciar`, `/2fa/confirmar`, `/2fa/desativar` | logado | gerencia o 2FA |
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

Os erros têm sempre o mesmo formato:

```json
{ "erro": "Dados inválidos", "detalhes": { "campo": ["mensagem"] } }
```

## Testes automatizados

Os testes do backend usam `pytest` e um banco SQLite em memória (não mexem no PostgreSQL de desenvolvimento).

```bash
cd Backend
python -m pytest -q
```

## Autores

Rikelme Martins — [GitHub](https://github.com/RikelmeMartins)
Lucas Moreira - [GitHub](https://github.com/lucasm3)