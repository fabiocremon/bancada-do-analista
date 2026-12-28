# Histórico de alterações

Registro das mudanças feitas na extensão **Planilha Salarial – Diferenças INSS**.
As entradas mais recentes ficam no topo.

---

## 2026-10-15 — Repositório no GitHub

- Criado pelo autor: `https://github.com/fabiocremon/Calcula_diferenca_competencia` (**privado**).
- Remoto `origin` adicionado e branch `main` enviada com todo o histórico (11 commits, até a versão 2.1). Nenhum dado de segurado nos arquivos (verificado por busca de NIT, CPF e nomes). O ZIP de `dist/` não é versionado.
- "About": a descrição escrita pelo autor foi mantida e foram acrescentados os tópicos `chrome-extension`, `edge-extension`, `manifest-v3`, `javascript`, `inss`, `previdencia-social` e `calculadora`.
- `CLAUDE.md` atualizado (seção Controle de versão).
- **Licença:** nenhuma, por decisão do autor (sem arquivo `LICENSE`).
- **Release `v2.1`** com o `Planilha-Salarial-v2.1.zip` anexado, criada a partir da tag `v2.1`. Como o repositório é privado, só quem for colaborador consegue baixar; a distribuição aos colegas continua pelo ZIP enviado diretamente.
- O ZIP da Release é gerado com o procedimento de `GERAR-PACOTE-ZIP.md`, a partir do estado já commitado (o ZIP em si não é versionado).

---

## 2026-10-13 — Versão 2.1

**Motivo:** o conteúdo da extensão mudou (travas de diferença zero ou negativa e de competência repetida, ícones novos) e o pacote continuava como 2.0, o que confundiria os colegas que já tenham o ZIP antigo.

**O que mudou**
- Versão **2.1** no `manifest.json`, no rodapé do popup, no guia de instalação (HTML e PDF), no `README.md` e no `CLAUDE.md`.
- Descrição do manifest corrigida de "SalWeb" para "SAL".
- PDF do guia gerado de novo (7 páginas).
- `dist/Planilha-Salarial-v2.0.zip` apagado; gerado `dist/Planilha-Salarial-v2.1.zip` com o procedimento de `GERAR-PACOTE-ZIP.md`. Tamanho: **454 KB** (era 5,7 MB), por causa dos ícones.

**Verificação:** o ZIP foi extraído e cada arquivo conferido por hash contra a origem (0 diferenças); `manifest.json` na raiz com versão 2.1; matriz de 2.040 execuções rodada **sobre o pacote extraído**, com saída idêntica à de referência e 0 erros de JavaScript.

**Para quem já tem a 2.0:** substituir os arquivos da pasta pelos do ZIP novo e clicar no ícone de atualizar (seta circular) no quadro da extensão (o guia explica).

---

## 2026-10-13 — Ícones nos tamanhos corretos

**Motivo:** `icon16.png`, `icon48.png` e `icon128.png` eram o mesmo arquivo de 1,8 MB (1536 x 1024, retangular), o que deixava o pacote em 5,7 MB e fazia o logo aparecer esticado no cabeçalho do popup.

**O que mudou**
- Os três ícones foram refeitos a partir da imagem original: recorte **quadrado** de 800 x 800 px centrado no desenho, reduzido em cadeia (256, 128, 48, 16) com interpolação bicúbica de alta qualidade.
- Tamanhos: `icon128.png` 128 x 128 (15 KB), `icon48.png` 48 x 48 (3 KB), `icon16.png` 16 x 16 (0,7 KB). Antes: 1,8 MB cada.
- `popup.html`: o logo do cabeçalho usava o `icon16.png` esticado a 64 x 64; passou a usar o `icon128.png`, nítido e na proporção.
- O original (1536 x 1024) continua no histórico do git (commit anterior).
- Não alterados: `Atencao.png` (258 KB) e `Success.png`, usados nos alertas a 24 px; podem ser reduzidos se o peso incomodar.

**Verificação:** dimensões conferidas; imagens de 128 e 16 px vistas; topo do popup renderizado no Edge headless com o logo nítido.

---

## 2026-10-13 — Confirmação do código 1295

