# Histórico de alterações

## 2026-12-28 (aviso do arquivo de sincronização)

- Ao abrir o Controle sem arquivo de sincronização vinculado, aparece o aviso **"Não perca suas tarefas"**, explicando o que é o arquivo, com os botões **Criar arquivo novo**, **Já tenho um arquivo** e **Agora não**. "Agora não" só fecha: o aviso volta na próxima vez que o Controle for aberto. Depois de vincular um arquivo, ele não aparece mais.
- No Firefox e no Safari, que não gravam em arquivo, o aviso oferece **Exportar CSV agora**.

## Versão 1.4.1 (2026-11-23)

Resumo: o botão "Já concluído" do painel "Para hoje" deixou de contar em "Finalizadas hoje"; cada seção da tela de tarefas ganhou uma setinha para recolher e expandir; e a faixa do "Para hoje" ficou no mesmo azul das outras. As entradas detalhadas estão abaixo.

## 2026-11-23 (seções recolhíveis)

- A faixa do "Para hoje" passou a ter o mesmo tom de azul das faixas "Nova tarefa" e "Tarefas do dia" (antes era um azul mais escuro).

- Cada seção da tela de tarefas ("Para hoje", "Nova tarefa" e "Tarefas do dia") ganhou uma **setinha no canto direito da faixa azul** para recolher e expandir. Recolhida, a seção mostra só a faixa azul (a seta aponta para a direita); expandida, a seta aponta para baixo. A escolha fica guardada neste navegador (só quais seções estão recolhidas, sem dados de segurados). Ao clicar em **Editar** ou **Analisar**, a seção "Nova tarefa" abre sozinha se estiver recolhida.

## 2026-11-23 ("Já concluído" não conta como finalizada)

- Ao clicar em **Já concluído** no painel "Para hoje", a tarefa continua saindo do painel e fica como Concluído, mas **não entra mais** na contagem "Finalizadas hoje" (que passa a contar só as tarefas concluídas de fato no dia, pelo botão "Concluir" das tabelas ou pela Situação). A marca é guardada na própria tarefa e some se a Situação for mudada para outra. Observação: a marca não vai no CSV exportado; ao importar um CSV, tarefas concluídas hoje voltam a contar.

## Versão 1.4.0 (2026-11-19)

Resumo: novo item **CheckList PPP** no menu lateral, para conferir o PPP na análise de atividade especial (com botões Sim, Não e N/A e botão Novo), e o botão "Analisar" do painel "Para hoje" passou a deixar em branco Situação, Vencimento, "Analisar a partir de" e Observação. As entradas detalhadas estão abaixo.

## 2026-11-19 (novo item de menu: CheckList PPP)

- Botão **Novo** acima de "Tipo de PPP", no CheckList PPP: limpa todas as marcações, os agentes escolhidos, o período do ruído e as observações, e volta o tipo para "Só ruído".
- Os botões de cada ponto do CheckList PPP passaram a se chamar **Sim**, **Não** e **N/A** (antes OK, Falha e N/A). "Não" continua sendo o que gera a providência e entra nas falhas do resumo.
- Novo item **CheckList PPP** no menu lateral, abaixo do LançaB94. É um roteiro para conferir o PPP na análise de atividade especial: escolhe-se o tipo (só ruído, outros agentes ou ruído e outros agentes), marca-se cada ponto como Sim, Não ou N/A, e o programa mostra as providências e os modelos de exigência. O botão "Copiar resumo" copia o resultado. Nada do que é marcado é salvo e a página não usa internet (a fonte externa da versão original foi trocada pela fonte do sistema). O visual segue o padrão do aplicativo: azul do controle de tarefas, faixa de título, balões brancos, botões e campos iguais. Arquivo novo: `checklistppp.html`.

## 2026-11-19 (Analisar começa com campos em branco)

- Ao clicar em "Analisar" numa tarefa do painel "Para hoje", o cadastro leva Tarefa, Nome, CPF, Espécie e NB, e deixa **em branco** a Situação (volta para "Selecione"), o Vencimento, o "Analisar a partir de" e a Observação, para a nova análise ser preenchida do zero. A Data continua sendo a de hoje.

## Versão 1.3.2 (2026-11-18)

