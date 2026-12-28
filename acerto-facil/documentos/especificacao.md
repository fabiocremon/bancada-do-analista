# Especificação — nova calculadora (atualizada em 01/12/2026)

Situação: **versão 0.6.12 entregue para teste**; a 0.6.8 foi aprovada pelo usuário em 30/11/2026 e enviada ao GitHub. Programa e código na pasta "Recriando Taubate" do computador do usuário.

## 1. Para que serve
Gerar a planilha de um benefício em um período, com valores atualizados mês a mês, para:
- **Pagamento**: valores que a pessoa não recebeu.
- **Consignação**: valores recebidos indevidamente (ex.: período concomitante).

A calculadora **não abate** um benefício do outro; o abatimento é feito no sistema do usuário. Os valores considerados no abatimento são brutos.

## 2. Quem usa e onde
- A equipe do usuário.
- Por enquanto, no computador.
- Um único arquivo aberto no navegador, sem instalação, sem servidor e sem enviar dados. Não grava dados de segurados; grava no navegador só as planilhas de índices importadas.

## 3. Entradas
- Telas INFBEN e CONBAS copiadas do SIBE (nome do campo e valor; o CONBAS colado inclui o CONHAB).
- A leitura aceita o valor ao lado, na linha de baixo ou com vários campos na mesma linha. Texto em colunas não é lido (campo fica em branco, com aviso).
- Campo não encontrado e DIB ou DDB diferentes entre as telas geram aviso.
- "Copiar diagnóstico": mostra o formato das linhas com letras e números mascarados.
- Digitação e correção manual.
- CONBAS "Índice de Reajuste Teto" (até três índices separados por barra): lido quando presente e conferido pelo usuário. O formato da tela real ainda não foi confirmado.
- Renda conhecida (valor e mês, a partir de 07/1994): opcional; obrigatória para DIB anterior a 07/1994.
- Plenus foi descontinuado e fica fora.
- Opcional, depois: PDF "Relação Detalhada de Créditos", para conferir o que foi pago.

Extrair só o necessário e descartar o restante.

| Dado | Tela |
|---|---|
| Espécie, situação, aviso de acumulação | INFBEN |
| DIB, DER, DDB, DCB | INFBEN e CONBAS |
| DIP ("DIP Atual") | CONBAS |
| RMI, salário de benefício, tipo de cálculo, despacho | CONBAS |
| MR base, MR paga, competência do último cálculo | INFBEN |
| Dependentes, acompanhante, forma de filiação | INFBEN |

Se a DCB divergir entre as telas (ocorre quando ela é alterada), avisar e pedir confirmação. No período concomitante: do início do segundo benefício até a DCB anterior (referência para o servidor; o programa não preenche o período).

## 4. Telas
1. Finalidade (pagamento ou consignação) e dados do benefício. Caixas na ordem CONBAS, INFBEN (pedido do usuário em 27/11/2026).
2. Conferência: o que foi lido, com avisos.
3. Resultado mês a mês, com a explicação de cada valor.
4. PDF.

