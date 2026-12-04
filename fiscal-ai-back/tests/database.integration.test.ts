import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { runMigrations } from '../src/db/migrate.js';
import { seedDevelopmentData } from '../src/db/seed.js';
import { createIssuerCompanyRepository } from '../src/modules/companies/company.repository.js';
import { createCustomerRepository } from '../src/modules/customers/customer.repository.js';
import { createProductRepository } from '../src/modules/products/product.repository.js';
import { createProcessingBatchRepository } from '../src/modules/batches/batch.repository.js';
import { createHumanReviewRepository } from '../src/modules/reviews/human-review.repository.js';
import { PersistenceError } from '../src/shared/persistence/persistence-error.js';
import { withTransaction } from '../src/shared/persistence/transaction.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const describeDatabase = testDatabaseUrl ? describe : describe.skip;

if (testDatabaseUrl) {
  const databaseName = decodeURIComponent(new URL(testDatabaseUrl).pathname.slice(1));
  if (databaseName !== 'fiscalai_test') {
    throw new Error('TEST_DATABASE_URL deve apontar exclusivamente para o banco fiscalai_test.');
  }
}

describeDatabase('PostgreSQL repositories and migrations (isolated test database)', () => {
  const { Pool } = pg;
  const pool = new Pool({ connectionString: testDatabaseUrl, max: 4 });
  const companies = createIssuerCompanyRepository(pool);
  const customers = createCustomerRepository(pool);
  const products = createProductRepository(pool);
  const batches = createProcessingBatchRepository(pool);
  const reviews = createHumanReviewRepository(pool);

  beforeAll(async () => {
    await runMigrations(pool, new URL('../migrations/', import.meta.url).pathname);
    await runMigrations(pool, new URL('../migrations/', import.meta.url).pathname);
  });

  beforeEach(async () => {
    await pool.query(`
      TRUNCATE TABLE
        audit_logs, ai_evaluation_cases, ai_evaluation_runs, simulated_fiscal_document_items,
        simulated_fiscal_documents, human_reviews, validation_results, knowledge_chunks,
        knowledge_documents, draft_proposals, agent_executions, prompt_versions, prompts,
        embedding_profiles, ai_agents, batch_items, generation_jobs, processing_batches,
        imported_files, products, customers, issuer_companies, users
      RESTART IDENTITY CASCADE
    `);
  });

  afterAll(async () => {
    await pool.end();
  });

  async function createUser(role: 'operator' | 'reviewer' | 'admin' = 'operator'): Promise<string> {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO users (display_name, email, role)
       VALUES ($1, $2, $3) RETURNING id`,
      [`Usuário Sintético ${role}`, `${randomUUID()}@fiscalai.invalid`, role],
    );
    return result.rows[0]!.id;
  }

  async function createCompany(code = `EMPRESA-${randomUUID()}`): Promise<string> {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO issuer_companies (demo_code, display_name) VALUES ($1, $2) RETURNING id`,
      [code, 'Empresa Sintética de Teste'],
    );
    return result.rows[0]!.id;
  }

  async function createApprovalFixture(decision: 'approved' | 'rejected' = 'approved') {
    const reviewerId = await createUser('reviewer');
    const companyId = await createCompany();
    const batchResult = await pool.query<{ id: string }>(
      `INSERT INTO processing_batches (issuer_company_id, created_by_user_id, schema_version)
       VALUES ($1, $2, 'test-v1') RETURNING id`,
      [companyId, reviewerId],
    );
    const batchId = batchResult.rows[0]!.id;
    const jobResult = await pool.query<{ id: string }>(
      `INSERT INTO generation_jobs (processing_batch_id) VALUES ($1) RETURNING id`,
      [batchId],
    );
    const jobId = jobResult.rows[0]!.id;
    const itemResult = await pool.query<{ id: string }>(
      `INSERT INTO batch_items (processing_batch_id, issuer_company_id, source_row_number, source_payload)
       VALUES ($1, $2, 1, '{}'::jsonb) RETURNING id`,
      [batchId, companyId],
    );
    const itemId = itemResult.rows[0]!.id;
    const agentResult = await pool.query<{ id: string }>(
      `INSERT INTO ai_agents (agent_key, display_name, responsibility)
       VALUES ($1, 'Agente de teste', 'Fixture técnica sintética') RETURNING id`,
      [`agent-${randomUUID()}`],
    );
    const executionResult = await pool.query<{ id: string }>(
      `INSERT INTO agent_executions (ai_agent_id, generation_job_id, processing_batch_id, batch_item_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [agentResult.rows[0]!.id, jobId, batchId, itemId],
    );
    const executionId = executionResult.rows[0]!.id;
    const proposalHash = 'a'.repeat(64);
    const proposalResult = await pool.query<{ id: string }>(
      `INSERT INTO draft_proposals (
         batch_item_id, agent_execution_id, proposal_version, schema_version, proposal_payload, proposal_sha256
       ) VALUES ($1, $2, 1, 'test-v1', '{}'::jsonb, $3) RETURNING id`,
      [itemId, executionId, proposalHash],
    );
    const proposalId = proposalResult.rows[0]!.id;
    const reviewResult = await pool.query<{ id: string }>(
      `INSERT INTO human_reviews (
         draft_proposal_id, proposal_version, reviewer_user_id, decision, reviewed_proposal_sha256
       ) VALUES ($1, 1, $2, $3, $4) RETURNING id`,
      [proposalId, reviewerId, decision, proposalHash],
    );

    return {
      companyId,
      batchId,
      itemId,
      executionId,
      proposalId,
      reviewId: reviewResult.rows[0]!.id,
    };
  }

  it('applies each migration exactly once and leaves checksums stable on rerun', async () => {
    const result = await pool.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM fiscalai_schema_migrations',
    );
    expect(Number(result.rows[0]?.count)).toBe(4);
    const vector = await pool.query<{ extversion: string }>(
      "SELECT extversion FROM pg_extension WHERE extname = 'vector'",
    );
    expect(vector.rows[0]?.extversion).toBeTruthy();
  });

  it('creates catalog records using parameterized queries and returns a stable page', async () => {
    const companyId = await createCompany();
    await customers.create({
      issuerCompanyId: companyId,
      customerCode: 'C-1',
      displayName: 'Cliente Alfa',
    });
    await customers.create({
      issuerCompanyId: companyId,
      customerCode: 'C-2',
      displayName: 'Cliente Beta',
    });
    await customers.create({
      issuerCompanyId: companyId,
      customerCode: 'C-3',
      displayName: 'Cliente Gama',
    });

    const page = await customers.list({ issuerCompanyId: companyId, limit: 2, offset: 1 });
    expect(page.total).toBe(3);
    expect(page.items).toHaveLength(2);
    expect(page.items[0]?.displayName).toBe('Cliente Beta');
    expect(page.hasMore).toBe(false);

    const injectionLikeSearch = await customers.list({
      issuerCompanyId: companyId,
      search: "' OR 1=1; DROP TABLE customers; --",
      limit: 10,
      offset: 0,
    });
    expect(injectionLikeSearch.items).toHaveLength(0);
    const tableStillExists = await pool.query(
      "SELECT to_regclass('public.customers') AS table_name",
    );
    expect(tableStillExists.rows[0]?.table_name).toBe('customers');
  });

  it('stores monetary values as exact decimal strings', async () => {
    const companyId = await createCompany();
    const product = await products.create({
      issuerCompanyId: companyId,
      productCode: 'SINTETICO-001',
      displayName: 'Produto Sintético',
      unitPrice: '0.1000',
    });
    expect(product.unitPrice).toBe('0.1000');
  });

  it('rejects cross-company customer references with a foreign key', async () => {
    const userId = await createUser();
    const companyA = await createCompany();
    const companyB = await createCompany();
    const customer = await customers.create({
      issuerCompanyId: companyA,
      customerCode: 'CLIENTE-A',
      displayName: 'Cliente Sintético A',
    });
    const batch = await batches.create({
      issuerCompanyId: companyB,
      createdByUserId: userId,
      schemaVersion: 'test-v1',
    });

    await expect(
      pool.query(
        `INSERT INTO batch_items (processing_batch_id, issuer_company_id, customer_id, source_row_number, source_payload)
         VALUES ($1, $2, $3, 1, '{}'::jsonb)`,
        [batch.id, companyB, customer.id],
      ),
    ).rejects.toMatchObject({ code: '23503' });
  });

  it('rolls back all work in a failed transaction', async () => {
    const code = `ROLLBACK-${randomUUID()}`;
    await expect(
      withTransaction(pool, async (client) => {
        await companies.create(
          { demoCode: code, displayName: 'Empresa que será revertida' },
          client,
        );
        throw new Error('falha simulada');
      }),
    ).rejects.toBeInstanceOf(PersistenceError);

    expect(await companies.list({ limit: 10, offset: 0, search: code })).toMatchObject({
      total: 0,
      items: [],
    });
  });

  it('supports parameterized catalog filters and issuer scoping', async () => {
    const companyId = await createCompany();
    await products.create({
      issuerCompanyId: companyId,
      productCode: 'P-A',
      displayName: 'Produto A',
      unitPrice: '10.2500',
    });
    await products.create({
      issuerCompanyId: companyId,
      productCode: 'P-B',
      displayName: 'Produto B',
      unitPrice: '21.5000',
    });
    const page = await products.list({
      issuerCompanyId: companyId,
      search: 'Produto B',
      limit: 1,
      offset: 0,
    });
    expect(page.total).toBe(1);
    expect(page.items[0]?.productCode).toBe('P-B');
  });

  it('validates embedding vectors against the selected profile without fixing a global dimension', async () => {
    const profile = await pool.query<{ id: string }>(
      `INSERT INTO embedding_profiles (provider, model_name, model_version, vector_dimensions, status)
       VALUES ('ollama', 'synthetic-test-model', 'test-v1', 3, 'active')
       RETURNING id`,
    );
    const document = await pool.query<{ id: string }>(
      `INSERT INTO knowledge_documents (document_key, title, source_kind, source_version)
       VALUES ($1, 'Documento sintético', 'synthetic', 'test-v1') RETURNING id`,
      [`DOC-${randomUUID()}`],
    );

    await pool.query(
      `INSERT INTO knowledge_chunks (knowledge_document_id, chunk_index, content, embedding_profile_id, embedding)
       VALUES ($1, 0, 'Trecho sintético de teste.', $2, '[1,2,3]'::vector)`,
      [document.rows[0]!.id, profile.rows[0]!.id],
    );

    await expect(
      pool.query(
        `INSERT INTO knowledge_chunks (knowledge_document_id, chunk_index, content, embedding_profile_id, embedding)
         VALUES ($1, 1, 'Dimensão incompatível de teste.', $2, '[1,2]'::vector)`,
        [document.rows[0]!.id, profile.rows[0]!.id],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('requires an authorized human review before a simulated document can be approved', async () => {
    const fixture = await createApprovalFixture('rejected');
    await expect(
      pool.query(
        `INSERT INTO simulated_fiscal_documents (
           processing_batch_id, issuer_company_id, batch_item_id, draft_proposal_id,
           source_agent_execution_id, approval_review_id, demo_reference, document_date, status
         ) VALUES ($1, $2, $3, $4, $5, $6, 'DEMO-TEST-1', CURRENT_DATE, 'approved_demo')`,
        [
          fixture.batchId,
          fixture.companyId,
          fixture.itemId,
          fixture.proposalId,
          fixture.executionId,
          fixture.reviewId,
        ],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('creates an approved demonstration document only with a valid reviewer event', async () => {
    const fixture = await createApprovalFixture('approved');
    const document = await pool.query<{ id: string; is_demonstration: boolean }>(
      `INSERT INTO simulated_fiscal_documents (
         processing_batch_id, issuer_company_id, batch_item_id, draft_proposal_id,
         source_agent_execution_id, approval_review_id, demo_reference, document_date, status
       ) VALUES ($1, $2, $3, $4, $5, $6, 'DEMO-TEST-2', CURRENT_DATE, 'approved_demo')
       RETURNING id, is_demonstration`,
      [
        fixture.batchId,
        fixture.companyId,
        fixture.itemId,
        fixture.proposalId,
        fixture.executionId,
        fixture.reviewId,
      ],
    );
    expect(document.rows[0]?.is_demonstration).toBe(true);

    await expect(
      pool.query('UPDATE draft_proposals SET proposal_payload = $1 WHERE id = $2', [
        '{"changed":true}',
        fixture.proposalId,
      ]),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('seeds only fictional catalog/configuration records and is idempotent', async () => {
    await withTransaction(pool, seedDevelopmentData);
    await withTransaction(pool, seedDevelopmentData);

    const counts = await pool.query<{
      users: string;
      companies: string;
      customers: string;
      products: string;
      agents: string;
      prompts: string;
      runs: string;
      documents: string;
    }>(`
      SELECT
        (SELECT count(*) FROM users)::text AS users,
        (SELECT count(*) FROM issuer_companies)::text AS companies,
        (SELECT count(*) FROM customers)::text AS customers,
        (SELECT count(*) FROM products)::text AS products,
        (SELECT count(*) FROM ai_agents)::text AS agents,
        (SELECT count(*) FROM prompts)::text AS prompts,
        (SELECT count(*) FROM agent_executions)::text AS runs,
        (SELECT count(*) FROM simulated_fiscal_documents)::text AS documents
    `);
    expect(counts.rows[0]).toMatchObject({
      users: '1',
      companies: '2',
      customers: '3',
      products: '3',
      agents: '2',
      prompts: '2',
      runs: '0',
      documents: '0',
    });
  });

  it('rejects human-review inserts from non-reviewer users', async () => {
    const fixture = await createApprovalFixture('approved');
    const operatorId = await createUser('operator');
    await expect(
      reviews.create({
        draftProposalId: fixture.proposalId,
        proposalVersion: 1,
        reviewerUserId: operatorId,
        decision: 'approved',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