Resumo: a tela do PAT, ao ser colada, apaga todos os campos antes de preencher (o NB de outra tarefa não fica mais para trás), e o Sincronizar passou a juntar tarefas repetidas mesmo quando o NB ou o CPF estão formatados de jeito diferente. As entradas detalhadas estão abaixo.

## 2026-11-18 (colar a tela do PAT apaga os campos antes)

- Ao colar a tela do PAT, o cadastro inteiro é apagado antes de ser preenchido (Data volta para hoje e Situação para "Selecione"). Antes, campos que a tela do PAT não trazia, como o NB, ficavam com o valor da tarefa anterior. Se a tela do PAT não trouxer NB, o aviso agora diz "Não encontrei: NB". Se o status do PAT não existir na lista de situações, o aviso pede para escolher a situação. Durante uma edição ou um "Analisar", o programa pergunta antes de apagar os campos.

## 2026-11-18 (repetidas com NB/CPF formatado diferente)

- Corrigida a união de tarefas repetidas do Sincronizar: a mesma tarefa podia continuar duplicada no painel "Para hoje" quando uma cópia tinha o NB com pontos e traço (000.000.000-0) e a outra só com números (0000000000), já que as tabelas mostram só os números e as duas pareciam iguais. Agora CPF e NB são comparados só pelos números, e a Situação sem diferenciar maiúsculas e minúsculas. A importação de CSV usa a mesma comparação para ignorar repetidas.

## 2026-11-16 (LançaB94 atualizado)

- O arquivo `lancab94.html` foi substituído por uma nova compilação do LançaB94, mais recente que a da versão 1.2.4. Nada mudou no restante do controle de tarefas.

## Versão 1.2.4 (2026-11-16)

Resumo: o programa LançaB94 passou a fazer parte do controle de tarefas, como novo item do menu lateral, abaixo de "Textos de exigências e despachos". As entradas detalhadas estão abaixo.

## 2026-11-16 (LançaB94 no menu lateral)

- Novo item "LançaB94" no menu lateral. O programa está no arquivo `lancab94.html` (na mesma pasta do `index.html`) e abre dentro da página, num quadro que ocupa a área ao lado do menu. Ele só é carregado na primeira vez que o item é aberto, e depois continua aberto ao alternar entre os itens do menu.
- Os dados do LançaB94 ficam separados dos das tarefas (ele usa chaves próprias no navegador). Nada nas tarefas, no CSV, no Sincronizar nem nos textos foi alterado.
- O LançaB94 consulta o site do Banco Central (`api.bcb.gov.br`) para buscar índices. É o único acesso à internet do conjunto, e só acontece dentro dele; o resto do controle de tarefas continua funcionando sem internet.
- A barra de ações em lote do rodapé fica oculta nessa tela, como já ocorre na tela dos textos.
- Atenção: para o item funcionar, o arquivo `lancab94.html` precisa ficar na mesma pasta do `index.html`.

## Versão 1.2.3 (2026-11-16)

Resumo: o Sincronizar passa a unir tarefas repetidas (mesma Data, Tarefa, CPF, NB e Situação), que voltavam ao painel "Para hoje" com o status antigo, e o cadastro "Nova tarefa" ficou com espaçamento igual entre os campos, com Vencimento e "Analisar a partir de" sempre na linha de baixo. As entradas detalhadas estão abaixo.

## 2026-11-16 (cadastro: espaçamento e linhas)

- No cadastro "Nova tarefa", o espaço entre todos os campos ficou igual (inclusive entre Espécie e NB). Data, Tarefa, Nome, CPF, Espécie, NB e Situação ficam na primeira linha; Vencimento e "Analisar a partir de" ficam sempre na linha de baixo.

## 2026-11-16 (sincronização sem tarefas repetidas)

- O Sincronizar passa a tratar como a mesma tarefa as que têm a mesma Data, Tarefa, CPF, NB e Situação (tarefas com situações diferentes, como Sobrestado e Exigência, continuam separadas), mesmo com identificadores internos diferentes (isso acontecia quando o mesmo CSV era importado nos dois computadores e as tarefas ficavam duplicadas, voltando ao painel "Para hoje" com o status antigo). Fica uma só: a alterada por último; em empate, a mesma nos dois computadores. As outras entram na lista de excluídas e não voltam. As repetidas que já existem somem na próxima sincronização.

## Versão 1.2.2 (2026-11-13)