Comportamento (0.5, ajustes de design aprovados pelo usuário em 27/11/2026):
- A divergência de DCB entra sempre nos avisos, na confirmação e nas ressalvas do PDF, inclusive quando só o INFBEN traz a DCB.
- Período e DCB (0.6.7, pedido do usuário em 30/11/2026): Início e Fim vêm sempre em branco, são obrigatórios e digitados pelo servidor; não há botões de período sugerido. Há um único campo "DCB (opcional)", em "Confira os dados do benefício", preenchido só com a DCB do CONBAS; não entra na conta e aparece no PDF quando preenchido. A caixa "O benefício cessa no fim do período" (CP) vem sempre desmarcada.
- Campo com problema fica marcado, com resumo no alto da conferência; a lista completa continua no fim.
- Voltar não apaga dados; apagar (ler telas, digitar manualmente, novo cálculo) pede confirmação.
- Novo cálculo limpa a finalidade. A finalidade aparece nas etapas 2 a 4.
- RMI, MR base e renda conhecida digitadas como 2061.75 viram 2.061,75, com nota no campo.
- PDF com mais de 16 meses repete NB, segurado e período no alto da tabela; com mais de 12, numera as páginas.
- 0.5.1: resumo e critérios ficam no mesmo bloco, com uma linha "Referência" (NB, segurado, período e total) em todo PDF.
- Motivo no PDF (0.5.2, pedido do usuário em 27/11/2026). Consignação: lista "1 - Valor recebido ou creditado após óbito do titular", "2 - Recebimento após DCB", "3 - Acumulação indevida", "4 - Concessão indevida" e "Outro (digitar)". Sem escolha, avisa; "Outro" sem texto impede o resultado. Pagamento: texto livre. O motivo não é preenchido automaticamente. Motivo digitado antes de trocar a finalidade gera aviso.
- Visual: só fontes do computador, sem recursos externos.
- Topo e rodapé (0.6.1, pedido do usuário em 30/11/2026): nome "Calculadora de Complementos de Valores"; no topo, "Índice de correção atualizado até: mm/aaaa"; o aviso de que os dados ficam só no computador é uma nota com asterisco no fim da página.
- Quadro "Para que é o cálculo?" (0.6.2, pedido do usuário em 30/11/2026): botões na mesma linha da pergunta (em tela estreita passam para baixo), sem ⓘ, sem descrição e sem a palavra "Selecionado"; a escolha aparece pela borda e pelo fundo azuis. Botões menores, do tamanho do texto, com descrição em letra menor (0.6.3). Sem o quadro branco em volta (0.6.4).
- Telas do SIBE e botões no mesmo quadro (0.6.5, pedido do usuário em 30/11/2026). Retirado o botão "Continuar a conferência": depois de voltar, a aba "2. Conferência" leva de volta sem apagar os dados.
- Quadro do 13º (0.6.6, modelo A escolhido e aprovado pelo usuário em 30/11/2026): pergunta "Incluir 13º?" com "Sim" (já marcado) e "Não"; com "Não", fica só a pergunta. No CN, uma linha por ano com avos, meses das parcelas, onde será lançado e o motivo; a caixa "13º já pago integralmente" fica na linha do último ano. No CP, o conteúdo não mudou. Sem ⓘ. Espécies 87 e 88: travado em "Não", com a explicação.
- Botões da tela inicial (0.5.5, pedido do usuário em 30/11/2026): "COMPLEMENTO POSITIVO - CP" (pagamento) e "COMPLEMENTO NEGATIVO - CN" (consignação), com as mesmas descrições. O restante do programa e o PDF continuam com "pagamento" e "consignação".
- Ajuda (0.5.4, aprovada pelo usuário em 30/11/2026): um ⓘ ao lado de cada título de quadro, e dos índices do teto, abre um texto curto ao passar o mouse ou clicar; fecha ao tirar o mouse, clicar fora ou com Esc. Não sai no PDF. Ao mudar uma regra, revisar o texto do quadro.

## 5. Regras confirmadas pelo caso de referência
- Mês parcial em base de 30 dias; o último dia do mês equivale a 30.
- Primeiro reajuste proporcional ao mês de início.
- 13º: avos de 1/12; mês conta com 15 dias ou mais.
- 13º no pagamento (CP): avos desde a DIP; lançado em um único mês; a caixa "O benefício cessa no fim do período" conta os avos só até o fim.
- Centavos truncados.
- Correção por mês: valor × (fator − 1), fator mínimo 1.
- Fator (decisão do usuário em 26/11/2026: **usar o oficial**): coluna "Fator simplificado (multiplicar)" da planilha oficial do mês da correção, na linha do **mês seguinte à competência**; competência igual ou imediatamente anterior ao mês da correção: fator 1.
- Sem planilha oficial do mês escolhido (até 11/2026): produto dos índices mensais do segundo mês seguinte até a correção, com aviso. É o método da calculadora atual; difere da planilha oficial em até 0,000008.
- Rubricas: 101 (mensalidade), 104 (13º), 110 (correção).

