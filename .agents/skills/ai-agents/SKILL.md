---
name: ai-agents
description: 'Projete e revise agentes de IA do produto FiscalAI, seus papéis, estado, contratos, limites de autonomia e handoffs entre agentes.'
---

# Agentes de IA do produto FiscalAI

## Escopo

Esta Skill orienta desenvolvimento e revisão técnica dos agentes executados pelo FiscalAI. Não representa um agente executável e não deve ser confundida com os agentes do grafo LangGraph.

## Diretrizes

- Um agente por responsabilidade explícita; prefira fluxo determinístico quando não houver necessidade de decisão probabilística.
- Compartilhe estado tipado e mínimo, com identificadores de correlação e referências rastreáveis.
- Contratos de entrada/saída devem ser versionados, validados com Zod e independentes do fornecedor do modelo.
- Agentes não podem emitir, transmitir ou afirmar que emitiram documentos fiscais.
- Encaminhe inconsistências e baixa confiança para revisão humana; nunca resolva lacunas inventando dados.
- Respeite privacidade, minimização de dados, limites de contexto e logs sem segredos.
- Torne retries idempotentes e diferencie erro transitório de erro de domínio.

## Fluxo

1. Leia `docs/AGENTS_ARCHITECTURE.md` e `docs/AI_CONCEPTS.md`.
2. Defina objetivo, contrato, dados permitidos, ferramentas e condições de parada.
3. Valide entrada e saída com schemas; mantenha proveniência de cada sugestão.
4. Teste handoffs, falhas, prompt injection, timeout e execução repetida.
5. Atualize contratos, avaliação e documentação junto com a mudança.
