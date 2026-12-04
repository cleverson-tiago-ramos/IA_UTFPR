# Roadmap do FiscalAI

Este roadmap prioriza decisões e evidências antes de implementar domínio. As fases são incrementais; nenhuma autoriza emissão fiscal real.

## Fase 0 — Arquitetura e governança (concluída; validação externa pendente)

- [x] Consolidar limites do produto, stack, arquitetura proposta e skills de desenvolvimento.
- [x] Definir contratos conceituais de agentes, requisitos e critérios iniciais de avaliação.
- [ ] Validar documentos com orientador/equipe e registrar decisões pendentes.
- [ ] Aprovar vocabulário de demonstração, política de dados sintéticos e retenção.

**Saída:** arquitetura/requisitos versionados e backlog de decisões sem dependências não esclarecidas.

## Fase 1 — Fundação técnica (concluída)

- [x] Criar aplicações npm separadas com lockfiles, TypeScript strict, ESLint, Prettier, Vitest e scripts de desenvolvimento/build/produção.
- [x] Configurar React + Vite + SCSS + React Router + Axios + TanStack Query + Lucide React; `strictPort` ativo em `5175`.
- [x] Configurar Express + TSX + Zod + Dotenv + Helmet + CORS + Pino + pg + ioredis + BullMQ + Swagger/OpenAPI + Supertest; API em loopback na porta `3005`.
- [x] Criar layout administrativo responsivo com navegação, páginas vazias, estado de conectividade, sidebar recolhível e temas claro/escuro; sem indicadores fictícios.
- [x] Criar Compose local para PostgreSQL 17/pgvector e Redis, healthchecks, volumes nomeados, rede exclusiva e portas loopback `5435`/`6385`.
- [x] Criar configuração de ambiente de exemplo, ignorar `.env` e preservar `.tool-versions`.
- [x] Criar executor de migrations com transação, registro de aplicação e checksum; migration inicial habilita `vector` sem tabelas de negócio.
- [x] Implementar `app.ts`/`server.ts`, logs estruturados, request ID, tratamento global de erro, encerramento gracioso e health/readiness/OpenAPI.

**Gate:** aprovado nesta execução local; os resultados registrados abaixo descrevem o ambiente testado e não indicam prontidão para produção.

### Resultados observados em 04/12/2026

- **Instalação npm:** concluída nas duas aplicações; auditorias reportaram 0 vulnerabilidades.
- **Typecheck, ESLint, build e Prettier:** aprovados em back-end e front-end.
- **Vitest:** back-end 4/4; front-end 1/1.
- **Docker Compose:** configuração validada; containers `fiscalai-postgres` e `fiscalai-redis` saudáveis.
- **Migration/pgvector:** aplicada e ignorada na reexecução; `vector` versão `0.8.7` confirmada.
- **Health/readiness/Swagger:** liveness 200, readiness 200 com ambos serviços e Swagger 200.
- **Integração front-end/API:** Vite 200, proxy 200 e conectividade visual confirmada no navegador.
- **IA/Ollama:** nenhuma chamada, inicialização ou download; `OLLAMA_BASE_URL` é apenas configuração futura.

Comandos de instalação/execução, portas e variáveis estão em `README.md`. PostgreSQL/Redis permanecem iniciados pelo Compose; front-end e API são processos nativos do macOS.

## Fase 2 — Modelagem de dados e persistência (concluída)

- [x] Preservar migrations anteriores e adicionar migrations versionadas para usuários, empresas, clientes, produtos, arquivos, lotes, jobs e itens.
- [x] Modelar agentes, prompts/versões, perfis de embedding, execuções, propostas, documentos/chunks da base de conhecimento, validações, revisões, documentos fiscais simulados/itens, avaliações e auditoria.
- [x] Aplicar UUID, FKs compostas de escopo, constraints, índices, timestamps com timezone e `NUMERIC` para valores financeiros.
- [x] Configurar `vector` sem dimensão global e validar dimensão por perfil/modelo selecionado.
- [x] Implementar repositories `pg`, schemas Zod, paginação, filtros, transações e erros persistentes tipados.
- [x] Criar seed transacional e idempotente, limitado ao ambiente/banco local de desenvolvimento.
- [x] Garantir no banco que proposta revisada é imutável, revisões/auditoria são append-only e documento `approved_demo` exige review de revisor autorizado.
- [x] Testar migration/reexecução, constraints, integridade, transação/rollback, paginação, repositories, seed e dimensão de vetor em banco `fiscalai_test` isolado.
- [x] Criar `docs/ER_DIAGRAM.md` e atualizar documentação do schema e dos comandos.

**Validação observada:** migrations 002–004 aplicadas no banco local do FiscalAI; reexecução ignorou todas; extensão `vector` presente. Suíte PostgreSQL isolada: 11 testes passaram. Typecheck, ESLint, Prettier, suíte unitária (4 testes) e build do back-end aprovados; typecheck, ESLint, Prettier, testes (1) e build do front-end aprovados. Os resultados completos da execução atual estão registrados no relatório final desta etapa.

Inspeção do schema local encontrou 23 tabelas de domínio/configuração/auditoria, 35 FKs e 24 triggers. O seed foi executado duas vezes no banco local: 1 usuário, 2 empresas, 3 clientes, 3 produtos, 2 agentes e 2 prompts; zero execuções e zero documentos simulados.

**Fora do escopo ainda:** endpoints CRUD, importação/armazenamento de arquivos, execução BullMQ, transições de negócio, agentes de runtime, RAG, avaliação executável e processamento fiscal em lote.

## Fase 3 — Dados sintéticos e processamento assíncrono

- Definir schema demonstrativo e gerador/fixtures sintéticas revisadas.
- Implementar submissão e consulta de lote com API versionada.
- Conectar producer/worker BullMQ com idempotência, progresso, timeout e retry limitado.
- Criar UI de lote e estados de processamento.

**Gate:** fluxo API→fila→worker→PostgreSQL validado em testes; sem IA ou emissão.

## Fase 4 — IA estruturada e guardrails

- Avaliar baseline com modelo simulado e conjunto congelado.
- Implementar adaptador LangChain.js e provedor configurável OpenAI/Ollama.
- Implementar primeiro grafo LangGraph.js tipado, prompt versionado, saída Zod e abstenção.
- Adicionar validação determinística e testes adversariais.

**Gate:** schema, idempotência, ausência de evidência e segurança crítica aprovados.

## Fase 5 — RAG e avaliação

- Aprovar corpus sintético/editorial e registrar proveniência/licença.
- Implementar ingestão, chunking, embeddings, pgvector e filtros.
- Medir recall@k/MRR, groundedness, precisão de citações e comparação sem RAG.
- Criar painel/relatório de avaliações e regressões.

**Gate:** benchmark versionado, métricas reproduzíveis e decisões documentadas; nenhuma regra fiscal inventada.

## Fase 6 — Revisão humana e demonstração ponta a ponta

- Implementar tela de revisão com evidências, incertezas, diferenças, aprovar/rejeitar.
- Persistir eventos de decisão e impedir finalização sem aprovação autorizada.
- Identificar rascunhos e exportações como fictícios e demonstrativos.
- Demonstrar o fluxo e coletar feedback acadêmico.

**Gate:** aprovação humana em 100% dos itens finalizados; testes comprovam inexistência de caminho de emissão/transmissão.

## Fase 7 — Endurecimento e entrega acadêmica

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