- Dúvida antiga: o 1295 ("CI optante LC 123 mensal compl") usa `SM x 9% - valor pago`, enquanto os demais códigos "compl" (1244, 1686) são de valor fixo.
- O autor confirmou que o 1295 é de **diferença** (o segurado pode complementar o valor entre o salário mínimo e o teto, então o valor pago entra no cálculo). Nenhuma alteração de código; só registro em `REGRAS-DE-NEGOCIO.md`.

---

## 2026-10-13 — Trava para competência repetida

**Motivo:** o autor percebeu que era possível lançar a mesma competência mais de uma vez (por exemplo, calcular o mesmo período duas vezes). O correto é impedir e avisar.

**O que mudou**
- `preencher.js`: competência que já está na tabela **não é incluída de novo**, mesmo com outro código de pagamento. O aviso (10 s) diz quantas foram ignoradas, quais e com qual código já estão (até 6, depois "e mais N"), e orienta a excluir a linha antes de calcular de novo. Combina com os avisos de salário mínimo ausente e de diferença zero ou negativa.
- `tabela.js`: nova função `itemDaCompetencia(mesAno)`.
- `exportacao.js`: na importação de CSV mantém a primeira linha de cada competência e ignora as repetidas, com aviso.
- `envio.js`: a validação antes do envio bloqueia seleção com duas linhas da mesma competência (dados antigos), indicando as linhas.
- `alertas.js`: `resumirLista` e `DURACAO_AVISO_LONGO_MS` passam a ser compartilhados pelos avisos.
- Nenhuma fórmula foi alterada.

**Arquivos alterados:** `src/popup/preencher.js`, `tabela.js`, `exportacao.js`, `envio.js`, `alertas.js`, `documentacao/REGRAS-DE-NEGOCIO.md`, `README.md`, `CLAUDE.md`

**Verificação**
- Matriz de 2.040 execuções (a mesma da trava anterior): saída **idêntica byte a byte** (a matriz limpa a tabela a cada execução, então não gera repetidas e não deve mudar). 0 erros de JavaScript.
- Cenários de repetição, em sequência: primeira vez (3 linhas); repetir o mesmo período (nada novo, aviso das 3); períodos sobrepostos (entram só as novas, aviso das repetidas); mesmo mês com outro código (recusado, informa o código atual); excluir a linha e lançar de novo (entra); ano todo repetido (aviso com "e mais 6", tabela inalterada); CSV com competência repetida (mantém a primeira); envio com dados antigos repetidos (bloqueado, nada enviado).

**Regra confirmada:** o bloqueio vale para qualquer código, pois o SAL aceita apenas 1 código por competência (confirmado pelo autor).

**Status:** aguardando teste do autor.

---

## 2026-10-13 — Trava para diferença zero ou negativa

**Motivo:** o autor percebeu no uso que competências com diferença zero ou negativa entravam na tabela e podiam ser enviadas ao SAL. Pedido: avisar que a diferença é zero ou menor que zero e pular a competência.

**O que mudou**
- `preencher.js`: depois de calcular, a competência com diferença que não seja maior que zero (em centavos) **não entra na tabela** e é listada num aviso, com o valor de cada uma (até 6, depois "e mais N"). O aviso fica 10 s na tela e é combinado com o aviso de salário mínimo ausente, quando houver.
- `calculo.js`: nova função `diferencaTemValor(diferenca)`, que compara em centavos. Isso evita que o ponto flutuante transforme um "zero" em 0,00000000000005 e deixe passar (caso real: valor pago R$ 324,20 no código 1007 em 2026).
- `envio.js`: a validação antes do envio recusa linhas com diferença zero ou negativa já presentes na tabela (CSV, cálculos antigos), com mensagem indicando a linha.
- `alertas.js`: `mostrarErro` aceita a duração do aviso (padrão 4 s).
- **Nenhuma fórmula foi alterada**: é um filtro depois do cálculo.

**Arquivos alterados:** `src/popup/calculo.js`, `preencher.js`, `envio.js`, `alertas.js`, `documentacao/REGRAS-DE-NEGOCIO.md`, `README.md`

