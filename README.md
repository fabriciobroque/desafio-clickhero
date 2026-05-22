# Desafio ClickHero — Mini-API de Takedown

API em Node.js + TypeScript para processar webhooks de violação de anúncios: valida o payload, enfileira jobs de takedown em fila BullMQ (Redis), processa cada job em um worker separado e expõe consulta de status por `jobId`.

---

## Sobre o desafio

Este projeto atende a um desafio técnico **Full Stack Pleno** com foco em backend. O fluxo simula o recebimento de um webhook quando um anúncio viola regras de moderação; a API enfileira um job de takedown e um worker executa uma chamada HTTP externa (mock via JSONPlaceholder), com **retry automático**, **idempotência** por anúncio/inquilino e **consulta de status** sem banco de dados relacional.

**Escopo implementado:**

- API HTTP (Fastify)
- Fila BullMQ + Redis
- Worker em processo separado
- Validação com Zod
- Testes automatizados (Vitest)
- Docker Compose apenas para Redis

**Fora do escopo (por requisito do desafio):** autenticação, frontend e persistência em banco de dados.

---

## Stack utilizada

| Tecnologia | Uso |
|------------|-----|
| **Node.js 20+** | Runtime |
| **TypeScript** | Tipagem strict, ESM |
| **Fastify** | Servidor HTTP (performance, plugins, `inject` para testes) |
| **Zod** | Validação de env, body e parâmetros |
| **BullMQ** | Fila de jobs e retry |
| **Redis** | Backend da fila (via ioredis) |
| **Vitest** | Testes unitários e de integração |
| **ESLint + Prettier** | Qualidade e formatação |
| **Docker Compose** | Redis local |

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) **20 ou superior**
- [npm](https://www.npmjs.com/) (incluso com o Node)
- [Docker](https://www.docker.com/) e Docker Compose (para Redis)

---

## Configuração do ambiente

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e ajuste se necessário:

```bash
cp .env.example .env
```

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `NODE_ENV` | `development` | `development`, `production` ou `test` |
| `PORT` | `3000` | Porta da API HTTP |
| `HOST` | `0.0.0.0` | Host de bind da API |
| `REDIS_HOST` | `127.0.0.1` | Host do Redis |
| `REDIS_PORT` | `6379` | Porta do Redis |
| `TAKEDOWN_HTTP_TIMEOUT_MS` | `10000` | Timeout (ms) da chamada HTTP externa no worker |

Valores inválidos fazem o processo encerrar na inicialização com mensagem de erro (validação Zod em `src/shared/config/env.ts`).

### 3. Subir Redis com Docker Compose

```bash
docker compose up -d
```

Verificar se o container está saudável:

```bash
docker compose ps
```

Para parar:

```bash
docker compose down
```

---

## Como executar

Recomenda-se **dois terminais**: um para a API e outro para o worker.

### API (desenvolvimento)

```bash
npm run dev:api
```

A API ficará disponível em `http://localhost:3000` (porta configurável via `PORT`).

### Worker (desenvolvimento)

```bash
npm run dev:worker
```

O worker consome a fila `takedown` e processa os jobs enfileirados pela API.

### Produção (build + start)

```bash
npm run build
npm run start:api    # terminal 1
npm run start:worker # terminal 2
```

### Scripts úteis

| Script | Descrição |
|--------|-----------|
| `npm run dev:api` | API com hot reload (`tsx watch`) |
| `npm run dev:worker` | Worker com hot reload |
| `npm run build` | Compila para `dist/` |
| `npm run start:api` | API compilada |
| `npm run start:worker` | Worker compilado |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | ESLint |
| `npm run format` | Prettier (write) |
| `npm test` | Testes (Vitest) |
| `npm run test:watch` | Testes em modo watch |

---

## Testes

```bash
npm test
```

A suíte usa **Vitest** e **`app.inject()`** do Fastify (sem Supertest). Testes de integração mockam fila e consulta de jobs para **não depender de Redis** na CI/local.

| Camada | Arquivo principal | Cobertura |
|--------|-------------------|-----------|
| Integração | `tests/integration/api.integration.test.ts` | Endpoints HTTP |
| Unitário | `tests/unit/takedown-idempotency.test.ts` | Idempotência (Queue mockada) |
| Unitário | `tests/unit/job-query.service.test.ts` | Consulta de jobs |
| Unitário | `tests/unit/map-http-error.test.ts` | Erros globais |
| Unitário | `tests/unit/takedown-*.test.ts` | Fila, worker e HTTP externo |

---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/health` | Health check da API |
| `POST` | `/webhook/violation` | Recebe violação e enfileira takedown |
| `GET` | `/jobs/:id` | Consulta status de um job |

### Formato padrão de erro

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Invalid request body",
  "details": [
    { "path": "adId", "message": "adId is required" }
  ]
}
```

| Código `error` | HTTP | Situação |
|----------------|------|----------|
| `VALIDATION_ERROR` | 400 | Payload ou parâmetro inválido (Zod) |
| `BAD_REQUEST` | 400 | JSON malformado |
| `NOT_FOUND` | 404 | Job ou rota inexistente |
| `SERVICE_UNAVAILABLE` | 503 | Falha ao enfileirar (Redis/fila) |
| `INTERNAL_ERROR` | 500 | Erro inesperado (sem stack na resposta) |

---

## Exemplos de request e response

### `GET /health`

**Request**

```bash
curl http://localhost:3000/health
```

**Response `200 OK`**

```json
{
  "status": "ok",
  "uptime": 42,
  "timestamp": "2026-05-22T12:00:00.000Z"
}
```

---

### `POST /webhook/violation`

**Request**

```bash
curl -X POST http://localhost:3000/webhook/violation \
  -H "Content-Type: application/json" \
  -d '{
    "adId": "ad-123",
    "tenantId": "tenant-456",
    "violationType": "BRAND_VIOLATION",
    "severity": "HIGH",
    "detectedAt": "2026-05-22T10:00:00.000Z"
  }'
```

**Campos**

| Campo | Tipo | Obrigatório | Valores |
|-------|------|-------------|---------|
| `adId` | string | sim | não vazio |
| `tenantId` | string | sim | não vazio |
| `violationType` | enum | sim | `PROHIBITED_TERM`, `BRAND_VIOLATION`, `COMPLIANCE_FAIL` |
| `severity` | enum | sim | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| `detectedAt` | string | sim | ISO 8601 (ex.: `2026-05-22T10:00:00.000Z`) |

**Response `202 Accepted` — job novo**

```json
{
  "jobId": "takedown:tenant-456:ad-123",
  "status": "queued",
  "deduplicated": false
}
```

**Response `202 Accepted` — job já em andamento (idempotência)**

```json
{
  "jobId": "takedown:tenant-456:ad-123",
  "status": "existing",
  "deduplicated": true
}
```

**Response `400` — validação**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Invalid request body",
  "details": [
    { "path": "violationType", "message": "Invalid enum value..." }
  ]
}
```

---

### `GET /jobs/:id`

**Request**

```bash
curl http://localhost:3000/jobs/takedown:tenant-456:ad-123
```

**Response `200 OK`**

```json
{
  "jobId": "takedown:tenant-456:ad-123",
  "status": "completed",
  "attempts": 1,
  "result": {
    "externalStatus": 200,
    "processedAt": "2026-05-22T12:00:00.000Z"
  },
  "error": null
}
```

**Status possíveis:** `waiting`, `active`, `completed`, `failed`, `delayed`, `paused`, `unknown`.

**Response `404` — job inexistente**

```json
{
  "error": "NOT_FOUND",
  "message": "Job not found"
}
```

---

## Idempotência

**Regra:** o mesmo par `adId` + `tenantId` **não pode gerar dois jobs simultâneos** na fila.

**Estratégia (sem banco de dados):**

1. **Chave determinística** usada como `jobId` no BullMQ:
   ```
   takedown:{tenantId}:{adId}
   ```
2. **Antes de enfileirar**, a API consulta `queue.getJob(jobId)`.
3. Se o job existir em estado **em voo** (`waiting`, `active`, `delayed`, `paused`, `prioritized`, `waiting-children`), retorna o job existente com `deduplicated: true` e `status: "existing"`.
4. Se o job estiver **terminal** (`completed` / `failed`), o registro antigo é removido e um **novo** job pode ser criado — a regra bloqueia apenas concorrência, não violações futuras do mesmo anúncio.
5. Em **condição de corrida** (dois POST simultâneos), o BullMQ pode rejeitar o segundo `add`; o serviço reconcilia consultando o job já criado.

Implementação: `src/shared/services/takedown-queue.service.ts` e `src/shared/utils/takedown-job-id.ts`.

---

## Retry com backoff exponencial

Configuração padrão da fila (`src/shared/infra/queue.ts`):

| Opção | Valor |
|-------|--------|
| `attempts` | **3** tentativas |
| `backoff.type` | `exponential` |
| `backoff.delay` | **2000 ms** (base) |
| `removeOnComplete` | últimos **1000** jobs |
| `removeOnFail` | últimos **5000** jobs |

**Comportamento do worker**

Para cada job, o worker executa:

```
GET https://jsonplaceholder.typicode.com/posts/1
```

- **Sucesso:** qualquer HTTP **2xx** → job `completed` com `result: { externalStatus, processedAt }`.
- **Falha:** HTTP 4xx/5xx, timeout ou erro de rede → lança exceção → BullMQ reexecuta com atraso crescente.

**Atrasos aproximados entre tentativas** (backoff exponencial, base 2s):

| Tentativa | Atraso antes da próxima |
|-----------|-------------------------|
| 1 → 2 | ~2 s |
| 2 → 3 | ~4 s |
| Após 3ª falha | job `failed` (`failedReason` disponível em `GET /jobs/:id`) |

---

## Estrutura de pastas

```text
desafio-clickhero/
├── docker-compose.yml       # Redis
├── .env.example
├── package.json
├── tsconfig.json
├── vitest.config.ts
│
├── src/
│   ├── api/                 # Servidor HTTP
│   │   ├── server.ts        # Entrypoint
│   │   ├── app.ts           # Montagem + DI
│   │   ├── dependencies.ts
│   │   ├── errors/          # map-http-error
│   │   ├── handlers/        # Lógica por rota
│   │   ├── plugins/         # Error handler global
│   │   └── routes/          # Registro de rotas
│   │
│   ├── worker/
│   │   └── worker.ts        # Entrypoint do worker
│   │
│   └── shared/              # Código API + worker
│       ├── config/          # Env (Zod)
│       ├── schemas/         # Schemas Zod
│       ├── errors/          # AppError, erros externos
│       ├── infra/           # Redis, Queue, Worker
│       ├── services/        # Fila, consulta, processor, HTTP
│       ├── types/           # Tipos e contratos
│       └── utils/           # Helpers (jobId, estados, parse)
│
└── tests/
    ├── helpers/             # Fixtures e factory do app de teste
    ├── integration/         # Testes HTTP (inject + mocks)
    └── unit/                # Serviços e regras isoladas
```

---

## Observações técnicas e decisões de arquitetura

### Fastify em vez de Express

Melhor suporte a TypeScript, performance em JSON, plugins encapsulados e `app.inject()` nativo para testes de integração sem subir servidor TCP.

### API e worker separados

Dois processos independentes (`dev:api` / `dev:worker`) espelham produção: a API responde rápido ao webhook; o processamento pesado (HTTP externo + retry) fica isolado e escalável horizontalmente no worker.

### Camadas e injeção de dependências

- **Rotas** apenas registram handlers.
- **Handlers** validam entrada e orquestram serviços.
- **Services** encapsulam BullMQ e regras de negócio (enqueue, idempotência, consulta).
- **Infra** concentra Redis, Queue e Worker.
- `buildApp({ dependencies })` permite mocks nos testes sem acoplar rotas ao BullMQ.

### Sem banco de dados

Estado dos jobs vive no Redis via BullMQ (`getJob`, `getState`, `returnvalue`, `failedReason`). Adequado ao escopo do desafio; em produção real poderia haver auditoria ou DLQ persistida.

### Tratamento global de erros

Handler central (`setupErrorHandling`) garante JSON consistente: `ZodError` → 400, erros de cliente Fastify (JSON inválido) → 400, `AppError` → status mapeado, erros não tratados → 500 **sem vazar stack** na resposta (stack apenas nos logs internos).

### Tipagem

Tipos derivados de Zod (`z.infer`), payloads e resultados de job tipados (`TakedownJobPayload`, `TakedownJobResult`), sem `any` desnecessário.

---

## Possíveis melhorias futuras

- **Autenticação** no webhook (HMAC, API key ou mTLS).
- **Dead Letter Queue (DLQ)** para jobs que esgotaram tentativas.
- **Métricas e observabilidade** (Prometheus, OpenTelemetry, correlação por `jobId`).
- **Rate limiting** e proteção contra burst no webhook.
- **Persistência opcional** (PostgreSQL) para histórico e relatórios.
- **Testes e2e** com Redis real (Testcontainers) em pipeline CI.
- **OpenAPI / Swagger** documentando contratos HTTP.
- **Helm/Kubernetes** ou filas gerenciadas (ElastiCache, Redis Cloud) para deploy.
- **Idempotency-Key** HTTP header além do `jobId` determinístico.
- **Graceful shutdown** aprimorado com drain da fila no worker.

---

## Licença

Projeto de desafio técnico — uso educacional e avaliação de código.
