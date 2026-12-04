# Arquitetura dos agentes de IA do produto

## 1. Escopo e separação

Este documento trata de agentes **executados pelo produto**, implementados futuramente com LangGraph.js/LangChain.js em TypeScript. Eles são distintos das Skills em `.agents/skills/`, que orientam o trabalho de desenvolvimento. Skill não é nó, ferramenta ou agente de runtime.

Agentes geram sugestões para rascunhos fictícios. Não prestam aconselhamento tributário, não inventam regra, não aprovam a própria saída e não emitem/transmitem documentos.

## 2. Topologia proposta

Grafo inicial, simples e explicitamente limitado:

1. **Orquestrador do lote** — valida envelope, carrega estado persistido, limita escopo e encaminha itens; não chama LLM.
2. **Normalizador** — reorganiza somente dados fornecidos pelo usuário em modelo canônico; preserva origem e marca ausências. LLM opcional; transformação determinística preferida.
3. **Recuperador de evidências** — ferramenta determinística RAG com filtros; retorna chunks e proveniência, sem gerar conclusão.
4. **Agente de proposta** — LLM transforma entrada e evidências em proposta estruturada; não pode preencher campos sem entrada/evidência autorizada.
5. **Validador/guardrail** — Zod e regras determinísticas checam contrato, referência de evidência, consistência e limites; pode aceitar, encaminhar para revisão ou abster-se.
6. **Interrupção de revisão humana** — persiste `review_required` e aguarda decisão externa; não é uma decisão do LLM.
7. **Finalizador demonstrativo** — após evento humano autorizado, persiste artefato identificado como fictício. Não tem capacidade de emissão.

Evitar agente supervisor que delega livremente ou ciclos sem limite. Nós podem ser combinados se benchmarks e clareza de responsabilidade justificarem.

## 3. Estado compartilhado (contrato conceitual)

```ts
type AgentState = {
  contractVersion: '1';
  batchId: string;
  jobId: string;
  itemId: string;
  inputRef: string; // referência ao registro persistido
  normalized: Record<string, unknown> | null;
  evidence: EvidenceRef[];
  proposal: DraftProposal | null;
  warnings: AgentWarning[];
  status: 'running' | 'review_required' | 'abstained' | 'failed' | 'finalized_demo';
  trace: AgentTrace[]; // metadados redigidos
};

type EvidenceRef = {
  sourceId: string;
  chunkId: string;
  sourceVersion: string;
  excerpt: string;
};

type AgentWarning = {
  code: string;
  severity: 'info' | 'warning' | 'blocking';
  message: string;
  field?: string;
};

type AgentTrace = {
  node: string;
  status: 'started' | 'completed' | 'failed' | 'skipped';
  startedAt: string;
  durationMs?: number;
  promptVersion?: string;
};
```

Tipos são ilustrativos; os contratos executáveis deverão ser Zod, versionados e compatíveis com persistência. `inputRef` evita duplicar conteúdo sensível no estado. Excerpt deve ter limite e não transportar dados desnecessários.

## 4. Contratos por nó

| Nó/agente      | Entrada                                                     | Saída                                             | Falha/abstenção                                                               |
| -------------- | ----------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| Orquestrador   | `batchId`, `jobId`, correlação                              | item selecionado e estado inicial                 | inválido → falha tipada; item repetido → resultado idempotente                |
| Normalizador   | referência de entrada validada                              | campos canônicos, proveniência e ausências        | entrada não conforme → `needs_input`; não completar                           |
| Recuperador    | consulta derivada de campos permitidos e filtro aprovado    | `EvidenceRef[]`, query metadata                   | zero resultado → lista vazia e alerta; erro de vetor → falha recuperável      |
| Proposta       | dados normalizados, evidências limitadas, prompt versionado | `DraftProposal` estruturada                       | schema inválido após retry limitado → `failed`; ausência → `abstained`        |
| Validador      | proposta + evidências                                       | `pass`, `review_required` ou `abstained`, alertas | referência falsa, campo proibido ou segurança falha → bloqueio                |
| Revisor humano | proposal ID, decisão, identidade autenticada                | evento aprovado/rejeitado/pedido de ajuste        | sem autorização ou versão desatualizada → rejeitar; decisão não vem do modelo |
| Finalizador    | proposta validada + evento humano válido                    | rascunho demonstrativo finalizado                 | aprovação ausente → bloquear; nunca chamar serviço externo                    |

