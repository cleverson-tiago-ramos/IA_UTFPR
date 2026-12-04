# Modelo de dados do FiscalAI

## 1. Princípios

PostgreSQL é a fonte de verdade transacional; pgvector oferece busca semântica; Redis/BullMQ mantém coordenação de jobs, não o estado definitivo. A modelagem foi implementada em migrations versionadas, mas dados e execuções continuam exclusivamente sintéticos. Não há entidade ou fluxo para transmissão/emissão fiscal real. Os documentos fiscais simulados não são válidos fiscalmente.

## 2. Entidades e nomes físicos

As entidades implementadas estão distribuídas em três grupos de migrations:

- **`002_core_entities.sql`** — `users`, `issuer_companies`, `customers`, `products`, `imported_files`, `processing_batches`, `generation_jobs`, `batch_items`: usuários, catálogos sintéticos, origem e estrutura dos lotes.
- **`003_ai_knowledge_and_simulations.sql`** — `ai_agents`, `prompts`, `prompt_versions`, `embedding_profiles`, `agent_executions`, `draft_proposals`, `knowledge_documents`, `knowledge_chunks`, `validation_results`, `human_reviews`, `simulated_fiscal_documents`, `simulated_fiscal_document_items`, `ai_evaluation_runs`, `ai_evaluation_cases`, `audit_logs`: configuração de IA, proveniência, revisão, conhecimento e artefatos exclusivamente demonstrativos.
- **Executor** — `fiscalai_schema_migrations`: registro técnico de migration, checksum e data de aplicação.

As 23 tabelas de domínio/configuração/auditoria e a tabela técnica do executor são criadas no PostgreSQL do FiscalAI. Os nomes lógicos antigos (`batches`, `agent_runs`, `approval_events`, `evidence_sources`, `evaluation_runs`) foram normalizados para os nomes físicos acima; não se mantém tabela duplicada para aliases. O diagrama completo está em `docs/ER_DIAGRAM.md`.

## 3. Relações, estados e integridade

O diagrama ER documenta as cardinalidades. FKs compostas em lote/empresa e item/proposta/execução impedem cruzar escopos empresariais. As entidades têm UUID como PK; datas de evento são `timestamptz`, com `date` somente para data civil do artefato demonstrativo. Estados efetivamente aceitos por tabela e regras de aprovação estão nas seções 8–9.

## 4. Índices e consultas

Índices B-tree cobrem FKs usadas em joins, empresas/status/tempo, estados de jobs, busca por nome/código, versões de prompt, revisões, documentos, linhas de item e auditoria. Há índice parcial único para idempotency key quando presente e índices únicos para códigos com escopo de empresa e ordinais. O inventário específico está na seção 10.

Os payloads JSONB são restritos a objetos nas tabelas definidas; validação semântica de cada payload será do domínio com schemas Zod. Valores monetários não são convertidos para ponto flutuante JavaScript. Tabelas não recebem política de deleção em cascata genérica; referências históricas usam `RESTRICT` para não apagar proveniência.

## 5. Embeddings e recuperação

`knowledge_chunks.embedding` não fixa dimensão. Cada vetor se associa a um `embedding_profiles` com provedor, nome/versão de modelo e dimensão selecionada, validada por trigger. Perfil ativo precisa de dimensão configurada; nenhuma chamada de embedding ou índice ANN faz parte desta etapa. A estratégia detalhada está na seção 12.

## 7. Migrações e operação

- Migrações SQL versionadas, revisadas e testadas em banco descartável; rollback documentado quando possível.
- Usar transação para proposal, estado do item e eventos correlatos.
- Para consistência entre commit e enqueue, considerar transactional outbox; alternativa inicial deve documentar reconciliação de jobs órfãos.
- Backups, restauração, retenção e remoção de dados devem ser definidos antes de qualquer ambiente compartilhado.
- Variáveis de conexão e credenciais não entram no Git; `DATABASE_URL` deve ser exemplo fictício em arquivos de amostra.

### Estado da implementação (Etapa 3)

