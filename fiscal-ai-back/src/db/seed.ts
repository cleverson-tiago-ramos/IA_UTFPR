import type { PoolClient } from 'pg';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../infrastructure/logger.js';
import { pool } from '../infrastructure/database/pool.js';
import { withTransaction } from '../shared/persistence/transaction.js';

type SeedExecutor = Pick<PoolClient, 'query'>;

const seedUser = {
  displayName: 'Operador de Demonstração',
  email: 'operador.demo@fiscalai.invalid',
  role: 'operator',
};

const companies = [
  { demoCode: 'EMPRESA-DEMO-001', displayName: 'Aurora Comércio Demonstrativo Ltda.' },
  { demoCode: 'EMPRESA-DEMO-002', displayName: 'Horizonte Serviços Demonstrativos Ltda.' },
] as const;

const customers = [
  { companyCode: 'EMPRESA-DEMO-001', code: 'CLIENTE-DEMO-001', name: 'Cliente Demonstração Um' },
  { companyCode: 'EMPRESA-DEMO-001', code: 'CLIENTE-DEMO-002', name: 'Cliente Demonstração Dois' },
  { companyCode: 'EMPRESA-DEMO-002', code: 'CLIENTE-DEMO-003', name: 'Cliente Demonstração Três' },
] as const;

const products = [
  {
    companyCode: 'EMPRESA-DEMO-001',
    code: 'PRODUTO-DEMO-001',
    name: 'Item de Demonstração A',
    price: '12.5000',
  },
  {
    companyCode: 'EMPRESA-DEMO-001',
    code: 'PRODUTO-DEMO-002',
    name: 'Item de Demonstração B',
    price: '27.9900',
  },
  {
    companyCode: 'EMPRESA-DEMO-002',
    code: 'SERVICO-DEMO-001',
    name: 'Serviço de Demonstração A',
    price: '85.0000',
  },
] as const;

const agentDefinitions = [
  {
    key: 'input-normalizer',
    name: 'Normalizador de Entrada (configuração)',
    responsibility: 'Configuração demonstrativa para normalização futura de dados fornecidos.',
  },
  {
    key: 'proposal-drafter',
    name: 'Propositor de Rascunho (configuração)',
    responsibility: 'Configuração demonstrativa para propostas futuras sujeitas a revisão humana.',
  },
] as const;

const promptDefinitions = [
  {
    key: 'normalize-synthetic-input',
    name: 'Normalização de dados sintéticos',
    description: 'Metadados de prompt; o corpo executável não é incluído nesta etapa.',
    metadata: { lifecycle: 'not_implemented', dataClass: 'synthetic_only' },
  },
  {
    key: 'draft-proposal-structured',
    name: 'Proposta estruturada demonstrativa',
    description: 'Metadados de prompt; não contém instrução tributária nem chamada de modelo.',
    metadata: {
      lifecycle: 'not_implemented',
      dataClass: 'synthetic_only',
      humanReviewRequired: true,
    },
  },
] as const;

