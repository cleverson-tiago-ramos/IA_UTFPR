# FiscalAI

**Sistema acadêmico de geração assistida de rascunhos fiscais fictícios em lote**, desenvolvido como produto da pós-graduação da UTFPR.

> **Aviso:** este projeto é demonstrativo. Não realiza emissão, assinatura ou transmissão fiscal, não fornece orientação tributária e não substitui validação profissional. Use somente dados fictícios. Toda proposta exige aprovação humana antes de ser finalizada como demonstração.

## Objetivo

Investigar como LLMs, engenharia de prompts, arquitetura multiagente, RAG, embeddings, Tool Calling, Structured Output, guardrails, memória contextual e avaliação de modelos podem apoiar a preparação de registros demonstrativos em lote com rastreabilidade e revisão humana.

## Stack definida

- **Front-end:** React, Vite, TypeScript e SCSS.
- **Back-end:** Node.js, Express e TypeScript.
- **IA:** LangChain.js, LangGraph.js e adaptador OpenAI ou Ollama.
- **Dados:** PostgreSQL e pgvector.
- **Assíncrono:** Redis e BullMQ.
- **Validação:** Zod.
- **Infraestrutura:** Docker Compose.
- **Testes:** Vitest e Supertest.

A etapa atual consolida arquitetura e documentação; não implementa funcionalidades de negócio. As pastas `fiscal-ai-front/`, `fiscal-ai-back/` e `infrastructure/` estão preparadas para etapas futuras, mas ainda não possuem aplicação configurada.

## Estrutura do repositório

```text
.agents/skills/     Skills de desenvolvimento para orientar trabalho técnico
fiscal-ai-front/    Aplicação web (estrutura futura)
fiscal-ai-back/     API e worker (estrutura futura)
infrastructure/     Compose e infraestrutura local (estrutura futura)
knowledge-base/     Corpus sintético/aprovado e benchmarks (estrutura futura)
datasets/           Dados de demonstração (usar exclusivamente dados fictícios)
docs/               Arquitetura, requisitos, banco, IA e roadmap
```

As Skills de `.agents/skills/` orientam pessoas e agentes de codificação. Não são os agentes de runtime do produto, documentados em `docs/AGENTS_ARCHITECTURE.md`.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Conceitos de IA e avaliação](docs/AI_CONCEPTS.md)
- [Roadmap](docs/ROADMAP.md)
- [Modelo de dados](docs/DATABASE.md)
- [Arquitetura e contratos dos agentes](docs/AGENTS_ARCHITECTURE.md)

## Princípios inegociáveis

1. TypeScript no front-end e back-end; não utilizar Python, FastAPI ou Django.
2. Dados fictícios e conteúdo claramente identificado como demonstração.
3. Não inventar informação tributária; fonte ausente ou incerta leva a alerta/abstenção.
4. Aprovação humana obrigatória antes da finalização de qualquer proposta.
5. Nenhuma integração ou caminho de emissão fiscal real.
6. Não expor credenciais, chaves de API ou dados sensíveis.
7. Saídas de IA são sugestões não confiáveis, validadas estruturalmente e por guardrails.
8. Separação modular, SOLID e complexidade proporcional à necessidade.

## Skills de desenvolvimento

Consulte a Skill correspondente antes de implementar mudanças: `ai-agents`, `ai-evaluation`, `docker`, `fiscal-domain`, `langchain-js`, `langgraph-js`, `node-express`, `postgresql`, `prompt-engineering`, `rag-engineering`, `react-typescript`, `redis-bullmq`, `typescript` e `software-architecture`. Skills antigas de Android, React Native e Python permanecem no repositório, mas não fazem parte da stack FiscalAI.

## Próximas etapas

1. Revisar arquitetura, requisitos e critérios com orientador/equipe.
2. Resolver decisões pendentes registradas em `docs/ROADMAP.md`.
3. Criar a fundação TypeScript e ambiente local reproduzível.
4. Implementar dados sintéticos, API e fila antes da integração com LLM.
5. Evoluir para RAG e agentes somente com benchmark e gates de segurança.
6. Entregar a revisão humana e comprovar que inexiste emissão real.

## Status

**Etapa atual: planejamento arquitetural e documentação.** Não há funcionalidades implementadas nem resultados quantitativos de avaliação; metas documentadas são critérios iniciais, não medições.
