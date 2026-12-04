---
name: ai-evaluation
description: 'Planeje benchmarks, métricas, avaliações humanas e critérios de aceite para modelos, prompts, RAG e fluxos de agentes do FiscalAI.'
---

# Avaliação de IA

## Diretrizes

- Separe avaliação offline, testes automatizados e avaliação humana; registre modelo, versão do prompt, parâmetros e conjunto de dados.
- Use somente exemplos sintéticos ou licenciados, com gabarito revisado e sem dados pessoais reais.
- Avalie exatidão de campos, validade estrutural, groundedness, relevância da recuperação, abstenção, latência e custo.
- Inclua testes adversariais de prompt injection, conteúdo ausente, conflito de fontes e indisponibilidade de ferramentas.
- Não use uma métrica agregada para esconder falha crítica; documente amostra, método e incerteza.
- Critérios em `docs/AI_CONCEPTS.md` são metas iniciais, não resultados medidos.
- Uma avaliação aprovada não substitui aprovação humana para qualquer proposta.

## Fluxo

1. Congelar benchmark e critérios antes da comparação.
2. Executar baseline e guardar resultados reproduzíveis.
3. Revisar casos de erro por severidade e classe.
4. Comparar regressões entre modelos/prompts.
5. Aprovar somente com todos os gates críticos e registrar limitações.
