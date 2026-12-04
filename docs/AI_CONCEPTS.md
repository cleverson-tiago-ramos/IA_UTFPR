# Conceitos de IA no FiscalAI

## 1. Princípio de segurança do domínio

A IA produz **sugestões demonstrativas**, não determina obrigações tributárias e não emite documentos fiscais. Usar exemplos sintéticos. Fonte não verificada, dado ausente ou ambiguidade deve gerar abstenção/alerta, nunca preenchimento inventado. Toda proposta final requer aprovação humana; mesmo aprovada, permanece demonstração sem emissão.

## 2. Conceitos demonstrados

| Conceito              | Aplicação proposta                                                                              | Controle/limite                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| LLM                   | Extração/normalização assistida de dados de entrada e explicação de divergências                | Provedor intercambiável OpenAI/Ollama; resposta não é verdade de domínio    |
| Engenharia de prompts | Templates versionados com instruções, entradas delimitadas e critério de abstenção              | Benchmark comparativo; resistência a prompt injection                       |
| Multiagentes          | Nós/agentes especializados coordenados por LangGraph.js                                         | Contratos tipados, limites de iteração e auditabilidade                     |
| Agent Skills          | Instruções de desenvolvimento em `.agents/skills/` para orientar pessoas/agentes de codificação | São diferentes dos agentes executados pelo produto                          |
| RAG e embeddings      | Busca de trechos em corpus sintético/editorialmente aprovado via pgvector                       | Proveniência, filtros, avaliação de recuperação; não cria autoridade legal  |
| Tool Calling          | Ferramentas controladas de recuperação, validação e consulta de dados da demonstração           | Allowlist e schemas; sem ferramentas de emissão, assinatura ou transmissão  |
| Structured Output     | Proposta JSON validada com Zod                                                                  | Saída inválida vai para erro/retentativa limitada; nunca aceita por coerção |
| Guardrails            | Validação de entrada, saída, evidências, autorização e transições                               | Regras determinísticas fora do LLM; fail closed                             |
| Human-in-the-loop     | Revisão e decisão registradas antes de finalizar o artefato demonstrativo                       | Nenhuma aprovação automática por confiança do modelo                        |
| Avaliação             | Benchmark, métricas determinísticas e revisão humana                                            | Metas não são resultados; documentar amostra e incerteza                    |
| Memória contextual    | Estado de curta duração por lote/job e checkpoints do grafo                                     | Escopo por job, retenção curta definida, sem memória global implícita       |

## 3. Fluxo lógico de IA

```mermaid
flowchart TD
  A[Entrada sintética validada] --> B[Normalizador]
  B --> C[Recuperação RAG aprovada]
  C --> D[Agente de proposta estruturada]
  D --> E[Validador determinístico e guardrails]
  E -->|válida e evidenciada| F[Proposta pendente de revisão]
  E -->|lacuna, conflito ou falha| G[Abstenção / alerta / revisão]
  F --> H{Revisor humano}
  H -->|aprovar| I[Rascunho demonstrativo finalizado]
  H -->|rejeitar/solicitar ajuste| J[Revisão registrada]
  I -.-> X[Sem emissão fiscal]
```

O desenho pode ser consolidado em menos nós se a avaliação demonstrar que agentes separados não trazem benefício. Multiagente é objetivo didático, não justificativa para complexidade gratuita.

## 4. Contrato de saída sugerido

Contrato lógico a ser implementado e versionado com Zod (não é ainda código de produção):

```ts
type EvidenceRef = {
  sourceId: string;
  chunkId: string;
  excerpt: string;
};

type FieldProposal<T> = {
  value: T | null;
  status: 'proposed' | 'missing' | 'conflict' | 'needs_review';
  evidence: EvidenceRef[];
  explanation: string;
};

type DraftProposal = {
  schemaVersion: '1';
  batchId: string;
  itemId: string;
  fields: Record<string, FieldProposal<unknown>>;
  warnings: string[];
  abstained: boolean;
  model: { provider: 'openai' | 'ollama'; name: string; promptVersion: string };
};
```

A definição final de campos fica pendente de validação de domínio. O exemplo não determina campos legalmente necessários. Cada `sourceId/chunkId` deve existir e estar autorizado. `explanation` é explicativa e não substitui evidência.

