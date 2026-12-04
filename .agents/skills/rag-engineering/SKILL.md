---
name: rag-engineering
description: 'Projete pipelines RAG com embeddings, pgvector, recuperação rastreável, filtros de metadados e citações verificáveis no FiscalAI.'
---

# RAG e embeddings

## Diretrizes

- RAG não transforma texto recuperado em verdade; restrinja corpus a conteúdo sintético ou editorialmente aprovado.
- Preserve fonte, versão, data de ingestão, seção, hash e identificadores de chunk para proveniência.
- Aplique filtros de tenant/permissão antes da busca, limite contexto e evite retornar conteúdo irrelevante.
- Registre modelo e dimensão do embedding; mudanças incompatíveis exigem reindexação controlada.
- Resposta deve distinguir evidência, inferência e ausência de evidência; citações precisam apontar para chunks existentes.
- Teste recall/precision@k, groundedness, ataques em conteúdo indexado e respostas sem resultados.

## Fluxo

1. Ingestão e revisão de fontes.
2. Normalização e chunking reproduzíveis.
3. Embedding e indexação com metadados.
4. Recuperação com filtros, reranking opcional e limite explícito.
5. Avaliação offline antes de atualizar corpus ou modelo.
