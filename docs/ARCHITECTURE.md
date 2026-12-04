# Arquitetura do FiscalAI

## 1. Objetivo e limites

FiscalAI é um produto acadêmico para preparar **rascunhos demonstrativos** de documentos fiscais em lote a partir de dados sintéticos. Não calcula obrigações fiscais oficiais, não assina, não emite e não transmite documentos para qualquer autoridade. A aprovação humana é obrigatória para confirmar a geração de um artefato demonstrativo e não habilita emissão real.

A fundação da arquitetura foi implementada na Etapa 2: aplicação React/Vite, API Express, arquivos de migration e Compose local para PostgreSQL/pgvector e Redis. BullMQ está instalado, mas filas/workers não estão ativos; os módulos de negócio, agentes e integração RAG permanecem futuros. A configuração local não representa ambiente de produção.

## 2. Decisões arquiteturais

- **Monorepositório com aplicações separadas**: front-end, API/worker, infraestrutura e documentação ficam isolados por pasta, sem compartilhamento de código runtime acoplado.
- **Back-end como monólito modular**: módulos por capacidade de negócio, com dependências direcionadas para domínio e casos de uso. Evita microserviços prematuros.
- **Worker separado da API**: BullMQ processa geração em lote fora do ciclo HTTP. PostgreSQL é a fonte de verdade de estados; Redis é infraestrutura de fila.
- **Orquestração explícita com LangGraph.js**: grafo tipado, pequeno, interrompível e observável; LangChain.js encapsula modelos e ferramentas. OpenAI e Ollama ficam atrás de adaptadores.
- **RAG somente de fontes controladas**: PostgreSQL/pgvector guarda chunks e embeddings com proveniência. Nenhuma resposta pode transformar conteúdo recuperado não verificado em regra fiscal.
- **Validação em runtime com Zod**: fronteiras HTTP, mensagens de fila e saída de modelos são validadas; tipos TypeScript não substituem validação.
- **Human-in-the-loop obrigatório**: saídas ficam em estado de revisão; sem aprovação não há finalização do rascunho. Não existe etapa de emissão.
- **Privacidade desde o desenho**: dados fictícios, menor privilégio, retenção explícita e sem segredos em prompts, logs, banco de exemplos ou repositório.
- **Desenvolvimento nativo local**: front-end em `127.0.0.1:5175` e API em `127.0.0.1:3005`; somente PostgreSQL (`127.0.0.1:5435`) e Redis (`127.0.0.1:6385`) executam em containers.

## 3. Visão de componentes

```mermaid
flowchart LR
  U[Usuário] --> WEB[React + Vite]
  WEB -->|HTTPS / JSON| API[Express API]
  API --> PG[(PostgreSQL + pgvector)]
  API --> Q[(Redis / BullMQ)]
  Q --> W[Worker TypeScript]
  W --> G[LangGraph.js]
  G --> LC[LangChain.js]
  LC --> MODEL[OpenAI ou Ollama via adaptador]
  G --> PG
  W --> PG
  API -->|status e aprovação humana| WEB
```

Esta visão é lógica, não uma configuração pronta de produção. Ollama pode ser executado localmente; OpenAI é integração externa opcional configurada por ambiente.

## 4. Estrutura modular proposta

```text
fiscal-ai-front/
  src/
    app/                 # bootstrap, rotas, providers
    features/            # lotes, revisão, histórico, avaliação
    shared/              # componentes, cliente HTTP, schemas, estilos
    styles/              # tokens e estilos globais SCSS
    test/                # setup e fixtures sintéticas

fiscal-ai-back/
  src/
    api/                 # Express, rotas, controllers, middlewares
    modules/
      batches/           # casos de uso e domínio de lotes
      drafts/            # rascunhos demonstrativos
      approvals/         # revisão e decisão humana
      knowledge/         # ingestão e recuperação RAG
      evaluations/       # execução e resultados de avaliação
      companies/         # cadastro e repositório de empresas demonstrativas
      customers/         # cadastro e repositório de clientes sintéticos
      products/          # catálogo com valores NUMERIC
      reviews/           # contratos de revisão humana
    ai/
      graph/             # grafo LangGraph e estado
      agents/            # nós/agentes por responsabilidade
      prompts/           # prompts versionados
      providers/         # adaptadores OpenAI/Ollama
      tools/             # ferramentas allowlist
    jobs/                # filas, producers e workers BullMQ
    infrastructure/      # PostgreSQL, Redis, logging, config
    shared/              # erros, schemas e contratos internos
    test/                # fixtures e utilitários
    db/                  # mecanismo de migrations
  migrations/            # SQL versionado; inicial habilita pgvector
  tests/                 # testes HTTP com Vitest/Supertest

docker-compose.yml       # Compose local (na raiz do repositório)
infrastructure/          # Dockerfiles/configurações adicionais futuras
knowledge-base/          # fontes sintéticas/aprovadas, metadados e avaliação
```