**Verificação (regressão antes e depois)**
- Matriz de 2.040 execuções (17 códigos, com e sem GFIP, 10 valores pagos, 6 períodos), incluindo valores pagos que zeram e invertem a diferença. Da linha de base: 8.320 competências calculadas, 21 com diferença zero e 2.776 negativas.
- Resultado: 5.523 competências mantidas (todas com diferença positiva, idênticas) e 2.797 removidas (21 + 2.776, exatamente as sem valor). Das 2.040 execuções, 1.353 sem nada a remover ficaram idênticas, inclusive as mensagens; as 687 com remoção mostraram o aviso. 0 divergências, 0 erros de JavaScript.
- Teste do envio: com 3 linhas sem diferença positiva marcadas, nada foi enviado e a mensagem listou as 3; com só a linha positiva marcada, foi enviada e ficou Confirmada.

**Status:** aguardando teste do autor.

---

## 2026-10-01 — Pacote ZIP da extensão

**Motivo:** ter um único arquivo para enviar aos colegas.

**O que foi criado**
- `documentacao/GERAR-PACOTE-ZIP.md`: procedimento (bloco de PowerShell) para gerar `dist/Planilha-Salarial-vX.Y.zip`, com a versão do `manifest.json` no nome. `dist/` fica fora do git (`.gitignore` ignora `*.zip`).
- ZIP "plano": `manifest.json` direto na raiz, para que "Extrair tudo" crie a pasta certa, sem pasta dentro de pasta.
- Conteúdo (25 arquivos): `manifest.json`, `README.md`, `src/`, `dados/`, `icons/` e, em `documentacao/`, o guia (HTML e PDF), as regras de negócio, a atualização do salário mínimo e o changelog. Ficam de fora o `CLAUDE.md`, o `.git`, o PDF da Portaria e este procedimento.
- Nomes gravados com barra normal (`/`), sem usar o `Compress-Archive` do PowerShell 5.1.
- O README deixou de citar o `CLAUDE.md`, que não vai no pacote.

**Verificação:** o bloco documentado foi executado; o ZIP foi extraído e cada arquivo conferido por hash contra a origem (0 diferenças); o manifest extraído aponta só para arquivos presentes no pacote.

**Observação:** o ZIP tem 5,7 MB porque `icon16.png`, `icon48.png` e `icon128.png` são o mesmo arquivo de 1,8 MB (a mesma imagem para os três tamanhos). Funciona, mas pode ser reduzido redimensionando cada ícone para o seu tamanho (16, 48 e 128 pixels). Não alterado.

---

## 2026-10-01 — Guia ilustrado de instalação

**Motivo:** a instalação exige o modo do desenvolvedor, e alguns colegas têm pouca familiaridade com informática. Dúvida do autor sobre um jeito mais simples; enquanto a publicação em loja ou a instalação por política da TI não é decidida, um guia visual reduz o atrito.

**O que foi criado**
- `documentacao/guia-instalacao.html`: página única, autocontida, com 7 passos numerados, ilustrações desenhadas das telas (setas e destaques em vermelho), quadros de alerta, o que fazer com o aviso periódico do navegador e uma tabela de problemas comuns. Cobre Chrome e Edge. Pode ser aberta no navegador ou impressa.
- `documentacao/guia-instalacao.pdf`: a mesma coisa em PDF (7 páginas), gerado com o Edge headless.
- README e CLAUDE.md apontam para o guia.

**Observações**
- As telas são **ilustrações**, não capturas reais; a aparência e alguns textos de botão podem variar entre versões do Chrome e do Edge (por exemplo "Carregar sem compactação" no Chrome e "Carregar descompactada" no Edge; a posição do interruptor no Edge). Convém validar com um colega em cada navegador.
- O texto sobre o aviso periódico ("Cancelar" ou "Manter") descreve o comportamento em geral; os rótulos exatos dos botões não foram verificados.
- As páginas do PDF não foram conferidas visualmente (só a contagem de páginas); o HTML foi conferido por imagens de cada passo.
- Não resolve o aviso em si: ele só desaparece com instalação por política da TI ou publicação em loja.

---

## 2026-10-01 — Limite 1007/1902 passa a incluir o mês 12 anterior