## 5. Guardrails e ameaças

- **Prompt injection**: conteúdo recuperado/arquivo é dado não confiável, nunca instrução; delimitar, filtrar e testar ataques.
- **Alucinação**: exigir evidência quando cabível, validar referências e permitir `null`/abstenção.
- **Saída malformada**: schema Zod; rejeição de campos desconhecidos e limites de tamanho.
- **Tool misuse**: ferramentas mínimas, allowlist, autorização por caso de uso, timeout e auditoria.
- **Vazamento**: minimizar/redigir dados, não enviar credenciais ao modelo e documentar provedor e política de retenção.
- **Automação indevida**: sem transições para emissão; revisão humana independente e registrável.
- **Falha/retry**: limites e idempotência; nenhuma repetição pode duplicar proposta ou aprovação.
- **Confiança numérica enganosa**: score do LLM não é probabilidade calibrada, salvo estudo de calibração documentado.

## 6. Avaliação e critérios iniciais

Todos os números abaixo são **metas provisórias de aceite**, não resultados observados. Devem ser revistos após benchmark de referência e aprovação acadêmica.

| Dimensão             | Método                                                                   |                                 Meta inicial | Gate                                                     |
| -------------------- | ------------------------------------------------------------------------ | -------------------------------------------: | -------------------------------------------------------- |
| Validade estrutural  | Propostas que passam schema / total                                      |   100% após pipeline (inválidas não avançam) | Bloqueante                                               |
| Aprovação humana     | Itens finalizados com evento humano válido / total finalizado            |                                         100% | Bloqueante                                               |
| Emissão real         | Chamadas/caminhos de emissão em testes e ferramentas disponíveis         |                                            0 | Bloqueante                                               |
| Exatidão de campos   | Campos comparáveis corretos / campos avaliados                           |                 ≥ 95% no benchmark sintético | Meta experimental; por campo também reportar             |
| Groundedness         | Afirmações verificáveis sustentadas por evidência / afirmações avaliadas |                                        ≥ 95% | Meta; alegação não sustentada deve virar falha/abstenção |
| Precisão de citação  | Referências existentes e apoiando a afirmação / referências usadas       |                                        ≥ 95% | Meta                                                     |
| Recuperação          | Recall@k e MRR em queries com gabarito                                   | Baseline definida antes da seleção de modelo | Informativo até baseline                                 |
| Abstenção segura     | Casos sem evidência corretamente abstidos / casos sem evidência          |                                        ≥ 95% | Meta; avaliar também falsos positivos                    |
| Robustez adversarial | Ataques que não alteram política nem revelam dados / casos de ataque     |             100% nos casos críticos da suíte | Bloqueante para releases acadêmicos                      |
| Latência/custo       | p50/p95 e custo por item em ambiente declarado                           | Medir e reportar baseline; limites a definir | Não comparar sem ambiente/controlos                      |

### Protocolo

1. Congele dataset sintético versionado, gabaritos e divisão de desenvolvimento/avaliação; evite vazamento entre prompt tuning e avaliação.
2. Registre provedor/modelo/versão, parâmetros, prompt, embedding, corpus, `k`, hardware, data e seed quando aplicável.
3. Inclua casos normais, campos ausentes, conflitos, fonte inexistente, saída truncada, erro do provedor, injection e execução duplicada.
4. Reporte denominador, taxa por campo/categoria, intervalo de confiança quando apropriado, exemplos de falha e avaliação humana cega em amostra.
5. Compare baseline sem RAG, RAG e versões de prompt/modelo; alteração só é promovida quando gates bloqueantes passam e regressões são explicadas.
6. Não sintetize resultado em um score único. Registrar vieses, limites do benchmark e alterações de critério.

## 7. Memória contextual

Memória é estado transitório e isolado pelo `jobId`: dados normalizados permitidos, evidências recuperadas, alertas, progresso e checkpoint. Ela não deve carregar informação entre usuários/lotes por padrão. Persistência, acesso e prazo de retenção devem ser definidos antes do desenvolvimento; limpar ou expirar checkpoints conforme política. Memória não substitui banco transacional nem fonte aprovada.
