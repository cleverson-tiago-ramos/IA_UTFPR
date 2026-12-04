# Requisitos do FiscalAI

## 1. Propósito

Sistema acadêmico para demonstrar preparação assistida por IA de **rascunhos fictícios** em lote, com revisão humana e rastreabilidade. Não substitui orientação profissional, não determina tratamento tributário oficial e não realiza emissão ou transmissão fiscal.

## 2. Usuários e atores

- **Operador**: submete conjunto de registros sintéticos e acompanha processamento.
- **Revisor humano**: inspeciona dados propostos, evidências e alertas, podendo aprovar ou rejeitar o rascunho demonstrativo.
- **Pesquisador/avaliador**: executa avaliações controladas de modelos, prompts e recuperação.
- **Sistema**: API, worker, filas, banco e provedores de IA configurados.

Perfis e autenticação são requisito a definir antes de qualquer implantação compartilhada; o modo local não deve ser interpretado como seguro para produção.

## 3. Requisitos funcionais

### RF-01 — Dados de demonstração

Aceitar somente arquivos/entradas estruturados conforme schema publicado e usar fixtures sintéticas. A interface e os resultados devem identificar explicitamente conteúdo fictício.

### RF-02 — Submissão em lote

Permitir submeter um lote, validar campos e retornar `batchId`/`jobId`. Erros por registro devem ser rastreáveis sem impedir relatório de validação do restante, conforme política de lote definida.

### RF-03 — Processamento assíncrono

Processar lotes via BullMQ em worker independente, expor estado e progresso e permitir consulta sem manter conexão HTTP longa.

### RF-04 — Geração assistida

Usar grafo multiagente para produzir proposta estruturada de rascunho. Campos ausentes, inconsistências e falta de evidência devem ser sinalizados; o sistema não pode inventar informação.

### RF-05 — Evidências RAG

Recuperar somente chunks de fontes aprovadas para demonstração e exibir fonte/trecho/metadados associados. Ausência de evidência deve resultar em abstenção ou alerta.

### RF-06 — Revisão humana

Exigir decisão explícita de revisor sobre cada proposta antes de finalizar artefato demonstrativo. Exibir conteúdo, mudanças, incertezas e evidências; registrar ator, decisão e horário.

### RF-07 — Histórico e rastreabilidade

Consultar estado do lote, resultado por item, versão do prompt/modelo, referências recuperadas, alertas, avaliação e eventos de aprovação, respeitando retenção definida.

### RF-08 — Avaliação de IA

Executar benchmark sintético versionado para comparar modelos/prompts/RAG e persistir métricas e falhas por caso.

### RF-09 — Configuração do modelo

Permitir escolher adaptador OpenAI ou Ollama por configuração segura; a aplicação deve informar indisponibilidade sem expor credenciais e permitir substituição por mock em testes.

### RF-10 — Bloqueio de emissão real

Não disponibilizar endpoint, ferramenta, botão ou integração que assine, emita ou transmita documentos fiscais. Conteúdo de demonstração não deve ser exportado de forma a insinuar validade fiscal.

## 4. Requisitos não funcionais

- **RNF-01 Segurança**: validar entradas com Zod; parametrizar acesso SQL; limitar payloads, ferramentas e tentativas; segredos nunca no repositório ou browser.
- **RNF-02 Privacidade**: dados sintéticos por padrão; coleta mínima; logs e telemetria sem segredo ou dado sensível; definir retenção antes da implantação.
- **RNF-03 Confiabilidade**: jobs idempotentes, erros tipados, retries limitados, persistência de estado no PostgreSQL e health checks.
- **RNF-04 Desempenho**: processamento de lote assíncrono e concorrência configurável; estabelecer metas de latência após baseline de ambiente.
- **RNF-05 Manutenibilidade**: TypeScript estrito, módulos com responsabilidade única, interfaces para dependências externas, lint/typecheck/testes.
- **RNF-06 Portabilidade acadêmica**: ambiente local reproduzível por Docker Compose; Ollama opcional para experimentação local.
- **RNF-07 Acessibilidade**: operação por teclado, labels semânticos, estados claros e contraste adequado na interface.
- **RNF-08 Observabilidade**: correlação entre request, job e execução do grafo, com logs estruturados e conteúdo redigido.
- **RNF-09 Testabilidade**: Vitest e Supertest, fixtures determinísticas e simulação de LLM/serviços externos.
- **RNF-10 Segurança semântica**: saídas de IA não são fonte de verdade; decisões críticas ficam protegidas por validação determinística e aprovação humana.

## 5. Fora de escopo

- Emissão, assinatura, autorização, transmissão ou consulta a sistemas fiscais reais.
- Cálculo ou aconselhamento tributário oficial, classificação fiscal normativa ou atualização automática da legislação.
- Uso de dados reais de contribuintes, clientes ou documentos fiscais.
- Integrações de produção com ERPs, órgãos públicos ou certificados digitais.
- Garantia de validade jurídica/fiscal das saídas.

## 6. Critérios de aceite do produto acadêmico

1. Toda tela, fixture e saída é identificada como demonstração fictícia.
2. Não há caminho técnico para emissão/transmissão fiscal.
3. A proposta não pode ser finalizada sem aprovação humana registrada.
4. Cada sugestão de IA é validada estruturalmente e suas evidências/ausências ficam visíveis.
5. Falhas de modelo, fila ou banco resultam em estado de erro seguro, sem falso sucesso.
6. Testes automatizados comprovam fluxo feliz, rejeição, abstenção, erro de schema e repetição idempotente.
7. Critérios quantitativos de IA seguem `docs/AI_CONCEPTS.md` e são reportados como metas/medidas distintas.

## 7. Premissas e pendências

Stack obrigatória: React, Vite, TypeScript, SCSS; Node.js, Express, TypeScript; LangChain.js, LangGraph.js; OpenAI ou Ollama; PostgreSQL/pgvector; Redis/BullMQ; Zod; Docker Compose; Vitest e Supertest. Versões, autenticação, formato de entrada, retenção, modelo/embedding e limites de lote serão definidos em fase de implementação. Nenhuma premissa aqui constitui regra tributária.
