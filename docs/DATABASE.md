# Modelo de dados do FiscalAI

## 1. Princípios

PostgreSQL é a fonte de verdade transacional; pgvector oferece busca semântica; Redis/BullMQ mantém coordenação de jobs, não o estado definitivo. Dados exclusivamente sintéticos nesta etapa. Não há entidade ou fluxo para transmissão/emissão fiscal real. O schema abaixo continua lógico e não foi migrado; a única migration entregue habilita a extensão `vector`.

## 2. Entidades propostas

| Entidade           | Responsabilidade                        | Campos/constraints relevantes                                                                                                                                    |
| ------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `batches`          | Lote demonstrativo submetido            | `id`, `status`, `created_at`, `created_by` opcional, `idempotency_key` única no escopo definido, `schema_version`                                                |
| `batch_items`      | Registro sintético por lote             | `id`, `batch_id` FK, `ordinal`, `input_payload` JSONB validado, `status`; unique (`batch_id`, `ordinal`)                                                         |
| `generation_jobs`  | Estado durável do processamento         | `id`, `batch_id` FK, `queue_job_id` unique opcional, `status`, `attempt`, `progress`, `started_at`, `finished_at`, `error_code` sem segredo                      |
| `draft_proposals`  | Saída estruturada do grafo por item     | `id`, `batch_item_id` FK, `schema_version`, `proposal` JSONB validado, `model_provider`, `model_name`, `prompt_version`, `created_at`                            |
| `evidence_sources` | Catálogo de fontes aprovadas/sintéticas | `id`, `title`, `source_type`, `version`, `content_hash`, `review_status`, `license`, `created_at`                                                                |
| `evidence_chunks`  | Trechos usados pelo RAG                 | `id`, `source_id` FK, `ordinal`, `content`, `metadata` JSONB, `embedding` vector com dimensão definida por configuração, unique (`source_id`, `ordinal`)         |
| `agent_runs`       | Rastreio resumido de execução           | `id`, `job_id` FK, `node_name`, `status`, `input_ref`, `output_ref`, `duration_ms`, `prompt_version`, `created_at`; payload sensível não deve ser copiado aqui   |
| `approval_events`  | Decisões humanas imutáveis              | `id`, `proposal_id` FK, `reviewer_id` conforme autenticação futura, `decision` (`approved`, `rejected`, `changes_requested`), `comment` sanitizado, `created_at` |
| `evaluation_runs`  | Metadados e métricas do benchmark       | `id`, `dataset_version`, `model_provider`, `model_name`, `prompt_version`, `metrics` JSONB, `started_at`, `finished_at`                                          |
| `evaluation_cases` | Resultado por caso avaliado             | `id`, `evaluation_run_id` FK, `case_key`, `expected_ref`, `actual_ref`, `scores` JSONB, `failure_category`                                                       |
| `audit_events`     | Eventos de transição relevantes         | `id`, `entity_type`, `entity_id`, `event_type`, `actor_ref`, `correlation_id`, `metadata` JSONB restrito, `created_at`                                           |

Todos os nomes/campos são proposta. Não inserir identificadores de pessoas reais. Restringir conteúdo JSONB a schemas conhecidos e limitar tamanho.

## 3. Relações

```mermaid
erDiagram
  batches ||--o{ batch_items : contem
  batches ||--o{ generation_jobs : processa
  batch_items ||--o{ draft_proposals : recebe
  draft_proposals ||--o{ approval_events : revisada
  generation_jobs ||--o{ agent_runs : executa
  evidence_sources ||--o{ evidence_chunks : divide
  evaluation_runs ||--o{ evaluation_cases : avalia
```

## 4. Estados sugeridos

- `batches`: `submitted` → `queued` → `processing` → `review_required` → `completed`; exceções `failed`/`cancelled`.
- `batch_items`: `pending` → `processing` → `proposal_ready` → `review_required` → `approved` ou `rejected`; `needs_input`/`failed` para exceções.
- `generation_jobs`: `queued` → `active` → `completed` ou `failed`; progresso nunca implica aprovação.
- Proposta aprovada significa apenas rascunho fictício revisado; não “documento emitido”. A transição `approved` precisa de evento humano válido. Definir regras de transição no domínio e transação.

## 5. Índices e integridade

- PKs e FKs explícitas; `ON DELETE` definido por política de retenção, nunca casualmente em trilhas de auditoria.
- Índices B-tree nas FKs, status e timestamps de consulta; unique em chaves de idempotência e ordinais.
- Índice vetorial pgvector escolhido após benchmark de volume e métrica; filtro de aprovação/fonte precisa ser aplicado junto à consulta.
- JSONB não deve substituir colunas de identidade, estado, FK ou campos frequentemente filtrados.
- `CHECK` para enums/limites e versionamento explícito de payloads.
- Auditoria append-only por aplicação, com papéis de banco de privilégio mínimo; imutabilidade forte requer controles operacionais adicionais.

## 6. Embeddings e recuperação

Dimensão e tipo do vetor dependem do modelo escolhido e devem ser fixados por coleção/index. Persistir `embedding_model`, `embedding_version` (na fonte ou metadata controlada), normalização e data de geração. Uma mudança incompatível requer reindexação reproduzível e comparação de avaliação. A busca filtra primeiro fontes aprovadas e autorizadas; resultados guardam `source_id`, `chunk_id` e trecho exibido. Nunca misturar espaços vetoriais de dimensão/modelo incompatível.

## 7. Migrações e operação

- Migrações SQL versionadas, revisadas e testadas em banco descartável; rollback documentado quando possível.
- Usar transação para proposal, estado do item e eventos correlatos.
- Para consistência entre commit e enqueue, considerar transactional outbox; alternativa inicial deve documentar reconciliação de jobs órfãos.
- Backups, restauração, retenção e remoção de dados devem ser definidos antes de qualquer ambiente compartilhado.
- Variáveis de conexão e credenciais não entram no Git; `DATABASE_URL` deve ser exemplo fictício em arquivos de amostra.

### Estado da implementação (Etapa 2)

- Arquivos SQL ficam em `fiscal-ai-back/migrations/` e seguem nome sequencial (`001_enable_pgvector.sql`).
- `npm run migrate` cria `fiscalai_schema_migrations`, ordena migrations pelo nome, executa cada arquivo em transação e registra SHA-256.
- Uma migration aplicada com checksum igual é ignorada; checksum diferente causa falha para impedir alteração silenciosa de histórico.
- A migration inicial executa `CREATE EXTENSION IF NOT EXISTS vector`. Foi aplicada e reexecutada no ambiente local; a segunda passagem a ignorou, e a extensão `vector` versão `0.8.7` foi confirmada.
- Tabelas de negócio, outbox, armazenamento de vetores, backups e retenção ainda não foram implementados.
