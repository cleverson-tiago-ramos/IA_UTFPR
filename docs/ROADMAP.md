# Roadmap do FiscalAI

Este roadmap prioriza decisões e evidências antes de implementar domínio. As fases são incrementais; nenhuma autoriza emissão fiscal real.

## Fase 0 — Arquitetura e governança (atual)
- [x] Consolidar limites do produto, stack, arquitetura proposta e skills de desenvolvimento.
- [x] Definir contratos conceituais de agentes, requisitos e critérios iniciais de avaliação.
- [ ] Validar documentos com orientador/equipe e registrar decisões pendentes.
- [ ] Aprovar vocabulário de demonstração, política de dados sintéticos e retenção.

**Saída:** arquitetura/requisitos versionados e backlog de decisões sem dependências não esclarecidas.

## Fase 1 — Fundação técnica
- Criar workspace TypeScript e comandos de lint, typecheck e Vitest.
- Configurar React + Vite + SCSS e Express; manter módulos separados.
- Criar Docker Compose de desenvolvimento para PostgreSQL/pgvector e Redis, com healthchecks e exemplos de ambiente sem segredos.
- Criar contratos Zod, logging redigido, tratamento de erro e health endpoints.
- Definir e testar migrações iniciais; decidir acesso a dados sem acoplar domínio.

**Gate:** boot reproduzível localmente, testes base passando, nenhuma credencial commitada.

## Fase 2 — Dados sintéticos e processamento assíncrono
- Definir schema demonstrativo e gerador/fixtures sintéticas revisadas.
- Implementar submissão e consulta de lote com API versionada.
- Conectar producer/worker BullMQ com idempotência, progresso, timeout e retry limitado.
- Criar UI de lote e estados de processamento.

**Gate:** fluxo API→fila→worker→PostgreSQL validado em testes; sem IA ou emissão.

## Fase 3 — IA estruturada e guardrails
- Avaliar baseline com modelo simulado e conjunto congelado.
- Implementar adaptador LangChain.js e provedor configurável OpenAI/Ollama.
- Implementar primeiro grafo LangGraph.js tipado, prompt versionado, saída Zod e abstenção.
- Adicionar validação determinística e testes adversariais.

**Gate:** schema, idempotência, ausência de evidência e segurança crítica aprovados.

## Fase 4 — RAG e avaliação
- Aprovar corpus sintético/editorial e registrar proveniência/licença.
- Implementar ingestão, chunking, embeddings, pgvector e filtros.
- Medir recall@k/MRR, groundedness, precisão de citações e comparação sem RAG.
- Criar painel/relatório de avaliações e regressões.

**Gate:** benchmark versionado, métricas reproduzíveis e decisões documentadas; nenhuma regra fiscal inventada.

## Fase 5 — Revisão humana e demonstração ponta a ponta
- Implementar tela de revisão com evidências, incertezas, diferenças, aprovar/rejeitar.
- Persistir eventos de decisão e impedir finalização sem aprovação autorizada.
- Identificar rascunhos e exportações como fictícios e demonstrativos.
- Demonstrar o fluxo e coletar feedback acadêmico.

**Gate:** aprovação humana em 100% dos itens finalizados; testes comprovam inexistência de caminho de emissão/transmissão.

## Fase 6 — Endurecimento e entrega acadêmica
- Testes de integração, segurança, acessibilidade, carga controlada e recuperação de falha.
- Documentar limitações, arquitetura real versus proposta, benchmark e reprodutibilidade.
- Revisar dependências, retenção, observabilidade e segurança antes de compartilhar demonstração.
- Preparar apresentação, dados de demonstração e relatório de avaliação.

**Gate:** critérios de `docs/REQUIREMENTS.md` atendidos e riscos/pêndencias declarados.

## Backlog de decisões

- Autenticação e papéis; operação multiusuário ou exclusivamente local.
- Schema de entrada demonstrativo e tamanhos/limites de lote.
- Acesso SQL/ORM, migrações e estratégia de pool.
- Modelo e embedding por provedor, dimensão, hardware e baseline.
- Política de retenção para dados, prompts, vetores, checkpoint e auditoria.
- Licenças/fontes autorizadas para corpus e benchmark.
- Telemetria, limites de custo e orçamento de execução.
