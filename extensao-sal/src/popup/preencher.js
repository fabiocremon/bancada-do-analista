// Formulário de cálculo: máscara das datas, campo de valor pago e botão "Preencher Intervalo".
import { CODES_DISABLE_SALARIO_INPUT, anoLimiteCodigo1007, calcularCompetencia, diferencaTemValor, listarCompetencias, mensagemLimiteCodigo, mesAnoParaIso } from "./calculo.js";
import { salariosMinimos } from "./salario-minimo.js";
import { dados, itemDaCompetencia, ordenarDados, atualizarTabela, salvarTabelaNoStorage } from "./tabela.js";
import { mostrarErro, mostrarSucesso, resumirLista, DURACAO_AVISO_LONGO_MS } from "./alertas.js";

/** Texto do aviso das competências ignoradas por diferença zero ou negativa. */
function textoSemDiferenca(ignoradas) {
  const formatar = diferenca => (Math.round(diferenca * 100) / 100).toFixed(2).replace(".", ",");
  const frase = ignoradas.length === 1
    ? "1 competência tem diferença zero ou negativa e não foi lançada"
    : `${ignoradas.length} competências têm diferença zero ou negativa e não foram lançadas`;
  return `${frase}: ${resumirLista(ignoradas.map(i => `${i.mesAno} (R$ ${formatar(i.diferenca)})`))}.`;
}

/** Texto do aviso das competências que já estão na tabela (cada competência só pode aparecer uma vez). */
function textoRepetidas(repetidas) {
  const frase = repetidas.length === 1
    ? "1 competência já está na tabela e não foi incluída de novo"
    : `${repetidas.length} competências já estão na tabela e não foram incluídas de novo`;
  return `${frase}: ${resumirLista(repetidas.map(i => `${i.mesAno} (código ${i.codigo})`))}. Para calcular de novo, exclua a linha da tabela antes.`;
}

/**
 * Atualiza o estado (habilitado/desabilitado) do campo "salario" (Valor da Contribuição)
 * com base no código de pagamento selecionado.
 */
export function atualizarEstadoCampoSalario() {
  const codigoPagamentoSelect = document.getElementById("codigoPagamento");
  const salarioInput = document.getElementById("salario");
  const selectedCode = codigoPagamentoSelect.value;

  if (CODES_DISABLE_SALARIO_INPUT.includes(selectedCode)) {
    salarioInput.disabled = true;
    salarioInput.value = "0.00"; // Define como 0.00 quando desabilitado
    salarioInput.title = "O valor da contribuição não é necessário para este código, pois a diferença é calculada automaticamente.";
  } else {
    salarioInput.disabled = false;
    salarioInput.title = ""; // Limpa a dica
  }
}

