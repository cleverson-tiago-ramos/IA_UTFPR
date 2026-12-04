export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'FiscalAI API',
    version: '0.1.0',
    description:
      'API acadêmica para rascunhos demonstrativos. Não realiza emissão, assinatura ou transmissão fiscal.',
  },
  servers: [{ url: '/' }],
  paths: {
    '/api/v1/health': {
      get: {
        summary: 'Verifica se a API está em execução',
        tags: ['Health'],
        responses: {
          '200': {
            description: 'API disponível',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status', 'service', 'timestamp'],
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'fiscalai-api' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/ready': {
      get: {
        summary: 'Verifica disponibilidade dos serviços essenciais',
        tags: ['Health'],
        responses: {
          '200': { description: 'API e dependências disponíveis' },
          '503': { description: 'Uma ou mais dependências indisponíveis' },
        },
      },
    },
  },
  tags: [{ name: 'Health', description: 'Estado da API e dependências' }],
} as const;