Resumo: campo Espécie mais estreito, limpeza automática dos "Dados do interessado" ao salvar uma nova tarefa e novo botão "Gerenciar campos" para adicionar, renomear e excluir os campos dos modelos de exigências e despachos. As entradas detalhadas estão abaixo.

## 2026-11-12 (campos dos textos)

- Na edição de um modelo de exigência ou despacho, o novo botão "Gerenciar campos" (ao lado dos botões {{nome}}, {{cpf}} etc.) abre uma janela para adicionar, renomear e excluir os campos que podem ser alterados na elaboração dos textos. Nome, CPF, NB e protocolo são fixos (preenchidos em "Dados do interessado"). Ao renomear, o programa oferece trocar o campo também no texto dos modelos que o usam. Excluir só tira o botão do editor: modelos que já usam o campo continuam funcionando. A lista de campos entra no Sincronizar (vale a alterada por último) e no backup dos modelos.

## 2026-11-12 (espécie menor e limpeza dos dados do interessado)

- O campo Espécie do cadastro ficou mais estreito (as espécies têm 2 ou 3 caracteres).
- Ao salvar uma nova tarefa ("Salvar" ou "Salvar como nova tarefa"), o bloco "Dados do interessado" da tela de exigências e despachos (nome, CPF, NB e protocolo) é apagado. "Salvar alterações" de uma tarefa existente não apaga.

## Versão 1.2.1 (2026-11-11)

Resumo: o painel "Para hoje" ganhou os botões "Já concluído", "Analisar" e "Adiar análise", e cada tarefa passou a aparecer só no dia do campo Data. As entradas detalhadas estão abaixo.

## 2026-11-11 (tarefa só no dia da Data)

- "Tarefas do dia" e "Excel do dia" passam a mostrar a tarefa apenas no dia do campo Data. Antes, uma tarefa salva como Concluído também aparecia no dia em que foi concluída (campo "Concluída em"). O contador "Finalizadas hoje" não mudou.

## 2026-11-11 (botões do painel "Para hoje")

- Cada tarefa do painel "Para hoje" agora tem três botões: "Já concluído" (tarefa já analisada: marca como Concluído e sai do painel), "Analisar" (leva os dados para o cadastro com a Data de hoje; ao clicar em "Salvar como nova tarefa", a nova tarefa é criada e a original é excluída; "Cancelar" deixa tudo como estava) e "Adiar análise" (abre a janela para digitar a nova data de "Analisar a partir de"). Editar e Excluir continuam nas outras tabelas.

## Versão 1.2 (2026-11-09)

Resumo: filas de trabalho (GT, PGB, PGD, com criar, renomear e excluir) e botão "Sincronizar", que mantém tarefas e modelos de texto iguais entre o serviço e a casa por um arquivo na pasta do OneDrive. As entradas detalhadas estão abaixo.

## 2026-11-09 (sincronização inclui os textos)

- O arquivo de sincronização passa a levar também os modelos de exigências e despachos (e as espécies cadastradas nos textos). Vale o modelo com "atualizadoEm" mais recente; modelos excluídos são registrados (`exigdesp.v1.removidos`) e a exclusão vale nos dois computadores. O vínculo próprio de arquivo da tela dos textos (Abrir/Criar arquivo de modelos) foi desativado em favor do botão Sincronizar. Após a sincronização, a lista de modelos é recarregada (`Textos.recarregar`), sem mexer numa edição em andamento.
- O botão "Arquivo" saiu do topo: clicar no texto de status ao lado de "Sincronizar" abre a janela para escolher, trocar ou desvincular o arquivo.

## 2026-11-09 (sincronização)

- Novo botão "Sincronizar" no topo (e botão "Arquivo" para escolher, trocar ou desvincular o arquivo). O programa mescla as tarefas deste navegador com um arquivo `.json` numa pasta do OneDrive e grava o resultado nos dois lados, para usar o mesmo controle no serviço e em casa. Para cada tarefa vale a versão alterada por último; exclusões de tarefas e de filas também valem nos dois lados. Tipos de tarefa e situações apenas somam (excluir num computador não exclui no outro). Com o arquivo vinculado, sincroniza sozinho ao abrir, 2,5 s depois de cada alteração e ao voltar para a janela; se o navegador pedir permissão, clique em "Sincronizar". Código em `sincronizar.js`; no `app.js`, as tarefas ganham o campo `alteradoEm` e as exclusões são registradas (`controle-removidas-v1`). Só no Chrome e no Edge.