- Arquivos SQL ficam em `fiscal-ai-back/migrations/` e seguem nomes sequenciais. A migration `001_enable_pgvector.sql` aplicada na etapa anterior foi preservada sem alteração.
- `npm run migrate` cria `fiscalai_schema_migrations`, ordena migrations pelo nome, executa cada arquivo em transação e registra SHA-256.
- Uma migration aplicada com checksum igual é ignorada; checksum diferente causa falha para impedir alteração silenciosa de histórico.
- Migrations `002`–`004` implementam as entidades, índices, chaves estrangeiras e guardrails descritos abaixo.
- Migration `004` adiciona triggers de updated-at, imutabilidade de revisão/auditoria/proposta revisada, aprovação humana e validação de dimensões de embedding.
- Não existe índice ANN no vetor: dimensão, provedor, distância e volume ainda serão determinados após seleção do modelo e benchmark. O índice B-tree de perfil apoia filtros e não substitui índice vetorial.
- Tabelas transacionais e de configuração foram implementadas. Não existem filas/workers ativos, API CRUD, armazenamento de arquivos, backup ou política de retenção operacional.

## 8. Estrutura efetivamente implementada

### Migration 002 — entidades centrais

- `users`: usuários sintéticos, email único normalizado em minúsculas, papel e estado ativo/desativado.
- `issuer_companies`: empresas demonstrativas, código sintético único e criador opcional.
- `customers`: clientes por empresa; `customer_code` é único no escopo empresarial.
- `products`: catálogo por empresa; `unit_price` é `NUMERIC(18,4)`, nunca `FLOAT`.
- `imported_files`: metadados, chave de armazenamento opaca, SHA-256, bytes e estados de ingestão. Não armazena bytes do arquivo.
- `processing_batches`: lote por empresa, criador, origem opcional, versão de schema e chave idempotente única por empresa quando informada.
- `generation_jobs`: registro durável, chave de job externa opcional, tentativas, progresso e erro não sensível.
- `batch_items`: linhas de entrada sintética em JSONB, ordem e estado; FKs compostas vinculam lote/empresa e cliente/empresa.

### Migration 003 — IA, conhecimento e artefatos demonstrativos

- `ai_agents`: cadastro/configuração de responsabilidade; valores do seed ficam em estado `draft`/desabilitado.
- `prompts`, `prompt_versions`: metadados e versões; seed cria versões `draft`, sem corpo executável.
- `embedding_profiles`: provedor/modelo/versão e dimensão ainda configurável.
- `agent_executions`: execução vinculada a agente, job, lote, item e versão de prompt opcional.
- `draft_proposals`: saída JSONB versionada, hash SHA-256, estado e origem de execução/item.
- `knowledge_documents`: documentos com versão, origem sintética ou referência curada e revisão explícita; aprovação registra usuário e timestamp.
- `knowledge_chunks`: conteúdo, índice ordinal, metadata e embedding opcional ligados ao perfil selecionado.
- `validation_results`: resultados determinísticos separados de sugestões/flags de IA por enum e constraint.
- `human_reviews`: decisão append-only, autor, hash da proposta revisada e versão; somente papéis `reviewer`/`admin` ativos podem registrar pela camada repository.
- `simulated_fiscal_documents`, `simulated_fiscal_document_items`: rascunhos explicitamente demonstrativos, ligados a lote, item, cliente, proposta, execução e decisão humana; itens e totais usam `NUMERIC`.
- `ai_evaluation_runs`, `ai_evaluation_cases`: estrutura para avaliação futura; seed não cria avaliações.
- `audit_logs`: eventos com ator opcional, tipo/ID de entidade, correlação e metadata; trigger impede `UPDATE`/`DELETE`.

### Migration 004 — integridade adicional

- Atualiza `updated_at` por trigger nas tabelas mutáveis que possuem o campo.
- Uma revisão humana tem de corresponder à versão e hash atuais da proposta. Revisões não podem ser alteradas/removidas.
- Documento em `approved_demo` exige review de decisão `approved` da mesma proposta, associado a usuário ativo com papel `reviewer` ou `admin`.
- Conteúdo/hash/schema de proposta não pode mudar depois de haver revisão; correções requerem outra versão de proposta.
- Vetor só pode ser salvo com perfil existente e dimensão conhecida; `vector_dims(embedding)` deve corresponder ao perfil. Mudança de dimensão com vetores incompatíveis fica bloqueada até reindexação.

## 9. Estados e constraints