### 13º na consignação (CN) — 0.6, aprovado pelo usuário em 30/11/2026
- Avos do início ao fim do período indevido ("Contar a partir de" segue o início e pode ser alterado).
- Caixa "O 13º de (último ano do período) já foi pago integralmente": marcada, esse ano é contado até dezembro; desmarcada, até o fim do período. A marca se desfaz se o ano mudar.
- Duas parcelas dentro do período: metade em cada (centavo restante na segunda).
- Só uma parcela dentro do período: tudo nela.
- Período começa depois das parcelas: tudo em novembro (começando em dezembro, em dezembro; terminando antes de novembro, no último mês).
- Período termina antes das parcelas: tudo no último mês.
- Meses das parcelas: calendário do programa (adiantamento desde 2006; parcela final desde 2020, antes sugere novembro), alteráveis na conferência. Antes de 2006, parcela única.
- Renda usada (confirmado pelo usuário em 30/11/2026): o valor do 13º do ano usa a renda do mês da última parcela (último mês de lançamento), inclusive quando as parcelas ficam em meses com rendas diferentes.
- Parcela anterior à DDB gera aviso.
- Valor pago por PAB (confirmado pelo usuário em 01/12/2026): a CN corrige desde cada competência, como já faz. O PAB pago depois já vem corrigido; corrigir desde a competência equivale a atualizar o valor recebido do pagamento até hoje, desde que o PAB tenha pago as mesmas parcelas pelo mesmo índice (pode haver diferença de centavos). Se o valor pago for diferente, o servidor confere no histórico de créditos. Referência a conferir no Diário Oficial: art. 668-J da IN 128/2022, incluído pela IN 170/2024.
- 0.6.9: quando o servidor troca o mês de uma parcela, o PDF registra o ano, os meses escolhidos e o calendário do programa.
- 0.6.9 (CN e CP): quando o fim do mês muda a contagem de avos, o aviso diz qual contagem foi usada (dias corridos ou mês de 30 dias), sempre a que dá mais avos.
- 0.6.10 (CN): se as parcelas do 13º do último ano estão dentro do período e a caixa "13º já pago integralmente" está desmarcada, aparece aviso lembrando que o 13º do ano foi pago por inteiro e a conta usou só os avos até o fim. (O aviso de MR divergente que a 0.6.10 trazia foi substituído pela regra da 0.6.11.)
- Contagem do fim do mês (decisão do usuário em 01/12/2026, CN e CP): manter a escolha automática, sem opção na tela. Na calculadora atual o servidor escolhe entre mês de 30 dias, dias corridos ou os dois; o programa aplica sempre "os dois" (mais avos), o que na CN aumenta o valor a devolver. Se na atual for escolhida outra opção, os resultados podem diferir. Não conferido em norma.
- Não há equivalente na calculadora atual: quando as parcelas ficam separadas, a correção difere da dela.

### Regras por espécie (0.4)
- Aposentadorias e auxílios por incapacidade já incluídos: renda paga não inferior ao salário mínimo; limite no teto.
- 36 e 94: piso de **50% do salário mínimo** (confirmado pelo usuário em 26/11/2026). DIB anterior a 15/04/1994: 30%, como na calculadora atual (conferir a norma).
- 87 e 88: um salário mínimo em cada competência; sem 13º (Decreto 6.214/2007, art. 22). A RMI não entra na conta; se divergir do mínimo da DIB, avisa.
- Casos reais conferidos: espécie 31 (caso de referência) e espécie 94 no CN com 13º (usuário, 30/11/2026, versão 0.6.7; confirmou que bateu ao centavo, sem informar a fonte da comparação; nenhum dado do caso foi guardado). Não conferidos com caso real: o CP da espécie 94 e as demais espécies. Um caso não confirma todas as regras: o piso de 30% continua a conferir na norma. Aviso "espécie ainda não foi conferida com um caso real": retirado só da 31 e da 94 (0.6.8, pedido do usuário; na 94 vale para CN e CP).
- Renda conhecida: a conta parte do valor no mês informado; não há valores antes desse mês.
- Índices de reajuste do teto (como na calculadora atual): o do primeiro reajuste multiplica o primeiro índice aplicado; o da EC 20 entra em 12/1998 e o da EC 41 em 01/2004.
- Reajuste complementar de 08/2006: só para DIB anterior a 04/2006 (tabela da calculadora atual).