**Motivo:** o autor testou a extensão e a competência 12/2020 foi para o código 1902, mas deve ser 1007. O limite é "5 anos mais o mês 12 anterior".

**O que mudou** (regra confirmada pelo autor)
- Limite = **12/(ano atual - 6)**. Em 2026 é 12/2020; em 2027 será 12/2021. Muda só em janeiro (em dezembro de 2026 continua 12/2020).
- 1007 vale a partir do limite (12/2020 inclusive); 1902 vale só antes dele (até 11/2020).
- Intervalo que cruza o limite continua bloqueado com aviso.
- A comparação agora considera ano e mês (antes só o ano). Constantes `ANOS_RECUO_LIMITE_1007 = 6` e `MES_LIMITE_1007 = 12` em `calculo.js`; `mensagemLimiteCodigo` recebe também os meses.
- Mensagens de bloqueio ajustadas (sem a expressão "últimos 5 anos").
- Nenhuma fórmula de valor foi alterada.

**Arquivos alterados:** `src/popup/calculo.js`, `src/popup/preencher.js`, `documentacao/REGRAS-DE-NEGOCIO.md`, `README.md`, `CLAUDE.md`

**Verificação (regressão):** a matriz de 1.041 execuções foi comparada com a gravada antes da reorganização, mais 16 casos novos ao redor do limite. Das 1.041 linhas, 975 ficaram idênticas (todos os cálculos de valor). Das 66 que mudaram, 63 só tiveram o texto da mensagem de bloqueio alterado e 3 mudaram de estado exatamente como a nova regra manda: 1007 em 12/2020 (sozinho e em 12/2020 a 01/2021) passou de bloqueado para calculado, e 1902 em 12/2020 passou de calculado para bloqueado. Casos novos corretos: 1902 calcula 11/2020 e antes; 1007 bloqueia 11/2020 e calcula de 12/2020 em diante; intervalos que cruzam o limite são bloqueados nos dois códigos.

**Status:** aguardando teste do autor.

---

## 2026-10-01 — Reorganização do projeto (pastas, módulos e limpeza)

**Motivo:** o `popup.js` tinha 1.002 linhas misturando cálculo, salário mínimo, tabela, envio, CSV, impressão e alertas, com as fórmulas dentro do manipulador de um botão. Difícil de ler, de conferir e de alterar com segurança.

**Estrutura nova**

| Antes | Depois |
|---|---|
| `popup.html` (com CSS embutido) | `src/popup/popup.html` + `src/popup/popup.css` |
| `scripts/popup.js` | `src/popup/` dividido em módulos ES: `main.js`, `calculo.js`, `salario-minimo.js`, `preencher.js`, `tabela.js`, `envio.js`, `exportacao.js`, `alertas.js` |
| `scripts/background.js` | `src/background/background.js` |
| `scripts/content.js` | `src/content/content.js` |
| `documentação/` | `documentacao/` (sem acento) |
| (não existia) | `README.md` (instalação e uso para os colegas) e `.gitignore` |

Os caminhos das entradas anteriores deste changelog são os da época.

**O que mudou no código**
- As fórmulas foram **movidas sem alteração** para `calculo.js` (funções puras: `calcularCompetencia`, `calcularValorCorreto`, `mensagemLimiteCodigo`, `listarCompetencias`). O manipulador do botão agora só lê a tela, chama o cálculo e atualiza a tabela.
- Ícones dos alertas passam a usar `chrome.runtime.getURL`, independente de onde o HTML está.
- Manifest e injeção do content script apontam para os novos caminhos.

**Limpeza**
- Removidos: função de debug sem uso, listener duplicado do botão Relatório, logs de carregamento, comentários obsoletos e emojis (logs e textos do popup). A função de relatório foi preservada e fica ligada ao botão `relatorioBtn` se ele for adicionado ao HTML.
- Alertas de erro, sucesso e progresso passaram a usar uma única função de construção.
- Versão do rodapé do popup corrigida de 1.3.0 para 2.0 (a do manifest).