## 2026-11-09 (ajuste visual das filas)

- A lista "Fila" foi para o canto direito do topo, depois do resumo. A lista e os botões ficaram mais baixos (cerca da altura do texto "Fila"). "Renomear" virou um ícone de lápis. Ao passar o mouse, os botões mostram "Adicionar", "Editar" e "Excluir".

## 2026-11-09 (filas)

- Nova lista "Fila" no topo, com GT, PGB e PGD, e botões "+" (criar), "Renomear" e "−" (excluir). Cada fila guarda suas próprias tarefas, e ao trocar a tela mostra só as dela (Para hoje, Tarefas do dia, contadores, busca e seleção voltam ao início). Situações, tipos de tarefa/espécies e textos continuam comuns a todas as filas. As tarefas que já existiam passaram para a GT na primeira abertura (a chave antiga fica como cópia de segurança). CSV e Excel levam o nome da fila no arquivo; importar CSV grava na fila escolhida. Excluir uma fila apaga as tarefas dela, com confirmação.

## 2026-11-06 (situação "Selecione")

- A situação "Não processada" passou a se chamar "Selecione" e vai para o início da lista. Tarefas que estavam como "Não processada" (e linhas de CSV com esse nome) viram "Selecione" ao abrir/importar.
- Com "Selecione" escolhida não é possível salvar a tarefa: aparece um aviso pedindo uma situação de verdade. Ela continua sem poder ser excluída da lista.

## 2026-11-06 (campos obrigatórios ao salvar)

- Para salvar uma tarefa, Data, Tarefa, CPF e Situação precisam estar preenchidos. Se faltar algum, aparece um aviso dizendo quais e o cursor vai para o primeiro que falta. O CPF também precisa ter os 11 dígitos. Vale ao criar e ao editar (tarefas antigas sem CPF precisam do CPF para serem salvas de novo). A importação de CSV não mudou.

## 2026-11-06 (excluir situação)

- Novo botão "−" ao lado do "+" no campo Situação: exclui da lista a situação selecionada, com confirmação. Não exclui se houver tarefas usando a situação (o aviso diz quantas) nem as situações "Concluído" e "Não processada", que o programa usa. Vale também para as situações iniciais; a escolha fica guardada no navegador. Se a situação for incluída de novo (botão "+" ou importação de CSV), ela volta à lista.

## 2026-11-06 (NB só com números nas tabelas)

- Nas tabelas "Para hoje" e "Tarefas do dia"/"Todas as tarefas", a coluna NB agora mostra só os números, sem pontos e traço. O valor guardado, o campo do cadastro, o CSV e o Excel continuam como estavam.

## 2026-11-06 (campo {{empresa}})

- Novo campo comum `{{empresa}}` na criação de modelos (aparece como botão ao lado de `{{protocolo}}`). Ao usar o modelo, ele vira um campo de texto "Empresa" no formulário, preenchido na hora e sem ser gravado.

## 2026-11-06 (botão Copiar nome_CPF)

- No bloco "Nova tarefa", novo botão "Copiar nome_CPF": copia o Nome do interessado e o CPF juntos, separados por sublinhado e com sublinhado também no final (ex.: FULANO DE TAL_000.000.000-00_). Se faltar o nome ou o CPF, o botão avisa e não copia. O texto vai só para a área de transferência, não é guardado.

## 2026-11-06 (ícone do programa)

- O ícone que aparece na aba do navegador passou a ser o mesmo do Controle de tarefas diárias (prancheta com ✓, em fundo azul), embutido no próprio `index.html`.

## 2026-11-06 (ícones e menu estreito)

- Cada item do menu ganhou um ícone desenhado no próprio arquivo (prancheta com ✓ para o controle de tarefas; documento com lápis para os textos).
- Novo botão no fim do menu, "Recolher menu", deixa o menu estreito, só com os ícones (o nome aparece ao passar o mouse). O botão vira "Expandir menu". A escolha fica guardada neste computador (apenas se o menu está estreito, sem dados pessoais). Em janelas pequenas o menu continua em linha, no topo.

## 2026-11-06 (campo de colar compacto)