"Confirmado" significa que reproduz a planilha da calculadora atual; falta conferir com as normas. Os fatores de correção de 11/2026 já são os da planilha oficial.

## 6. Pendente de definição
- 13º no pagamento (CP): mês, adiantamento e parcelas ainda não revistos.
- Contagem do 13º em janeiro e fevereiro quando o período é parcial.
- Período que começa no dia 31 (o usuário escolhe pagar 0 ou 1 dia).
- Descontos no pagamento (contribuição previdenciária, ex.: B80) e outras rubricas.
- Adicional de acompanhante, redução por acumulação, cotas de pensão.
- Créditos não pagos, devolvidos ou bloqueados no PDF de créditos.
- Rubricas informativas do PDF (ex.: 303 não é descontada).
- Ordem das próximas espécies (usuário, 26/11/2026): aposentadorias em geral, depois pensões, depois salário-maternidade. Meta final: todos os benefícios.
- Casos reais conferidos (sem dados pessoais) para as demais espécies e para o CP da 94.
- 13º anterior a 2020: sem calendário; o programa sugere novembro.

## 7. Índices e tabelas
- Correção: planilhas mensais do site da Previdência (art. 175 do RPS): https://www.gov.br/previdencia/pt-br/assuntos/previdencia-social/legislacao/indice-de-atualizacao-dos-beneficios-pagos-com-atraso
- Escolhida a importação manual (opção C): menu com "Página de índices" e "Atualizar índices" (escolher o .xlsx, conferir e confirmar).
- Formato (11/2026): aba única "Art. 175"; coluna B mês, coluna C fator; começa em 07/1994; último mês = anterior à referência; referência e portaria no cabeçalho.
- Conferências: formato, referência, portaria, meses sem falha, razão constante em relação à planilha mais próxima e aos índices mensais (tolerância 0,0015%). Divergência bloqueia.
- Armazenamento: armazenamento local do navegador, por computador. Há botão para apagar as importadas.
- A importação não atualiza salário mínimo, teto, reajuste nem 13º.
- Salário mínimo, teto, reajustes, alíquotas e datas do 13º: atualização com confirmação humana.
- Validar lacunas, avisar mês faltante e mostrar no PDF a portaria do último índice.
- No programa: planilha oficial de 11/2026 (388 fatores, desde 07/1994) e tabelas da calculadora atual (07/1994 a 12/2026; índices mensais até 11/2026).

## 8. PDF (modelo aprovado: "ótimo")
Uma página A4 deitada (mais, se o período for longo):
- Título conforme a finalidade, data de emissão.
- Identificação: benefício, segurado, DIB, RMI, DCB (quando preenchida), período, correção até, motivo.
- Tabela: competência, memória de cálculo, reajuste, 101, 104, valor do mês, fator, 110, total.
- Resumo por rubrica e total.
- Critérios e fontes, portaria, identificação das tabelas.
- Sem linha para servidor, matrícula, data e assinatura (retirada na 0.5.3 a pedido do usuário em 27/11/2026: ao salvar o documento, essas informações já são acrescentadas).

