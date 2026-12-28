// Salário mínimo por competência, via API do Banco Central (SGS, série 1619).
// Ordem de preferência: API (atual) > cache local > tabela embutida
// (dados/salarios-minimos.json, atualizada conforme documentacao/ATUALIZAR-SALARIOS-MINIMOS.md).

const URL_API_SALARIO_MINIMO = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados?formato=json";
const URL_TABELA_EMBUTIDA = "dados/salarios-minimos.json";
const TIMEOUT_API_MS = 10000;
const CHAVE_CACHE_SALARIOS = "salariosMinimosCache";

// Tabela em uso pelos cálculos: { "MM/AAAA": valor }. Preenchida pela tabela embutida, depois cache e API.
export const salariosMinimos = {};
let dataTabelaEmbutida = null; // "AAAA-MM-DD" da última atualização do JSON embutido

/**
 * Converte a resposta da API ([{data:"01/02/2024", valor:"1412.00"}]) em { "MM/AAAA": número }.
 * Ignora registros malformados ou com valor não positivo.
 */
function converterRespostaBcb(registros) {
  const mapa = {};
  if (!Array.isArray(registros)) return mapa;
  registros.forEach(r => {
    const partes = typeof r.data === "string" ? r.data.split("/") : [];
    const valor = parseFloat(r.valor);
    if (partes.length === 3 && valor > 0) {
      mapa[`${partes[1]}/${partes[2]}`] = valor;
    }
  });
  return mapa;
}

/** Sobrescreve a tabela em uso com os valores recebidos (mantém o restante). */
function aplicarSalariosMinimos(mapa) {
  Object.assign(salariosMinimos, mapa);
}

/** Converte "AAAA-MM-DD" em "DD/MM/AAAA". */
function formatarDataIso(iso) {
  const p = String(iso || "").split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : "data desconhecida";
}

/** Carrega a tabela que acompanha a extensão (uma vez por abertura do popup). */
async function carregarTabelaEmbutida() {
  if (dataTabelaEmbutida) return;
  try {
    const resposta = await fetch(chrome.runtime.getURL(URL_TABELA_EMBUTIDA));
    const json = await resposta.json();
    aplicarSalariosMinimos(json.dados);
    dataTabelaEmbutida = json.atualizadoEm || "desconhecida";
  } catch (erro) {
    console.error("Falha ao ler a tabela embutida:", erro.message);
  }
}

/** Retorna um aviso se a tabela em uso não tiver o salário mínimo do mês atual. */
function avisoMesAtualAusente() {
  const hoje = new Date();
  const chave = `${String(hoje.getMonth() + 1).padStart(2, "0")}/${hoje.getFullYear()}`;
  return salariosMinimos[chave] ? "" : ` ATENÇÃO: sem salário mínimo de ${chave}. Atualize a tabela.`;
}

/** Atualiza a linha de status exibida no popup. */
function mostrarStatusSalarios(texto, tipo) {
  const el = document.getElementById("statusSalarioMinimo");
  if (!el) return;
  el.textContent = texto;
  el.className = `status-sm status-${tipo}`;
}

/** Busca a série completa no BCB com timeout. Lança erro em caso de falha. */
async function buscarSalariosNoBcb() {
  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), TIMEOUT_API_MS);
  try {
    const resposta = await fetch(URL_API_SALARIO_MINIMO, { signal: controlador.signal });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const mapa = converterRespostaBcb(await resposta.json());
    if (Object.keys(mapa).length < 100) throw new Error("resposta da API incompleta");
    return mapa;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Carrega os salários mínimos: aplica a tabela embutida e o cache (se houver)
 * e tenta atualizar pela API. Em falha, mantém cache ou tabela embutida.
 */
export async function carregarSalariosMinimos() {
  // Exibe o status final; se faltar o mês atual, o aviso tem prioridade (vermelho).
  const exibir = (texto, tipo) => {
    const aviso = avisoMesAtualAusente();
    mostrarStatusSalarios(texto + aviso, aviso ? "erro" : tipo);
  };

  await carregarTabelaEmbutida();

  let cache = null;
  try {
    cache = JSON.parse(localStorage.getItem(CHAVE_CACHE_SALARIOS));
  } catch (e) { cache = null; }

  if (cache && cache.dados) {
    aplicarSalariosMinimos(cache.dados);
    mostrarStatusSalarios(`Salário mínimo: cache de ${new Date(cache.atualizadoEm).toLocaleString("pt-BR")} (atualizando...)`, "aviso");
  } else {
    mostrarStatusSalarios("Salário mínimo: consultando Banco Central...", "aviso");
  }

  // Com a tabela local carregada, o cálculo já pode ser usado.
  const botaoPreencher = document.getElementById("preencherIntervaloBtn");
  if (botaoPreencher) botaoPreencher.disabled = false;

  try {
    const mapa = await buscarSalariosNoBcb();
    aplicarSalariosMinimos(mapa);
    const agora = new Date().toISOString();
    try {
      localStorage.setItem(CHAVE_CACHE_SALARIOS, JSON.stringify({ atualizadoEm: agora, dados: mapa }));
    } catch (e) { console.warn("Não foi possível salvar o cache:", e.message); }
    exibir(`Salário mínimo: Banco Central (atualizado em ${new Date(agora).toLocaleString("pt-BR")})`, "ok");
  } catch (erro) {
    console.warn("Falha ao consultar API do BCB:", erro.message);
    if (cache && cache.dados) {
      exibir(`Salário mínimo: sem conexão com o BCB, usando cache de ${new Date(cache.atualizadoEm).toLocaleString("pt-BR")}.`, "aviso");
    } else {
      exibir(`Salário mínimo: sem conexão com o BCB, usando tabela embutida de ${formatarDataIso(dataTabelaEmbutida)}.`, "aviso");
    }
  }
}
