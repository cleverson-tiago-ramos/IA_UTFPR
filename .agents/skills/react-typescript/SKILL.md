---
name: react-typescript
description: 'Projete a interface web React, Vite, TypeScript e SCSS do FiscalAI com módulos por funcionalidade, acessibilidade e contratos tipados de API.'
---

# React, Vite e TypeScript

## Diretrizes

- Estruture por funcionalidades e mantenha componentes de apresentação separados de hooks e serviços de API.
- Use TypeScript estrito e schemas Zod para dados externos; tipos não substituem validação em runtime.
- Centralize cliente HTTP, estados de carregamento/erro e mapeamento de contratos.
- SCSS modular, tokens compartilhados, responsividade e acessibilidade por teclado/semântica.
- Não coloque chaves, regras fiscais ou lógica de autoridade no navegador.
- Fluxo de aprovação deve ser explícito, mostrar diferenças/avisos e nunca sugerir emissão real.

## Fluxo

1. Leia contratos de API e requisitos de UX.
2. Defina componentes e estado mínimo.
3. Cubra estados vazios, carregando, falha e confirmação.
4. Teste componentes com Vitest e validação acessível.
