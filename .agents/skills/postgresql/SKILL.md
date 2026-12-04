---
name: postgresql
description: 'Modele PostgreSQL e pgvector no FiscalAI com migrações versionadas, integridade relacional, busca vetorial e dados sintéticos.'
---

# PostgreSQL e pgvector

## Diretrizes

- Use migrações versionadas e reversíveis quando possível; constraints são parte da integridade do domínio.
- Use transações para mudanças de estado relacionadas e índices justificados por consultas previstas.
- Documente dimensão/tipo do embedding conforme modelo escolhido; não fixe dimensão sem validar o provedor.
- Separe documentos de origem, chunks, embeddings, metadados e proveniência; não indexe conteúdo não aprovado.
- Use parâmetros SQL, privilégios mínimos e dados sintéticos.
- Guarde apenas o necessário; aplique política de retenção a prompts, saídas e rastros.

## Fluxo

1. Consulte `docs/DATABASE.md` e confirme requisitos de consulta.
2. Defina chaves, constraints, índices e estratégia de migração.
3. Teste integridade, concorrência e consulta vetorial.
4. Não descreva conteúdo recuperado como fonte legal sem aprovação editorial.
