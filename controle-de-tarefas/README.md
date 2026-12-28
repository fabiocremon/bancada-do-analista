# Controle de tarefas diárias

Página local para registrar as tarefas analisadas e destacar as pendências que voltam a ser trabalhadas.

## Outras ferramentas

Os Textos de exigências e despachos e o LançaB94 saíram deste programa e viraram páginas próprias da Bancada do Analista (pastas `textos/` e `lanca-aa/`). O botão **Sincronizar** continua levando também os modelos dos Textos no mesmo arquivo, quando as duas páginas são abertas do mesmo endereço.

## Uso

1. Abra o `index.html` no Chrome ou Edge, sempre pelo mesmo caminho do arquivo (o navegador guarda os dados por endereço).
2. Registre cada tarefa com Data, Tarefa, CPF, Espécie, NB, Situação, Vencimento, "Analisar a partir de" e Observação. Data, Tarefa, CPF e Situação são obrigatórios: se faltar algum, o programa avisa e não salva. O botão "Copiar nome_CPF" copia o nome e o CPF juntos, no formato NOME_CPF_ (com sublinhado no final).
3. O painel "Para hoje" lista as tarefas em aberto cuja data "Analisar a partir de" é hoje ou anterior. O Vencimento não decide se a tarefa entra no painel; ele só deixa a linha em vermelho quando já passou.
4. "Concluir" finaliza a tarefa. "Adiar" muda a data "Analisar a partir de".
5. A parte de baixo abre em "Tarefas do dia": mostra as tarefas com Data igual ao dia ou concluídas nele. Use `<` e `>` para mudar de dia, o campo de data para ir a um dia específico e "Hoje" para voltar ao dia atual. "Todas as tarefas" mostra a lista completa e "Voltar ao dia" retorna ao dia que estava aberto. A busca vale só para o dia exibido; se não achar, a página oferece procurar em todas as tarefas. "Gerar Excel do dia" usa o dia exibido.
6. Seleção em lote: marque as caixas à esquerda das linhas (a caixa do cabeçalho marca todas as da tabela). Aparece uma barra no rodapé para **alterar um campo** (Situação, Vencimento, Analisar a partir de, Espécie ou Observação) de todas as selecionadas ou **excluir** as selecionadas. Alterar o Vencimento recalcula "Analisar a partir de" (+5 dias). A seleção é limpa ao trocar de dia, de modo ou ao buscar/filtrar, para não alterar linhas que não estão à vista.

## Backup (importante)

Os dados ficam só no navegador desta máquina, sem envio a nenhum servidor. Limpar os dados do navegador apaga tudo. Use "Exportar CSV" com frequência e guarde o arquivo.

"Importar CSV" aceita arquivo com separador `;` e cabeçalho com os nomes das colunas acima (datas em dd/mm/aaaa). Tarefas idênticas já existentes são ignoradas.

## Filas

A lista "Fila", no topo, escolhe em qual fila você trabalha (GT, PGB, PGD). Cada fila tem suas próprias tarefas; ao trocar, a tela mostra só as da fila escolhida. A lista fica no canto direito do topo. Os botões ao lado criam uma fila nova (**+**, "Adicionar"), renomeiam a escolhida (lápis, "Editar") ou a excluem (**−**, "Excluir", que apaga também as tarefas dela, com confirmação). Situações, tipos de tarefa/espécies e textos são comuns a todas as filas. O CSV e o Excel saem com o nome da fila e o **Importar CSV** grava na fila escolhida; faça backup (CSV) de cada fila.

## Sincronizar entre computadores (serviço e casa)

Ao abrir o programa sem arquivo vinculado, aparece o aviso **"Não perca suas tarefas"** com os botões **Criar arquivo novo**, **Já tenho um arquivo** e **Agora não** (que só adia: o aviso volta na próxima abertura). No Firefox e no Safari o aviso oferece **Exportar CSV agora**. O caminho pelo botão **Sincronizar** continua igual:

1. No primeiro computador, clique em **Sincronizar** e em **Criar novo arquivo**. Salve o arquivo `tarefas-sincronizacao.json` numa pasta do **OneDrive do INSS**.
2. No outro computador (com o OneDrive sincronizado), clique em **Sincronizar** e em **Escolher arquivo existente**, e selecione o mesmo arquivo.
3. Depois disso o programa sincroniza sozinho ao abrir, logo após cada alteração e ao voltar para a janela. O botão **Sincronizar** força na hora. Se o navegador pedir permissão ao abrir, clique em **Sincronizar** e permita.

O mesmo arquivo leva também os **modelos de exigências e despachos**. Para trocar ou desvincular o arquivo, clique no texto de status ao lado do botão (por exemplo, "Sincronizado às 14:32").

Como funciona: o programa junta o que está no navegador com o arquivo e grava o resultado nos dois lugares. Para cada tarefa vale a alteração mais recente; tarefas e filas excluídas somem nos dois. Tipos de tarefa e situações só são somados. Evite mexer nos dois computadores ao mesmo tempo, para o OneDrive não criar uma cópia em conflito do arquivo. Funciona só no Chrome e no Edge. O arquivo contém nome, CPF e NB de segurados: guarde-o apenas na pasta do OneDrive do INSS.

## Situações

As situações iniciais estão no início do `app.js` (`SITUACOES_INICIAIS`). Para incluir outra, use o botão "+" ao lado do campo Situação; ela fica guardada no navegador. O botão "−" ao lado dele exclui da lista a situação selecionada (pede confirmação; não exclui se houver tarefas usando-a, nem "Concluído" e "Selecione"). Situações novas que aparecerem num CSV importado também entram na lista. Apenas "Concluído" tira a tarefa do painel "Para hoje". Nova tarefa começa como "Selecione" (antes chamada "Não processada"), que não permite salvar: é preciso escolher uma situação de verdade.
