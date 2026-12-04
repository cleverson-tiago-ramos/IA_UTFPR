# Diagrama entidade-relacionamento

Diagrama das relações implementadas nas migrations `002_core_entities.sql` e `003_ai_knowledge_and_simulations.sql`. IDs das entidades são UUID. As cardinalidades são representadas pelas chaves estrangeiras compostas onde empresa e lote precisam permanecer no mesmo escopo.

```mermaid
erDiagram
  USERS ||--o{ ISSUER_COMPANIES : cria
  USERS ||--o{ IMPORTED_FILES : envia
  USERS ||--o{ PROCESSING_BATCHES : submete
  USERS ||--o{ KNOWLEDGE_DOCUMENTS : aprova
  USERS ||--o{ HUMAN_REVIEWS : revisa
  USERS o|--o{ AUDIT_LOGS : registra

  ISSUER_COMPANIES ||--o{ CUSTOMERS : cadastra
  ISSUER_COMPANIES ||--o{ PRODUCTS : cataloga
  ISSUER_COMPANIES ||--o{ PROCESSING_BATCHES : escopo
  ISSUER_COMPANIES ||--o{ BATCH_ITEMS : delimita
  ISSUER_COMPANIES ||--o{ SIMULATED_FISCAL_DOCUMENTS : identifica

  IMPORTED_FILES o|--o{ PROCESSING_BATCHES : origem
  PROCESSING_BATCHES ||--o{ GENERATION_JOBS : agenda
  PROCESSING_BATCHES ||--o{ BATCH_ITEMS : contem
  GENERATION_JOBS ||--o{ AGENT_EXECUTIONS : dispara
  BATCH_ITEMS ||--o{ AGENT_EXECUTIONS : contextualiza
  BATCH_ITEMS ||--o{ DRAFT_PROPOSALS : recebe
  AI_AGENTS ||--o{ AGENT_EXECUTIONS : executa

  PROMPTS ||--o{ PROMPT_VERSIONS : versiona
  PROMPT_VERSIONS o|--o{ AGENT_EXECUTIONS : orienta
  PROMPT_VERSIONS o|--o{ AI_EVALUATION_RUNS : avalia
  AGENT_EXECUTIONS ||--o| DRAFT_PROPOSALS : produz
  DRAFT_PROPOSALS ||--o{ VALIDATION_RESULTS : valida
  AGENT_EXECUTIONS o|--o{ VALIDATION_RESULTS : sugere
  DRAFT_PROPOSALS ||--o{ HUMAN_REVIEWS : revisada

  PROCESSING_BATCHES ||--o{ SIMULATED_FISCAL_DOCUMENTS : agrupa
  BATCH_ITEMS ||--o{ SIMULATED_FISCAL_DOCUMENTS : rastreia
  CUSTOMERS o|--o{ SIMULATED_FISCAL_DOCUMENTS : destinatario
  DRAFT_PROPOSALS ||--o{ SIMULATED_FISCAL_DOCUMENTS : fundamenta
  AGENT_EXECUTIONS ||--o{ SIMULATED_FISCAL_DOCUMENTS : proveniencia
  HUMAN_REVIEWS o|--o{ SIMULATED_FISCAL_DOCUMENTS : aprova
  SIMULATED_FISCAL_DOCUMENTS ||--o{ SIMULATED_FISCAL_DOCUMENT_ITEMS : detalha
  PRODUCTS o|--o{ SIMULATED_FISCAL_DOCUMENT_ITEMS : referencia

  KNOWLEDGE_DOCUMENTS ||--o{ KNOWLEDGE_CHUNKS : divide
  EMBEDDING_PROFILES o|--o{ KNOWLEDGE_CHUNKS : vetor
  AI_EVALUATION_RUNS ||--o{ AI_EVALUATION_CASES : inclui
```

## Observações sobre integridade

- `BATCH_ITEMS` possui chaves estrangeiras compostas para assegurar que lote, empresa e cliente pertençam ao mesmo escopo.
- `AGENT_EXECUTIONS` liga execução a job, lote e item; `DRAFT_PROPOSALS` liga a proposta à execução e ao item de origem.
- `SIMULATED_FISCAL_DOCUMENTS` aponta para lote, empresa, item, proposta, execução e, quando em estado `approved_demo`, uma revisão humana aprovada da mesma proposta.
- `SIMULATED_FISCAL_DOCUMENT_ITEMS` referencia produto da mesma empresa e utiliza quantidades/preços/valores `NUMERIC`.
- A entidade `FISCALAI_SCHEMA_MIGRATIONS` é infraestrutura do executor de migrations e não aparece como entidade de domínio.
- `KNOWLEDGE_CHUNKS.embedding` é `vector` sem dimensão fixa; cada vetor deve corresponder a `EMBEDDING_PROFILES.vector_dimensions` do modelo efetivamente selecionado.
- `AUDIT_LOGS.entity_id` é polimórfico e, por isso, não tem FK direta. `actor_user_id` tem FK para `USERS`.