## 9. Caso de referência (identificação fictícia)
Desde a 0.6 há dois resultados: **CN: 25.111,23** e **CP (regra antiga do 13º): 25.107,84**. No CN, o 13º de 2026 é dividido (o usuário confirmou em 30/11/2026 que foi pago em abril e maio): 04/2026 com 104 518,42, 110 39,00, total 2.631,12; 05/2026 com 104 518,43, 110 22,01, total 2.614,14; rubrica 110 735,29. Os demais meses são iguais aos da tabela, que mostra o resultado CP.
Espécie 31; DIB e DIP 12/08/2025; DDB 01/10/2025; DCB anterior 10/07/2026; DCB alterada 14/08/2025 (42 requerido em 15/08/2025).
Período 15/08/2025 a 10/07/2026; RMI 2.061,75; correção até 11/2026 (último índice 1,002200, Portaria MPS nº 1.624, de 12/11/2026).
Fatores oficiais por competência (08/2025 a 07/2026): 1,050667; 1,045230; 1,044917; 1,044603; 1,042415; 1,038364; 1,032582; 1,023271; 1,015049; 1,008494; 1,007084; 1,007185. Os valores são iguais, ao centavo, nos dois métodos.
Reajuste em 01/2026: 1,005800, renda 2.073,70. 13º pago em 11/2025 (5/12) e 05/2026 (6/12), sem adiantamento.

| Compet. | 101 | 104 | 110 | Total |
|---|---|---|---|---|
| 08/2025 | 1.099,60 | | 55,71 | 1.155,31 |
| 09/2025 | 2.061,75 | | 93,25 | 2.155,00 |
| 10/2025 | 2.061,75 | | 92,60 | 2.154,35 |
| 11/2025 | 2.061,75 | 859,06 | 130,27 | 3.051,08 |
| 12/2025 | 2.061,75 | | 87,44 | 2.149,19 |
| 01/2026 | 2.073,70 | | 79,55 | 2.153,25 |
| 02/2026 | 2.073,70 | | 67,56 | 2.141,26 |
| 03/2026 | 2.073,70 | | 48,25 | 2.121,95 |
| 04/2026 | 2.073,70 | | 31,20 | 2.104,90 |
| 05/2026 | 2.073,70 | 1.036,85 | 26,42 | 3.136,97 |
| 06/2026 | 2.073,70 | | 14,69 | 2.088,39 |
| 07/2026 | 691,23 | | 4,96 | 696,19 |
| **Total** | **22.480,03** | **1.895,91** | **731,90** | **25.107,84** |

## 10. Problemas da calculadora atual a não repetir
- Aceitar MR divergente e indicar redução por acumulação inexistente.
- Não reconhecer redução real por acumulação.
- Gravar arquivo mesmo quando o usuário cancela.
- Omitir o adiantamento do 13º sem aviso quando falta a tabela do ano.
- Zerar o mês sem aviso quando o início é no dia 31.
- Atualizar tabelas sem verificar a origem e sem cópia de reserva.
- Deixar arquivos temporários com dados de segurados.

## 11. Etapas
| Etapa | Entrega |
|---|---|
| A | Protótipo das telas, com dados fictícios |
| B | Leitura do SIBE |
| C | Cálculo e importação de índices, com os casos de referência |
| D | PDF |
| E | Teste com a equipe |
| Depois | Aposentadorias restantes, pensões, salário-maternidade, demais espécies; leitura do PDF de créditos; parcelamento da consignação |

## 12. Versões
Arquivos (aprovado pelo usuário em 30/11/2026):
- O programa é um arquivo só, `calculadora.html`, substituído a cada mudança. A versão aparece na tela e no PDF.
- Enquanto uma versão nova não for aprovada, há uma única cópia da anterior: `Versoes antigas/calculadora-anterior.html`.
- Depois de testada e aprovada pelo usuário, a versão é enviada ao GitHub com a marca dela (ex.: `v0.5.4`).
- Arquivos antigos só são removidos com autorização do usuário.

