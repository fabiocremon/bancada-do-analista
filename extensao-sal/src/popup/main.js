// Ponto de entrada do popup: carrega os dados e liga cada área da tela ao seu módulo.
import { carregarSalariosMinimos } from "./salario-minimo.js";
import { carregarTabelaDoStorage, registrarEventosTabela } from "./tabela.js";
import { registrarEventosPreencher } from "./preencher.js";
import { registrarEventosEnvio } from "./envio.js";
import { registrarEventosExportacao } from "./exportacao.js";

const TOOLTIPS_DOS_BOTOES = {
  "preencherIntervaloBtn": "Preenche a tabela com base nas datas e código selecionados.",
  "excluirSelecionadosBtn": "Remove os itens marcados da tabela.",
  "limparBtn": "Apaga todos os itens da tabela.",
  "imprimirBtn": "Prepara a tabela para impressão.",
  "salvarArquivoBtn": "Salva os dados da tabela em um arquivo CSV.",
  "abrirArquivoBtn": "Carrega dados de um arquivo CSV para a tabela (botão de escolha de arquivo abaixo)."
};

/** Define a dica de cada botão que ainda não tem uma no HTML. */
function definirTooltips() {
  Object.keys(TOOLTIPS_DOS_BOTOES).forEach(id => {
    const botao = document.getElementById(id);
    if (botao && !botao.title) {
      botao.title = TOOLTIPS_DOS_BOTOES[id];
    }
  });
}

carregarTabelaDoStorage();
// Bloqueia o cálculo até a tabela de salários mínimos estar carregada.
document.getElementById("preencherIntervaloBtn").disabled = true;
carregarSalariosMinimos();
const atualizarSalariosBtn = document.getElementById("atualizarSalariosBtn");
if (atualizarSalariosBtn) atualizarSalariosBtn.addEventListener("click", carregarSalariosMinimos);

registrarEventosPreencher();
registrarEventosTabela();
registrarEventosExportacao();
registrarEventosEnvio();
definirTooltips();