/** Calcula as competências do intervalo informado e as acrescenta à tabela. */
function preencherIntervalo() {
  const textoInicio = document.getElementById("dataInicio").value.trim();
  const textoFim = document.getElementById("dataFim").value.trim();
  const dataInicio = mesAnoParaIso(textoInicio);
  const dataFim = textoFim ? mesAnoParaIso(textoFim) : dataInicio;
  const codigoPagamento = document.getElementById("codigoPagamento").value;
  // O valor pago é obtido dentro do loop, pois pode ser afetado pelo 'disabled' ou ser 0 para certos códigos.

  if (!textoInicio) {
    mostrarErro("Preencha a data inicial.");
    return;
  }

  if (!dataInicio || !dataFim) {
    mostrarErro("Informe as datas no formato MM/AAAA, por exemplo 01/2026.");
    return;
  }
  if (codigoPagamento === "Selecione") {
    mostrarErro("Selecione um Código de Pagamento.");
    return;
  }

  const [anoInicio, mesInicio] = dataInicio.split("-").map(Number);
  const [anoFim, mesFim] = dataFim.split("-").map(Number);

  if (anoInicio > anoFim || (anoInicio === anoFim && mesInicio > mesFim)) {
    mostrarErro("A data final deve ser maior ou igual à data inicial.");
    return;
  }

  const mensagemLimite = mensagemLimiteCodigo(codigoPagamento, anoInicio, mesInicio, anoFim, mesFim, anoLimiteCodigo1007());
  if (mensagemLimite) {
    mostrarErro(mensagemLimite);
    return;
  }

  let algumCalculoFeito = false;
  const competenciasSemSalarioMinimo = [];
  const competenciasSemDiferenca = []; // diferença zero ou negativa: { mesAno, diferenca }
  const competenciasRepetidas = []; // já estão na tabela: { mesAno, codigo }

  for (const mesAnoFormatado of listarCompetencias(anoInicio, mesInicio, anoFim, mesFim)) {
    // Cada competência só pode ser lançada uma vez (o SAL recusa em duplicidade), mesmo com outro código.
    const existente = itemDaCompetencia(mesAnoFormatado);
    if (existente) {
      competenciasRepetidas.push({ mesAno: mesAnoFormatado, codigo: existente.codigoPagamento });
      continue;
    }

    const salarioMinimo = salariosMinimos[mesAnoFormatado] || 0;
    if (salarioMinimo === 0) {
      // Sem salário mínimo o cálculo seria incorreto: pula a competência e avisa ao final.
      competenciasSemSalarioMinimo.push(mesAnoFormatado);
      continue;
    }

    const valorPagoDigitado = parseFloat(document.getElementById("salario").value) || 0;
    const isGfipChecked = document.getElementById("gfipCheckbox").checked;
    const resultado = calcularCompetencia(salarioMinimo, codigoPagamento, valorPagoDigitado, isGfipChecked);

    if (!diferencaTemValor(resultado.diferenca)) {
      // Nada a complementar (ou valor pago acima do devido): não entra na tabela e avisa ao final.
      competenciasSemDiferenca.push({ mesAno: mesAnoFormatado, diferenca: resultado.diferenca });
      continue;
    }

    dados.push({
      mesAno: mesAnoFormatado,
      codigoPagamento: codigoPagamento,
      salario: resultado.salario,
      valorCorreto: resultado.valorCorreto,
      diferenca: resultado.diferenca
    });
    algumCalculoFeito = true;
  }

  if (algumCalculoFeito) {
    ordenarDados();
    atualizarTabela();
    salvarTabelaNoStorage();
  }

  const avisos = [];
  if (competenciasRepetidas.length > 0) {
    avisos.push(textoRepetidas(competenciasRepetidas));
  }
  if (competenciasSemSalarioMinimo.length > 0) {
    const lista = competenciasSemSalarioMinimo.join(", ");
    avisos.push(algumCalculoFeito ? `Sem salário mínimo para: ${lista}. Essas competências foram ignoradas.` : `Sem salário mínimo para: ${lista}.`);
  }
  if (competenciasSemDiferenca.length > 0) {
    avisos.push(textoSemDiferenca(competenciasSemDiferenca));
  }

  if (avisos.length > 0) {
    const avisoLongo = competenciasSemDiferenca.length > 0 || competenciasRepetidas.length > 0;
    mostrarErro(avisos.join(" "), avisoLongo ? DURACAO_AVISO_LONGO_MS : undefined);
  } else if (algumCalculoFeito) {
    mostrarSucesso("Dados preenchidos com sucesso!");
  }

  document.getElementById("dataInicio").value = "";
  document.getElementById("dataFim").value = "";
}

/** Liga os campos e o botão do formulário de cálculo. */
export function registrarEventosPreencher() {
  // Máscara de digitação: insere a barra após o mês ("012026" vira "01/2026").
  ["dataInicio", "dataFim"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      let v = this.value.replace(/\D/g, "").slice(0, 6);
      if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
      this.value = v;
    });
  });

  document.getElementById("preencherIntervaloBtn").addEventListener("click", preencherIntervalo);

  document.getElementById("codigoPagamento").addEventListener("change", atualizarEstadoCampoSalario);
  atualizarEstadoCampoSalario(); // Define o estado inicial do campo salário
}
