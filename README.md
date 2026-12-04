# FiscalAI

**Sistema acadêmico de geração assistida de rascunhos fiscais fictícios em lote**, desenvolvido como produto da pós-graduação da UTFPR.

> **Aviso:** este projeto é demonstrativo. Não realiza emissão, assinatura ou transmissão fiscal, não fornece orientação tributária e não substitui validação profissional. Use somente dados fictícios. Toda proposta exige aprovação humana antes de ser finalizada como demonstração.

## Objetivo

Investigar como LLMs, engenharia de prompts, arquitetura multiagente, RAG, embeddings, Tool Calling, Structured Output, guardrails, memória contextual e avaliação de modelos podem apoiar a preparação de registros demonstrativos em lote com rastreabilidade e revisão humana.

## Stack definida

- **Front-end:** React, Vite, TypeScript e SCSS.
- **Back-end:** Node.js, Express e TypeScript.
- **IA:** LangChain.js, LangGraph.js e adaptador OpenAI ou Ollama.
- **Dados:** PostgreSQL e pgvector.
- **Assíncrono:** Redis e BullMQ.
- **Validação:** Zod.
- **Infraestrutura:** Docker Compose.
- **Testes:** Vitest e Supertest.

A fundação técnica e a infraestrutura local estão configuradas. As páginas de produto permanecem vazias e informativas: processamento de lotes, notas, agentes de IA, RAG e demais funcionalidades de negócio ainda não foram implementadas.

## Estrutura do repositório

```text
.agents/skills/     Skills de desenvolvimento para orientar trabalho técnico
fiscal-ai-front/    Aplicação web e páginas administrativas vazias
fiscal-ai-back/     API, repositories pg, migrations e seed sintético
docker-compose.yml  PostgreSQL/pgvector e Redis para desenvolvimento local
infrastructure/     Configurações/Dockerfiles adicionais (etapas futuras)
knowledge-base/     Corpus sintético/aprovado e benchmarks (estrutura futura)
datasets/           Dados de demonstração (usar exclusivamente dados fictícios)
docs/               Arquitetura, requisitos, banco, IA e roadmap
```

As Skills de `.agents/skills/` orientam pessoas e agentes de codificação. Não são os agentes de runtime do produto, documentados em `docs/AGENTS_ARCHITECTURE.md`.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Conceitos de IA e avaliação](docs/AI_CONCEPTS.md)
- [Roadmap](docs/ROADMAP.md)
- [Modelo de dados](docs/DATABASE.md)
- [Diagrama entidade-relacionamento](docs/ER_DIAGRAM.md)
- [Arquitetura e contratos dos agentes](docs/AGENTS_ARCHITECTURE.md)

## Princípios inegociáveis

1. TypeScript no front-end e back-end; não utilizar Python, FastAPI ou Django.
2. Dados fictícios e conteúdo claramente identificado como demonstração.
3. Não inventar informação tributária; fonte ausente ou incerta leva a alerta/abstenção.
4. Aprovação humana obrigatória antes da finalização de qualquer proposta.
5. Nenhuma integração ou caminho de emissão fiscal real.
6. Não expor credenciais, chaves de API ou dados sensíveis.
7. Saídas de IA são sugestões não confiáveis, validadas estruturalmente e por guardrails.
8. Separação modular, SOLID e complexidade proporcional à necessidade.

## Requisitos locais

- macOS/Linux com Node.js 24 ou compatível com [.tool-versions](.tool-versions) e npm.
- Docker Engine e Docker Compose; o ambiente validado nesta etapa usa Colima em macOS ARM64.
- Portas locais livres: `5175` (Vite), `3005` (API), `5435` (PostgreSQL), `6385` (Redis). `11434` está reservada para uma possível configuração futura do Ollama, que não é iniciada nesta etapa.

## Instalação e execução

Os comandos abaixo mantêm front-end e back-end nativos no macOS; somente PostgreSQL e Redis são executados em containers. Execute cada servidor em um terminal separado.

### 1. Subir as dependências locais

Na raiz do repositório, copie `.env.example` para `.env` se quiser configurar os valores de Compose. Os valores padrão são exclusivos para desenvolvimento local e não devem ser reutilizados em ambientes compartilhados.

```sh
docker compose up -d postgres redis
docker compose ps
```

### 2. Preparar e iniciar a API

```sh
cd fiscal-ai-back
cp .env.example .env
npm ci
npm run migrate
npm run dev
```

A API escuta somente em `127.0.0.1:3005`. A migration é idempotente: migrations já registradas não são reaplicadas; checksum divergente interrompe a execução.

Para carregar somente os cadastros sintéticos de desenvolvimento, execute após as migrations:

```sh
npm run seed:dev
```

O seed recusa outros ambientes, hosts fora de loopback, portas diferentes de `5435` e bancos fora da allowlist local. Reexecutá-lo atualiza os mesmos registros; não cria jobs, execuções de IA, avaliações ou documentos simulados.

### 3. Preparar e iniciar a interface

Em outro terminal:

```sh
cd fiscal-ai-front
cp .env.example .env
npm ci
npm run dev
```

Acesse `http://127.0.0.1:5175`. O Vite usa `strictPort` e encaminha `/api/*` para a API na porta `3005`.

### 4. Validar as aplicações

