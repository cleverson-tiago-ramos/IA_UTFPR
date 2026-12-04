---
name: fiscal-domain
description: 'Trate vocabulário e dados demonstrativos relacionados a documentos fiscais no FiscalAI sem inventar regras tributárias nem realizar emissão real.'
---

# Domínio fiscal seguro

## Limites obrigatórios

- O produto é acadêmico, demonstrativo e não emite nem transmite documentos fiscais reais.
- Utilize exclusivamente dados fictícios claramente identificados como demonstração.
- Não invente alíquotas, códigos, obrigações, enquadramentos ou regras legais; não apresente sugestão do LLM como orientação tributária.
- Se uma regra ou dado não estiver em fonte aprovada e versionada, marque como desconhecido e solicite revisão humana.
- Aprovação humana é obrigatória antes de gerar qualquer artefato demonstrativo final; ela não habilita emissão fiscal real.
- Não registre credenciais, dados pessoais reais ou conteúdo sensível em prompts, vetores, logs ou exemplos.

## Fluxo

1. Identifique se o pedido trata de campo de exemplo ou afirmação tributária.
2. Para afirmações, exija fonte aprovada com proveniência e validade; caso contrário, abstenha-se.
3. Separe dados fornecidos, recuperados, inferidos e ausentes.
4. Verifique a marcação visual/textual de conteúdo fictício.
5. Documente incertezas sem completar lacunas por inferência.
