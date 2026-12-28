# Textos de exigências e despachos

Página própria da Bancada do Analista: abra o `index.html` desta pasta. Antes ficava dentro do Controle de tarefas diárias.

Gerador de textos reaproveitáveis (código em `textos.js`, estilo em `textos.css` e `base.css`). Funciona offline e não envia nada a ninguém.

1. Clique em **+ Novo modelo**, escreva o texto e salve. Onde o texto muda a cada processo, use um campo no formato `{{nome_do_campo}}` (ex.: `{{nome}}`, `{{cpf}}`, `{{nb}}`, `{{protocolo}}`, `{{empresa}}`, `{{data}}`, `{{prazo_dias}}`, `{{documentos}}`).
2. Para usar, escolha o modelo na lista, preencha os campos e clique em **Copiar texto**. A cópia leva o texto simples e o formatado ao mesmo tempo. Campos em amarelo ainda não foram preenchidos. O bloco **Dados do interessado**, acima do texto, tem Nome, CPF (com máscara), NB (000.000.000-0) e Protocolo: eles preenchem os campos `{{nome}}`, `{{cpf}}`, `{{nb}}` e `{{protocolo}}` de qualquer modelo, sem precisar digitar de novo ao trocar de modelo. "Limpar dados do interessado" apaga esses campos e os demais valores digitados.
3. O editor tem negrito, itálico, sublinhado, tamanho da letra, citação (recuo) e listas. Colar traz só o texto. `Ctrl+S` salva o modelo e `Ctrl+Shift+C` copia o texto final .
4. Há filtros por tipo (exigência ou despacho) e por espécie de benefício (B21, B25, B31, B41, B42, B80, B88, B91 e "Geral"); é possível acrescentar outras espécies e associar um modelo a mais de uma.
5. **Exportar backup** e **Importar backup** guardam e restauram os modelos em um arquivo JSON.

**Usar em mais de um computador:** use **Exportar backup** num computador e **Importar backup** no outro. Quem também usa o Controle de tarefas pelo mesmo endereço tem os modelos levados pelo botão **Sincronizar** de lá, no mesmo arquivo das tarefas. Os botões "Abrir/Criar arquivo de modelos" e "Desvincular" da tela dos textos deixaram de existir; o arquivo antigo `modelos-exigencias.json` pode ser aberto com **Importar backup**. Vale o modelo alterado por último, e excluir um modelo vale nos dois computadores.

**Privacidade:** só os **modelos** são guardados (no navegador e, se vinculado, no arquivo `.json`), em chaves próprias (`exigdesp.v1.*`), separadas das tarefas. O que você digita nos campos e no bloco Dados do interessado (nome, CPF, NB, protocolo) fica só na memória e some ao recarregar a página. Não coloque dados pessoais dentro do texto dos modelos.

**Aviso:** o programa não verifica a correção jurídica dos textos. A revisão final é sempre do servidor. A pasta e o repositório originais dos textos (`Textos_exigencias_despachos`) não foram alterados.