- **0.1 (26/11/2026):** etapas A, B, D e o cálculo de C (sem importação de índices).
- **0.2 (26/11/2026):** leitura flexível, aviso de campos não encontrados e diagnóstico mascarado. Cálculo sem mudança. Motivo: no computador do usuário não foram lidos DIP, nome, RMI e MR Base; a causa ainda não foi confirmada.
- **0.3 (26/11/2026):** menu, importação da planilha oficial e fator oficial.

Testes: caso de referência 25.107,84 ao centavo; 4.000 casos gerados iguais à calculadora atual na 0.1 (DIB 2016–2026, DIP = DIB, mês padrão do 13º, sem contribuição, sem adiantamento, coeficiente 100%, política salarial); leitura com telas fictícias em 11 formatos. Na 0.3: 4.000 casos continuam iguais pelo método de índices mensais; leitor de planilha testado no arquivo oficial de 11/2026 (130 fatores idênticos aos do programa) e com arquivos errados ou alterados. A planilha de um mês seguinte só foi simulada.
- **0.4 (26/11/2026):** retirado o limite de DIB; período a partir de 07/1994; renda conhecida; índices do teto; espécies 36, 94, 87 e 88. Planilhas importadas em versão anterior precisam ser importadas de novo.

Testes da 0.4: caso de referência 25.107,84 ao centavo. Comparação com a calculadora atual: 4.000 casos (cenário da 0.1) e mais três amostras de 8.000 casos desde 1994, com as espécies 31, 32, 36, 41, 42, 46, 87, 88, 91 e 94, renda conhecida e índices do teto; nenhum valor diferente entre os casos calculados (os demais deram erro nos dois). Método de índices mensais, DIP = DIB, mês padrão do 13º, sem adiantamento e sem descontos; 87 e 88 comparadas no modo "salários mínimos". Os 388 fatores oficiais diferem do método de índices em no máximo 0,0005%. Tela e PDF testados com dados inventados.

Alcance: espécies 31, 32, 36, 41, 42, 46, 57, 87, 88, 91, 92 e 94 (só a 31 conferida com caso real); DIB sem limite; período a partir de 07/1994. Não calcula acompanhante, redução por acumulação, cotas, adiantamento do 13º nem descontos. Acumulação bloqueia o cálculo, exceto em 31, 36, 87, 88, 91 e 94, em que avisa e não reduz.
- **0.4.1 (27/11/2026):** na primeira tela, a caixa do CONBAS passou para antes da do INFBEN. Cálculo sem mudança.
- **0.5 (27/11/2026):** ajustes da avaliação de design (itens A1 a A4, M1 a M7 e os de baixa prioridade, com as cores propostas). Cálculo, leitura e importação sem mudança. Não alterada: letra dos critérios no PDF (testar no papel).

Testes da 0.5: caso de referência 25.107,84 ao centavo; leitura sem falhas; motor, tabelas, leitor e importação idênticos aos da 0.4.1; telas, teclado, avisos e PDF testados em navegador de teste com dados inventados. Não testados: importação de planilha válida, janela real de impressão, Chrome/Edge do Windows e leitor de tela.
- **0.5.1 (27/11/2026):** correções da segunda avaliação de design (N1 a N11). Cálculo, leitura e importação sem mudança. No PDF entrou a linha "Referência" acima das assinaturas.

Testes da 0.5.1: caso de referência 25.107,84 ao centavo; motor, tabelas, leitor e importação sem mudança; cada correção testada em navegador de teste; PDFs de 6 a 45 meses, com poucos e muitos avisos, sem página sem identificação nem assinatura solta. Não testados: Windows, impressão real, planilha válida e leitor de tela.
- **0.5.2 (27/11/2026):** lista de motivos da consignação e opção "Outro". Cálculo, leitura e importação sem mudança.