**Verificação (regressão antes e depois)**
- Matriz de 1.041 execuções do popup no Edge headless: os 17 códigos, com e sem GFIP, 5 valores pagos e 6 períodos, mais entradas inválidas e limites 1007/1902. A saída (linhas da tabela e mensagens) ficou **idêntica byte a byte** à gravada antes da reorganização, após cada etapa (mover pastas; dividir em módulos).
- Teste do popup: status por linha do envio, tooltips, ícones, seleção das não confirmadas, excluir, limpar, salvar CSV e importar CSV: sem erros de JavaScript.
- Teste integrado do envio ao SAL (SAL simulado), com 11 cenários: todos corretos.
- Não testado: carregar a extensão reorganizada no navegador (instalação real). Aguardando teste do autor.

**Observação:** o botão Imprimir grava um script dentro da janela de impressão, o que a política de conteúdo das extensões pode bloquear; não foi alterado nem verificado nesta reorganização.

---

## 2026-10-01 — Regras de cálculo dos códigos 1120, 1236, 1287, 1805 e 1821

**Motivo:** esses cinco códigos não tinham regra: o valor correto saía 0 e a diferença saía negativa (0 menos o valor pago), sem aviso.

**O que mudou** (fórmulas confirmadas pelo autor)
- Cálculo `SM x alíquota - valor pago`, com as alíquotas da Portaria DIRBEN/INSS nº 990/2022, Anexo I:
  - 1120, 1236 e 1805: 11%
  - 1287: 20%
  - 1821: 9% (não é valor fixo)
- A dedução de 45% (1120 e 1805) não altera o cálculo, pois o 11% já é a alíquota final.
- Nenhum desses códigos tem condição de período.
- `calcularValorCorreto` em `popup.js` ganhou os cinco códigos. Os demais não foram alterados.

**Arquivos alterados:** `scripts/popup.js`, `documentacao/REGRAS-DE-NEGOCIO.md`

**Verificação:** popup executado no Edge headless com salário mínimo de 03/2026 (R$ 1.621) e valor pago R$ 50: 11% = 178,31 (diferença 128,31); 20% = 324,20 (274,20); 9% = 145,89 (95,89). Códigos antigos (1007, 1163, 1295, 1929, 1244) mantiveram os resultados.

**Fonte:** a Portaria foi lida pelo Boby (outra sessão) a partir do PDF fornecido pelo autor; o Cleytinho não viu o PDF.

---

## 2026-10-01 — Fonte das alíquotas dos códigos sem regra

**Motivo:** os códigos 1120, 1236, 1287, 1805 e 1821 ainda retornam R$ 0,00.

**O que mudou**
- `REGRAS-DE-NEGOCIO.md`: registradas as alíquotas desses códigos conforme a Portaria DIRBEN/INSS nº 990/2022, Anexo I, e as decisões pendentes.
- Apenas documentação. Nenhuma fórmula foi alterada.

---

## 2026-10-01 — Campos de data digitados (MM/AAAA)

**Motivo:** o seletor de mês nativo era pouco prático; o servidor prefere digitar a competência.

**O que mudou**
- "Data Início" e "Data Fim" passam de `type="month"` para texto com máscara `MM/AAAA` (a barra é inserida ao digitar, ex.: `012026` vira `01/2026`).
- `popup.js`: nova função `mesAnoParaIso` converte para `AAAA-MM`, mantendo o restante do cálculo inalterado. Mês fora de 1 a 12 ou formato inválido mostra erro.
- Nenhuma fórmula de cálculo foi alterada.

---

## 2026-10-01 — Salário mínimo via API do Banco Central

**Motivo:** a tabela de salários mínimos era fixa no código, exigia atualização manual e tinha valores errados.

**O que mudou**
- O popup passa a buscar o salário mínimo na API do BCB (SGS, série **1619**):
  `https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados?formato=json`
- Ordem de uso dos dados: **API → cache local → tabela embutida**.
  - Cache salvo em `localStorage` (chave `salariosMinimosCache`), com data da última atualização.
  - A tabela embutida (`salariosMinimosEmbutidos`) continua como último recurso, se a rede interna bloquear a API.
