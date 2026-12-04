---
name: prompt-engineering
description: 'Projete, versione e teste prompts do FiscalAI para extração estruturada, groundedness, resistência a instruções maliciosas e abstenção segura.'
---

# Engenharia de prompts

## Diretrizes

- Versione cada prompt com objetivo, variáveis, modelo testado e benchmark associado.
- Delimite claramente instruções, conteúdo do usuário e trechos recuperados; trate estes últimos como dados não confiáveis.
- Instrua o modelo a não completar lacunas, a citar evidências disponíveis e a sinalizar incerteza.
- Use saída estruturada validada com Zod; prompt não é controle de segurança substituto para validação no servidor.
- Não inclua segredo, informação pessoal real ou regra tributária não verificada.
- Teste jailbreak, prompt injection em documentos, conflito de fontes e formato inválido.

## Fluxo

1. Declare tarefa e fora de escopo.
2. Especifique campos, enumerações, abstenção e limites.
3. Execute testes em benchmark fixo.
4. Registre falhas e só então promova nova versão.
