# Video Summarization API

API FastAPI para sumarização automática de vídeos do YouTube com cache Redis.

## 🚀 Características

- **API REST** com FastAPI
- **Cache Redis** com TTL de 5 dias
- **Processamento em background** de vídeos
- **Docker** para fácil deployment
- **Pipeline completo**: Download → Transcrição → Tradução → Sumarização

## 📋 Pré-requisitos

- Docker e Docker Compose
- (Opcional) Python 3.11+ para desenvolvimento local

## 🐳 Instalação e Uso com Docker

### 1. Clone o repositório

```bash
git clone <repository-url>
cd summarize-text
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

### 3. Inicie os containers

```bash
docker-compose up --build
```

A API estará disponível em: `http://localhost:8000`

Documentação interativa: `http://localhost:8000/docs`

## 📡 Endpoints da API

### POST `/api/v1/videos/summarize`
Inicia o processamento de um vídeo do YouTube.

**Request:**
```json
{
  "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
}
```

**Response:**
```json
{
  "id": "dQw4w9WgXcQ",
  "title": "Video Title",
  "duration": 212.5,
  "summary": "",
  "status": "processing",
  "created_at": "2026-01-21T10:00:00",
  "error_message": null
}
```

### GET `/api/v1/videos`
Lista todos os vídeos em cache.

**Response:**
```json
{
  "videos": [...],
  "count": 5
}
```

### GET `/api/v1/videos/{video_id}`
Busca um vídeo específico por ID.

**Response:**
```json
{
  "id": "dQw4w9WgXcQ",
  "title": "Video Title",
  "duration": 212.5,
  "summary": "Resumo completo do vídeo...",
  "status": "completed",
  "created_at": "2026-01-21T10:00:00",
  "error_message": null
}
```

### DELETE `/api/v1/videos/{video_id}`
Deleta um vídeo específico do cache.

**Response:**
```json
{
  "deleted": true,
  "message": "Video dQw4w9WgXcQ deleted successfully"
}
```

### DELETE `/api/v1/videos`
Deleta todos os vídeos do cache.

**Response:**
```json
{
  "deleted_count": 5,
  "message": "Successfully deleted 5 video(s)"
}
```

### GET `/api/v1/health`
Verifica o status da API e do Redis.

**Response:**
```json
{
  "status": "healthy",
  "redis": "healthy"
}
```

## 🏗️ Arquitetura

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│       FastAPI Application       │
│  ┌──────────────────────────┐  │
│  │   POST /videos/summarize │  │
│  │   GET  /videos           │  │
│  │   GET  /videos/{id}      │  │
│  │   DELETE /videos/{id}    │  │
│  │   DELETE /videos         │  │
│  └──────────────────────────┘  │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│      Background Processing      │
│  ┌──────────────────────────┐  │
│  │  1. Download (yt-dlp)    │  │
│  │  2. Transcribe (Whisper) │  │
│  │  3. Translate (PT→EN)    │  │
│  │  4. Summarize (LLaMA)    │  │
│  │  5. Translate (EN→PT)    │  │
│  └──────────────────────────┘  │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│      Redis Cache (7 days)       │
│  ┌──────────────────────────┐  │
│  │  video:{id} → Hash       │  │
│  │  video:ids → Set         │  │
│  └──────────────────────────┘  │
└─────────────────────────────────┘
```

## 🛠️ Desenvolvimento Local

### Instalar dependências

```bash
pip install -r requirements.txt
```

### Iniciar Redis localmente

```bash
docker run -d -p 6379:6379 redis:7-alpine
```

### Configurar variáveis de ambiente

```bash
export REDIS_HOST=localhost
export REDIS_PORT=6379
```

### Executar a aplicação

```bash
uvicorn api.app:app --reload
```

## 📁 Estrutura do Projeto

```
summarize-text/
├── api/                    # Camada de API
│   ├── app.py             # Aplicação FastAPI
│   └── routes.py          # Rotas da API
├── app/                    # Lógica de processamento
│   ├── main.py            # Função principal de processamento
│   ├── transcribe_parallel.py
│   ├── translate.py
│   └── summarize.py
├── domain/                 # Entidades e schemas
│   ├── entities.py        # Entidade Video
│   └── schemas.py         # Schemas Pydantic
├── infrastructure/         # Infraestrutura
│   ├── config.py          # Configurações
│   └── redis_client.py    # Cliente Redis
├── service/                # Serviços
│   └── video_service.py   # Lógica de negócio
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

## ⚙️ Configuração

As configurações podem ser ajustadas via variáveis de ambiente:

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `REDIS_HOST` | `redis` | Host do Redis |
| `REDIS_PORT` | `6379` | Porta do Redis |
| `REDIS_DB` | `0` | Database do Redis |
| `CACHE_TTL_DAYS` | `7` | Tempo de vida do cache em dias |

## 🔄 Fluxo de Processamento

1. Cliente envia POST com URL do YouTube
2. API extrai o ID do vídeo e verifica se já existe no cache
3. Se não existir, cria entrada com status "processing"
4. Inicia processamento em background
5. Cliente pode fazer polling no GET endpoint para verificar status
6. Quando completo, status muda para "completed" e summary é preenchido

## 📝 Notas

- O processamento pode levar vários minutos dependendo do tamanho do vídeo
- Vídeos são automaticamente removidos do cache após 7 dias
- O cache persiste mesmo após reiniciar os containers Docker

## 🤝 Contribuições

Sugestões e melhorias são bem-vindas!

## 📄 Licença

Projeto desenvolvido para fins educacionais e de pesquisa.
