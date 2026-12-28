// Ponto de partida pela MR base (dados inventados). Rodar após mexer em rendas(): node teste_mr.js
const Motor = require('./motor.js'), T = require('./tabelas.js');
global.TABELAS = T; require('./oficiais.js'); const m = Motor(T);
let falhas = 0;
const confere = (ok, msg) => { if (!ok) { falhas++; console.log('FALHOU:', msg); } };

// 1) Caso de referência (CN) partindo da MR base 2.073,70 em 07/2026: igual ao resultado partindo da RMI
const dib = '2025-08-12', mes13 = {2025: m.mesPadrao13(2025, dib, '2025-10-01'), 2026: m.mesPadrao13(2026, dib, '2025-10-01')};
const ref = {dib, rmi: 206175n, ini: '2025-08-15', fim: '2026-07-10', corr: '2026-11', paga13: true, ini13: '2025-08-15', umDia: false, cn13: {pagoInteiro: false, meses: {}}};
const porRmi = m.calcular(ref), porMr = m.calcular({...ref, mr: {c: '2026-07', valor: 207370n}});
confere(porMr.totais.total === 2511123n && porMr.totais.total === porRmi.totais.total, 'referência CN pela MR deve dar 25.111,23');
confere(porMr.linhas.map(l => l.total).join() === porRmi.linhas.map(l => l.total).join(), 'linhas da referência pela MR diferem das da RMI');

// 2) Em muitos casos, a MR tirada da própria cadeia da RMI dá exatamente o mesmo resultado
let seed = 12345; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
const dibs = ['2008-02-10', '2012-07-20', '2015-11-05', '2019-04-18', '2022-09-01'], especies = [31, 36, 94, 41];
let casos = 0, aprox = 0;
for (let k = 0; k < 3000; k++) {
  const d = dibs[rnd(dibs.length)], esp = especies[rnd(especies.length)], rmi = BigInt(80000 + rnd(120000));
  const anoD = +d.slice(0, 4), iniAno = anoD + 1 + rnd(2026 - anoD - 1), iniMes = 1 + rnd(12);
  const ini = `${iniAno}-${String(iniMes).padStart(2, '0')}-${String(1 + rnd(28)).padStart(2, '0')}`;
  const fimN = Math.min(2026 * 12 + 10, iniAno * 12 + iniMes - 1 + rnd(30));
  const fim = `${Math.floor(fimN / 12)}-${String(fimN % 12 + 1).padStart(2, '0')}-28`;
  const base = {especie: esp, dib: d, rmi, ini, fim, corr: '2026-11', paga13: rnd(2) === 1, ini13: ini, umDia: false, cessa: false, mes13: {}};
  for (let a = iniAno; a <= +fim.slice(0, 4); a++) base.mes13[a] = m.mesPadrao13(a, d, d);
  let a, b;
  try { a = m.calcular(base); } catch (e) { continue; }
  const cadeia = m.rendas(d, rmi, fim.slice(0, 7), {especie: esp, desde: ini.slice(0, 7)});
  const cs = [...cadeia.keys()].filter(c => c >= ini.slice(0, 7) && c <= fim.slice(0, 7)), mc = cs[rnd(cs.length)];
  b = m.calcular({...base, mr: {c: mc, valor: cadeia.get(mc).base}});
  casos++;
  const igual = a.linhas.length === b.linhas.length && a.linhas.every((l, i) => l.total === b.linhas[i].total && l.renda === b.linhas[i].renda);
  confere(igual, `caso ${k}: ${esp} DIB ${d} RMI ${rmi} período ${ini}..${fim} MR em ${mc} difere do cálculo pela RMI`);
  if (!igual && falhas > 5) break;
  if (m.rendas(d, rmi, fim.slice(0, 7), {especie: esp, desde: ini.slice(0, 7), mr: {c: mc, valor: cadeia.get(mc).base}}).aprox) aprox++;
}
console.log(`${casos} casos comparados (${aprox} com aviso de centavos)`);

// 3) MR diferente da RMI (dados inventados): a conta parte da MR e os meses antes dela saem dos reajustes
const dm = {especie: 36, dib: '2005-03-10', rmi: 120000n, ini: '2025-08-25', fim: '2026-11-30', corr: '2026-11', paga13: false, ini13: '2025-08-25', umDia: false, mes13: {}};
const mrValor = 250000n, mapa = m.rendas(dm.dib, dm.rmi, '2026-11', {especie: 36, desde: '2025-08', mr: {c: '2026-11', valor: mrValor}});
confere(mapa.origem === 'mr' && mapa.get('2026-11').base === mrValor && mapa.get('2026-01').base === mrValor, 'MR deve ser a renda de 2026');
const antes = mapa.get('2025-12').base;
confere(antes * 1039000n / 1000000n === mrValor, 'renda de 12/2025 reajustada em 01/2026 (1,039) deve chegar à MR');
confere(mapa.get('2025-08').base === antes, 'renda de 08/2025 igual à de 12/2025 (sem reajuste entre elas)');
const r = m.calcular({...dm, mr: {c: '2026-11', valor: mrValor}});
confere(r.linhas[0].renda === antes && r.linhas.at(-1).renda === mrValor, 'cálculo completo deve usar as rendas da MR');

// 4) MR no teto não dá para voltar: segue pela RMI e informa o motivo
const teto = BigInt(T.teto['2026-11'].replace(/\D/g, ''));
const noTeto = m.rendas(dm.dib, dm.rmi, '2026-11', {especie: 36, desde: '2025-08', mr: {c: '2026-11', valor: teto}});
confere(noTeto.origem === 'rmi' && !!noTeto.motivoMR, 'MR no teto deve cair para a RMI com motivo');
// 5) MR anterior à DIB também cai para a RMI
const antesDib = m.rendas(dm.dib, dm.rmi, '2026-11', {especie: 36, desde: '2025-08', mr: {c: '2004-01', valor: mrValor}});
confere(antesDib.origem === 'rmi' && !!antesDib.motivoMR, 'MR anterior à DIB deve cair para a RMI com motivo');

console.log(falhas ? `teste_mr: ${falhas} FALHA(S)` : 'teste_mr: OK');
process.exit(falhas ? 1 : 0);
