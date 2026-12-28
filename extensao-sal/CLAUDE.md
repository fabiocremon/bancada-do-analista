# Planilha Salarial - Diferenças INSS

Extensão de navegador (Manifest V3) usada por servidores do INSS para calcular contribuições previdenciárias a complementar e preencher os valores no SAL (Sistema de Acréscimos Legais).

Dono e único responsável por validar regras: o autor. Versão da extensão: 2.1 (manifest).

## Regras de trabalho

- **Nunca altere fórmulas de cálculo sem confirmação do autor.** Se achar um erro, descreva e pergunte.
- Código, comentários, mensagens e documentação em português, de forma enxuta, sem emojis (inclusive em logs).
- Registrar toda alteração em `documentacao/CHANGELOG.md` (entrada nova no topo, com data).
- Não há ambiente de homologação: o autor testa abrindo o SAL e conferindo na prática. Não há risco de prejuízo.
- Não há Node, Python nem execução de scripts `.ps1` nesta máquina. Validações são feitas por leitura, PowerShell inline ou pelo teste manual do autor.

## O que a extensão faz

1. O servidor informa um intervalo de competências (mês/ano), o código de pagamento e o valor pago pelo segurado.
2. O popup calcula, por competência, o valor correto (percentual do salário mínimo da época) e a diferença. Competência com diferença zero ou negativa (em centavos) é pulada com aviso e não entra na tabela; o envio também recusa linhas assim. Cada competência só aparece uma vez na tabela (qualquer código): repetidas são ignoradas com aviso, no cálculo e na importação de CSV, e o envio recusa seleção com competência repetida.
3. A tabela pode ser salva em CSV, importada, impressa ou enviada ao SAL.
4. O envio preenche competência, código e valor no formulário do SAL (tela "Cálculo de Diferenças de Valor Devido", `formDiferencas.xhtml`) e clica em "Inserir", uma competência por vez. Lotes típicos: cerca de 50 competências.
5. Cada envio é confirmado: o background consulta a página até a competência aparecer na tabela "Diferenças de Valor Devido" (confirmado) ou surgir a faixa vermelha de erro. O resultado aparece na coluna "Envio" do popup. Competência já lançada no SAL não é inserida de novo. O SAL pode recarregar a página inteira após inserir; por isso o `content.js` responde logo após o clique e a confirmação é uma etapa separada.

O campo "Valor Diferença" do SAL (`inputVlOgirinal`) recebe a diferença calculada. O SAL calcula juros e multa sozinho.

## Página do SAL (conferida na página real)

- Tela `formDiferencas.xhtml`. O formulário é `POST` com botão `submit` comum: a página recarrega inteira após Inserir.
- IDs: `formInsereDadosRestituicao:` + `selCodigoPagamento`, `inputCompetencia`, `inputVlOgirinal` (é o campo "Valor Diferença"; a grafia é do SAL), `botaoPrincipalInserir`. Tabela `gridCalcDiferenca` (cabeçalho "Valor Originário").
- Mensagens: `div.mensagem ul li.erro` (vermelha), `li.sucesso`, `li.alerta` (amarela).
- A lista de códigos de pagamento depende da categoria do cálculo. Contribuinte Individual: 1007, 1120, 1163, 1236, 1244, 1287, 1295, 1805, 1902, 1910. Facultativo: 1406, 1473, 1821, 1929, 1686, 1830, 1945. As duas telas têm os mesmos IDs de campos e a mesma tabela. Depois da primeira inserção aparece também o botão "Confirmar" (`botaoPrincipalConfirmar`), que a extensão não usa.
- Ao analisar a página real, ler só a estrutura e nunca dados de contribuintes; não clicar em Inserir, Excluir ou Cancelar.

## Estrutura

| Arquivo | Função |
|---|---|
| `manifest.json` | Configuração, permissões e hosts. |
| `src/popup/popup.html`, `popup.css` | Interface do popup. |
| `src/popup/main.js` | Ponto de entrada do popup (módulo ES): carrega os dados e liga cada área da tela. |
| `src/popup/calculo.js` | **Regras de cálculo** (alíquotas, GFIP, limite 1007/1902, intervalo de competências). Funções puras, sem acesso à página. |
| `src/popup/salario-minimo.js` | Salário mínimo: API do BCB, cache e tabela embutida. |
| `src/popup/preencher.js` | Formulário de cálculo e botão "Preencher Intervalo". |
| `src/popup/tabela.js` | Tabela de resultados: dados, exibição, status do envio, persistência e seleção. |
| `src/popup/envio.js` | Envio em lote ao SAL e marcação do resultado por linha. |
| `src/popup/exportacao.js` | Impressão, CSV (salvar e abrir) e relatório. |
| `src/popup/alertas.js` | Mensagens temporárias de erro, sucesso e progresso. |
| `src/background/background.js` | Service worker: recebe o envio do popup, repassa ao content script na aba do SAL e aguarda a confirmação. |
| `src/content/content.js` | Roda na página do SAL: preenche o formulário, clica em Inserir e verifica o resultado. |
| `dados/salarios-minimos.json` | Tabela de salários mínimos embutida (fallback). |
| `icons/` | Ícones da extensão e dos alertas. |
| `documentacao/` | Histórico de alterações, regras de negócio e procedimento de atualização da tabela. |
| `README.md` | Instalação e uso, para os demais servidores. |
| `documentacao/GERAR-PACOTE-ZIP.md` | Como gerar o ZIP de distribuição (`dist/`, fora do git). Gerar de novo a cada versão. |
| `documentacao/guia-instalacao.html` / `.pdf` | Guia ilustrado de instalação para colegas leigos. O PDF é gerado a partir do HTML (Edge headless, `--print-to-pdf`); ao mudar o HTML, gerar o PDF de novo. A versão no guia deve acompanhar a do manifest. |

Ao mexer em `calculo.js`, comparar os resultados antes e depois (todos os códigos, com e sem GFIP, vários períodos e valores pagos); as fórmulas só mudam com confirmação do autor.

## Salário mínimo

Vem da API do Banco Central (SGS, série 1619), sem filtro de data. Ordem: API, cache em `localStorage`, tabela embutida em `dados/salarios-minimos.json`. O popup avisa quando falta o mês atual. Para atualizar o JSON (em geral em janeiro), seguir `documentacao/ATUALIZAR-SALARIOS-MINIMOS.md`. A API do BCB às vezes devolve HTML de erro em vez de JSON; sempre validar a resposta.

## Ambiente de uso

- Servidores de unidades diferentes, usando Chrome, Edge e Firefox. A TI não controla as extensões.
- Há restrições de proxy: o acesso à API do BCB pode falhar. O fallback (cache e tabela embutida) existe por isso.
- Não são exibidos dados pessoais de segurados. A tabela fica no `localStorage` do popup.
- Hosts do SAL: `vip-psalweb.prevnet`, `portal.inss.gov.br` e URLs com `PortalSalIntranet`.

## Regras de negócio

Ver `documentacao/REGRAS-DE-NEGOCIO.md` (percentuais por código, GFIP e limite móvel entre 1007 e 1902: 12/(ano atual - 6), que em 2026 é 12/2020).

## Controle de versão

Repositório git com remoto no GitHub (**privado**): `https://github.com/fabiocremon/Calcula_diferenca_competencia`, branch `main`. O push usa as credenciais já salvas no Git desta máquina; a CLI `gh` não está logada. Commits e pushes só quando o autor pedir. O repositório não deve ficar público sem revisão: os arquivos citam o endereço interno do SAL (`vip-psalweb.prevnet`) e o e-mail institucional.