- O popup exibe a fonte em uso (verde = Banco Central, amarelo = cache, vermelho = tabela embutida) e tem o botão **Atualizar**.
- Competências sem salário mínimo disponível são **ignoradas** e listadas em um aviso (antes entravam na tabela com valor zero).
- Corrigidos 4 valores errados na tabela embutida: 04/2000 (150 → 151) e 01/2002, 02/2002, 03/2002 (151 → 180).
- Permissão `https://api.bcb.gov.br/*` adicionada em `host_permissions`.

**Arquivos alterados:** `scripts/popup.js`, `popup.html`, `manifest.json`

**Observações técnicas**
- A consulta é feita **sem filtro de data**, pois o BCB limita consultas com datas a 10 anos. A série completa tem ~17 KB.
- A API devolve os valores como texto (`"1412.00"`) e a data como `01/MM/AAAA`; a conversão para `MM/AAAA` → número está em `converterRespostaBcb`.
- Se a resposta tiver menos de 100 meses, é tratada como inválida e o cache/tabela embutida é mantido.

**Status:** testado pelo usuário no Chrome, funcionando.

---

## 2026-10-01 — Ajustes após análise da página real do SAL

**Como foi feito:** leitura somente da estrutura da tela `formDiferencas.xhtml` pelo Chrome (IDs, atributos, tabela e estilos), sem ler dados do contribuinte e sem clicar em nada. Os testes de envio do autor (3 cenários) já haviam passado no SAL real.

**O que a página real mostrou**
- O formulário é um `POST` com botão `submit` comum: a página **recarrega inteira** após Inserir (confirma o desenho em duas etapas).
- Campos: `selCodigoPagamento`, `dataPag`, `inputCompetencia`, `inputVlOgirinal`, `botaoPrincipalInserir`, `botaoCancelar`. O campo de valor (rótulo "Valor Diferença") é o `inputVlOgirinal`; **não existem** `inputVlDiferenca` nem `inputVlAtualizado`.
- Máscaras jQuery nos campos (`competenciaFormat`, `moedaFormat`); o preenchimento direto funciona (confirmado nos testes).
- A tabela `formInsereDadosRestituicao:gridCalcDiferenca` vazia tem uma linha-placeholder sem competência (já ignorada).
- Mensagens do SAL: `div.mensagem ul li.erro` (vermelha), `li.sucesso`, `li.alerta` (amarela), `li.dica`; também `p.erro`.
- A lista de códigos de pagamento depende da categoria do cálculo. Em "Contribuinte Individual" existem só: 1007, 1120, 1163, 1236, 1244, 1287, 1295, 1805, 1902, 1910.

**O que mudou no `content.js`**
- Removidos os campos inexistentes; o valor vai só para `inputVlOgirinal`, que passou a ser obrigatório (se faltar, nada é preenchido).
- Faixa de erro lida pelos seletores reais do SAL (`li.erro`, `p.erro`, `.ui-state-error`) no lugar da heurística genérica, que poderia confundir um alerta amarelo com erro.
- Se o código não existir na lista do SAL (por exemplo, 1406 num cálculo de Contribuinte Individual), o envio é recusado com mensagem clara. Antes, atribuir o código deixava o campo vazio e o SAL rejeitava.

**Verificação:** teste integrado repetido com a página simulada ajustada à estrutura real (11 cenários, todos corretos, 6 cliques no total).

**Observações**
- A "Data Pagamento" (`dataPag`, padrão = data de hoje) não é preenchida pela extensão; o servidor a confere no SAL antes de enviar. Provavelmente o SAL a usa no cálculo dos acréscimos, mas isso não foi verificado.
- **Facultativo conferido na página real** (tela aberta pelo autor): mesmos IDs de campos e mesma tabela `gridCalcDiferenca` da tela de Contribuinte Individual; lista de códigos 1406, 1473, 1821, 1929, 1686, 1830 e 1945, exatamente os que o popup oferece. Uma linha lançada (01/2026, 1406, 100,00) foi lida corretamente no formato esperado pelo leitor da tabela. Depois da primeira inserção aparece o botão "Confirmar" (`botaoPrincipalConfirmar`), não usado pela extensão. Nenhuma mudança de código foi necessária.
- Um código de outra categoria (por exemplo 1406 em cálculo de CI) é recusado com mensagem clara pelo item acima. O popup não sabe a categoria do SAL; a mensagem de recusa indica os códigos disponíveis.

