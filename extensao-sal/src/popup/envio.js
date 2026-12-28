// Envio das linhas selecionadas ao SAL (via background) e marcação do resultado em cada linha.
import { diferencaTemValor } from "./calculo.js";
import { dados, STATUS_ENVIO, atualizarStatusDaLinha, salvarTabelaNoStorage } from "./tabela.js";
import { limparAlertasAntigos, mostrarErro, mostrarSucesso, mostrarProgresso, removerProgresso } from "./alertas.js";

// Intervalo entre envios ao SAL (em milissegundos). Cada envio já aguarda a
// confirmação na tabela do SAL, então este intervalo pode ser curto.
const TEMPO_ESPERA_PADRAO = 500;
// Tempo médio estimado de cada confirmação, só para a estimativa exibida ao usuário.
const SEGUNDOS_POR_CONFIRMACAO = 2;

/**
 * Valida os dados selecionados para envio ao portal.
 */
function validarDadosParaEnvio(registros) {
  const erros = [];
  const primeiraDaCompetencia = new Map(); // competência -> número do primeiro registro que a usa
  registros.forEach((registro, indice) => {
    // O SAL só aceita uma linha por competência; duas na mesma seleção (dados antigos) bloqueiam o envio.
    if (registro.mesAno) {
      if (primeiraDaCompetencia.has(registro.mesAno)) {
        erros.push(`Registro ${indice + 1} (${registro.mesAno}): competência repetida, igual ao registro ${primeiraDaCompetencia.get(registro.mesAno)}. Exclua uma das linhas.`);
      } else {
        primeiraDaCompetencia.set(registro.mesAno, indice + 1);
      }
    }
    if (!registro.mesAno || !/^\d{2}\/\d{4}$/.test(registro.mesAno)) {
      erros.push(`Registro ${indice + 1}: Data inválida (${registro.mesAno || 'N/A'})`);
    }
    if (typeof registro.diferenca !== 'number' || isNaN(registro.diferenca)) {
      erros.push(`Registro ${indice + 1}: Valor da diferença inválido.`);
    } else if (!diferencaTemValor(registro.diferenca)) {
      erros.push(`Registro ${indice + 1} (${registro.mesAno}): diferença zero ou negativa, desmarque a linha ou exclua.`);
    }
    if (!registro.codigoPagamento) {
      erros.push(`Registro ${indice + 1}: Código de pagamento ausente.`);
    }
  });
  return erros;
}

/**
 * Pausa a execução por um tempo determinado.
 */
function aguardarTempo(milissegundos) {
  return new Promise(resolve => setTimeout(resolve, milissegundos));
}

/**
 * Envia um único registro ao SAL (via background) e aguarda a confirmação.
 * Resolve sempre com { success, status, message }.
 */
function enviarUmRegistroParaPortal(registro) {
  return new Promise(resolve => {
    const dadosParaEnvio = {
      mesAno: registro.mesAno,
      valor: registro.diferenca,
      codigoPagamento: registro.codigoPagamento
    };
    chrome.runtime.sendMessage(
      { action: "enviarParaPortal", dados: dadosParaEnvio },
      function(response) {
        if (chrome.runtime.lastError) {
          resolve({ success: false, status: "erro", message: `Erro de comunicação: ${chrome.runtime.lastError.message}` });
          return;
        }
        resolve(response || { success: false, status: "erro", message: "Sem resposta do background." });
      }
    );
  });
}

/**
 * Envia os registros ao SAL, um por vez, e marca cada linha da tabela com o resultado.
 */
