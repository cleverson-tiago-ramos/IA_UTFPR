CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name varchar(120) NOT NULL CHECK (length(trim(display_name)) > 0),
  email varchar(254) NOT NULL UNIQUE CHECK (email = lower(email)),
  role text NOT NULL CHECK (role IN ('operator', 'reviewer', 'admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE issuer_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  demo_code varchar(64) NOT NULL UNIQUE CHECK (length(trim(demo_code)) > 0),
  display_name varchar(200) NOT NULL CHECK (length(trim(display_name)) > 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_by_user_id uuid REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, demo_code)
);

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issuer_company_id uuid NOT NULL REFERENCES issuer_companies (id) ON DELETE RESTRICT,
  customer_code varchar(64) NOT NULL CHECK (length(trim(customer_code)) > 0),
  display_name varchar(200) NOT NULL CHECK (length(trim(display_name)) > 0),
  contact_email varchar(254),
  address_metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(address_metadata) = 'object'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issuer_company_id, customer_code),
  UNIQUE (id, issuer_company_id)
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issuer_company_id uuid NOT NULL REFERENCES issuer_companies (id) ON DELETE RESTRICT,
  product_code varchar(64) NOT NULL CHECK (length(trim(product_code)) > 0),
  display_name varchar(200) NOT NULL CHECK (length(trim(display_name)) > 0),
  description text,
  unit_price numeric(18, 4) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issuer_company_id, product_code),
  UNIQUE (id, issuer_company_id)
);

CREATE TABLE imported_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by_user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  original_filename varchar(255) NOT NULL CHECK (length(trim(original_filename)) > 0),
  storage_key varchar(512) NOT NULL UNIQUE CHECK (length(trim(storage_key)) > 0),
  media_type varchar(160) NOT NULL,
  content_sha256 char(64) NOT NULL CHECK (content_sha256 ~ '^[0-9a-f]{64}$'),
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  status text NOT NULL DEFAULT 'uploaded' CHECK (
    status IN ('uploaded', 'queued', 'parsed', 'rejected', 'failed')
  ),
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (processed_at IS NULL OR processed_at >= uploaded_at)
);

CREATE TABLE processing_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  imported_file_id uuid REFERENCES imported_files (id) ON DELETE RESTRICT,
  issuer_company_id uuid NOT NULL REFERENCES issuer_companies (id) ON DELETE RESTRICT,
  created_by_user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  idempotency_key varchar(128),
  schema_version varchar(32) NOT NULL,
  status text NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'queued', 'processing', 'review_required', 'completed', 'failed', 'cancelled')
  ),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (started_at IS NULL OR started_at >= submitted_at),
  CHECK (finished_at IS NULL OR (started_at IS NOT NULL AND finished_at >= started_at)),
  UNIQUE (id, issuer_company_id)
);

CREATE UNIQUE INDEX uq_processing_batches_idempotency
  ON processing_batches (issuer_company_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE generation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processing_batch_id uuid NOT NULL REFERENCES processing_batches (id) ON DELETE RESTRICT,
  queue_job_id varchar(128) UNIQUE,
  status text NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'active', 'completed', 'failed', 'cancelled')
  ),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  progress_percent smallint NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  error_code varchar(80),
  queued_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (started_at IS NULL OR started_at >= queued_at),
  CHECK (finished_at IS NULL OR (started_at IS NOT NULL AND finished_at >= started_at)),
  UNIQUE (id, processing_batch_id)
);

CREATE TABLE batch_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processing_batch_id uuid NOT NULL,
  issuer_company_id uuid NOT NULL,
  customer_id uuid,
  source_row_number integer NOT NULL CHECK (source_row_number > 0),
  source_payload jsonb NOT NULL CHECK (jsonb_typeof(source_payload) = 'object'),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN (
      'pending', 'processing', 'proposal_ready', 'review_required', 'approved',
      'rejected', 'needs_input', 'failed'
    )
  ),
  error_code varchar(80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (processing_batch_id, issuer_company_id)
    REFERENCES processing_batches (id, issuer_company_id) ON DELETE RESTRICT,
  FOREIGN KEY (customer_id, issuer_company_id)
    REFERENCES customers (id, issuer_company_id) ON DELETE RESTRICT,
  UNIQUE (processing_batch_id, source_row_number),
  UNIQUE (id, processing_batch_id),
  UNIQUE (id, processing_batch_id, issuer_company_id)
);

CREATE INDEX idx_users_role_status ON users (role, status);
CREATE INDEX idx_issuer_companies_status ON issuer_companies (status, display_name);
CREATE INDEX idx_customers_search ON customers (issuer_company_id, is_active, lower(display_name));
CREATE INDEX idx_products_search ON products (issuer_company_id, is_active, lower(display_name));
CREATE INDEX idx_imported_files_uploader ON imported_files (uploaded_by_user_id, uploaded_at DESC);
CREATE INDEX idx_imported_files_content_hash ON imported_files (content_sha256);
CREATE INDEX idx_processing_batches_company_status
  ON processing_batches (issuer_company_id, status, created_at DESC);
CREATE INDEX idx_processing_batches_file ON processing_batches (imported_file_id);
CREATE INDEX idx_processing_batches_creator ON processing_batches (created_by_user_id, created_at DESC);
CREATE INDEX idx_generation_jobs_batch_status
  ON generation_jobs (processing_batch_id, status, created_at DESC);
CREATE INDEX idx_batch_items_batch_status
  ON batch_items (processing_batch_id, status, source_row_number);
CREATE INDEX idx_batch_items_customer ON batch_items (customer_id, issuer_company_id);
