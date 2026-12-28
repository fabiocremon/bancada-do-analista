// Service worker: recebe o pedido de envio do popup, localiza a aba do SAL
// e repassa os dados ao content script dessa aba.

const TEMPO_MAX_CONFIRMACAO_MS = 15000;
const INTERVALO_CONFIRMACAO_MS = 500;

chrome.runtime.onInstalled.addListener(function () {
  console.log("Extensão Planilha Salarial instalada ou atualizada.");
});

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.action !== "enviarParaPortal") return;

  enviarParaPortal(message.dados).then(sendResponse);
  return true; // a resposta é enviada de forma assíncrona
});

/**
 * Envia uma competência ao SAL. Sempre resolve com { success, message }.
 */
async function enviarParaPortal(dados) {
  if (!dados || !dados.mesAno || typeof dados.valor !== "number" || !dados.codigoPagamento) {
    console.error("Dados inválidos recebidos:", dados);
    return {
      success: false,
      status: "erro",
      message: "Dados inválidos: verifique a competência, o valor da diferença e o código de pagamento."
    };
  }

  const dadosParaEnviar = {
    competencia: dados.mesAno,           // MM/AAAA
    valorDiferenca: dados.valor,         // número
    codigoPagamento: dados.codigoPagamento
  };

  try {
    const abas = await chrome.tabs.query({});
    const abaPortal = abas.find(aba => verificarSeEPortalINSS(aba.url));
    if (!abaPortal) {
      return { success: false, status: "erro", message: "Nenhuma aba do SAL aberta ou na URL correta." };
    }

    await garantirContentScript(abaPortal.id);

    const resposta = await chrome.tabs.sendMessage(abaPortal.id, {
      action: "preencherCampoPortal",
      dados: dadosParaEnviar
    });
    if (!resposta) return { success: false, status: "erro", message: "O SAL não respondeu." };

    // Só "clicado" precisa de confirmação; os demais já são um resultado final.
    if (resposta.status !== "clicado") return resposta;
    return await aguardarConfirmacao(abaPortal.id, dadosParaEnviar);
  } catch (erro) {
    console.error("Erro ao enviar para o SAL:", erro.message);
    return { success: false, status: "erro", message: `Erro de comunicação com a página do SAL: ${erro.message}` };
  }
}

/**
 * Depois do clique em Inserir, consulta a página até a competência aparecer na
 * tabela do SAL (confirmado), surgir uma mensagem de erro (rejeitado) ou o tempo
 * esgotar. Se a página recarregar, as consultas falham por um instante e são repetidas.
 */
async function aguardarConfirmacao(tabId, dadosParaEnviar) {
  const limite = Date.now() + TEMPO_MAX_CONFIRMACAO_MS;
  let ultimoEstado = null;

  while (Date.now() < limite) {
    await esperar(INTERVALO_CONFIRMACAO_MS);
    try {
      const resposta = await chrome.tabs.sendMessage(tabId, {
        action: "verificarInsercao",
        dados: dadosParaEnviar
      });
      ultimoEstado = resposta ? resposta.estado : null;
      if (ultimoEstado === "confirmado") {
        return { success: true, status: "confirmado", message: resposta.mensagem };
      }
      if (ultimoEstado === "rejeitado") {
        return { success: false, status: "erro", message: resposta.mensagem };
      }
    } catch (erro) {
      // Página recarregando: ainda sem content script para responder.
    }
  }

  const motivo = ultimoEstado === "sem_tabela"
    ? "a tabela de diferenças não foi localizada na página"
    : "a competência não apareceu na tabela do SAL";
  return {
    success: false,
    status: "nao_confirmado",
    message: `Não foi possível confirmar o lançamento: ${motivo}. Confira a tela do SAL.`
  };
}

function esperar(milissegundos) {
  return new Promise(resolve => setTimeout(resolve, milissegundos));
}

/**
 * Garante que o content script está na aba. Abas abertas antes de a extensão
 * ser instalada ou recarregada ainda não o têm; nesse caso ele é injetado.
 */
async function garantirContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { action: "ping" });
  } catch (erro) {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ["src/content/content.js"]
    });
  }
}

/** Verifica se a URL pertence ao SAL. */
function verificarSeEPortalINSS(url) {
  if (!url) return false;
  const urlMinuscula = url.toLowerCase();
  return urlMinuscula.includes("vip-psalweb.prevnet") ||
         urlMinuscula.includes("portal.inss.gov.br") ||
         urlMinuscula.includes("portalsalintranet");
}