export async function seedDevelopmentData(executor: SeedExecutor): Promise<void> {
  const userResult = await executor.query<{ id: string }>(
    `INSERT INTO users (display_name, email, role, status)
     VALUES ($1, $2, $3, 'active')
     ON CONFLICT (email) DO UPDATE
       SET display_name = EXCLUDED.display_name,
           role = EXCLUDED.role,
           status = 'active'
     RETURNING id`,
    [seedUser.displayName, seedUser.email, seedUser.role],
  );
  const userId = userResult.rows[0]?.id;
  if (!userId) throw new Error('Seed não conseguiu obter o usuário sintético.');

  const companyIds = new Map<string, string>();
  for (const company of companies) {
    const result = await executor.query<{ id: string }>(
      `INSERT INTO issuer_companies (demo_code, display_name, created_by_user_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (demo_code) DO UPDATE SET display_name = EXCLUDED.display_name
       RETURNING id`,
      [company.demoCode, company.displayName, userId],
    );
    const id = result.rows[0]?.id;
    if (!id) throw new Error('Seed não conseguiu obter uma empresa sintética.');
    companyIds.set(company.demoCode, id);
  }

  for (const customer of customers) {
    const companyId = companyIds.get(customer.companyCode);
    if (!companyId) throw new Error('Configuração sintética de empresa não encontrada.');
    await executor.query(
      `INSERT INTO customers (issuer_company_id, customer_code, display_name, contact_email)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (issuer_company_id, customer_code) DO UPDATE
         SET display_name = EXCLUDED.display_name,
             contact_email = EXCLUDED.contact_email,
             is_active = true`,
      [companyId, customer.code, customer.name, `${customer.code.toLowerCase()}@example.invalid`],
    );
  }

  for (const product of products) {
    const companyId = companyIds.get(product.companyCode);
    if (!companyId) throw new Error('Configuração sintética de empresa não encontrada.');
    await executor.query(
      `INSERT INTO products (issuer_company_id, product_code, display_name, description, unit_price)
       VALUES ($1, $2, $3, $4, $5::numeric)
       ON CONFLICT (issuer_company_id, product_code) DO UPDATE
         SET display_name = EXCLUDED.display_name,
             description = EXCLUDED.description,
             unit_price = EXCLUDED.unit_price,
             is_active = true`,
      [
        companyId,
        product.code,
        product.name,
        'Registro fictício para demonstração acadêmica.',
        product.price,
      ],
    );
  }

  for (const agent of agentDefinitions) {
    await executor.query(
      `INSERT INTO ai_agents (agent_key, display_name, responsibility, status, configuration)
       VALUES ($1, $2, $3, 'draft', $4::jsonb)
       ON CONFLICT (agent_key) DO UPDATE
         SET display_name = EXCLUDED.display_name,
             responsibility = EXCLUDED.responsibility,
             status = 'draft',
             configuration = EXCLUDED.configuration`,
      [
        agent.key,
        agent.name,
        agent.responsibility,
        JSON.stringify({ enabled: false, runtimeImplemented: false }),
      ],
    );
  }

  for (const prompt of promptDefinitions) {
    const promptResult = await executor.query<{ id: string }>(
      `INSERT INTO prompts (prompt_key, display_name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (prompt_key) DO UPDATE
         SET display_name = EXCLUDED.display_name,
             description = EXCLUDED.description
       RETURNING id`,
      [prompt.key, prompt.name, prompt.description],
    );
    const promptId = promptResult.rows[0]?.id;
    if (!promptId) throw new Error('Seed não conseguiu obter metadados do prompt.');

    await executor.query(
      `INSERT INTO prompt_versions (prompt_id, version, status, template_body, metadata)
       VALUES ($1, 1, 'draft', NULL, $2::jsonb)
       ON CONFLICT (prompt_id, version) DO UPDATE
         SET status = 'draft', template_body = NULL, metadata = EXCLUDED.metadata`,
      [promptId, JSON.stringify(prompt.metadata)],
    );
  }
}

function assertDevelopmentDatabase(): void {
  if (env.NODE_ENV !== 'development') {
    throw new Error('Seed bloqueado: NODE_ENV precisa ser development.');
  }

  const databaseUrl = new URL(env.DATABASE_URL);
  const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));
  if (
    !['127.0.0.1', 'localhost', '[::1]'].includes(databaseUrl.hostname) ||
    databaseUrl.port !== '5435'
  ) {
    throw new Error(
      'Seed bloqueado: DATABASE_URL deve apontar para o PostgreSQL local do FiscalAI.',
    );
  }

  if (!['fiscalai', 'fiscalai_dev'].includes(databaseName)) {
    throw new Error('Seed bloqueado: DATABASE_URL não aponta para um banco local permitido.');
  }
}

async function main(): Promise<void> {
  assertDevelopmentDatabase();
  await withTransaction(pool, seedDevelopmentData);
  logger.info('Seed sintético de desenvolvimento concluído; nenhuma execução de IA foi criada.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void main()
    .catch((error: unknown) => {
      logger.error(
        { errorType: error instanceof Error ? error.name : 'UnknownError' },
        'Falha ao executar seed sintético',
      );
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
