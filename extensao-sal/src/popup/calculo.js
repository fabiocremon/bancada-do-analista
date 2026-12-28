// Regras de cálculo das diferenças. Funções puras, sem acesso à página.
// As fórmulas foram movidas do manipulador do botão "Preencher Intervalo" sem alteração.
// Base das alíquotas: Portaria DIRBEN/INSS nº 990/2022, Anexo I (ver documentacao/REGRAS-DE-NEGOCIO.md).

// O código 1007 vale a partir de dezembro do ano (ano atual - 6), ou seja, os últimos 5 anos
// mais o mês 12 anterior. Em 2026 o limite é 12/2020. Competências anteriores usam o código 1902.
// O limite muda uma vez por ano, em janeiro.
export const ANOS_RECUO_LIMITE_1007 = 6;
export const MES_LIMITE_1007 = 12;

// Códigos que DESABILITAM o campo "Valor da Contribuição" (complementação de valor fixo).
// O código 1902 NÃO está aqui pois o usuário precisa digitar o valor.
export const CODES_DISABLE_SALARIO_INPUT = ["1244", "1910", "1686", "1830", "1945"];

/**
 * Calcula o valor "correto" base da contribuição (usado para GFIP DESMARCADO e códigos não especiais).
 * Os códigos de CODES_DISABLE_SALARIO_INPUT e o 1902 são tratados em calcularCompetencia.
 */
export function calcularValorCorreto(salarioMinimo, codigoPagamento) {
  switch(codigoPagamento) {
    case "1007": case "1406": case "1287": return salarioMinimo * 0.20;
    case "1163": case "1473": case "1120": case "1236": case "1805": return salarioMinimo * 0.11;
    case "1295": case "1821": return salarioMinimo * 0.09;
    case "1929": return salarioMinimo * 0.05;
    default:
      console.warn(`Código de pagamento ${codigoPagamento} não possui uma regra de cálculo de valor correto definida nesta função. Retornando R$ 0,00.`);
      return 0;
  }
}

/**
 * Calcula uma competência.
 * @param {number} salarioMinimo  salário mínimo da competência
 * @param {string} codigoPagamento
 * @param {number} valorPagoDigitado  valor pago pelo segurado (0 se não informado)
 * @param {boolean} isGfipChecked
 * @returns {{salario: number, valorCorreto: number, diferenca: number}}
 *   salario = valor que aparece na coluna "Valor Pago" da tabela.
 */
export function calcularCompetencia(salarioMinimo, codigoPagamento, valorPagoDigitado, isGfipChecked) {
  let valorCorretoParaDisplay;
  let diferencaFinal;
  let salarioUsuario; // Valor que aparecerá na coluna "Valor Pago" da tabela.

  if (isGfipChecked) {
      // Lógica para QUANDO O CHECKBOX "GFIP" ESTIVER MARCADO (para qualquer código):
      // Diferença = (Salário Mínimo da Época - Valor Pago Digitado) * 20%
      diferencaFinal = (salarioMinimo - valorPagoDigitado) * 0.20;
      // Valor Correto na tabela será o Valor Pago + a Diferença calculada.
      valorCorretoParaDisplay = salarioMinimo;
      // Valor Pago na tabela é o que foi digitado pelo usuário (ou 0 se campo desabilitado e GFIP marcado).
      salarioUsuario = CODES_DISABLE_SALARIO_INPUT.includes(codigoPagamento) ? 0 : valorPagoDigitado;


  } else {
      // Lógica para QUANDO O CHECKBOX "GFIP" NÃO ESTIVER MARCADO:
      if (codigoPagamento === "1902") {
          // Cálculo específico para o código 1902 (GFIP DESMARCADO):
          // Diferença = (Salário Mínimo da Época * 20%) - Valor Pago Digitado
          const baseCalculoCorreto1902 = salarioMinimo * 0.20;
          diferencaFinal = baseCalculoCorreto1902 - valorPagoDigitado;
          // Valor Correto na tabela é 20% do Salário Mínimo.
          valorCorretoParaDisplay = baseCalculoCorreto1902;
          // Valor Pago na tabela é o que foi digitado pelo usuário.
          salarioUsuario = valorPagoDigitado;

      } else if (CODES_DISABLE_SALARIO_INPUT.includes(codigoPagamento)) {
          // Para códigos onde o input de salário é desabilitado (e GFIP DESMARCADO)
          salarioUsuario = 0; // "Valor Pago" na tabela é R$ 0,00
          if (codigoPagamento === "1244") {
              diferencaFinal = salarioMinimo * 0.09;
              valorCorretoParaDisplay = salarioUsuario + diferencaFinal;
          } else if (codigoPagamento === "1686") {
              diferencaFinal = salarioMinimo * 0.09;
              valorCorretoParaDisplay = salarioUsuario + diferencaFinal;
          } else if (codigoPagamento === "1830") {
              diferencaFinal = salarioMinimo * 0.06;
              valorCorretoParaDisplay = salarioUsuario + diferencaFinal;
          } else if (codigoPagamento === "1910") {
              diferencaFinal = salarioMinimo * 0.15;
              valorCorretoParaDisplay = salarioUsuario + diferencaFinal;
          } else if (codigoPagamento === "1945") {
              diferencaFinal = salarioMinimo * 0.15;
              valorCorretoParaDisplay = salarioUsuario + diferencaFinal;
          } else {
              // Fallback (deve ser evitado por listagem completa em CODES_DISABLE_SALARIO_INPUT)
              console.warn(`Código ${codigoPagamento} (desabilitado) sem regra específica. Verifique CODES_DISABLE_SALARIO_INPUT.`);
              valorCorretoParaDisplay = 0; // Define um padrão seguro
              diferencaFinal = 0;          // Define um padrão seguro
          }
      } else {
          // Para TODOS OS OUTROS CÓDIGOS (GFIP DESMARCADO e input de salário HABILITADO):
          salarioUsuario = valorPagoDigitado; // "Valor Pago" na tabela é o que foi digitado
          valorCorretoParaDisplay = calcularValorCorreto(salarioMinimo, codigoPagamento);
          diferencaFinal = valorCorretoParaDisplay - salarioUsuario;
      }
  }

  return { salario: salarioUsuario, valorCorreto: valorCorretoParaDisplay, diferenca: diferencaFinal };
}