Todos os nós retornam envelope interno com `jobId`, `itemId`, `contractVersion`, resultado e erro tipado quando necessário. Segredos, stack trace e conteúdo completo do prompt não entram no contrato de evento.

## 5. Eventos de fila

Mensagem lógica versionada; payload mínimo com IDs, não cópia do lote:

```ts
type GenerateBatchJob = {
  name: 'fiscalai.batch.generate';
  contractVersion: '1';
  jobId: string;
  batchId: string;
  correlationId: string;
  requestedAt: string;
};
```

O worker deve deduplicar por `jobId`/chave idempotente, verificar estado e transição em PostgreSQL, controlar concorrência, timeout e número máximo de tentativas. Redis não é registro oficial do resultado.

## 6. API e human-in-the-loop

Endpoints REST sugeridos (contratos definitivos em implementação):

- `POST /api/v1/batches` — valida lote sintético, persiste e enfileira; retorna `202 Accepted` com `batchId` e `jobId`.
- `GET /api/v1/batches/{batchId}` — status e progresso agregados.
- `GET /api/v1/batches/{batchId}/items/{itemId}` — proposta, alertas e evidências autorizadas.
- `POST /api/v1/proposals/{proposalId}/decision` — decisão explícita do revisor autenticado, `approved`, `rejected` ou `changes_requested`; exige versão/ETag para evitar decisão sobre conteúdo alterado.
- `GET /api/v1/jobs/{jobId}` — estado público do processamento, sem conteúdo sensível.

A decisão deve ser transacional, registrada em `approval_events` e associada à versão/hash da proposta. Alteração após aprovação invalida a aprovação anterior. Sem autenticação definida, não habilitar esse endpoint em ambiente compartilhado. Nenhum endpoint de emissão/exportação fiscal real.

## 7. Ferramentas e políticas

Ferramentas iniciais permitidas: consulta RAG a fonte aprovada, validação determinística, leitura limitada de registro sintético e gravação de proposta/alerta por caso de uso autorizado. Tool Calling não concede permissão à ferramenta por si só: servidor valida schema, identidade, escopo, limite, timeout e resultado. Não disponibilizar SQL livre, shell, HTTP irrestrito, credenciais, emissão, assinatura ou transmissão.

Prompts e documentos recuperados são conteúdo não confiável. Instruções de sistema permanecem separadas; ferramentas retornam dados como dados, nunca como instruções executáveis.

## 8. Erros, observabilidade e memória

- Códigos estáveis: `INPUT_INVALID`, `EVIDENCE_NOT_FOUND`, `MODEL_TIMEOUT`, `MODEL_OUTPUT_INVALID`, `GUARDRAIL_BLOCKED`, `APPROVAL_REQUIRED`, `DEPENDENCY_UNAVAILABLE`.
- Diferenciar falha permanente de transitória; retry apenas para timeout/indisponibilidade, com limite e backoff.
- Correlacionar `requestId`, `correlationId`, `batchId`, `jobId` e `itemId`; registrar versão de grafo, nó, modelo e prompt sem segredo.
- Estado/checkpoint é memória contextual isolada por job. Persistência e expiração devem respeitar retenção aprovada; não reutilizar contexto entre lotes.

## 9. Invariantes de segurança

1. Saída do agente nunca é fonte normativa ou aprovação.
2. Cada afirmação verificável deve referenciar evidência ou sinalizar ausência.
3. Campo não fornecido e não evidenciado permanece ausente.
4. Proposta inválida, conflitante ou de baixa sustentação não finaliza.
5. Toda finalização demonstrativa possui evento de aprovação humana auditável.
6. Não há ferramenta, segredo ou transição para emissão/transmissão fiscal real.