A estrutura implementada cobre bootstrap, health/readiness, configuração, logs, conexões, migrations, cadastro de catálogos, persistência de lotes, revisão humana, seed e testes PostgreSQL. Os módulos de processamento efetivo, drafts/geração, approvals como fluxo de API, ingestão/recuperação RAG, filas e avaliações permanecem sem lógica de negócio.

## 5. Fronteiras e responsabilidades

### Front-end

- Apresenta lotes, progresso, evidências, divergências, avisos e revisão.
- Não contém chaves ou regras de autoridade; não decide se uma saída é fiscalmente válida.
- Tipos de rede são validados em runtime; componentes contemplam carregamento, vazio, falha e confirmação.

### API Express

- Autentica/autorização quando definida, valida request com Zod e executa casos de uso.
- Persiste lote e cria job; retorna identificador para consulta assíncrona.
- Controla transições permitidas e aprovação humana; não chama LLM no caminho síncrono de geração.

### Worker e IA

- Consome job idempotente, recupera apenas contexto autorizado, executa grafo com limites e persiste resultado estruturado.
- LLM propõe dados; validadores determinísticos checam formato e completude. Contradições/ausências viram revisão ou abstenção.
- Ferramentas são allowlist, com schemas, timeout e autorização. Nenhuma ferramenta de emissão ou transmissão existe.

### Persistência

- PostgreSQL guarda entidades transacionais, estado, auditoria e resultados.
- pgvector apoia busca semântica de corpus revisado. Redis coordena filas, não substitui estado durável.
- Acesso implementado usa `pg` com repositories por interface, queries parametrizadas, transação explícita e erros sanitizados; nenhum ORM foi introduzido.
- Migrations 002–004 implementam tabelas, constraints e triggers. O seed sintético é separado, idempotente, transacional e limitado a banco de desenvolvimento.
- Um banco com sufixo autorizado de teste é isolado de `fiscalai`; testes de integração truncam somente `fiscalai_test`.

Schema físico, estados, constraints, decisões de dimensão vector e cobertura de repositórios estão detalhados em `docs/DATABASE.md` e `docs/ER_DIAGRAM.md`.

## 6. Comunicação e contratos

- Front ↔ API: REST/JSON versionado em `/api/v1`; IDs opacos, erros estáveis, `requestId` e estados assíncronos.
- API ↔ Worker: mensagem BullMQ versionada contendo IDs e opções mínimas; conteúdo principal fica persistido no PostgreSQL.
- Worker ↔ grafo: estado tipado e validado; nós retornam resultados declarativos, evidências e alertas.
- Grafo ↔ modelo: adaptador independente de fornecedor, prompt versionado e saída estruturada validada com Zod.
- Detalhes e payloads normativos dos agentes: `docs/AGENTS_ARCHITECTURE.md`.

Na fundação entregue, apenas health/readiness está ativo. O Vite encaminha `/api/*` à API para evitar CORS no fluxo local do browser; `CORS_ORIGIN` também é validado no servidor para futuras origens autorizadas.

## 7. Segurança, confiabilidade e qualidade

- Segredos somente em variáveis de ambiente locais/gerenciador de segredos; nunca no Git, front-end, prompt ou logs.
- Redigir conteúdo sensível antes de telemetria; limitar tamanho e tipo de arquivo/entrada; controlar rate, timeouts e tentativas.
- Proteger contra prompt injection tratando documentos e resultados RAG como dados não confiáveis.
- Usar transações para mudança de estado, idempotency key em submissão e outbox se for necessário garantir publicação consistente.
- Testes: Vitest em unidades e módulos; Supertest nos endpoints; testes de integração com PostgreSQL/Redis em Compose; testes de contrato, segurança e IA com modelos simulados.
- CI futura deve executar lint, typecheck, testes, migrações em ambiente isolado e avaliação offline versionada.

## 8. Decisões ainda abertas

Autenticação/autorização, ORM ou acesso SQL, provedor de identidade, hospedagem, estratégia de arquivos, tamanho/modelo de embedding, provedor padrão de LLM, telemetria e política definitiva de retenção precisam ser decididos antes de produção. Não selecionar valores silenciosamente. Ollama está somente anotado por `OLLAMA_BASE_URL`; não há serviço na porta 11434 nesta etapa.
