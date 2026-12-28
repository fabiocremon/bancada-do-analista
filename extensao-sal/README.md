# Planilha Salarial - Diferenças INSS

Extensão para Chrome e Edge que calcula as contribuições previdenciárias a complementar (segurado que recolheu abaixo do salário mínimo) e lança as diferenças no SAL (Sistema de Acréscimos Legais).

Versão 2.1. Firefox ainda não é suportado.

## Instalação

Para quem prefere um passo a passo com figuras (indicado para quem tem pouca familiaridade com informática), use o **guia ilustrado**: `documentacao/guia-instalacao.pdf` (ou `guia-instalacao.html`, que abre no navegador). Os passos resumidos estão abaixo.

1. Copie a pasta da extensão para o seu computador (a pasta que contém o arquivo `manifest.json`). Não a apague nem a mova depois de instalar.
2. No navegador, abra a página de extensões:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Ative o **Modo do desenvolvedor** (canto da tela).
4. Clique em **Carregar sem compactação** e escolha a pasta da extensão.
5. Fixe o ícone da extensão na barra do navegador, para abrir o popup com um clique.

Para atualizar a uma versão nova: substitua os arquivos da pasta e clique no botão de recarregar da extensão na página de extensões.

## Como usar

1. Abra o SAL na tela **Cálculo de Diferenças de Valor Devido**, já na categoria do segurado (Contribuinte Individual ou Facultativo).
2. Abra o popup da extensão e informe:
   - o período (mês/ano inicial e final, por exemplo `01/2021`);
   - o código de pagamento;
   - o valor pago pelo segurado (alguns códigos não pedem valor, pois a diferença é fixa);
   - marque **GFIP** quando o segurado prestou serviço a uma empresa.
3. Clique em **Preencher Intervalo**. A tabela mostra, por competência, o valor pago, o valor correto e a diferença.
4. Marque as linhas e clique em **Enviar Selecionados para Portal**. Mantenha o popup aberto e não use a aba do SAL durante o envio.
5. Confira a coluna **Envio**: Confirmado, Já lançada, Não confirmado ou Erro. Passe o mouse sobre ela para ver o motivo. O botão **Selecionar não confirmadas** marca só o que falhou, para reenviar.

Também é possível salvar a tabela em CSV, abrir um CSV, imprimir e excluir linhas.

## Regras importantes

- **Códigos 1007 e 1902:** o 1007 vale a partir de 12/(ano atual - 6), ou seja, em 2026 a partir de 12/2020; competências anteriores usam o 1902 (em 2026, até 11/2020). O limite muda em janeiro de cada ano.
- **Códigos por categoria:** o SAL só aceita os códigos da categoria do cálculo aberto. Contribuinte Individual: 1007, 1120, 1163, 1236, 1244, 1287, 1295, 1805, 1902, 1910. Facultativo: 1406, 1473, 1821, 1929, 1686, 1830, 1945.
- **Data de pagamento:** confira a data de pagamento no SAL antes de enviar; a extensão não a preenche (o SAL a sugere com a data de hoje).
- **Competência repetida:** cada competência só pode aparecer uma vez na tabela, mesmo com outro código. Se o período calculado incluir uma competência que já está lá, ela é ignorada com aviso; para calcular de novo, exclua a linha antes.
- **Diferença zero ou negativa:** se o valor pago iguala ou supera o devido, a competência não é lançada. O popup avisa quais foram ignoradas e o valor de cada uma.
- **Competência já lançada:** não é inserida de novo. Para lançar outro valor, exclua a linha no SAL.

## Salário mínimo

O valor vem da API do Banco Central. Se o acesso estiver bloqueado, a extensão usa o último valor guardado ou uma tabela que acompanha a extensão. A linha acima da tabela mostra a fonte em uso; em vermelho, indica que falta o salário mínimo do mês atual. Detalhes em `documentacao/ATUALIZAR-SALARIOS-MINIMOS.md`.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| Nenhuma aba do SAL aberta ou na URL correta | Abra o SAL e vá até a tela Cálculo de Diferenças de Valor Devido. |
| O código X não está disponível nesta categoria do SAL | O código não existe na categoria aberta no SAL; use um código da lista acima. |
| Não confirmado | Confira a tela do SAL. Se a linha estiver lá, ela foi lançada; use Selecionar não confirmadas para reenviar as demais. |
| Sem conexão com o BCB | O proxy pode estar bloqueando a API; a extensão segue com o valor guardado. |

## Documentação

- `documentacao/REGRAS-DE-NEGOCIO.md`: percentuais por código, GFIP e limite 1007/1902.
- `documentacao/CHANGELOG.md`: histórico de alterações.
- `documentacao/ATUALIZAR-SALARIOS-MINIMOS.md`: como atualizar a tabela de salários mínimos.
- `documentacao/guia-instalacao.pdf` e `guia-instalacao.html`: guia ilustrado de instalação para os colegas.

Dúvidas e sugestões: use o [Fale comigo](https://docs.google.com/forms/d/e/1FAIpQLSdL5Wbnzg3V4DuukFbSzZMXlJhJpZ0EfkqeskDk6gIFH3y30w/viewform) da Bancada do Analista.
