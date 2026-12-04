---
name: docker
description: 'Modele, revise e documente Dockerfiles e Docker Compose do FiscalAI para desenvolvimento local, com serviços mínimos e configuração segura.'
---

# Infraestrutura Docker

## Diretrizes

- Compose local deve orquestrar front-end, API, worker, PostgreSQL/pgvector e Redis sem afirmar prontidão para produção.
- Fixe versões de imagens quando viável, use healthchecks, volumes nomeados e redes explícitas.
- Não comite credenciais; use variáveis locais ignoradas pelo Git e forneça apenas exemplos não secretos.
- Execute processos sem privilégios elevados quando possível e evite expor portas desnecessárias.
- Preserve inicialização idempotente e persistência de desenvolvimento; não inclua dados reais.
- Documente requisitos de recursos para Ollama e mantenha seu uso opcional.

## Fluxo

1. Inspecione os serviços e versões já documentados.
2. Declare dependências por healthcheck, não por ordem de inicialização.
3. Separe config de runtime e segredos.
4. Valide build, inicialização e persistência antes de alterar o Compose.
