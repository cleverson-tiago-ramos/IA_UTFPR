---
name: langgraph-js
description: 'Desenhe e mantenha grafos LangGraph.js em TypeScript, incluindo estado tipado, nós, condições, checkpoints e interrupções para revisão humana.'
---

# LangGraph.js

## Diretrizes

- Mantenha grafo pequeno e explícito, com nós de responsabilidade única e transições auditáveis.
- Modele estado com tipos explícitos, dados mínimos e referências a evidências; valide entradas e saídas com Zod.
- Inclua caminhos de erro, abstenção, limite de iterações, timeout e interrupção para human-in-the-loop.
- Não permita que o grafo alcance emissão externa; revisão humana apenas autoriza continuar a demonstração permitida.
- Faça checkpoint e retomada compatíveis com idempotência e política de retenção.
- Teste nós isoladamente e o grafo ponta a ponta com modelos simulados.

## Fluxo

1. Leia o contrato dos agentes em `docs/AGENTS_ARCHITECTURE.md`.
2. Defina estado, nó inicial/final e condições de parada.
3. Adicione tracing sem prompts sensíveis ou credenciais.
4. Teste interrupção, retomada, falha parcial e duplicação de eventos.