Testes da 0.5.2: caso de referência 25.107,84 ao centavo; cálculo sem mudança; cada motivo, "Outro" e pagamento conferidos no PDF em navegador de teste. Não testados: Windows e impressão real.
- **0.5.3 (27/11/2026):** retiradas do PDF as linhas de servidor, matrícula, data e assinatura. Cálculo sem mudança.

Testes da 0.5.3: caso de referência 25.107,84 ao centavo; PDF do caso em 1 página, sem as linhas, em navegador de teste. Não testados: Windows e impressão real.
- **0.5.4 (30/11/2026):** ⓘ com explicação ao lado dos títulos. Cálculo, leitura e importação sem mudança.

Testes da 0.5.4: caso de referência 25.107,84 ao centavo; motor, tabelas, leitor e importação sem mudança; os 10 ⓘ testados com mouse, clique, teclado e toque simulado, em tela larga e estreita, em navegador de teste; PDF do caso igual ao da 0.5.3, exceto o número da versão. Não testados: Windows e impressão real.
- **0.5.5 (30/11/2026):** novos nomes nos botões da tela inicial. Cálculo, leitura e importação sem mudança.

Testes da 0.5.5: caso de referência 25.107,84 ao centavo; botões conferidos em tela larga e estreita, em navegador de teste; PDF do caso igual ao da 0.5.4, exceto o número da versão. Não testados: Windows e impressão real.
- **0.6 (30/11/2026):** regra própria do 13º no CN. CP sem mudança de cálculo.

Testes da 0.6: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; CP idêntico ao da 0.5.5 em 18.726 casos gerados; 13º do CN igual a uma segunda implementação das regras em 19.596 casos gerados; telas e PDF testados em navegador de teste, em tela larga e estreita. Não testados: Windows, impressão real e comparação do CN com o histórico de créditos.
- **0.6.1 (30/11/2026):** novo nome, novo texto da situação dos índices e aviso sobre os dados no rodapé. Cálculo, leitura e importação sem mudança.

Testes da 0.6.1: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; topo e rodapé conferidos em tela larga e estreita, em navegador de teste. Não testados: Windows e impressão real.
- **0.6.2 (30/11/2026):** ajustes no quadro "Para que é o cálculo?". Cálculo, leitura e importação sem mudança.

Testes da 0.6.2: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; quadro conferido em tela larga e estreita, em navegador de teste. Não testados: Windows e impressão real.
- **0.6.3 (30/11/2026):** botões CP e CN menores. Cálculo, leitura e importação sem mudança.

Testes da 0.6.3: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; botões conferidos em tela larga e estreita, em navegador de teste. Não testados: Windows e impressão real.
- **0.6.4 (30/11/2026):** retirado o quadro branco em volta de "Para que é o cálculo?". Cálculo, leitura e importação sem mudança.

Testes da 0.6.4: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; tela conferida em largura grande e estreita, em navegador de teste. Não testados: Windows e impressão real.
- **0.6.5 (30/11/2026):** quadro das telas unido aos botões; retirado "Continuar a conferência". Cálculo, leitura e importação sem mudança.

Testes da 0.6.5: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; leitura, digitação, volta pela aba sem perda de dados e tela larga e estreita conferidas em navegador de teste. Não testados: Windows e impressão real.
- **0.6.6 (30/11/2026):** novo quadro do 13º. Cálculo, leitura e importação sem mudança.

Testes da 0.6.6: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; quadro do 13º (Sim, Não, espécie 87, CP, anos e parcelas) e PDF do CN conferidos em navegador de teste, em três larguras. Não testados: Windows e impressão real.
- **0.6.7 (30/11/2026):** Início e Fim em branco e obrigatórios; um único campo DCB (do CONBAS) nos dados do benefício; retirados os botões de período sugerido; caixa de cessação sempre desmarcada. Cálculo e importação sem mudança.

Testes da 0.6.7: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; leitura das telas sem falhas; DCB diferente, só no INFBEN, só no CONBAS, ausente e igual, período em branco, caixa de cessação e PDF conferidos em navegador de teste, em três larguras. Não testados: Windows e impressão real.
- **0.6.8 (30/11/2026):** retirado o aviso de espécie não conferida na 94. Cálculo, leitura e importação sem mudança.