async function enviarRegistrosUmPorVez(registros, tempoEspera) {
  const contagem = { confirmado: 0, ja_lancada: 0, nao_confirmado: 0, erro: 0 };
  const botaoEnviar = document.getElementById("enviarParaPortalBtn");
  const textoOriginalBotao = botaoEnviar.textContent;
  botaoEnviar.disabled = true;

  try {
    for (let i = 0; i < registros.length; i++) {
      const registro = registros[i];
      mostrarProgresso(`Enviando ${i + 1}/${registros.length} (${Math.round(((i + 1) / registros.length) * 100)}%) - ${registro.mesAno}`);
      botaoEnviar.textContent = `Enviando... ${i + 1}/${registros.length}`;

      registro.statusEnvio = "enviando";
      registro.mensagemEnvio = "";
      atualizarStatusDaLinha(registro);

      const resultado = await enviarUmRegistroParaPortal(registro);
      const status = STATUS_ENVIO[resultado.status] ? resultado.status : (resultado.success ? "confirmado" : "erro");
      registro.statusEnvio = status;
      registro.mensagemEnvio = resultado.message || "";
      contagem[status] = (contagem[status] || 0) + 1;
      atualizarStatusDaLinha(registro);
      salvarTabelaNoStorage();
      if (status !== "confirmado" && status !== "ja_lancada") {
        console.warn(`Competência ${registro.mesAno}: ${registro.mensagemEnvio}`);
      }

      if (i < registros.length - 1) {
        await aguardarTempo(tempoEspera);
      }
    }
  } catch (erroGeral) {
    console.error("Erro geral durante o envio em lote:", erroGeral);
    mostrarErro(`Erro crítico durante o envio: ${erroGeral.message}`);
  } finally {
    removerProgresso();
    const sucessos = contagem.confirmado + contagem.ja_lancada;
    const problemas = contagem.nao_confirmado + contagem.erro;
    if (problemas === 0 && sucessos > 0) {
      mostrarSucesso(`Todas as ${sucessos} competências foram confirmadas no SAL.`);
    } else if (problemas > 0) {
      mostrarErro(`${sucessos} confirmada(s), ${contagem.nao_confirmado} não confirmada(s) e ${contagem.erro} com erro. Veja a coluna Envio.`);
    }
    botaoEnviar.disabled = false;
    botaoEnviar.textContent = textoOriginalBotao;
  }
}

/** Liga o botão "Enviar Selecionados para Portal". */
export function registrarEventosEnvio() {
  document.getElementById("enviarParaPortalBtn").addEventListener("click", async function () {
    limparAlertasAntigos(); // Limpa alertas anteriores
    const checkboxes = document.querySelectorAll("#tabela tbody input[type='checkbox']:checked");
    if (checkboxes.length === 0) {
      mostrarErro("Selecione pelo menos um item da tabela para enviar ao Portal.");
      return;
    }
    const itensSelecionados = Array.from(checkboxes).map(checkbox => dados[parseInt(checkbox.dataset.index)]);
    const errosValidacao = validarDadosParaEnvio(itensSelecionados);
    if (errosValidacao.length > 0) {
      mostrarErro(`Dados inválidos detectados: ${errosValidacao.join("; ")}`);
      console.error("Erros de validação antes do envio:", errosValidacao);
      return;
    }

    const tempoEstimadoSegundos = Math.ceil((itensSelecionados.length * (TEMPO_ESPERA_PADRAO + SEGUNDOS_POR_CONFIRMACAO * 1000)) / 1000);
    const confirmacao = confirm(
      `Você está prestes a enviar ${itensSelecionados.length} registro(s) para o SAL.\n\n` +
      `IMPORTANTE:\n` +
      `- O SAL deve estar aberto na tela "Cálculo de Diferenças de Valor Devido".\n` +
      `- Não use essa aba do SAL durante o envio e mantenha este popup aberto.\n` +
      `- A extensão envia a competência, o código de pagamento e a diferença, e confirma cada lançamento na tabela do SAL.\n\n` +
      `O processo levará aproximadamente ${tempoEstimadoSegundos} segundo(s).\n\n` +
      `Deseja continuar?`
    );

    if (!confirmacao) {
      return;
    }
    await enviarRegistrosUmPorVez(itensSelecionados, TEMPO_ESPERA_PADRAO);
  });
}