Execute em cada pasta (`fiscal-ai-back/` e `fiscal-ai-front/`):

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run format:check
```

Os testes de integração PostgreSQL não alteram `fiscalai`: crie uma vez um banco isolado nomeado exatamente `fiscalai_test` e execute, a partir de `fiscal-ai-back/`:

```sh
docker compose exec -T postgres createdb -U fiscalai_dev fiscalai_test
TEST_DATABASE_URL=postgresql://fiscalai_dev:fiscalai_local_only@127.0.0.1:5435/fiscalai_test npm run test:integration
```

O teste verifica o nome do banco antes de executar e trunca tabelas somente em `fiscalai_test`. O usuário pode omitir `createdb` se o banco de testes já existir. Ajuste a URL quando alterar os valores locais do Compose.

Na API, `npm start` inicia o artefato de produção gerado por `npm run build`; `npm run migrate` aplica migrations pendentes. Não há servidor de negócio no front-end além do Vite.

### 5. Encerrar somente os serviços do FiscalAI

```sh
docker compose stop postgres redis
```

Os volumes nomeados são persistentes. Não use comandos globais de remoção de containers/volumes ao trabalhar com outros projetos.

## Endpoints da API

- `GET http://127.0.0.1:3005/api/v1/health` — liveness da API.
- `GET http://127.0.0.1:3005/api/v1/ready` — disponibilidade de PostgreSQL e Redis; retorna `503` quando alguma dependência está indisponível.
- `http://127.0.0.1:3005/docs` — documentação OpenAPI/Swagger.
- Pela interface, `http://127.0.0.1:5175/api/v1/health` valida o proxy Vite até a API.

## Variáveis de ambiente

- **`.env.example` (raiz):** `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` — Compose local; defaults fictícios, limitados a loopback.
- **`fiscal-ai-back/.env.example`:** `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `REDIS_URL`, `LOG_LEVEL`, `OLLAMA_BASE_URL` — configuração validada pela API; porta padrão `3005`.
- **`fiscal-ai-front/.env.example`:** `VITE_API_BASE_URL` — base HTTP da interface; padrão `/api/v1`.

Os arquivos `.env` reais são ignorados pelo Git. Não coloque credenciais, chaves ou dados pessoais reais em exemplos ou no repositório. `OLLAMA_BASE_URL` documenta o endereço futuro; nenhum container Ollama, modelo ou chamada paga de IA foi iniciado.

Se alterar `POSTGRES_DB`, `POSTGRES_USER` ou `POSTGRES_PASSWORD` no ambiente do Compose, atualize também a `DATABASE_URL` do back-end para corresponder. Os valores exemplificados são fictícios e exclusivos da máquina local; não são credenciais para compartilhar ou reutilizar.

## Fundação e persistência entregues; validação executada

Validação realizada em 04/12/2026 no ambiente local Node.js 24.22.3/npm 11.19.1, Docker 28.5.1 e Compose 5.8.0:

- **Instalação npm:** back-end e front-end instalados; ambas as auditorias reportaram 0 vulnerabilidades.
- **Typecheck, ESLint, build e Prettier:** aprovados nas duas aplicações.
- **Vitest da Etapa 2:** back-end 4/4; front-end 1/1. **Integração PostgreSQL da Etapa 3:** 11/11.
- **Docker Compose:** `docker compose config --quiet` válido; PostgreSQL e Redis em estado `healthy`.
- **Migration/pgvector:** aplicada; reexecução ignorada; extensão `vector` versão `0.8.7` confirmada.
- **Schema de negócio:** migrations `002`–`004` aplicadas e reexecutadas sem reexecução; 23 tabelas de domínio/configuração/auditoria e objetos de integridade criados.
- **Integridade do banco:** 35 FKs e 24 triggers consultados no schema; FKs compostas e regra de aprovação humana exercitadas em testes isolados.
- **Seed:** duas execuções idempotentes; contagens mantidas em 1 usuário, 2 empresas, 3 clientes, 3 produtos, 2 agentes e 2 prompts; zero execuções e zero documentos simulados.
- **Testes de persistência:** validação de FKs compostas, rollback, filtros/paginação, precisão `NUMERIC`, aprovação humana, imutabilidade de proposta e compatibilidade de dimensões de vetores.
- **Health/readiness/Swagger:** liveness `200`, readiness `200` com PostgreSQL/Redis disponíveis e Swagger `200`.
- **Integração front-end → API:** Vite `200`, proxy `/api/v1/health` `200` e indicador visual conectado.

Os resultados são os observados nesta execução, não uma garantia de execução em outro host. Nenhuma IA externa foi chamada, nenhum modelo foi baixado e não houve implementação fiscal.

## Skills de desenvolvimento

Consulte a Skill correspondente antes de implementar mudanças: `ai-agents`, `ai-evaluation`, `docker`, `fiscal-domain`, `langchain-js`, `langgraph-js`, `node-express`, `postgresql`, `prompt-engineering`, `rag-engineering`, `react-typescript`, `redis-bullmq`, `typescript` e `software-architecture`. Skills antigas de Android, React Native e Python permanecem no repositório, mas não fazem parte da stack FiscalAI.

## Próximas etapas

1. Revisar arquitetura, requisitos e critérios com orientador/equipe.
2. Resolver decisões pendentes registradas em `docs/ROADMAP.md`.
3. Criar a fundação TypeScript e ambiente local reproduzível.
4. Implementar dados sintéticos, API e fila antes da integração com LLM.
5. Evoluir para RAG e agentes somente com benchmark e gates de segurança.
6. Entregar a revisão humana e comprovar que inexiste emissão real.

## Status

**Etapa 3 concluída: modelagem e persistência.** API CRUD, processamento em lote, workers BullMQ, agentes de runtime, RAG, avaliação executável e integração com LLM seguem pendentes. Não há resultados de avaliação de IA; metas em `docs/AI_CONCEPTS.md` não são medições. Consulte [docs/ROADMAP.md](docs/ROADMAP.md) para as próximas etapas.
