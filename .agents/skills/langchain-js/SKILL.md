---
name: langchain-js
description: 'Implemente integrações LangChain.js em TypeScript com modelos OpenAI ou Ollama, prompts versionados, saída estruturada e ferramentas limitadas.'
---

# LangChain.js

## Diretrizes

- Use TypeScript e interfaces de domínio para isolar o código de fornecedor.
- Valide saídas do modelo com Zod e trate parsing inválido como falha recuperável, nunca como dado válido.
- Centralize prompts versionados; não concatene conteúdo não confiável como instrução de sistema.
- Restrinja ferramentas por allowlist, schema, timeout e autorização; nunca exponha segredos ao modelo.
- Configure limites de tokens, timeout, retry, telemetria e redação de dados sensíveis.
- Projete adaptadores intercambiáveis para OpenAI/Ollama, sem dependência do provedor nos casos de uso.

## Fluxo

1. Confirme modelo/provedor configurado por ambiente.
2. Defina prompt, schema e política de abstenção.
3. Teste saída válida, inválida, vazia, recusada e indisponibilidade.
4. Registre versão sem persistir chaves nem dados sensíveis.