---

## 2026-10-01 — Confirmação real do envio ao SAL e status por linha

**Motivo:** o "sucesso" era só "formulário preenchido e botão clicado". Com lotes de cerca de 50 competências, uma falha passava despercebida.

**Como o SAL se comporta (capturas de tela do autor)**
- Sucesso: uma linha nova aparece na tabela "Diferenças de Valor Devido" (competência, código de pagamento, valor originário).
- Erro: faixa vermelha no topo, por exemplo "O campo Competência foi lançado em duplicidade. 01/2026".
- A página possivelmente recarrega por inteiro (a confirmar).
- URL: `https://vip-psalweb.prevnet/PortalSalIntranet/faces/pages/calcDiferencaValorDevido/formDiferencas.xhtml`

**O que mudou**
- Fluxo em duas etapas: o `content.js` preenche, clica e responde na hora (a página pode recarregar e destruir o script); o `background.js` então consulta a página a cada 0,5 s, por até 15 s, até confirmar, ver uma mensagem de erro ou esgotar o tempo. Funciona com recarga total ou parcial da página.
- Confirmação: a competência aparece na tabela do SAL com o código e o valor enviados. A tabela é localizada pelo cabeçalho "Valor Originário" (não depende de IDs).
- Competência que já está na tabela do SAL não é inserida de novo: mesma competência, código e valor resulta em "Já lançada"; valor ou código diferente resulta em erro explicando.
- Mensagem de erro do SAL é lida por heurística de classe CSS (erro, error, msg, message, alert, danger). Se não for encontrada, o resultado é "Não confirmado".
- Popup: nova coluna **Envio** com Confirmado, Já lançada, Não confirmado, Erro ou Enviando, com o motivo ao passar o mouse. O status é salvo no `localStorage`. Se o popup for fechado no meio, a linha vira "Não confirmado".
- Novo botão **Selecionar não confirmadas** para reenviar só o que falhou.
- Intervalo entre envios reduzido de 2 s para 0,5 s, pois cada envio agora espera a confirmação.
- Corrigido bug herdado: `requestAnimationFrame` não dispara em aba oculta, o que travaria o envio se a aba do SAL não estivesse visível. Trocado por `setTimeout`.

**Arquivos alterados:** `scripts/content.js`, `scripts/background.js`, `scripts/popup.js`, `popup.html`

**Verificação (Edge headless, SAL simulado a partir das capturas):** sucesso confirmado; já lançada (sem clique); duplicada com valor diferente (sem clique); rejeitada pelo SAL com faixa de erro; sucesso com faixa de erro antiga ainda na tela; recarga total com sucesso e com erro; SAL sem resposta (não confirmado). Popup: status por linha, persistência, linha interrompida e seleção das não confirmadas.

**Limitações conhecidas**
- Os seletores da tabela e da faixa de erro foram deduzidos das capturas e validados só em página simulada. Precisam ser conferidos no SAL real; o HTML real endureceria a detecção.
- Se o popup for fechado durante o envio, o lote para (limitação do popup). Um painel lateral resolveria.

**Status:** aguardando teste do autor no SAL real.

---

## 2026-10-01 — Limpeza do content.js e do background.js

**Motivo:** reduzir risco de comportamento duplicado no envio ao SAL e remover código sem uso.

**O que mudou**
- `content.js` reescrito com as mesmas regras de preenchimento (mesmos seletores, eventos e valores), com estas diferenças:
  - Protegido contra carregamento duplo (um único listener por página).
  - Se faltar competência, código de pagamento ou botão Inserir, nada é preenchido e a mensagem lista o que não foi encontrado (antes preenchia parcialmente).
  - Removidos o ping de 30 s sem receptor, o tratamento de `contentScriptCarregado` (ninguém o enviava) e a variável `processandoRegistros` (sem uso).
- `background.js` reescrito com `async/await`:
  - O content script só é injetado quando a aba ainda não o tem (abas abertas antes de instalar ou recarregar a extensão). Antes era reinjetado a cada envio.
  - Removida a função de debug e os logs com emoji.
- Fórmulas e regras de cálculo não foram tocadas.