- O campo "Colar tela do PAT" voltou, agora pequeno e na mesma linha do botão "Preencher cadastro" e da mensagem de resultado, sem a caixa tracejada. Colar (Ctrl+V) no campo preenche o cadastro na hora; o botão serve para refazer. O texto colado é apagado do campo depois de preencher.

## 2026-11-06 (conteúdo colado no menu)

- O conteúdo das duas telas (tarefas e textos) deixou de ficar centralizado na área ao lado do menu e passou a ficar alinhado à esquerda, junto ao menu, o que remove o vão em janelas largas. A largura máxima de 1500 px foi removida: o conteúdo agora ocupa toda a largura até a borda direita da janela.

## Versão 1.1 (2026-11-06)

Resumo: menu lateral; textos de exigências e despachos incorporados ao programa (com bloco "Dados do interessado" ligado ao cadastro); tela "Tarefas do dia" com navegação por dia; seleção em lote; "Para hoje" pela data "Analisar a partir de"; botões "Limpar campos" e "Copiar dados da Nova tarefa". As entradas detalhadas estão abaixo, da mais recente para a mais antiga.

## 2026-11-06 (botão de copiar no bloco do interessado)

- O botão que copia os dados do cadastro para "Dados do interessado" saiu do bloco "Nova tarefa" e passou para o próprio bloco "Dados do interessado", na tela dos textos, com o nome "Copiar dados da Nova tarefa". "Limpar campos" continua no bloco "Nova tarefa". O envio automático ao abrir os textos foi mantido.

## 2026-11-06 (botões do cadastro)

- No bloco "Nova tarefa", dois botões novos: "Limpar campos" (esvazia o cadastro e a caixa de colar a tela do PAT) e "Copiar para Dados do interessado" (envia na hora Tarefa como protocolo, Nome, CPF e NB para o bloco da tela dos textos, sem trocar de tela). O envio automático ao abrir os textos passou a ignorar cadastro vazio, para não apagar o que já foi copiado.

## 2026-11-06 (cadastro liga ao bloco do interessado)

- Os dados do cadastro "Nova tarefa" (Tarefa como protocolo, Nome do interessado, CPF e NB) passam para o bloco "Dados do interessado" da tela dos textos ao abrir essa tela, o que vale também para a colagem da tela do PAT e para "Editar" uma tarefa. Os dados só são reenviados quando o cadastro muda, para não apagar o que foi digitado direto no bloco. Nada é gravado: o bloco continua só na memória.

## 2026-11-06 (dados do interessado nos textos)

- Na tela dos textos, novo bloco "Dados do interessado" acima do bloco do texto, com Nome, CPF, NB e Protocolo. Os valores preenchem os campos `{{nome}}`, `{{cpf}}`, `{{nb}}` e `{{protocolo}}` de qualquer modelo (que deixam de aparecer no formulário do modelo), com a pré-visualização atualizando ao digitar. CPF e NB têm máscara. Os dados ficam só na memória, nunca são gravados, e o bloco some durante a edição de um modelo.

## 2026-11-06 (textos sem imprimir e DOCX)

- Na tela dos textos, saíram os botões "Imprimir / PDF" e "Baixar DOCX" (não são usados). O código dessas funções continua no `textos.js`, sem botão, para voltar fácil se for preciso.

## 2026-11-06 (textos incorporados)

- O gerador de "Textos de exigências e despachos" foi incorporado ao programa: sai o quadro embutido e entra uma tela própria ao lado do menu (`textos.js` e `textos.css`), com o mesmo visual azul (topo azul-escuro, balões com faixa azul, botões nos azuis do projeto). Com isso o seletor de arquivos do OneDrive, o copiar e o imprimir funcionam como numa página própria. O código dos textos ficou isolado do `app.js`, os ids e estilos levam prefixo, e os modelos continuam nas chaves `exigdesp.v1.*`, separadas das tarefas. Na impressão sai só o texto final. Atalhos `Ctrl+S` e `Ctrl+Shift+C` valem só na tela dos textos. A pasta original dos textos não foi alterada.

## 2026-11-06 (textos ao lado do menu)

- "Textos de exigências e despachos" deixou de abrir em outra aba: a página aparece em um quadro ao lado do menu, e o controle de tarefas fica guardado ao alternar. Ctrl + clique no item abre a página dos textos em aba própria.

## 2026-11-06 (link do menu)

