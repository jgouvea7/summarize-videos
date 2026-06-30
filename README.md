# GRIMOIRE*

Plataforma de aprendizado com IA e gamificação RPG. Transforme vídeos do YouTube em resumos, flashcards e quizzes — enquanto sobe de nível.

## Características

- **IA Pipeline**: Download → Transcrição (Whisper) → Sumarização (LLaMA) → Geração de flashcards e quizzes
- **Gamificação RPG**: Sistema de XP e level, streaks diárias, metas semanais
- **Flashcards Inteligentes**: Gerados automaticamente para revisão espaçada
- **Quiz Interativo**: Perguntas verdadeiro/falso personalizadas por vídeo
- **Autenticação**: JWT com sessões Redis e rate limiting
- **Processamento Assíncrono**: RabbitMQ para filas de processamento
- **Frontend Retrô**: Next.js com temática pixel art RPG
- **Monitoramento**: Prometheus + Grafana para métricas HTTP
- **Lixeira com TTL**: Itens deletados com recuperação temporária
- **Exportação de Dados**: PDF, compartilhamento por email, privacidade

## Pré-requisitos

- Docker e Docker Compose
- (Opcional) Node.js 20+ para desenvolvimento do frontend
- (Opcional) Python 3.11+ para desenvolvimento do backend
- GPU NVIDIA com CUDA (recomendado para ia-service, opcional com CPU)

## Instalação e Uso com Docker

### 1. Clone o repositório