/**
 * Indica se a diferença é maior que zero, comparando em centavos (o valor lançado tem 2 casas).
 * Evita que o ponto flutuante transforme um "zero" em 0,00000000000005 ou -0,00000000000005.
 * Diferença zero ou negativa não deve ser lançada no SAL.
 */
export function diferencaTemValor(diferenca) {
  return Math.round(diferenca * 100) > 0;
}

/**
 * Converte "MM/AAAA" em "AAAA-MM". Retorna null se for inválido.
 */
export function mesAnoParaIso(texto) {
  const m = /^(\d{1,2})\/(\d{4})$/.exec(texto);
  if (!m) return null;
  const mes = Number(m[1]);
  if (mes < 1 || mes > 12) return null;
  return `${m[2]}-${String(mes).padStart(2, "0")}`;
}

/**
 * Ano do mês de corte do código 1007 (mês MES_LIMITE_1007 desse ano): ano atual - ANOS_RECUO_LIMITE_1007.
 */
export function anoLimiteCodigo1007(hoje = new Date()) {
  return hoje.getFullYear() - ANOS_RECUO_LIMITE_1007;
}

/**
 * Valida o código contra o limite 1007/1902: 1007 vale a partir de 12/(ano atual - 6); 1902 vale antes disso.
 * Retorna a mensagem de erro ou null se o período é permitido.
 */
export function mensagemLimiteCodigo(codigoPagamento, anoInicio, mesInicio, anoFim, mesFim, anoLimite) {
  const limite = anoLimite * 100 + MES_LIMITE_1007;
  const limiteFmt = `${String(MES_LIMITE_1007).padStart(2, "0")}/${anoLimite}`;
  if (codigoPagamento === "1007" && anoInicio * 100 + mesInicio < limite) {
    return `Código 1007 só vale a partir de ${limiteFmt}. Para competências anteriores, use o código 1902.`;
  }
  if (codigoPagamento === "1902" && anoFim * 100 + mesFim >= limite) {
    return `Código 1902 só vale para competências anteriores a ${limiteFmt}. A partir dessa data, use o código 1007.`;
  }
  return null;
}

/**
 * Lista as competências "MM/AAAA" de anoInicio/mesInicio até anoFim/mesFim, inclusive.
 */
export function listarCompetencias(anoInicio, mesInicio, anoFim, mesFim) {
  const competencias = [];
  let mesAtual = mesInicio;
  let anoAtual = anoInicio;
  while (anoAtual < anoFim || (anoAtual === anoFim && mesAtual <= mesFim)) {
    competencias.push(`${String(mesAtual).padStart(2, "0")}/${anoAtual}`);
    mesAtual++;
    if (mesAtual > 12) { mesAtual = 1; anoAtual++; }
  }
  return competencias;
}