Testes da 0.6.8: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; aviso ausente na 31 e na 94 (CN e CP) e presente na 36, em navegador de teste; leitura das telas sem falhas. Não testados: Windows e impressão real.

Em 30/11/2026 o usuário aprovou a 0.6.8 e autorizou retirar do GitHub o arquivo antigo `calculadora-v0.5.3.html` (continua disponível na marca `v0.5.3`).

- **0.6.9 (01/12/2026):** PDF do CN registra meses de parcela alterados; novo texto do aviso de contagem do 13º. Valores, leitura e importação sem mudança.

Testes da 0.6.9: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; 20.000 casos gerados com valores iguais aos da 0.6.8; texto do PDF e aviso conferidos em navegador de teste; leitura das telas sem falhas. Não testados: Windows e impressão real.

- **0.6.10 (16/12/2026):** dois avisos mais claros no CN (13º do último ano e MR divergente), a pedido do usuário depois de comparar o resultado com o relatório do SIBE. O 13º do ano anterior ao período (parcelas pagas antes do início) continua sendo cobrado, por decisão do usuário. Valores, leitura e importação sem mudança.

Testes da 0.6.10: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; leitura sem falhas; avisos conferidos em navegador de teste com dados inventados.
- **0.6.12 (16/12/2026):** aviso do índice de correção no topo. Verde (✓ em dia) quando o mês de hoje é o da planilha oficial mais recente ou anterior; amarelo do dia 1 ao 12 do mês seguinte (a planilha costuma sair até o dia 12); vermelho a partir do dia 13, ou com dois meses ou mais de atraso. Vermelho também mostra uma faixa ao abrir o programa, com botão Atualizar índices e botão Fechar (some até reabrir). Depende da data do computador; só lembrete, não entra no cálculo e o programa continua sem consultar a internet. Regra em motor.estadoIndice; teste teste_indice.js (datas simuladas). Caso de referência inalterado (25.111,23 CN e 25.107,84 CP). Arredondamento da correção mantido como está (decisão do usuário: fator de 6 casas e centavos truncados; o SIBE pode ficar alguns centavos acima).
- **0.6.11 (16/12/2026):** a conta passa a partir da **MR base** (INFBEN, com a competência do último cálculo) quando as duas estão preenchidas; sem elas, parte da RMI, como antes. Pedido do usuário depois de comparar com o relatório do SIBE, em que a RMI recalculada dava renda cerca de 1% abaixo da paga. Nenhuma seção nova na tela.
  - Regra: a renda do mês da MR é a da MR; os meses anteriores saem dividindo pelo índice de cada reajuste (menor renda que, reajustada e truncada, chega à renda seguinte); os posteriores, multiplicando. Piso e teto valem em cada mês. Se a conta de volta não fecha ao centavo, avisa que pode diferir em centavos.
  - Cai para a RMI, com aviso e o motivo: MR anterior à DIB ou renda no teto (não dá para voltar). "Partir de uma renda já conhecida" continua valendo e tem precedência. Espécies 87 e 88 não mudam.
  - Aviso quando a MR difere do que a RMI daria na mesma competência, com os dois valores. O PDF registra que a conta partiu da MR base.
  - Valores só mudam quando a MR difere da RMI. Caso de referência pela MR (2.073,70 em 07/2026): 25.111,23, igual ao da RMI.

Testes da 0.6.11: caso de referência 25.111,23 (CN) e 25.107,84 (CP), ao centavo; 	este_mr.js: referência pela MR e 3.000 casos gerados em que a MR vinda da cadeia da RMI dá resultado idêntico (linha a linha), mais MR diferente, MR no teto e MR anterior à DIB; telas em navegador de teste com dados inventados. Não testados: Windows e impressão real.
