CREATE TABLE ai_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_key varchar(80) NOT NULL UNIQUE CHECK (length(trim(agent_key)) > 0),
  display_name varchar(160) NOT NULL CHECK (length(trim(display_name)) > 0),
  responsibility text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'enabled', 'disabled')),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuration) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_key varchar(100) NOT NULL UNIQUE CHECK (length(trim(prompt_key)) > 0),
  display_name varchar(160) NOT NULL CHECK (length(trim(display_name)) > 0),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE prompt_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_id uuid NOT NULL REFERENCES prompts (id) ON DELETE RESTRICT,
  version integer NOT NULL CHECK (version > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'retired')),
  template_body text,
  prompt_sha256 char(64) CHECK (prompt_sha256 IS NULL OR prompt_sha256 ~ '^[0-9a-f]{64}$'),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  CHECK (status <> 'published' OR (template_body IS NOT NULL AND published_at IS NOT NULL)),
  UNIQUE (prompt_id, version),
  UNIQUE (id, prompt_id)
);

CREATE TABLE embedding_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('openai', 'ollama')),
  model_name varchar(160) NOT NULL CHECK (length(trim(model_name)) > 0),
  model_version varchar(100) NOT NULL CHECK (length(trim(model_version)) > 0),
  vector_dimensions integer CHECK (vector_dimensions IS NULL OR vector_dimensions > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'retired')),
  configuration_metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(configuration_metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'active' OR vector_dimensions IS NOT NULL),
  UNIQUE (provider, model_name, model_version)
);

CREATE TABLE agent_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ai_agent_id uuid NOT NULL REFERENCES ai_agents (id) ON DELETE RESTRICT,
  generation_job_id uuid NOT NULL,
  processing_batch_id uuid NOT NULL,
  batch_item_id uuid NOT NULL,
  prompt_version_id uuid REFERENCES prompt_versions (id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'active', 'completed', 'failed', 'abstained', 'cancelled')
  ),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  input_reference varchar(512),
  output_reference varchar(512),
  result_metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(result_metadata) = 'object'),
  error_code varchar(80),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (started_at IS NULL OR started_at >= created_at),
  CHECK (finished_at IS NULL OR (started_at IS NOT NULL AND finished_at >= started_at)),
  FOREIGN KEY (generation_job_id, processing_batch_id)
    REFERENCES generation_jobs (id, processing_batch_id) ON DELETE RESTRICT,
  FOREIGN KEY (batch_item_id, processing_batch_id)
    REFERENCES batch_items (id, processing_batch_id) ON DELETE RESTRICT,
  UNIQUE (id, batch_item_id)
);

CREATE TABLE draft_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_item_id uuid NOT NULL REFERENCES batch_items (id) ON DELETE RESTRICT,
  agent_execution_id uuid NOT NULL,
  proposal_version integer NOT NULL CHECK (proposal_version > 0),
  schema_version varchar(32) NOT NULL,
  status text NOT NULL DEFAULT 'proposed' CHECK (
    status IN ('proposed', 'review_required', 'rejected', 'changes_requested', 'abstained', 'finalized_demo')
  ),
  proposal_payload jsonb NOT NULL CHECK (jsonb_typeof(proposal_payload) = 'object'),
  proposal_sha256 char(64) NOT NULL CHECK (proposal_sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (agent_execution_id, batch_item_id)
    REFERENCES agent_executions (id, batch_item_id) ON DELETE RESTRICT,
  UNIQUE (batch_item_id, proposal_version),
  UNIQUE (id, batch_item_id),
  UNIQUE (id, proposal_version),
  UNIQUE (agent_execution_id)
);

CREATE TABLE knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_key varchar(120) NOT NULL CHECK (length(trim(document_key)) > 0),
  title varchar(240) NOT NULL CHECK (length(trim(title)) > 0),
  source_kind text NOT NULL CHECK (source_kind IN ('synthetic', 'curated_reference')),
  source_version varchar(100) NOT NULL,
  content_sha256 char(64) CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-f]{64}$'),
  review_status text NOT NULL DEFAULT 'draft'
    CHECK (review_status IN ('draft', 'in_review', 'approved', 'rejected', 'archived')),
  approved_by_user_id uuid REFERENCES users (id) ON DELETE RESTRICT,
  approved_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (review_status = 'approved' AND approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL)
    OR (review_status <> 'approved' AND approved_by_user_id IS NULL AND approved_at IS NULL)
  ),
  UNIQUE (document_key, source_version)
);

CREATE TABLE knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_document_id uuid NOT NULL REFERENCES knowledge_documents (id) ON DELETE RESTRICT,
  chunk_index integer NOT NULL CHECK (chunk_index >= 0),
  content text NOT NULL CHECK (length(trim(content)) > 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  embedding_profile_id uuid REFERENCES embedding_profiles (id) ON DELETE RESTRICT,
  embedding vector,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((embedding IS NULL) = (embedding_profile_id IS NULL)),
  UNIQUE (knowledge_document_id, chunk_index),
  UNIQUE (id, knowledge_document_id)
);

