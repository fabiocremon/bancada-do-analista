# Recriando Taubaté

**Acerto Fácil** (antes "Calculadora de Complementos de Valores"): valores atualizados mês a mês de benefícios previdenciários, para **complemento positivo** (pagamento) ou **complemento negativo** (consignação). Releitura, escrita do zero, da Calculadora de PABs de Taubaté.

**Versão 0.6.12, em teste. Conferir os resultados antes de usar.**

## Como usar
Baixe `calculadora.html` e abra no navegador. Não precisa instalar nada e nenhum dado é enviado.

Para atualizar os índices, use o menu **Atualizar índices** dentro do programa.

## O que calcula
- Espécies 31, 32, 36, 41, 42, 46, 57, 87, 88, 91, 92 e 94.
- Período a partir de 07/1994.
- Ainda não calcula: pensões, salário-maternidade, adicional de acompanhante, redução por acumulação, adiantamento do 13º no complemento positivo e descontos.

## Pastas
- `codigo/`: partes que formam o programa. `python monta.py` gera o HTML.
- `documentos/`: especificação, instruções do projeto e modelo de PDF.

## Testes
Dentro de `codigo/`, com Node:

    node teste_referencia.js
    node leitura_teste.js
    node teste_mr.js
    node teste_indice.js

## Dados pessoais
Não envie para este repositório telas, planilhas ou imagens com dados de segurados.
