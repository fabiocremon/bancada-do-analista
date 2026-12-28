# Textos de exigências e despachos

Página própria da Bancada do Analista: abra o `index.html` desta pasta. Antes ficava dentro do Controle de tarefas diárias.

Gerador de textos reaproveitáveis (código em `textos.js`, estilo em `textos.css` e `base.css`). Funciona offline e não envia nada a ninguém.

1. Clique em **+ Novo modelo**, escreva o texto e salve. Onde o texto muda a cada processo, use um campo no formato `{{nome_do_campo}}` (ex.: `{{nome}}`, `{{cpf}}`, `{{nb}}`, `{{protocolo}}`, `{{empresa}}`, `{{data}}`, `{{prazo_dias}}`, `{{documentos}}`).
2. Para usar, escolha o modelo na lista, preencha os campos e clique em **Copiar texto**. A cópia leva o texto simples e o formatado ao mesmo tempo. Campos em amarelo ainda não foram preenchidos. O bloco **Dados do interessado**, acima do texto, tem Nome, CPF (com máscara), NB (000.000.000-0) e Protocolo: eles preenchem os campos `{{nome}}`, `{{cpf}}`, `{{nb}}` e `{{protocolo}}` de qualquer modelo, sem precisar digitar de novo ao trocar de modelo. "Limpar dados do interessado" apaga esses campos e os demais valores digitados.
3. O editor tem negrito, itálico, sublinhado, tamanho da letra, citação (recuo) e listas. Colar traz só o texto. `Ctrl+S` salva o modelo e `Ctrl+Shift+C` copia o texto final .
4. Há filtros por tipo (exigência ou despacho) e por espécie de benefício (B21, B25, B31, B41, B42, B80, B88, B91 e "Geral"); é possível acrescentar outras espécies e associar um modelo a mais de uma.
5. **Exportar backup** e **Importar backup** guardam e restauram os modelos em um arquivo JSON (cópia avulsa, além do arquivo de modelos explicado abaixo).

**Guardar os modelos num arquivo (para não perder):** ao salvar o primeiro modelo, aparece a pergunta **"Onde você quer guardar seus modelos?"**. Escolha **Criar arquivo novo** (sugere `meus-modelos-exigencias.json`; guarde numa pasta sua, de preferência com cópia, como o OneDrive) ou **Usar um arquivo que já tenho**. Daí em diante cada modelo salvo, alterado ou excluído vai também para esse arquivo, e o topo mostra "Guardado em: nome-do-arquivo". "Agora não" adia a pergunta até a próxima vez que a página for aberta; enquanto isso o botão **Guardar em arquivo** fica em destaque no topo. **Parar de usar o arquivo** desfaz o vínculo sem apagar nada.

- **Ao reabrir a página:** se o navegador ainda permite usar o arquivo, os modelos do arquivo e do navegador são juntados sozinhos. Se ele pedir permissão de novo (comum no Chrome e no Edge depois de fechar), aparece o botão **Reconectar a nome-do-arquivo**; ao salvar um modelo antes de reconectar, o aviso lembra disso. O modelo fica salvo no navegador até reconectar.
- **Juntar:** vale o modelo alterado por último, e um modelo excluído não volta. Assim, abrir o mesmo arquivo em outro computador leva os modelos de um lado para o outro. O arquivo antigo `modelos-exigencias.json` e os arquivos de **Exportar backup** também podem ser abertos.
- **Navegadores sem gravação em arquivo (Firefox, Safari):** o aviso do primeiro modelo explica e oferece **Exportar backup agora**. Nesses navegadores, use Exportar backup sempre que criar ou mudar modelos.
- **Com o Controle de tarefas:** o botão **Sincronizar** de lá continua levando os modelos no arquivo das tarefas. Os dois convivem: quando o Sincronizar muda os modelos, a página dos textos relê e atualiza o arquivo dela. Não escolha o arquivo do Sincronizar como arquivo dos modelos; a página recusa esse arquivo para não estragar as tarefas.

**Privacidade:** só os **modelos** são guardados (no navegador e no arquivo `.json` escolhido), em chaves próprias (`exigdesp.v1.*`), separadas das tarefas. O que você digita nos campos e no bloco Dados do interessado (nome, CPF, NB, protocolo) fica só na memória e some ao recarregar a página. Não coloque dados pessoais dentro do texto dos modelos.

**Aviso:** o programa não verifica a correção jurídica dos textos. A revisão final é sempre do servidor. A pasta e o repositório originais dos textos (`Textos_exigencias_despachos`) não foram alterados.
