# Regras de negócio

Fonte: informações do autor (responsável). A base legal das alíquotas varia por código e ainda não está documentada.

## Conceito

O segurado recolheu abaixo do salário mínimo e precisa **complementar**. A diferença é entre o valor que ele contribuiu e o valor da contribuição calculada sobre 1 salário mínimo da competência. O SAL aplica juros e multa.

## Percentuais por código (implementado hoje)

| Código | Descrição | Cálculo da diferença |
|---|---|---|
| 1007, 1406 | CI / Facultativo mensal 20% | SM x 20% - valor pago |
| 1163, 1473 | CI / Facultativo mensal 11% | SM x 11% - valor pago |
| 1295 | CI Optante LC 123 Compl | SM x 9% - valor pago |
| 1929 | Facultativo baixa renda mensal | SM x 5% - valor pago |
| 1902 | CI diferenças de valores | SM x 20% - valor pago |
| 1244, 1686 | Complementação LC 123 (rural / facultativo) | SM x 9% (valor fixo) |
| 1830 | Facultativo compl. plano simplificado | SM x 6% (valor fixo) |
| 1910, 1945 | MEI compl. mensal / Fac. baixa renda compl. | SM x 15% (valor fixo) |

Nos códigos de valor fixo (1244, 1686, 1830, 1910, 1945) o campo "Valor da Contribuição" fica desabilitado e o valor pago é 0. É correto: é uma complementação fixa, não uma diferença entre pago e devido.

**Código 1295 (confirmado pelo autor em 2026-10-13):** apesar de "COMPL" no nome, é cálculo de **diferença** (`SM x 9% - valor pago`), e não valor fixo: o segurado pode complementar o valor de contribuição entre o salário mínimo e o teto, então o valor já pago entra no cálculo. Por isso o campo "Valor da Contribuição" fica habilitado para esse código. A conferência foi levantada porque os demais códigos "compl" (1244, 1686) são de valor fixo.

Códigos 1120, 1236, 1287, 1805 e 1821: cálculo `SM x alíquota - valor pago`, como os demais de diferença. Confirmado pelo autor em 2026-10-01. Alíquotas segundo a Portaria DIRBEN/INSS nº 990/2022, Anexo I (tabela de alíquotas e códigos de pagamento):

| Código | Categoria na Portaria | Alíquota |
|---|---|---|
| 1120 | CI, mensal, com dedução de 45% | 11% |
| 1236 | CI rural, plano simplificado, mensal | 11% |
| 1287 | CI rural, plano normal, mensal | 20% |
| 1805 | CI rural, com dedução de 45% | 11% |
| 1821 | Facultativo, exercente de mandato eletivo | 9% |

Decisões do autor: o 1821 não é valor fixo (usa `SM x 9% - valor pago`); a dedução de 45% (1120 e 1805) não altera o cálculo, pois o 11% já é a alíquota final; nenhum desses códigos tem condição de período. Implementado em `calcularValorCorreto` (`src/popup/calculo.js`).

## Checkbox GFIP

Usado quando o segurado prestou serviço a uma empresa, que paga parte do valor. Fórmula: `(SM - valor pago) x 20%`, para qualquer código.

## Competência repetida

- Cada competência (mês/ano) só pode aparecer **uma vez** na tabela, **mesmo com outro código de pagamento**: o SAL aceita **apenas 1 código por competência** (confirmado pelo autor em 2026-10-13). O SAL recusa a mesma competência em duplicidade ("O campo Competência foi lançado em duplicidade").
- Ao calcular um período que inclui competência já existente na tabela, ela não é incluída de novo e o popup avisa quais foram ignoradas e com qual código já estão (até 6 no aviso, com "e mais N"). Para calcular de novo, o servidor exclui a linha antes.
- Na importação de CSV, a primeira linha de cada competência é mantida e as repetidas são ignoradas, com aviso.
- No envio, se a seleção tiver duas linhas da mesma competência (dados antigos), o envio é bloqueado com mensagem indicando as linhas.
- Pedido do autor em 2026-10-13.
- A conferência no SAL (`content.js`) segue a mesma regra: se a competência já está na tabela do SAL com outro código ou outro valor, o envio é recusado com mensagem explicando.

## Diferença zero ou negativa

- Só é lançada competência com **diferença maior que zero**. Se o valor pago iguala ou supera o devido, a competência não entra na tabela e o popup avisa quais foram ignoradas e o valor de cada uma (até 6 no aviso, com "e mais N" se houver mais).
- A comparação é feita em **centavos**: uma diferença de R$ 0,004 ou o ruído de ponto flutuante (por exemplo 0,00000000000005) conta como zero.
- Proteção também no envio: linha com diferença zero ou negativa que já esteja na tabela (por exemplo, vinda de CSV ou de cálculo antigo) bloqueia o envio da seleção, com mensagem indicando a linha. O servidor desmarca ou exclui a linha.
- Isso é um filtro depois do cálculo: nenhuma fórmula mudou. Pedido do autor em 2026-10-13, depois do uso na prática.

## Limite entre os códigos 1007 e 1902

- O código 1007 vale para os **últimos 5 anos mais o mês 12 anterior**. Competências anteriores usam o código 1902.
- Limite = `12/(ano atual - 6)`. Em 2026 é **12/2020**; em 2027 será 12/2021. Ele muda **uma vez por ano**, em janeiro: durante todo o ano de 2026, inclusive em dezembro, continua 12/2020. (Correção do autor em 2026-10-01: antes o limite era 01/(ano atual - 5), o que mandava a competência 12/2020 para o 1902.)
- 1007: só aceita competências a partir do limite (12/2020 em 2026). 1902: só aceita competências **anteriores** ao limite (até 11/2020 em 2026); a competência do limite já é 1007.
- Se o intervalo informado violar o limite, o cálculo é **bloqueado com aviso** (não há divisão automática entre os dois códigos).
- A divisão vale apenas para o código 1007 (e seu par 1902). Os demais códigos não têm limite.
- Implementado em `src/popup/calculo.js` (constantes `ANOS_RECUO_LIMITE_1007` e `MES_LIMITE_1007`, função `mensagemLimiteCodigo`, que compara ano e mês). Historicamente o limite já foi 12/2019 fixo e depois 01/(ano atual - 5); ambos estavam incorretos.

## Salário mínimo

Série 1619 do Banco Central (SGS). Ver `CHANGELOG.md`.
