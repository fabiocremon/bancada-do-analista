// Roda na página do SAL (Cálculo de Diferenças de Valor Devido).
// Preenche o formulário, clica em "Inserir" e depois confirma o resultado
// lendo a tabela "Diferenças de Valor Devido" e a faixa de erro da página.
(function () {
  // Evita registrar o listener duas vezes se o script for injetado de novo.
  if (window.__salContentScriptCarregado) return;
  window.__salContentScriptCarregado = true;

  // IDs conferidos na página real do SAL. O campo de valor (rótulo "Valor Diferença")
  // se chama "inputVlOgirinal" no próprio SAL (a grafia "Ogirinal" é dele).
  const SELETORES = {
    competencia: "#formInsereDadosRestituicao\\:inputCompetencia",
    codigoPagamento: "#formInsereDadosRestituicao\\:selCodigoPagamento",
    valor: "#formInsereDadosRestituicao\\:inputVlOgirinal",
    botaoInserir: "#formInsereDadosRestituicao\\:botaoPrincipalInserir"
  };

  // Faixas de mensagem do SAL: div.mensagem ul li.erro (vermelha), p.erro e .ui-state-error.
  // As amarelas (li.alerta) não são erro.
  const SELETOR_MENSAGEM_ERRO = "div.mensagem ul li.erro, p.erro, .ui-state-error";

  const ESPERA_ANTES_DO_CLIQUE_MS = 100;

  // ------------------------------------------------------------------
  // Leitura da página
  // ------------------------------------------------------------------

  function normalizar(texto) {
    return (texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  /** Converte "1.234,56" em 1234.56. */
  function lerNumeroBr(texto) {
    return parseFloat((texto || "").replace(/\./g, "").replace(",", "."));
  }

  function formatarValor(numero) {
    return numero.toFixed(2).replace(".", ",");
  }

  /** Localiza a tabela "Diferenças de Valor Devido" pelo cabeçalho "Valor Originário". */
  function localizarTabelaDiferencas() {
    const cabecalho = Array.from(document.querySelectorAll("th, td"))
      .find(celula => normalizar(celula.textContent) === "valor originario");
    return cabecalho ? cabecalho.closest("table") : null;
  }

  /** Linhas lançadas: { competencia, codigo, valor }. Ignora cabeçalho e linhas sem competência. */
  function lerLinhasLancadas(tabela) {
    return Array.from(tabela.querySelectorAll("tr"))
      .map(tr => Array.from(tr.cells).map(celula => celula.textContent.trim()))
      .filter(celulas => celulas.length >= 3 && /^\d{2}\/\d{4}$/.test(celulas[0]))
      .map(celulas => ({ competencia: celulas[0], codigo: celulas[1], valor: lerNumeroBr(celulas[2]) }));
  }

  /** Texto da faixa de mensagem de erro exibida pelo SAL, ou "" se não houver. */
  function lerMensagemErro() {
    for (const elemento of document.querySelectorAll(SELETOR_MENSAGEM_ERRO)) {
      const texto = (elemento.textContent || "").replace(/\s+/g, " ").trim();
      if (elemento.offsetParent !== null && texto) return texto;
    }
    return "";
  }

  function valoresIguais(a, b) {
    return Math.abs(a - Number(b.toFixed(2))) < 0.001;
  }

  // ------------------------------------------------------------------
  // Preenchimento e envio
  // ------------------------------------------------------------------

  /** Grava o valor no campo e avisa a página (JSF) com os eventos indicados. */
  function preencherCampo(campo, valor, eventos) {
    campo.value = valor;
    eventos.forEach(tipo => campo.dispatchEvent(new Event(tipo, { bubbles: true })));
  }

  /**
   * Preenche e clica em Inserir. Responde logo após o clique (a página pode
   * recarregar e destruir este script); a confirmação vem em "verificarInsercao".
   */
  function preencherEInserir(dados, responder) {
    const { competencia, valorDiferenca, codigoPagamento } = dados;

    if (!competencia || !Number.isFinite(valorDiferenca) || !codigoPagamento) {
      console.error("Dados incompletos ou inválidos para preencher:", dados);
      responder({ success: false, status: "erro", message: "Dados incompletos ou inválidos para preencher (competência, valor ou código)." });
      return;
    }

    const campoCompetencia = document.querySelector(SELETORES.competencia);
    const campoCodigo = document.querySelector(SELETORES.codigoPagamento);
    const campoValor = document.querySelector(SELETORES.valor);
    const botaoInserir = document.querySelector(SELETORES.botaoInserir);

    // Sem estes elementos não há como inserir; nada é preenchido pela metade.
    const ausentes = [];
    if (!campoCompetencia) ausentes.push("campo Competência");
    if (!campoCodigo) ausentes.push("campo Código de Pagamento");
    if (!campoValor) ausentes.push("campo Valor Diferença");
    if (!botaoInserir) ausentes.push("botão Inserir");
    if (ausentes.length > 0) {
      const mensagem = `Não encontrado no SAL: ${ausentes.join(", ")}. Verifique se a página correta está aberta.`;
      console.error(mensagem);
      responder({ success: false, status: "erro", message: mensagem });
      return;
    }

    // A lista de códigos do SAL depende da categoria do cálculo (por exemplo, só os de
    // Contribuinte Individual). Atribuir um código fora da lista deixaria o campo vazio.
    const opcoes = Array.from(campoCodigo.options).map(o => o.value).filter(Boolean);
    if (!opcoes.includes(codigoPagamento)) {
      const mensagem = `O código ${codigoPagamento} não está disponível nesta categoria do SAL. Disponíveis: ${opcoes.join(", ")}.`;
      responder({ success: false, status: "erro", message: mensagem });
      return;
    }

    // A competência já está na tabela do SAL: não insere de novo (o SAL rejeitaria como duplicidade).
    const tabela = localizarTabelaDiferencas();
    const existente = tabela ? lerLinhasLancadas(tabela).find(l => l.competencia === competencia) : null;
    if (existente) {
      const igual = existente.codigo.startsWith(codigoPagamento) && valoresIguais(existente.valor, valorDiferenca);
      if (igual) {
        responder({ success: true, status: "ja_lancada", message: "Competência já estava lançada no SAL com o mesmo código e valor." });
      } else {
        responder({
          success: false,
          status: "erro",
          message: `Competência já lançada no SAL com código ${existente.codigo} e valor ${formatarValor(existente.valor)}. Exclua a linha no SAL para lançar de novo.`
        });
      }
      return;
    }

    window.__salEnvioPendente = { mensagemAntes: lerMensagemErro() };

    preencherCampo(campoCompetencia, competencia, ["change", "input"]);
    preencherCampo(campoCodigo, codigoPagamento, ["change", "input", "blur"]);

    // O SAL calcula juros e multa a partir do valor da diferença.
    preencherCampo(campoValor, formatarValor(valorDiferenca), ["change", "input"]);

    // Não usar requestAnimationFrame: ele não dispara quando a aba está oculta.
    setTimeout(() => {
      botaoInserir.click();
      responder({ success: true, status: "clicado", message: "Campos preenchidos e botão Inserir clicado." });
    }, ESPERA_ANTES_DO_CLIQUE_MS);
  }

  // ------------------------------------------------------------------
  // Confirmação
  // ------------------------------------------------------------------

  /**
   * Estado atual do lançamento: "confirmado", "rejeitado", "pendente" ou "sem_tabela".
   * Pode ser chamado várias vezes (a página pode estar recarregando entre as chamadas).
   */
  function verificarInsercao(dados) {
    const tabela = localizarTabelaDiferencas();
    const linhas = tabela ? lerLinhasLancadas(tabela) : [];
    const linha = linhas.find(l => l.competencia === dados.competencia);

    if (linha) {
      if (linha.codigo.startsWith(dados.codigoPagamento) && valoresIguais(linha.valor, dados.valorDiferenca)) {
        return { estado: "confirmado", mensagem: "Competência lançada no SAL." };
      }
      return {
        estado: "rejeitado",
        mensagem: `A competência apareceu no SAL com código ${linha.codigo} e valor ${formatarValor(linha.valor)}, diferente do enviado (${dados.codigoPagamento}, ${formatarValor(dados.valorDiferenca)}).`
      };
    }

    // Sem linha nova: uma faixa de erro só vale se for de agora. Se a página recarregou
    // (este script é novo e não tem o estado do envio) qualquer faixa é do envio atual;
    // se não recarregou, a faixa precisa ser diferente da que já existia antes do clique.
    const mensagem = lerMensagemErro();
    const envio = window.__salEnvioPendente;
    const paginaRecarregada = !envio;
    if (mensagem && (paginaRecarregada || mensagem !== envio.mensagemAntes)) {
      return { estado: "rejeitado", mensagem };
    }

    return { estado: tabela ? "pendente" : "sem_tabela", mensagem: "" };
  }

  chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request.action === "ping") {
      sendResponse({ pong: true });
      return;
    }

    if (request.action === "preencherCampoPortal") {
      try {
        preencherEInserir(request.dados || {}, sendResponse);
      } catch (erro) {
        console.error("Erro ao preencher o formulário do SAL:", erro);
        sendResponse({ success: false, status: "erro", message: `Erro interno ao interagir com a página: ${erro.message}` });
      }
      return true; // a resposta é enviada de forma assíncrona
    }

    if (request.action === "verificarInsercao") {
      try {
        sendResponse(verificarInsercao(request.dados || {}));
      } catch (erro) {
        sendResponse({ estado: "pendente", mensagem: erro.message });
      }
      return;
    }
  });
})();
