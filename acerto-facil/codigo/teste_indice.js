// Situação do índice de correção frente à data (cor do topo e faixa ao abrir). Rodar: node teste_indice.js
const Motor = require('./motor.js'), T = require('./tabelas.js');
global.TABELAS = T; require('./oficiais.js'); const m = Motor(T);
let falhas = 0;
const confere = (obtido, esperado, msg) => { if (obtido !== esperado) { falhas++; console.log(`FALHOU: ${msg}: obtido ${obtido}, esperado ${esperado}`); } };
// índice de 12/2026 na mão
confere(m.estadoIndice('2026-12', 2026, 12, 1), 'ok', 'no mês do índice (dia 1)');
confere(m.estadoIndice('2026-12', 2026, 12, 31), 'ok', 'no mês do índice (dia 31)');
confere(m.estadoIndice('2026-12', 2026, 11, 20), 'ok', 'índice à frente do mês atual');
confere(m.estadoIndice('2026-12', 2027, 1, 1), 'aviso', 'dia 1 do mês seguinte');
confere(m.estadoIndice('2026-12', 2027, 1, 12), 'aviso', 'dia 12 do mês seguinte (último dia amarelo)');
confere(m.estadoIndice('2026-12', 2027, 1, 13), 'atrasado', 'dia 13 do mês seguinte (primeiro dia vermelho)');
confere(m.estadoIndice('2026-12', 2027, 2, 1), 'atrasado', 'dois meses depois, mesmo no dia 1');
confere(m.estadoIndice('2026-11', 2026, 12, 16), 'atrasado', 'índice de 11/2026 em 16/12/2026');
confere(m.estadoIndice('2026-11', 2026, 12, 5), 'aviso', 'índice de 11/2026 em 05/12/2026');
confere(m.estadoIndice('2026-11', 2026, 11, 30), 'ok', 'índice de 11/2026 em 30/11/2026');
console.log(falhas ? `teste_indice: ${falhas} FALHA(S)` : 'teste_indice: OK');
process.exit(falhas ? 1 : 0);
