// Tabela de resultados do popup: dados em memória, exibição, persistência e seleção de linhas.
import { mostrarErro, mostrarSucesso } from "./alertas.js";

// Linhas da tabela: { mesAno, codigoPagamento, salario, valorCorreto, diferenca, statusEnvio?, mensagemEnvio? }
export const dados = [];

/** Linha da tabela que já usa a competência "MM/AAAA", ou null. Cada competência só pode aparecer uma vez. */
export function itemDaCompetencia(mesAno) {
  return dados.find(item => item.mesAno === mesAno) || null;
}

// Situação do envio de cada linha ao SAL. Sem status = ainda não enviada.
export const STATUS_ENVIO = {
  enviando: { texto: "Enviando...", classe: "envio-andamento" },
  confirmado: { texto: "Confirmado", classe: "envio-ok" },
  ja_lancada: { texto: "Já lançada", classe: "envio-ok" },
  nao_confirmado: { texto: "Não confirmado", classe: "envio-aviso" },
  erro: { texto: "Erro", classe: "envio-erro" }
};

/**
 * Ordena os dados da tabela por data (mês/ano).
 */
export function ordenarDados() {
  dados.sort((a, b) => {
    const [m1, a1] = a.mesAno.split("/").map(Number);
    const [m2, a2] = b.mesAno.split("/").map(Number);
    if (a1 !== a2) {
      return a1 - a2;
    }
    return m1 - m2;
  });
}

/**
 * Atualiza a exibição da tabela HTML com os dados.
 */
export function atualizarTabela() {
  const corpoTabela = document.querySelector("#tabela tbody");
  corpoTabela.innerHTML = "";
  dados.forEach((item, index) => {
    const linha = corpoTabela.insertRow();
    linha.insertCell().innerHTML = `<input type="checkbox" data-index="${index}">`;
    linha.insertCell().textContent = item.mesAno;
    linha.insertCell().textContent = item.codigoPagamento;
    linha.insertCell().textContent = `R$ ${item.salario.toFixed(2)}`;
    linha.insertCell().textContent = `R$ ${item.valorCorreto.toFixed(2)}`;
    linha.insertCell().textContent = `R$ ${item.diferenca.toFixed(2)}`;
    preencherCelulaStatus(linha.insertCell(), item);
  });
  setTimeout(destacarRegistrosComDiferenca, 50);
}

/** Preenche a célula "Envio" com o status e a mensagem (como dica) da linha. */
function preencherCelulaStatus(celula, item) {
  const status = STATUS_ENVIO[item.statusEnvio];
  celula.className = status ? status.classe : "";
  celula.textContent = status ? status.texto : "";
  celula.title = item.mensagemEnvio || "";
}

/** Atualiza só a célula de status da linha, sem refazer a tabela (preserva as seleções). */
export function atualizarStatusDaLinha(item) {
  const indice = dados.indexOf(item);
  const linha = document.querySelector("#tabela tbody").rows[indice];
  if (linha) preencherCelulaStatus(linha.cells[6], item);
}

/**
 * Adiciona classes CSS para destacar visualmente as diferenças na tabela.
 */
function destacarRegistrosComDiferenca() {
  document.querySelectorAll("#tabela tbody tr").forEach((linha, indice) => {
    if (dados[indice]) {
      const diferenca = dados[indice].diferenca;
      const celulaDiferenca = linha.cells[5]; // Coluna "Diferença"
      if (celulaDiferenca) {
        celulaDiferenca.classList.remove("diferenca-positiva", "diferenca-negativa", "diferenca-zero");
        if (diferenca > 0) {
          celulaDiferenca.classList.add("diferenca-positiva");
        } else if (diferenca < 0) {
          celulaDiferenca.classList.add("diferenca-negativa");
        } else {
          celulaDiferenca.classList.add("diferenca-zero");
        }
      }
    }
  });
}

/**
 * Salva os dados da tabela no localStorage.
 */
export function salvarTabelaNoStorage() {
  localStorage.setItem('tabelaDados', JSON.stringify(dados));
}

/**
 * Carrega os dados da tabela do localStorage.
 */
export function carregarTabelaDoStorage() {
  const tabelaDadosJSON = localStorage.getItem('tabelaDados');
  if (tabelaDadosJSON) {
    const tabelaDadosCarregados = JSON.parse(tabelaDadosJSON);
    dados.length = 0;
    tabelaDadosCarregados.forEach(item => {
      // Popup fechado no meio de um envio: não há como saber se a linha foi lançada.
      if (item.statusEnvio === "enviando") {
        item.statusEnvio = "nao_confirmado";
        item.mensagemEnvio = "Envio interrompido (popup fechado). Confira no SAL.";
      }
      dados.push(item);
    });
    if (dados.length > 0) {
        ordenarDados();
        atualizarTabela();
    }
  }
}

/** Liga os botões que mexem na seleção e no conteúdo da tabela. */
export function registrarEventosTabela() {
  document.getElementById("excluirSelecionadosBtn").addEventListener("click", function () {
    const checkboxes = document.querySelectorAll("#tabela tbody input[type='checkbox']:checked");
    if (checkboxes.length === 0) {
      mostrarErro("Selecione pelo menos um item para excluir.");
      return;
    }
    const indicesParaRemover = Array.from(checkboxes).map(cb => parseInt(cb.dataset.index)).sort((a, b) => b - a);
    indicesParaRemover.forEach(indice => dados.splice(indice, 1));
    atualizarTabela();
    salvarTabelaNoStorage();
    mostrarSucesso(`${indicesParaRemover.length} item(ns) excluído(s) com sucesso!`);
    document.getElementById("selecionarTodos").checked = false;
  });

  document.getElementById("limparBtn").addEventListener("click", function () {
    if (dados.length === 0) {
      mostrarErro("A tabela já está vazia.");
      return;
    }
    if (confirm("Tem certeza que deseja excluir todos os dados da tabela?")) {
      dados.length = 0;
      atualizarTabela();
      localStorage.removeItem('tabelaDados');
      mostrarSucesso("Todos os dados foram excluídos com sucesso!");
      document.getElementById("selecionarTodos").checked = false;
    }
  });

  document.getElementById("selecionarTodos").addEventListener("change", function() {
    const isChecked = this.checked;
    document.querySelectorAll("#tabela tbody input[type='checkbox']").forEach(checkbox => {
      checkbox.checked = isChecked;
    });
  });

  // Marca as linhas ainda não confirmadas no SAL (sem status, não confirmadas ou com erro).
  document.getElementById("selecionarPendentesBtn").addEventListener("click", function () {
    let marcadas = 0;
    document.querySelectorAll("#tabela tbody tr").forEach((linha, indice) => {
      const item = dados[indice];
      const pendente = item && item.statusEnvio !== "confirmado" && item.statusEnvio !== "ja_lancada";
      const caixa = linha.querySelector("input[type='checkbox']");
      if (caixa) caixa.checked = !!pendente;
      if (pendente) marcadas++;
    });
    document.getElementById("selecionarTodos").checked = false;
    if (marcadas === 0) mostrarSucesso("Todas as linhas já estão confirmadas no SAL.");
  });
}
