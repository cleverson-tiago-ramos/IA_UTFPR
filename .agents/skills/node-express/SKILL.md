---
name: node-express
description: 'Projete APIs e workers Node.js/Express em TypeScript para o FiscalAI, com camadas modulares, validação Zod, erros consistentes e testes.'
---

# Node.js, Express e TypeScript

## Diretrizes

- Use monólito modular: rotas/adaptadores, casos de uso, domínio e infraestrutura com dependências direcionadas para dentro.
- Controllers traduzem HTTP; regras e orquestração ficam em casos de uso, sem lógica de negócio em rotas.
- Valide toda entrada externa com Zod, autentique/autorização conforme escopo futuro e aplique limites de requisição.
- Retorne erros estáveis com `code`, mensagem segura e `requestId`; não exponha stack trace nem segredo.
- BullMQ é executado em worker separado da API; handlers devem ser idempotentes.
- Teste casos de uso unitariamente e HTTP com Vitest/Supertest.

## Fluxo

1. Inspecione módulos e convenções existentes.
2. Especifique contrato HTTP antes de implementar.
3. Injete dependências por interfaces.
4. Cubra sucesso, validação, autorização, timeout e falha de dependência.
