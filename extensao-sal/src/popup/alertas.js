// Mensagens temporárias exibidas no topo do popup (erro, sucesso, progresso).

// Avisos com várias competências ficam mais tempo na tela para dar para ler.
export const DURACAO_AVISO_LONGO_MS = 10000;
const MAX_ITENS_NO_AVISO = 6;

/** Junta até 6 itens com vírgula e acrescenta "e mais N" se houver mais. */
export function resumirLista(itens) {
  const mostrados = itens.slice(0, MAX_ITENS_NO_AVISO).join(", ");
  const resto = itens.length > MAX_ITENS_NO_AVISO ? ` e mais ${itens.length - MAX_ITENS_NO_AVISO}` : "";
  return mostrados + resto;
}

const ESTILO_BASE = "position:fixed; left:50%; transform:translateX(-50%); padding:15px 20px; border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,0.2); display:flex; align-items:center; max-width:90%; font-size:14px; text-align:center;";

/**
 * Remove alertas para evitar sobreposição: o indicado ou, sem argumento, todos.
 */
export function limparAlertasAntigos(specificId = null) {
  const idsParaLimpar = specificId ? [specificId] : ["alerta-erro", "alerta-sucesso", "alerta-progresso"];
  idsParaLimpar.forEach(id => {
    const alerta = document.getElementById(id);
    if (alerta) alerta.remove();
  });
}

function criarAlerta(id, mensagem, estiloDoTipo, icone, textoIcone) {
  limparAlertasAntigos(id);
  const alerta = document.createElement("div");
  alerta.id = id;
  alerta.style.cssText = ESTILO_BASE + estiloDoTipo;
  if (icone) {
    const img = document.createElement("img");
    img.src = chrome.runtime.getURL(icone);
    img.alt = textoIcone;
    img.style.cssText = "width:24px; height:24px; margin-right:10px;";
    alerta.appendChild(img);
  }
  const texto = document.createElement("span");
  texto.textContent = mensagem;
  alerta.appendChild(texto);
  document.body.appendChild(alerta);
  return alerta;
}

/** Mostra uma mensagem de erro temporária (4 s, ou o tempo indicado para mensagens longas). */
export function mostrarErro(mensagem, duracaoMs = 4000) {
  const alerta = criarAlerta("alerta-erro", mensagem,
    " top:20px; background-color:#fff3cd; color:#856404; border:1px solid #ffeeba; z-index:1001;",
    "icons/Atencao.png", "Atenção");
  setTimeout(() => { alerta.remove(); }, duracaoMs);
}

/** Mostra uma mensagem de sucesso temporária. */
export function mostrarSucesso(mensagem) {
  const alerta = criarAlerta("alerta-sucesso", mensagem,
    " top:20px; background-color:#d4edda; color:#155724; border:1px solid #c3e6cb; z-index:1001;",
    "icons/Success.png", "Sucesso");
  setTimeout(() => { alerta.remove(); }, 3000);
}

/** Mostra uma mensagem de progresso (fica até removerProgresso). */
export function mostrarProgresso(mensagem) {
  criarAlerta("alerta-progresso", mensagem,
    " top:70px; background-color:#cce5ff; color:#004085; border:1px solid #99ccff; z-index:1000;");
}

/** Remove a mensagem de progresso. */
export function removerProgresso() {
  const alerta = document.getElementById("alerta-progresso");
  if (alerta) alerta.remove();
}
