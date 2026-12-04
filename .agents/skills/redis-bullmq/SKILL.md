---
name: redis-bullmq
description: 'Modele filas Redis/BullMQ do FiscalAI para processamento assíncrono, retries limitados, idempotência, observabilidade e tratamento de falhas.'
---

# Redis e BullMQ

## Diretrizes

- Use fila para processamento demorado; API responde com identificador e estado consultável.
- Payload mínimo: IDs e versão de contrato, não dados pessoais nem grandes documentos.
- Jobs idempotentes, com deduplicação, timeout, tentativas limitadas e backoff para falhas transitórias.
- Erros permanentes vão para estado terminal/DLQ lógica e exigem inspeção; não repita indefinidamente.
- Progresso e estado são persistidos de forma consistente; Redis não é fonte definitiva do domínio.
- Proteja Redis por rede, credenciais locais fora do Git e política de retenção.

## Fluxo

1. Defina schema versionado de job.
2. Configure producer e worker separados.
3. Persista transições e trate repetição/concorrência.
4. Teste restart, job duplicado, timeout e falha de dependência.