CREATE TABLE validation_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_item_id uuid NOT NULL,
  draft_proposal_id uuid NOT NULL,
  agent_execution_id uuid,
  result_source text NOT NULL CHECK (result_source IN ('deterministic', 'ai_suggestion')),
  outcome text NOT NULL CHECK (
    outcome IN ('passed', 'warning', 'failed', 'needs_review', 'suggestion')
  ),
  rule_key varchar(120) NOT NULL CHECK (length(trim(rule_key)) > 0),
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (draft_proposal_id, batch_item_id)
    REFERENCES draft_proposals (id, batch_item_id) ON DELETE RESTRICT,
  FOREIGN KEY (agent_execution_id, batch_item_id)
    REFERENCES agent_executions (id, batch_item_id) ON DELETE RESTRICT,
  CHECK (
    (result_source = 'deterministic' AND outcome <> 'suggestion')
    OR (result_source = 'ai_suggestion' AND outcome IN ('suggestion', 'needs_review'))
  )
);

CREATE TABLE human_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_proposal_id uuid NOT NULL,
  proposal_version integer NOT NULL,
  reviewer_user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected', 'changes_requested')),
  reviewed_proposal_sha256 char(64) NOT NULL
    CHECK (reviewed_proposal_sha256 ~ '^[0-9a-f]{64}$'),
  comment text,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (draft_proposal_id, proposal_version)
    REFERENCES draft_proposals (id, proposal_version) ON DELETE RESTRICT,
  UNIQUE (id, draft_proposal_id)
);

CREATE TABLE simulated_fiscal_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processing_batch_id uuid NOT NULL,
  issuer_company_id uuid NOT NULL,
  batch_item_id uuid NOT NULL,
  customer_id uuid,
  draft_proposal_id uuid NOT NULL,
  source_agent_execution_id uuid NOT NULL,
  approval_review_id uuid,
  document_version integer NOT NULL DEFAULT 1 CHECK (document_version > 0),
  demo_reference varchar(100) NOT NULL CHECK (length(trim(demo_reference)) > 0),
  document_date date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_review', 'approved_demo', 'rejected', 'needs_changes', 'abstained')
  ),
  is_demonstration boolean NOT NULL DEFAULT true CHECK (is_demonstration),
  subtotal_amount numeric(19, 4) NOT NULL DEFAULT 0 CHECK (subtotal_amount >= 0),
  total_amount numeric(19, 4) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (processing_batch_id, issuer_company_id)
    REFERENCES processing_batches (id, issuer_company_id) ON DELETE RESTRICT,
  FOREIGN KEY (batch_item_id, processing_batch_id, issuer_company_id)
    REFERENCES batch_items (id, processing_batch_id, issuer_company_id) ON DELETE RESTRICT,
  FOREIGN KEY (customer_id, issuer_company_id)
    REFERENCES customers (id, issuer_company_id) ON DELETE RESTRICT,
  FOREIGN KEY (draft_proposal_id, batch_item_id)
    REFERENCES draft_proposals (id, batch_item_id) ON DELETE RESTRICT,
  FOREIGN KEY (source_agent_execution_id, batch_item_id)
    REFERENCES agent_executions (id, batch_item_id) ON DELETE RESTRICT,
  UNIQUE (batch_item_id, document_version),
  UNIQUE (id, issuer_company_id),
  UNIQUE (id, draft_proposal_id),
  CHECK ((status = 'approved_demo') = (approval_review_id IS NOT NULL))
);

ALTER TABLE simulated_fiscal_documents
  ADD CONSTRAINT fk_simulated_documents_approval
  FOREIGN KEY (approval_review_id, draft_proposal_id)
  REFERENCES human_reviews (id, draft_proposal_id) ON DELETE RESTRICT;

CREATE TABLE simulated_fiscal_document_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  simulated_fiscal_document_id uuid NOT NULL,
  issuer_company_id uuid NOT NULL,
  product_id uuid,
  line_number integer NOT NULL CHECK (line_number > 0),
  description varchar(300) NOT NULL CHECK (length(trim(description)) > 0),
  quantity numeric(18, 4) NOT NULL CHECK (quantity > 0),
  unit_price numeric(18, 4) NOT NULL CHECK (unit_price >= 0),
  line_amount numeric(19, 4) NOT NULL CHECK (line_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (simulated_fiscal_document_id, issuer_company_id)
    REFERENCES simulated_fiscal_documents (id, issuer_company_id) ON DELETE RESTRICT,
  FOREIGN KEY (product_id, issuer_company_id)
    REFERENCES products (id, issuer_company_id) ON DELETE RESTRICT,
  CHECK (line_amount = round(quantity * unit_price, 4)),
  UNIQUE (simulated_fiscal_document_id, line_number)
);

