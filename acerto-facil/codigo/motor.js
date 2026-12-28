// Motor de cálculo. Dinheiro em centavos (BigInt). Datas 'AAAA-MM-DD', competências 'AAAA-MM'.
const Motor = (T) => {
  const num = c => Number(c.slice(0,4))*12 + Number(c.slice(5,7)) - 1;
  const comp = n => `${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;
  const ultimo = c => new Date(Date.UTC(+c.slice(0,4), +c.slice(5,7), 0)).getUTCDate();
  const dia = d => +d.slice(8,10);
  const dec = s => BigInt(s.replace(/\./g,'').replace(',','')); // "1,005800" -> 1005800 ; "1.621,00" -> 162100
  const M = 1000000n;
  const primeiros = new Map(T.primeiros.map(p => [p[0], p]));
  const exige = (v, msg) => { if (v === undefined) throw new Error(msg); return v; };
  const br = c => c.slice(5) + '/' + c.slice(0,4);

  const INICIO = '1994-07';            // primeiro mês das tabelas (início do Real)
  const mil = s => { const [i, f = ''] = String(s).split(','); return BigInt(i + f.padEnd(6,'0')); }; // "1,0452" -> 1045200
  // Regra de cada espécie
  const assistencial = e => e === 87 || e === 88;                       // BPC: um salário mínimo, sem 13º
  const piso = (e, dib) => e === 36 || e === 94 ? (dib >= '1994-04-15' ? 50n : 30n) : 100n; // % do salário mínimo

  // renda (MR base e MR paga) em cada competência, até 'ate'.
  // o.especie; o.conhecida = mês de uma renda já conhecida ('rmi' passa a ser essa renda);
  // o.tetos = {inicial, ec20, ec41}: índices de reajuste do teto (texto "1,0000"), opcionais.
  function rendas(dib, rmi, ate, o = {}) {
    const dibC = dib.slice(0,7), e = o.especie, t = o.tetos || {}, mapa = new Map();
    const tab = (nome, c, rotulo) => dec(exige(T[nome][c], `Não há ${rotulo} para ${br(c)}.`));
    if (assistencial(e)) {
      for (let n = num(dibC < INICIO ? INICIO : dibC); n <= num(ate); n++) { const c = comp(n), v = tab('sm', c, 'salário mínimo'); mapa.set(c, {base: v, paga: v, indice: null}); }
      return mapa;
    }
    const rc = o.conhecida || dibC;
    if (rc < INICIO) throw new Error('DIB anterior a 07/1994: informe uma renda conhecida e o mês dela.');
    if (rc < dibC) throw new Error('O mês da renda conhecida é anterior à DIB.');
    // reajustes anuais depois da DIB (o complementar só vale para quem já tinha o benefício)
    const lista = T.integrais.filter(r => r[0] > dibC && (!r[2] || r[2] > dibC)).map(r => ({c: r[0], i: r[1]}));
    if (lista.length && lista[0].c > rc) {   // o primeiro reajuste é proporcional ao mês de início
      const p = exige(primeiros.get(dibC), `Não há índice do primeiro reajuste para início em ${br(dibC)}. Informe a renda de ${br(lista[0].c)} ou de mês posterior.`);
      lista[0] = {c: p[2], i: p[1]};
    }
    if (t.ec20 && rc < '1998-12') lista.push({c: '1998-12', i: t.ec20, teto: 'EC 20/1998'});
    if (t.ec41 && rc < '2004-01') lista.push({c: '2004-01', i: t.ec41, teto: 'EC 41/2003'});
    const aplicar = new Map(lista.filter(r => r.c > rc).sort((a,b) => a.c < b.c ? -1 : 1).map(r => [r.c, r]));

    // Ponto de partida pela MR base (o.mr = {c, valor}): a renda do mês da MR é a real; os meses anteriores
    // saem dividindo pelos reajustes e os posteriores multiplicando. Se não der (MR no teto, anterior à DIB),
    // segue pela RMI e informa o motivo em mapa.motivoMR.
    let motivoMR = null;
    const indicesMR = new Map();
    { let primeiro = true; for (const [c, r] of aplicar) { let i = mil(r.i), d = M, rot = r.i;
        if (primeiro && t.inicial) { i *= mil(t.inicial); d *= M; rot = `${r.i} × ${t.inicial}`; }
        primeiro = false; indicesMR.set(c, {i, d, rot}); } }
    const pelaMR = () => {
      const mc = o.mr.c;
      if (mc < dibC) { motivoMR = 'a competência da MR é anterior à DIB'; return null; }
      let de = o.desde && o.desde < mc ? o.desde : mc;
      if (de < dibC) de = dibC;
      const bases = new Map([[mc, o.mr.valor]]); let aprox = false;
      for (let n = num(mc); n > num(de); n--) {              // para trás: renda do mês n-1
        const c = comp(n), x = indicesMR.get(c), b = bases.get(c);
        if (T.teto[c] && b >= dec(T.teto[c])) { motivoMR = 'a renda está no teto e não dá para voltar pelos reajustes'; return null; }
        if (x) {
          const ant = (b * x.d + x.i - 1n) / x.i;           // menor renda que, reajustada, chega à MR
          if (ant * x.i / x.d !== b) aprox = true;
          bases.set(comp(n - 1), ant);
        } else bases.set(comp(n - 1), b);
      }
      let b = o.mr.valor;
      for (let n = num(mc) + 1; n <= num(ate); n++) {       // para frente
        const c = comp(n), x = indicesMR.get(c);
        if (x) b = b * x.i / x.d;
        if (T.teto[c] && b > dec(T.teto[c])) b = dec(T.teto[c]);
        bases.set(c, b);
      }
      let v = bases.get(comp(num(de)));                      // conferência: de volta para a frente, chega à MR?
      for (let n = num(de) + 1; n <= num(mc); n++) { const x = indicesMR.get(comp(n)); if (x) v = v * x.i / x.d; }
      if (v !== o.mr.valor) aprox = true;
      const resultado = new Map();
      for (let n = num(de); n <= num(ate); n++) {
        const c = comp(n), baseC = bases.get(c), minimo = tab('sm', c, 'salário mínimo') * piso(e, dib) / 100n;
        resultado.set(c, {base: baseC, paga: baseC < minimo ? minimo : baseC, indice: indicesMR.get(c)?.rot ?? null});
      }
      resultado.origem = 'mr'; resultado.aprox = aprox; resultado.motivoMR = null;
      return resultado;
    };
    if (o.mr && !o.conhecida) { const r = pelaMR(); if (r) return r; }

    let base = rmi, primeiro = true;
    for (let n = num(rc); n <= num(ate); n++) {
      const c = comp(n), r = aplicar.get(c); let indice = null;
      if (r) {
        let i = mil(r.i), d = M; indice = r.i;
        if (primeiro && t.inicial) { i *= mil(t.inicial); d *= M; indice = `${r.i} × ${t.inicial}`; }
        primeiro = false; base = base * i / d;
      }
      const teto = tab('teto', c, 'teto'), sm = tab('sm', c, 'salário mínimo');
      if (base > teto) base = teto;
      const minimo = sm * piso(e, dib) / 100n;
      mapa.set(c, {base, paga: base < minimo ? minimo : base, indice});
    }
    mapa.origem = o.conhecida ? 'conhecida' : 'rmi'; mapa.motivoMR = motivoMR;
    return mapa;
  }

  // Fator da competência c para correção até 'ate'.
  // Havendo planilha oficial de 'ate', usa o fator dela (linha do mês seguinte à competência).
  // Sem ela, multiplica os índices mensais do 2º mês seguinte até 'ate'.
  function fator(c, ate) {
    const of = T.oficiais && T.oficiais[ate];
    if (of) {
      const v = num(c) + 1 >= num(ate) ? 1000000 : exige(of.fatores[num(c) + 1 - num(of.inicio)], `A planilha oficial não tem o fator de ${c}.`);
      return {n: BigInt(v), d: M, exibido: BigInt(v)};
    }
    let n = 1n, d = 1n;
    for (let k = num(c)+2; k <= num(ate); k++) {
      const i = exige(T.correcao[comp(k)], `Falta o índice de correção de ${comp(k)}.`);
      n *= dec(i[0]); d *= M;
    }
    return {n, d, exibido: (n*M*2n + d) / (d*2n)};
  }

  // avos do 13º no ano; 'modo' trata o fim do mês
  function avos(ano, desde, ate, modo) {
    const a = desde > `${ano}-01-01` ? desde : `${ano}-01-01`, b = ate < `${ano}-12-31` ? ate : `${ano}-12-31`;
    if (a > b) return 0;
    let q = 0;
    for (let n = num(a.slice(0,7)); n <= num(b.slice(0,7)); n++) {
      const c = comp(n), i = c === a.slice(0,7) ? dia(a) : 1;
      let f = c === b.slice(0,7) ? dia(b) : ultimo(c);
      if (f === ultimo(c)) { if (modo === '30') f = 30; else if (modo !== 'corridos') f = Math.max(f, 30); }
      if (f - i >= 14) q++;
    }
    return q;
  }

  // quando o fim do mês muda a contagem, diz qual das duas foi usada (a que dá mais avos)
  const avisoContagem = (ano, usado, corridos) => `13º de ${ano}: contar o fim do mês em dias corridos ou como mês de 30 dias dá resultados diferentes. Foi usada a contagem ${usado === corridos ? 'em dias corridos' : 'de mês de 30 dias'} (${usado}/12); confira.`;

  function mesPadrao13(ano, dip, ddb) {
    let m = T.mes13[ano] ?? 11;
    const md = dip && +dip.slice(0,4) === ano ? +dip.slice(5,7) : null;
    if (md && m < md) m = md === 12 ? 12 : 11;
    if (ddb && (+ddb.slice(0,4) > ano || (+ddb.slice(0,4) === ano && +ddb.slice(5,7) > m))) m = md === 12 ? 12 : 11;
    return m;
  }

  // 13º no Complemento Negativo (consignação): avos pelo período indevido e até duas parcelas por ano.
  // p.cn13 = {pagoInteiro: o 13º do último ano foi pago integralmente, meses: {ano: {p1, p2}} escolhidos na tela; p1 = 0 é parcela única}
  function plano13(p) {
    const ci = p.ini.slice(0,7), cf = p.fim.slice(0,7), anos = [];
    for (let ano = +ci.slice(0,4); ano <= +cf.slice(0,4); ano++) {
      const ultimoAno = ano === +cf.slice(0,4), inteiro = ultimoAno && !!p.cn13.pagoInteiro;
      const ate = ultimoAno && !inteiro ? p.fim : `${ano}-12-31`, e = p.cn13.meses?.[ano] || {};
      const p1 = e.p1 ?? T.adiant13[ano] ?? 0, p2 = e.p2 ?? T.mes13[ano] ?? 11;
      const de = m => `${ano}-${String(m).padStart(2,'0')}`;
      const parcelas = [...new Set([p1, p2].filter(x => x))].sort((a,b) => a - b).map(de);
      const dentro = parcelas.filter(c => c >= ci && c <= cf);
      let lanc, regra;
      if (dentro.length === 2) { lanc = dentro; regra = 'duas'; }
      else if (dentro.length === 1) { lanc = dentro; regra = parcelas.length === 1 ? 'unica' : 'uma'; }
      else {
        const menor = a => a.reduce((x,y) => x < y ? x : y), maior = a => a.reduce((x,y) => x > y ? x : y);
        // período termina antes das parcelas: último mês; senão novembro, sem sair do período
        const antes = cf < parcelas[0];
        lanc = [antes ? menor([cf, de(12)]) : menor([maior([de(11), ci, de(1)]), cf, de(12)])];
        regra = antes ? 'antes' : 'depois';
      }
      anos.push({ano, avos: avos(ano, p.ini13, ate), avos30: avos(ano, p.ini13, ate, '30'), avosCorridos: avos(ano, p.ini13, ate, 'corridos'), inteiro, p1, p2, parcelas, lanc, regra});
    }
    return anos;
  }

  function calcular(p) {
    const avisos = [], linhas = [];
    const ci = p.ini.slice(0,7), cf = p.fim.slice(0,7);
    if (ci < INICIO) throw new Error('O período não pode começar antes de 07/1994.');
    if (assistencial(p.especie)) p = {...p, paga13: false};
    const mapa = rendas(p.dib, p.rmi, cf, {...p, desde: ci});
    if (!mapa.has(ci)) throw new Error('O período começa antes do mês da renda conhecida.');
    const cn = p.paga13 && p.cn13 ? plano13(p).filter(a => a.avos) : null, parcelas13 = new Map();
    if (cn) for (const a of cn) {
      // o valor do ano usa a renda do último mês de lançamento; com duas parcelas, metade em cada
      const total = exige(mapa.get(a.lanc[a.lanc.length - 1]), `Não há renda para o 13º de ${a.ano}.`).paga * BigInt(a.avos) / 12n;
      a.lanc.forEach((c, k) => parcelas13.set(c, {a13: a.avos, total13: total, parte: a.lanc.length === 2 ? k + 1 : 0,
        v104: a.lanc.length === 1 ? total : k === 0 ? total / 2n : total - total / 2n}));
    }
    for (let n = num(ci); n <= num(cf); n++) {
      const c = comp(n), r = mapa.get(c), ano = +c.slice(0,4), mes = +c.slice(5,7);
      const i = c === ci ? dia(p.ini) : 1;
      let f = c === cf ? dia(p.fim) : ultimo(c);
      if (f === ultimo(c)) f = 30;
      let dias = f - i + 1;
      if (c === ci && dia(p.ini) === 31) {
        dias = p.umDia ? 1 : 0;
        avisos.push(`${c.slice(5)}/${ano}: o período começa no dia 31; ${p.umDia ? 'foi pago 1 dia' : 'o mês ficou sem valor'}.`);
      }
      const v101 = r.paga * BigInt(dias) / 30n;
      let v104 = 0n, a13 = null, parte = 0, total13 = null;
      if (parcelas13.has(c)) ({v104, a13, parte, total13} = parcelas13.get(c));
      if (p.paga13 && !p.cn13) {
        const normal = p.mes13[ano], incluiFim = c < cf || dia(p.fim) === ultimo(c) || p.cessa;
        if (incluiFim && (mes === normal || (p.cessa && c === cf && mes < normal))) {
          a13 = avos(ano, p.ini13, p.cessa ? p.fim : `${ano}-12-31`);
          v104 = r.paga * BigInt(a13) / 12n;
        }
      }
      const valor = v101 + v104, ft = fator(c, p.corr);
      const cor = ft.n > ft.d ? valor * (ft.n - ft.d) / ft.d : 0n;
      linhas.push({c, dias, renda: r.paga, indice: r.indice, v101, v104, a13, parte, total13, valor, fator: ft.exibido, cor, total: valor + cor});
    }
    if (cn) for (const a of cn) {
      const m = c => br(c), fora = a.parcelas.map(m).join(' e ');
      if (a.regra === 'uma') avisos.push(`13º de ${a.ano}: só uma das parcelas (${fora}) está no período; o valor foi lançado todo em ${m(a.lanc[0])}.`);
      if (a.regra === 'depois' || a.regra === 'antes') avisos.push(`13º de ${a.ano}: parcelas (${fora}) fora do período; lançado em ${m(a.lanc[0])}.`);
      if (!a.inteiro && a.avos30 !== a.avosCorridos) avisos.push(avisoContagem(a.ano, a.avos, a.avosCorridos));
    }
    if (p.paga13 && !p.cn13) for (let ano = +ci.slice(0,4); ano <= +cf.slice(0,4); ano++) {
      const ate = p.cessa ? p.fim : `${ano}-12-31`;
      const q = avos(ano, p.ini13, ate);
      if (q && !linhas.some(l => +l.c.slice(0,4) === ano && l.a13 !== null))
        avisos.push(`13º de ${ano} (${q}/12) não entrou: o mês de pagamento (${String(p.mes13[ano]).padStart(2,'0')}) está fora do período. Ajuste o mês, se for o caso.`);
      if (avos(ano, p.ini13, ate, '30') !== avos(ano, p.ini13, ate, 'corridos'))
        avisos.push(avisoContagem(ano, q, avos(ano, p.ini13, ate, 'corridos')));
      if (T.adiant13[ano] && linhas.some(l => +l.c.slice(0,4) === ano))
        avisos.push(`13º de ${ano}: houve calendário de adiantamento (mês ${String(T.adiant13[ano]).padStart(2,'0')}). Esta versão lança o 13º em um único mês; se houve adiantamento pago, confira no histórico de créditos.`);
    }
    const soma = k => linhas.reduce((s,l) => s + l[k], 0n);
    return {linhas, avisos, totais: {v101: soma('v101'), v104: soma('v104'), valor: soma('valor'), cor: soma('cor'), total: soma('total')}};
  }
  // Situação do índice de correção frente à data de hoje (aviso na tela, não entra no cálculo).
  // 'ultimo' é o mês da planilha oficial mais recente ('AAAA-MM'). A planilha do mês costuma sair até o dia 12.
  const DIA_LIMITE_INDICE = 12;
  function estadoIndice(ultimo, ano, mes, dia) {
    const meses = num(`${ano}-${String(mes).padStart(2,'0')}`) - num(ultimo);   // meses desde a planilha mais recente
    if (meses <= 0) return 'ok';
    if (meses === 1) return dia <= DIA_LIMITE_INDICE ? 'aviso' : 'atrasado';     // mês seguinte: a planilha ainda pode sair
    return 'atrasado';                                                          // dois meses ou mais: já deveria ter saído
  }
  return {calcular, plano13, rendas, assistencial, piso, avos, mesPadrao13, num, comp, ultimo, estadoIndice};
};
if (typeof module !== 'undefined') module.exports = Motor;