```bash
git clone https://github.com/jgouvea7/grimoire
cd grimoire
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

### 3. Inicie os containers

```bash
docker-compose up --build
```

### Serviços disponíveis

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **API** | http://localhost:8000 | Backend FastAPI |
| **API Docs** | http://localhost:8000/docs | Swagger UI |
| **Frontend** | http://localhost:3001 | Next.js (descomente no compose) |
| **Grafana** | http://localhost:3000 | Dashboards de métricas |
| **Prometheus** | http://localhost:9090 | Coleta de métricas |
| **RabbitMQ UI** | http://localhost:15672 | Gerenciamento de filas |
| **IA Service** | http://localhost:8001 | Microserviço de IA |

## Gamificação (XP e Level)

### Como ganhar XP

| Ação | XP | Descrição |
|------|----|-----------|
| Processar vídeo | `max(10, duração_minutos × 10)` | A cada vídeo resumido |
| Ver flashcard | 5 XP | Por flashcard visualizado (uma vez) |
| Responder quiz (correta) | 10 XP | Por questão nova acertada |
| Completar quiz inteiro | 50 XP (bônus) | Uma vez por vídeo |

### Sistema de Level

```
level = max(1, xp // 100 + 1)
xp_para_proximo = level × 100
```

- Cada nível requer **100 XP**
- O progresso é exibido na barra de EXP no menu lateral e no HUD

### Streak (Sequência Diária)

- Calculada com base nos últimos 7 dias de atividade
- Exibida com ícone de fogo no HUD
- Incentiva uso consistente da plataforma

## Endpoints da API

### Autenticação

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/v1/auth/register` | Criar conta |
| POST | `/api/v1/auth/login` | Login (retorna JWT) |
| POST | `/api/v1/auth/logout` | Logout (invalida token) |
| GET | `/api/v1/auth/me` | Perfil do usuário (XP, level, preferências) |

### Vídeos

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/v1/videos/summarize` | Iniciar sumarização |
| GET | `/api/v1/videos` | Listar vídeos processados |
| GET | `/api/v1/videos/{id}` | Detalhes de um vídeo |
| DELETE | `/api/v1/videos/{id}` | Mover para lixeira |
| DELETE | `/api/v1/videos` | Limpar cache |

### Estudo (Flashcards e Quizzes)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/v1/studies` | Listar materiais de estudo |
| POST | `/api/v1/videos/{id}/flashcards/{id}/viewed` | Marcar flashcard como visto (+5 XP) |
| POST | `/api/v1/videos/{id}/quiz/attempt/{id}/submit` | Enviar respostas do quiz (+10 XP) |

### Estatísticas

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/v1/users/stats` | Estatísticas do usuário (XP, level, streaks, atividade semanal) |

### Lixeira

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/v1/videos/trash` | Listar itens na lixeira |
| POST | `/api/v1/videos/{id}/restore` | Restaurar item |
| DELETE | `/api/v1/videos/{id}/permanent` | Excluir permanentemente |

### Monitoramento

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/metrics` | Métricas Prometheus (backend e ia-service) |

### Saúde

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/v1/health` | Status da API, Redis e banco |

## Arquitetura

```
┌─────────────┐     ┌──────────────┐
│   Client    │────▶│  Frontend    │
└─────────────┘     │  Next.js     │
                    │  :3001       │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐     ┌─────────────────┐
                    │   Backend    │◀───▶│   PostgreSQL    │
                    │   FastAPI    │     └─────────────────┘
                    │   :8000      │     ┌─────────────────┐
                    └───┬───┬──────┘◀───▶│  Redis (cache/  │
                        │   │           │  sessions/trash) │
                        │   │           └─────────────────┘
                        │   │
              ┌─────────┘   └──────────┐
              ▼                        ▼
     ┌────────────────┐     ┌──────────────────┐
     │  RabbitMQ      │     │  Prometheus       │
     │  (filas)       │     │  :9090            │
     └────────┬───────┘     └────────┬─────────┘
              │                      │
              ▼                      ▼
     ┌────────────────┐     ┌──────────────────┐
     │  IA Service    │     │  Grafana          │
     │  Whisper/LLaMA │     │  :3000            │
     │  :8001         │     └──────────────────┘
     └────────────────┘
```

**Pipeline de processamento:**
1. Cliente envia URL do YouTube
2. API publica mensagem no RabbitMQ
3. IA Service consome e processa (download → transcrição → sumarização)
4. IA Service gera flashcards e quizzes automaticamente
5. Resultados salvos no PostgreSQL e cache Redis
6. Usuário ganha XP e sobe de nível

## Monitoramento (Prometheus + Grafana)

### Métricas Coletadas

Métricas HTTP padrão para backend e ia-service:

| Métrica | Tipo | Descrição |
|---------|------|-----------|
| `http_requests_total` | Counter | Total de requisições por método, status e handler |
| `http_request_duration_seconds` | Histogram | Latência das requisições |
| `http_request_size_bytes` | Summary | Tamanho das requisições |
| `http_response_size_bytes` | Summary | Tamanho das respostas |

### Configuração

- **Prometheus** coleta métricas a cada 15s de `api:8000` e `ia-service:8001`
- **Grafana** disponível em http://localhost:3000 (configure datasource Prometheus manualmente)
- Métricas expostas em `GET /metrics` em cada serviço

## Estrutura do Projeto

```
grimoire/
├── backend/                  # API FastAPI
│   ├── app/main.py          # App FastAPI com instrumentação Prometheus
│   ├── core/                # Config, database, Redis, RabbitMQ
│   ├── domain/              # Modelos SQLAlchemy e schemas Pydantic
│   │   ├── auth/            # User model (xp, level), schemas
│   │   └── summary/         # Video, Flashcard, Quiz models e schemas
│   ├── modules/             # Rotas organizadas por módulo
│   │   ├── auth/            # Registro, login, sessões
│   │   ├── summary/         # Vídeos, flashcards, quizzes, progresso
│   │   ├── study/           # Listagem de materiais de estudo
│   │   ├── privacy/         # Exportação de dados, deleção de conta
│   │   └── trash/           # Lixeira com TTL
│   └── services/            # Auth, video, trash, share services
├── frontend/                # Next.js (App Router)
│   └── src/
│       ├── app/             # Páginas (HUD, resumo, estudo, etc.)
│       ├── features/        # Contextos e hooks de funcionalidades
│       ├── shared/          # Componentes compartilhados
│       │   ├── components/layout/  # Shell, Sidebar (com XP bar)
│       │   ├── components/ui/      # Botões, cards, modais
│       │   └── components/landing/ # Landing page
│       └── config/api.ts    # Interfaces e cliente Axios
├── ia-service/              # Microserviço de IA
│   ├── app/main.py          # FastAPI com instrumentação Prometheus
│   ├── services/            # YouTube, Whisper, LLM
│   ├── dto/                 # Data transfer objects
│   └── utils/               # Utilitários
├── docker-compose.yml       # Todos os serviços
└── prometheus.yml           # Configuração do Prometheus
```

## Configuração

Variáveis de ambiente disponíveis:

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `REDIS_HOST` | `redis` | Host do Redis |
| `REDIS_PORT` | `6379` | Porta do Redis |
| `POSTGRES_HOST` | `db` | Host do PostgreSQL |
| `POSTGRES_USER` | `postgres` | Usuário do banco |
| `POSTGRES_PASSWORD` | `postgres` | Senha do banco |
| `POSTGRES_DB` | `grimoire` | Nome do banco |
| `RABBITMQ_HOST` | `rabbitmq` | Host do RabbitMQ |
| `SECRET_KEY` | — | Chave secreta para JWT |
| `IA_SERVICE_URL` | `http://ia-service:8001` | URL do serviço de IA |
| `MODEL_NAME` | `mistralai/Mistral-7B-Instruct-v0.3` | Modelo LLM |
| `WHISPER_MODEL` | `small` | Modelo Whisper |
| `DEVICE` | `cuda` | Dispositivo (cuda/cpu) |
| `INTERNAL_SERVICE_TOKEN` | — | Token de autenticação entre serviços |

## Desenvolvimento Local

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate    # Windows
# source .venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Serviços de infraestrutura

```bash
docker run -d -p 6379:6379 redis:7-alpine
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:15-alpine
docker run -d -p 5672:5672 -p 15672:15672 rabbitmq:3-management-alpine
```

## Notas

- O processamento de vídeos pode levar vários minutos dependendo do tamanho
- É necessário ter uma GPU NVIDIA para performance ideal no ia-service
- O cache Redis expira itens após período configurável
- A lixeira retém itens deletados por tempo limitado com TTL no Redis
- Consulte `http://localhost:8000/docs` para documentação interativa completa da API
