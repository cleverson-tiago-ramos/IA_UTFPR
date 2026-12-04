---
name: typescript
description: 'Aplique TypeScript estrito, modelagem de tipos, contratos compartilhados e validação runtime no front-end e back-end do FiscalAI.'
---

# TypeScript no FiscalAI

## Diretrizes

- Use `strict` e evite `any`; prefira tipos discriminados para estados e resultados.
- Tipos compartilhados documentam contratos, mas não devem criar dependência acoplada entre runtime do front e back.
- Valide entrada externa com Zod e derive tipos quando isso evitar divergência.
- Trate `unknown` nas fronteiras, erros explicitamente e nulabilidade sem coerções inseguras.
- Mantenha dependências de domínio independentes de Express, React, ORM e provedor de IA.
- Não adicionar lógica tributária nem dados reais ao compilar tipos ou exemplos.

## Fluxo

1. Identifique fronteiras entre módulos.
2. Modele estados válidos e transições explícitas.
3. Valide contratos em runtime.
4. Garanta que typecheck e testes acompanhem alterações de contrato.