- Lote: `submitted`, `queued`, `processing`, `review_required`, `completed`, `failed`, `cancelled`.
- Arquivo: `uploaded`, `queued`, `parsed`, `rejected`, `failed`.
- Job: `queued`, `active`, `completed`, `failed`, `cancelled`.
- Item: `pending`, `processing`, `proposal_ready`, `review_required`, `approved`, `rejected`, `needs_input`, `failed`.
- Agente: `draft`, `enabled`, `disabled`; execução: `queued`, `active`, `completed`, `failed`, `abstained`, `cancelled`.
- Prompt version: `draft`, `published`, `retired`; conhecimento: `draft`, `in_review`, `approved`, `rejected`, `archived`.
- Proposta: `proposed`, `review_required`, `rejected`, `changes_requested`, `abstained`, `finalized_demo`.
- Documento simulado: `draft`, `pending_review`, `approved_demo`, `rejected`, `needs_changes`, `abstained`; não existe estado emitido/transmitido.
- Review: `approved`, `rejected`, `changes_requested`; validação separa `result_source` determinística de `ai_suggestion`.
- Avaliação: `queued`, `running`, `completed`, `failed`, `cancelled`.

Todos os identificadores de domínio são UUID com `gen_random_uuid()` disponível no PostgreSQL 17. Instantes são `timestamptz`; datas civis demonstrativas são `date`. Quantidades, preços, subtotais e totais usam `NUMERIC` com precisão/escala declarada. Restrições de cardinalidade ou transição que exigem eventos ficam protegidas por constraints/triggers e deverão também ser validadas no domínio.

A FK `audit_logs.actor_user_id` usa `ON DELETE SET NULL` para preservar o evento; em uma futura política de remoção do usuário, a referência do ator pode ser removida sem apagar o log. As demais relações históricas usam `RESTRICT` como padrão para preservar proveniência.

## 10. Índices implementados

- Índices B-tree nas chaves de busca e nas FKs de catálogo, lotes, itens, jobs, execuções, propostas, avaliações, revisões e documentos.
- Índices de empresa/status/timestamp para listas de lotes e documentos, estado de jobs, catálogo ativo e histórico.
- Índice parcial único para idempotency key quando não nula; códigos de empresa e chaves de catálogo têm constraints únicas.
- Índices de ordem por arquivo importado, ordinal de item e linha do documento.
- Índices de status/revisão para documentos e perfis, versões de prompt e estado de agentes.
- Índice vetorial HNSW/IVFFlat **não criado**: dimensionamento e métrica serão decididos por perfil depois de selecionar modelo e validar custo/recall. O tipo `vector` sem typmod admite diferentes dimensões; trigger aplica compatibilidade por linha.

## 11. Repositories, transações e seed

- `IssuerCompanyRepository`, `CustomerRepository`, `ProductRepository`, `ProcessingBatchRepository` e `HumanReviewRepository` definem interfaces e implementações com `pg`.
- Serviços validam entradas/filtros com Zod; queries usam parâmetros `$n`, ordem estável e limite de página de 1–100. `NUMERIC` é exposto como string decimal para não introduzir imprecisão de ponto flutuante no JavaScript.
- `withTransaction(pool, work)` obtém `PoolClient`, executa `BEGIN`/`COMMIT`, faz `ROLLBACK` em erro e sempre libera o client. Erros SQL viram `PersistenceError` sanitizado.
- O seed é separado de migrations: `npm run seed:dev` exige `NODE_ENV=development`, host loopback, porta `5435` e banco allowlist (`fiscalai` ou `fiscalai_dev`), roda em transação e usa UPSERTs idempotentes.
- O seed cria somente usuário/empresas/clientes/produtos fictícios e metadados de agentes/prompts. Não cria jobs, execuções, propostas, avaliações, chunks ou documentos simulados.
- Testes de integração exigem `TEST_DATABASE_URL` com nome exatamente `fiscalai_test`; nesse banco isolado os testes truncam tabelas de domínio. O banco de desenvolvimento não é usado para testes destrutivos.
- Papel `reviewer`/`admin` no registro é apenas autorização de domínio para a fundação; autenticação/identidade confiável ainda não existe. Não expor revisão em ambiente compartilhado antes de integrar autenticação.

## 12. Estratégia de embeddings

`knowledge_chunks.embedding` é `vector` sem dimensão arbitrada. `embedding_profiles` registra provedor, nome/versão do modelo e dimensão selecionada; dimensões são obrigatórias somente quando o perfil vai para `active`. Trigger valida cada vetor contra o perfil associado. Ao trocar modelo/dimensão, cria-se perfil novo, reembeda-se corpus e executa-se benchmark; não se altera perfil com vetores incompatíveis. Depois da seleção, avaliar coleção/índice por dimensão e estratégia de particionamento/perfil. Nenhuma embedding API é chamada nesta etapa.