CREATE TABLE ai_evaluation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_version varchar(120) NOT NULL,
  provider text NOT NULL CHECK (provider IN ('openai', 'ollama', 'mock')),
  model_name varchar(160) NOT NULL,
  prompt_version_id uuid REFERENCES prompt_versions (id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'completed', 'failed', 'cancelled')),
  metrics jsonb CHECK (metrics IS NULL OR jsonb_typeof(metrics) = 'object'),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (finished_at IS NULL OR (started_at IS NOT NULL AND finished_at >= started_at))
);

CREATE TABLE ai_evaluation_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ai_evaluation_run_id uuid NOT NULL REFERENCES ai_evaluation_runs (id) ON DELETE RESTRICT,
  case_key varchar(160) NOT NULL,
  expected_result jsonb CHECK (expected_result IS NULL OR jsonb_typeof(expected_result) = 'object'),
  actual_result jsonb CHECK (actual_result IS NULL OR jsonb_typeof(actual_result) = 'object'),
  scores jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(scores) = 'object'),
  failure_category varchar(120),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ai_evaluation_run_id, case_key)
);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users (id) ON DELETE SET NULL,
  entity_type text NOT NULL CHECK (
    entity_type IN (
      'user', 'issuer_company', 'customer', 'product', 'imported_file', 'processing_batch',
      'generation_job', 'batch_item', 'ai_agent', 'prompt', 'prompt_version',
      'agent_execution', 'draft_proposal', 'knowledge_document', 'knowledge_chunk',
      'validation_result', 'human_review', 'simulated_fiscal_document',
      'simulated_fiscal_document_item', 'ai_evaluation_run', 'ai_evaluation_case'
    )
  ),
  entity_id uuid NOT NULL,
  action varchar(100) NOT NULL CHECK (length(trim(action)) > 0),
  correlation_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_agents_status ON ai_agents (status, agent_key);
CREATE INDEX idx_prompt_versions_prompt_status ON prompt_versions (prompt_id, status, version DESC);
CREATE INDEX idx_embedding_profiles_status ON embedding_profiles (status, provider);
CREATE INDEX idx_agent_executions_batch_status
  ON agent_executions (processing_batch_id, status, created_at DESC);
CREATE INDEX idx_agent_executions_item ON agent_executions (batch_item_id, created_at DESC);
CREATE INDEX idx_agent_executions_job ON agent_executions (generation_job_id);
CREATE INDEX idx_agent_executions_agent ON agent_executions (ai_agent_id, created_at DESC);
CREATE INDEX idx_agent_executions_prompt ON agent_executions (prompt_version_id);
CREATE INDEX idx_draft_proposals_item_status
  ON draft_proposals (batch_item_id, status, proposal_version DESC);
CREATE INDEX idx_draft_proposals_execution ON draft_proposals (agent_execution_id);
CREATE INDEX idx_knowledge_documents_review
  ON knowledge_documents (review_status, document_key, source_version);
CREATE INDEX idx_knowledge_chunks_document ON knowledge_chunks (knowledge_document_id, chunk_index);
CREATE INDEX idx_knowledge_chunks_embedding_profile ON knowledge_chunks (embedding_profile_id)
  WHERE embedding IS NOT NULL;
CREATE INDEX idx_validation_results_proposal ON validation_results (draft_proposal_id, created_at DESC);
CREATE INDEX idx_validation_results_item_outcome ON validation_results (batch_item_id, outcome);
CREATE INDEX idx_validation_results_execution ON validation_results (agent_execution_id);
CREATE INDEX idx_human_reviews_proposal ON human_reviews (draft_proposal_id, reviewed_at DESC);
CREATE INDEX idx_human_reviews_reviewer ON human_reviews (reviewer_user_id, reviewed_at DESC);
CREATE INDEX idx_simulated_documents_company_status
  ON simulated_fiscal_documents (issuer_company_id, status, created_at DESC);
CREATE INDEX idx_simulated_documents_batch ON simulated_fiscal_documents (processing_batch_id);
CREATE INDEX idx_simulated_documents_proposal ON simulated_fiscal_documents (draft_proposal_id);
CREATE INDEX idx_simulated_documents_execution ON simulated_fiscal_documents (source_agent_execution_id);
CREATE INDEX idx_simulated_documents_customer ON simulated_fiscal_documents (customer_id, issuer_company_id);
CREATE INDEX idx_simulated_documents_approval ON simulated_fiscal_documents (approval_review_id)
  WHERE approval_review_id IS NOT NULL;
CREATE INDEX idx_simulated_document_items_document
  ON simulated_fiscal_document_items (simulated_fiscal_document_id, line_number);
CREATE INDEX idx_simulated_document_items_product ON simulated_fiscal_document_items (product_id, issuer_company_id);
CREATE INDEX idx_ai_evaluation_runs_status ON ai_evaluation_runs (status, created_at DESC);
CREATE INDEX idx_ai_evaluation_runs_prompt ON ai_evaluation_runs (prompt_version_id);
CREATE INDEX idx_ai_evaluation_cases_run ON ai_evaluation_cases (ai_evaluation_run_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_user_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_correlation ON audit_logs (correlation_id) WHERE correlation_id IS NOT NULL;
