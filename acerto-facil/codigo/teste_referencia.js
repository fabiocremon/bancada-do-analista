// Caso de referência (identificação fictícia), nos dois módulos. Rodar após todo ajuste no cálculo: node teste_referencia.js
const Motor = require('./motor.js'), T = require('./tabelas.js');
global.TABELAS = T; require('./oficiais.js'); const m = Motor(T);
const dib = '2025-08-12', mes13 = {2025: m.mesPadrao13(2025, dib, '2025-10-01'), 2026: m.mesPadrao13(2026, dib, '2025-10-01')};
const r = m.calcular({dib, rmi: 206175n, ini: '2025-08-15', fim: '2026-07-10', corr: '2026-11', paga13: true, ini13: dib, cessa: true, mes13, umDia: false});
const totais = '115531 215500 215435 305108 214919 215325 214126 212195 210490 313697 208839 69619';
const obtido = r.linhas.map(l => String(l.total)).join(' ');
const fatores = '1050667 1045230 1044917 1044603 1042415 1038364 1032582 1023271 1015049 1008494 1007084 1007185';
const ok = r.linhas.map(l => String(l.fator)).join(' ') === fatores && obtido === totais && r.totais.v101 === 2248003n && r.totais.v104 === 189591n && r.totais.cor === 73190n && r.totais.total === 2510784n;
// CN: o 13º de 2026 é dividido entre abril e maio
const cn = m.calcular({dib, rmi: 206175n, ini: '2025-08-15', fim: '2026-07-10', corr: '2026-11', paga13: true, ini13: '2025-08-15', umDia: false, cn13: {pagoInteiro: false, meses: {}}});
const totaisCN = '115531 215500 215435 305108 214919 215325 214126 212195 263112 261414 208839 69619';
const okCN = cn.linhas.map(l => String(l.total)).join(' ') === totaisCN && cn.totais.v101 === 2248003n && cn.totais.v104 === 189591n && cn.totais.cor === 73529n && cn.totais.total === 2511123n;
console.log(ok ? 'Caso de referência CP: OK (25.107,84)' : 'Caso de referência CP: DIVERGENTE\n' + obtido);
console.log(okCN ? 'Caso de referência CN: OK (25.111,23)' : 'Caso de referência CN: DIVERGENTE\n' + cn.linhas.map(l => l.total).join(' '));
process.exit(ok && okCN ? 0 : 1);
