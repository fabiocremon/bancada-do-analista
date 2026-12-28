// Saídas da tabela: impressão, CSV (salvar e abrir) e relatório de texto.
import { dados, itemDaCompetencia, ordenarDados, atualizarTabela, salvarTabelaNoStorage } from "./tabela.js";
import { mostrarErro, mostrarSucesso, resumirLista, DURACAO_AVISO_LONGO_MS } from "./alertas.js";

/** Abre uma janela com a tabela (sem as colunas de seleção e de envio) e chama a impressão. */
function imprimirTabela() {
  if (dados.length === 0) {
    mostrarErro("Não há dados na tabela para imprimir!");
    return;
  }
  const tabelaParaImpressao = document.querySelector("#tabela").cloneNode(true);
  // Remove a primeira coluna (checkboxes) e a última (situação do envio) da tabela clonada
  tabelaParaImpressao.querySelectorAll("tr").forEach(row => {
    if (row.cells.length > 0) {
      row.deleteCell(row.cells.length - 1);
      row.deleteCell(0);
    }
  });

  const janelaImpressao = window.open("", "_blank", "width=800,height=600,scrollbars=yes,resizable=yes");
  janelaImpressao.document.write(`
    <html>
      <head>
        <title>Impressão - Planilha Salarial</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th, td { border: 1px solid #ccc; padding: 6px; text-align: center; }
          th { background-color: #f0f0f0; font-weight: bold; }
          h2 { text-align: center; color: #003366; }
          @media print { body { margin: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <h2>Tabela de Diferenças Salariais</h2>
        ${tabelaParaImpressao.outerHTML}
        <script type="text/javascript">
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  janelaImpressao.document.close(); // Essencial para finalizar o carregamento do documento
}

/** Baixa a tabela como CSV. */
function salvarCsv() {
  if (dados.length === 0) {
    mostrarErro("Não há dados na tabela para salvar como CSV!");
    return;
  }
  let csvContent = "Competencia,Codigo de Pagamento,Valor Pago,Valor Correto,Diferença\n";
  dados.forEach(item => {
    const linhaCSV = [
      item.mesAno || '',
      item.codigoPagamento || '',
      (typeof item.salario === 'number' ? item.salario.toFixed(2) : '0.00'),
      (typeof item.valorCorreto === 'number' ? item.valorCorreto.toFixed(2) : '0.00'),
      (typeof item.diferenca === 'number' ? item.diferenca.toFixed(2) : '0.00')
    ].join(",");
    csvContent += linhaCSV + "\n";
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  if (link.download !== undefined) { // Verifica se o navegador suporta o atributo download
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "planilha_salarial_diferencas.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Libera o objeto URL
    mostrarSucesso("Arquivo CSV salvo com sucesso!");
  } else {
    mostrarErro("Seu navegador não suporta o download automático de arquivos.");
  }
}

/** Importa um CSV, substituindo os dados atuais da tabela. */
function abrirCsv(event) {
  const arquivo = event.target.files[0];
  if (!arquivo) {
    return;
  }
  const leitor = new FileReader();
  leitor.onload = function (e) {
    const conteudo = e.target.result;
    const linhas = conteudo.split(/\r\n|\n/).filter(linha => linha.trim() !== ""); // Remove linhas vazias

    if (linhas.length <= 1) { // Verifica se há apenas o cabeçalho ou está vazio
      mostrarErro("Arquivo CSV vazio ou com formato inválido (sem dados).");
      event.target.value = ''; // Limpa o seletor de arquivo
      return;
    }

    if (!confirm("Importar este arquivo CSV substituirá todos os dados atuais da tabela. Deseja continuar?")) {
      event.target.value = ''; // Limpa o seletor de arquivo
      return;
    }

    dados.length = 0; // Limpa os dados existentes
    let importadosComSucesso = 0;
    const competenciasRepetidas = [];
    // Começa do índice 1 para pular a linha do cabeçalho
    for (let i = 1; i < linhas.length; i++) {
      const partes = linhas[i].split(",");
      if (partes.length >= 5) { // Verifica se há colunas suficientes
        // Cada competência só pode aparecer uma vez: mantém a primeira e ignora as repetidas.
        if (itemDaCompetencia(partes[0].trim())) {
          competenciasRepetidas.push(partes[0].trim());
          continue;
        }
        dados.push({
          mesAno: partes[0].trim(),
          codigoPagamento: partes[1].trim(),
          salario: parseFloat(partes[2]) || 0,
          valorCorreto: parseFloat(partes[3]) || 0,
          diferenca: parseFloat(partes[4]) || 0
        });
        importadosComSucesso++;
      } else {
        console.warn(`Linha ${i+1} do CSV ignorada por ter menos de 5 colunas: ${linhas[i]}`);
      }
    }

    if (importadosComSucesso > 0) {
      ordenarDados();
      atualizarTabela();
      salvarTabelaNoStorage();
      if (competenciasRepetidas.length > 0) {
        mostrarErro(`${importadosComSucesso} registro(s) importado(s). Cada competência só pode aparecer uma vez; ${competenciasRepetidas.length} linha(s) repetida(s) foram ignoradas: ${resumirLista(competenciasRepetidas)}.`, DURACAO_AVISO_LONGO_MS);
      } else {
        mostrarSucesso(`${importadosComSucesso} registro(s) importado(s) do CSV com sucesso!`);
      }
    } else {
      mostrarErro("Nenhum registro válido encontrado no arquivo CSV para importar.");
    }
  };
  leitor.onerror = function() {
    mostrarErro("Erro ao ler o arquivo CSV.");
  };
  leitor.readAsText(arquivo, "UTF-8"); // Especifica UTF-8 para melhor compatibilidade
  event.target.value = ''; // Limpa o seletor de arquivo para permitir reabrir o mesmo arquivo
}

/** Baixa um relatório de texto com o resumo e o detalhamento das diferenças. */
function gerarRelatorioDiferencas() {
  if (dados.length === 0) {
    mostrarErro("Não há dados na tabela para gerar o relatório!");
    return;
  }

  const totalRegistros = dados.length;
  const totalDiferenca = dados.reduce((soma, item) => soma + (item.diferenca || 0), 0);
  const diferenciasPositivas = dados.filter(item => (item.diferenca || 0) > 0).length;
  const diferenciasNegativas = dados.filter(item => (item.diferenca || 0) < 0).length;
  const diferenciasZero = dados.filter(item => (item.diferenca || 0) === 0).length;

  let relatorioContent = `RELATÓRIO DE DIFERENÇAS SALARIAIS\n`;
  relatorioContent += `Data de Geração: ${new Date().toLocaleString('pt-BR')}\n`;
  relatorioContent += `================================================================\n\n`;
  relatorioContent += `RESUMO GERAL:\n`;
  relatorioContent += `- Total de Registros Analisados: ${totalRegistros}\n`;
  relatorioContent += `- Somatório Total das Diferenças: R$ ${totalDiferenca.toFixed(2)}\n`;
  relatorioContent += `- Registros com Diferença Positiva (>0): ${diferenciasPositivas}\n`;
  relatorioContent += `- Registros com Diferença Negativa (<0): ${diferenciasNegativas}\n`;
  relatorioContent += `- Registros com Diferença Zero (=0):   ${diferenciasZero}\n\n`;

  relatorioContent += `DETALHAMENTO DOS REGISTROS:\n`;
  relatorioContent += `================================================================\n`;
  relatorioContent += `Competência | Cód. Pag. | Valor Pago   | Valor Correto | Diferença    \n`;
  relatorioContent += `----------------------------------------------------------------\n`;

  dados.forEach(item => {
    const linha =
      `${(item.mesAno || 'N/A').padEnd(11)} | ` +
      `${(item.codigoPagamento || 'N/A').padEnd(9)} | ` +
      `R$ ${(item.salario !== undefined ? item.salario.toFixed(2) : '0.00').padStart(10)} | ` +
      `R$ ${(item.valorCorreto !== undefined ? item.valorCorreto.toFixed(2) : '0.00').padStart(11)} | ` +
      `R$ ${(item.diferenca !== undefined ? item.diferenca.toFixed(2) : '0.00').padStart(10)}\n`;
    relatorioContent += linha;
  });
  relatorioContent += `================================================================\n`;
  relatorioContent += `Fim do Relatório.\n`;

  const blob = new Blob([relatorioContent], { type: "text/plain;charset=utf-8;" });
  const link = document.createElement("a");
  const dataParaNomeArquivo = new Date().toISOString().split('T')[0].replace(/-/g, '');
  link.setAttribute("href", URL.createObjectURL(blob));
  link.setAttribute("download", `RelatorioDiferencas_${dataParaNomeArquivo}.txt`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href); // Libera o objeto URL
  mostrarSucesso("Relatório de diferenças gerado e baixado!");
}

/** Liga os botões de impressão, CSV e relatório. */
export function registrarEventosExportacao() {
  document.getElementById("imprimirBtn").addEventListener("click", imprimirTabela);
  document.getElementById("salvarArquivoBtn").addEventListener("click", salvarCsv);
  document.getElementById("abrirArquivoBtn").addEventListener("change", abrirCsv);

  // O botão de relatório ainda não existe no popup.html; a função fica pronta para quando for adicionado.
  const relatorioBtn = document.getElementById("relatorioBtn");
  if (relatorioBtn) {
    relatorioBtn.addEventListener("click", gerarRelatorioDiferencas);
  }
}
