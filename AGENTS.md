# Agentes de Desenvolvimento — IA_UTFPR

## Diretrizes gerais

- Responder em português brasileiro.
- Priorizar código limpo e reutilizável.
- Respeitar a arquitetura existente.
- Não modificar arquivos desnecessariamente.
- Utilizar boas práticas de segurança.
- Explicar alterações relevantes.

## Skills disponíveis

- android-kotlin
- python-ai
- react-native
- code-review
- git-workflow
- software-architecture
- ai-agents
- ai-evaluation
- docker
- fiscal-domain
- langchain-js
- langgraph-js
- node-express
- postgresql
- prompt-engineering
- rag-engineering
- react-typescript
- redis-bullmq
- typescript

## Desenvolvimento

Consultar as Skills pertinentes antes de implementar
funcionalidades ou realizar refatorações.

## FiscalAI

- Stack obrigatória do produto: React, Vite, TypeScript e SCSS no front-end; Node.js, Express e TypeScript no back-end; LangChain.js, LangGraph.js, OpenAI ou Ollama; PostgreSQL/pgvector; Redis/BullMQ; Zod; Docker Compose; Vitest e Supertest.
- Não utilizar Python, FastAPI ou Django no produto.
- Aplicar SOLID, separação de responsabilidades e complexidade proporcional ao requisito.
- Utilizar somente dados fictícios. Não inventar informações tributárias e não implementar emissão, assinatura ou transmissão fiscal real.
- Exigir aprovação humana antes de finalizar qualquer rascunho demonstrativo.
- Nunca expor credenciais, chaves de API ou dados sensíveis.
- Skills em `.agents/skills/` são instruções para desenvolvimento; agentes executados pelo produto são componentes distintos e devem seguir `docs/AGENTS_ARCHITECTURE.md`.
- Antes de implementar, consultar `docs/ARCHITECTURE.md`, `docs/REQUIREMENTS.md` e a Skill pertinente. Atualizar documentação quando contratos ou decisões mudarem.