**Arquivos alterados:** `scripts/content.js`, `scripts/background.js`

**Verificação:** executados no Edge headless com página do SAL simulada e API do Chrome simulada: preenchimento normal (um clique), dados inválidos, elementos ausentes, carregamento duplo (um listener), aba sem content script (injeta uma vez) e sem aba do SAL. Aguardando teste do autor no SAL real.

---

## 2026-10-01 — Tabela de salários mínimos em arquivo separado, aviso e atualização em um passo

**Motivo:** simplificar a atualização manual da tabela usada como fallback quando a API do BCB está bloqueada (proxy).

**O que mudou**
- A tabela saiu do código: agora está em `dados/salarios-minimos.json` (348 meses, 01/1998 a 12/2026, com a data de atualização).
- O popup carrega o JSON primeiro, depois aplica cache e API por cima. O botão "Preencher Intervalo" fica bloqueado só até a tabela local carregar.
- Aviso em vermelho no popup quando a tabela em uso não tem o salário mínimo do mês atual.
- Quando a API falha, o status mostra a data da tabela embutida em uso.
- Atualização em um passo: bloco de PowerShell em `documentacao/ATUALIZAR-SALARIOS-MINIMOS.md`. Tenta até 3 vezes e só grava se a resposta tiver mais de 100 registros (o BCB às vezes devolve uma página HTML de erro).
- O cache agora tolera falha ao gravar no `localStorage`.

**Arquivos alterados:** `scripts/popup.js`, `dados/salarios-minimos.json` (novo), `documentacao/ATUALIZAR-SALARIOS-MINIMOS.md` (novo)

**Verificação:** executado no Edge headless: API ok (verde, botão liberado); API indisponível (usa a tabela embutida); API indisponível e sem o mês atual (aviso vermelho). O JSON gerado bate 100% com a tabela anterior (0 divergências). Aguardando teste do autor na extensão.

---

## 2026-10-01 — Limite móvel entre os códigos 1007 e 1902

**Motivo:** o limite estava fixo em 12/2019. O correto é que o 1007 valha para os últimos 5 anos, mudando a cada ano.

**O que mudou**
- Limite = janeiro de (ano atual - 5). Em 2026: 01/2021. Calculado a partir do relógio do computador.
- 1007 só aceita competências a partir do limite; 1902 só aceita competências anteriores ao limite.
- Intervalo que viola o limite é bloqueado com aviso indicando o outro código (antes o 1902 pulava meses silenciosamente).
- Constante `ANOS_CODIGO_1007 = 5`. As fórmulas de cálculo não foram alteradas.

**Arquivos alterados:** `scripts/popup.js`, `documentacao/REGRAS-DE-NEGOCIO.md`

**Status:** aguardando teste do autor.

---

## 2026-10-01 — Contexto do projeto e controle de versão

- Criados `CLAUDE.md` (contexto lido a cada sessão) e `documentacao/REGRAS-DE-NEGOCIO.md`.
- Repositório git local iniciado.

---

## Pendências levantadas (ainda não implementadas)

- **Firefox:** o manifest usa `background.service_worker`, que o Firefox não aceita; seria preciso `background.scripts` e `browser_specific_settings`. Chrome e Edge funcionam. Não é prioridade por enquanto (decisão do autor).

- Conferir a faixa de erro real após uma duplicidade (os seletores vêm do CSS do SAL, mas o HTML da faixa renderizada ainda não foi visto). Os testes reais já cobriram sucesso, já lançada e valor divergente.
- Painel lateral (`side panel`) no lugar do popup, para o envio não parar se o popup fechar.
- Restringir o escopo do content script no manifest (`*://*/*PortalSalIntranet*` casa com qualquer host). Depende de confirmar as URLs reais do SAL.
- Códigos de pagamento sem regra de cálculo (1120, 1236, 1287, 1805, 1821) retornam R$ 0,00 sem aviso.
- Botão "Relatório" não existe no HTML (a função `gerarRelatorioDiferencas` está pronta).
- Versão divergente: manifest 2.0 × rodapé do popup 1.3.0.
- Distribuição aos demais servidores (política do Chrome da instituição em vez da Chrome Web Store).