- "Textos de exigências e despachos" agora abre o `index.html` da pasta `Textos_exigencias_despachos-1.1.0` (ao lado desta pasta), em vez do repositório do GitHub.

## 2026-11-06 (menu lateral)

- Nova coluna de menu à esquerda, no lugar da faixa azul lateral, com duas opções: "Controle de tarefas diárias" e "Textos de exigências e despachos" (abre o repositório do GitHub em outra aba). Em telas estreitas o menu passa para o topo.

## 2026-11-06 (tabela sem Interessado)

- A coluna "Interessado" saiu das tabelas ("Para hoje" e "Tarefas do dia"/"Todas as tarefas"). O campo continua no cadastro, com o botão Copiar, na busca e no CSV.

## 2026-11-06 (seleção em lote)

- Nova coluna de caixas de seleção nas tabelas "Para hoje" e "Tarefas do dia"/"Todas as tarefas". Com linhas marcadas, uma barra no rodapé permite alterar Situação, Vencimento, Analisar a partir de, Espécie ou Observação de todas de uma vez, ou excluir as selecionadas (com confirmação). A seleção é limpa ao mudar de dia, de modo ou de busca/filtro.

## 2026-11-06 (tarefas do dia)

- "Todas as tarefas" virou "Tarefas do dia": mostra as tarefas com Data igual ao dia ou concluídas nele (mesma regra do Excel do dia), com botões `<` e `>` para mudar de dia, campo de data e botão "Hoje". O botão "Todas as tarefas" mostra a lista completa e "Voltar ao dia" retorna. A busca vale só para o dia exibido e, sem resultado, oferece procurar em todas. Ao salvar uma tarefa, a tela vai para o dia dela. O campo de data do Excel foi unificado com o dia exibido.

## 2026-11-06 (ajuste)

- Painel "Para hoje": passa a considerar apenas a data "Analisar a partir de". O Vencimento deixou de incluir a tarefa no painel (continua pintando a linha de vermelho quando passou). Com isso, "Adiar" também vale para tarefas vencidas.

## 2026-11-06 (versão 1.0)

- Novo campo "Nome do interessado" (cadastro, tabela, busca, CSV e leitura da tela do PAT). Botão "Copiar" ao lado de Tarefa, Nome do interessado, CPF e NB. O Excel do dia continua só com as 9 colunas originais.

- O cadastro de tipos de tarefa e espécies saiu da página e virou um balão aberto pelo botão "+" ao lado do campo Espécie.

- Colar tela do PAT: o Prazo do PAT passa a ser ignorado (o Vencimento é informado pelo servidor). A espécie agora vem da nova tabela "Tipos de tarefa e espécies" (tipo = título da tarefa no PAT). Com uma espécie, preenche sozinho; com mais de uma (ex.: 31 ou 91), deixa o campo para escolher; tipo novo vai para o cadastro de tipos.

- Caixa "Colar tela do PAT": ao colar o texto copiado da tela da tarefa (Ctrl+A, Ctrl+C), preenche o cadastro. Protocolo vai em Tarefa, o título em Espécie, o CPF do interessado, o Status em Situação (se existir na lista), o Prazo em Vencimento e o NB, se aparecer. Não salva sozinho; o texto colado é apagado depois de lido. Mapeamento provisório, a confirmar com o uso.

- Visual com mais azul: fundo da página azul claro, topo azul-escuro e cada parte (Para hoje, Nova tarefa, Todas as tarefas) como balão separado, com título em faixa azul, bordas arredondadas e sombra.

- Visual com as cores do Portal de Atendimento: faixa azul-escuro lateral, topo cinza claro, títulos e botões em azul, fundo branco.

- "Analisar a partir de" é preenchido sozinho com Vencimento + 5 dias corridos (ao informar o vencimento e na importação de CSV sem essa data). O campo continua editável; "Adiar" segue funcionando.

- Botão "Gerar Excel do dia": cria um .xlsx (aba "Tarefas") com as colunas da tabela, para a data escolhida (padrão hoje). Entram as tarefas com Data igual ao dia e as concluídas nesse dia.

- Situações trocadas pelas 9 usadas hoje; botão "+" para incluir novas; CSV importado também inclui situações novas. "Concluído" passa a ser a situação que finaliza a tarefa.

- Versão inicial: cadastro, painel "Para hoje", tabela com busca/filtro/ordenação, concluir, adiar, exportar e importar CSV.
