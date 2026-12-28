// Lê e confere a planilha oficial de fatores (xlsx), sem bibliotecas externas.
const Planilha = (() => {
  const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const num = c => Number(c.slice(0,4))*12 + Number(c.slice(5,7)) - 1;
  const comp = n => `${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;
  const br = c => c.slice(5) + '/' + c.slice(0,4);
  const erro = m => { throw new Error(m); };

  // um .xlsx é um arquivo zip com textos XML dentro
  async function abreZip(buf) {
    const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), txt = new TextDecoder();
    let e = b.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) erro('O arquivo não é uma planilha .xlsx.');
    const itens = {}; let p = dv.getUint32(e+16, true);
    for (let i = 0; i < dv.getUint16(e+10, true); i++) {
      const metodo = dv.getUint16(p+10, true), tam = dv.getUint32(p+20, true), real = dv.getUint32(p+24, true), n = dv.getUint16(p+28, true), local = dv.getUint32(p+42, true);
      const ini = local + 30 + dv.getUint16(local+26, true) + dv.getUint16(local+28, true);
      itens[txt.decode(b.subarray(p+46, p+46+n))] = {metodo, real, dados: b.subarray(ini, ini+tam)};
      p += 46 + n + dv.getUint16(p+30, true) + dv.getUint16(p+32, true);
    }
    return async nome => {
      const it = itens[nome]; if (!it) return null;
      if (it.real > 5e6) erro('A planilha é grande demais para ser a tabela de fatores.');
      const s = it.metodo === 0 ? txt.decode(it.dados) : await new Response(new Blob([it.dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      const x = new DOMParser().parseFromString(s, 'application/xml');
      if (x.getElementsByTagName('parsererror').length) erro('A planilha está danificada.');
      return x;
    };
  }
  const tags = (x, n) => [...x.getElementsByTagNameNS('*', n)];

  async function ler(buf) {
    const abre = await abreZip(buf);
    const aba = await abre('xl/worksheets/sheet1.xml'), textos = await abre('xl/sharedStrings.xml'), livro = await abre('xl/workbook.xml');
    if (!aba || !livro) erro('O arquivo não é uma planilha .xlsx no formato esperado.');
    if (tags(livro, 'sheet').length !== 1) erro('A planilha oficial tem uma única aba; este arquivo tem outra organização.');
    const si = textos ? tags(textos, 'si').map(s => tags(s, 't').map(t => t.textContent).join('')) : [];
    const linhas = tags(aba, 'row').map(r => {
      const o = {};
      tags(r, 'c').forEach(c => {
        const col = c.getAttribute('r').replace(/\d/g, ''), v = tags(c, 'v')[0]?.textContent;
        if (c.getAttribute('t') === 's') o[col] = si[+v] ?? '';
        else if (c.getAttribute('t') === 'inlineStr') o[col] = tags(c, 't').map(t => t.textContent).join('');
        else if (v !== undefined) o[col] = Number(v);
      });
      return o;
    });
    const todos = linhas.flatMap(o => Object.values(o).filter(v => typeof v === 'string')).join('\n').normalize('NFC').replace(/\u00a0/g, ' ');
    if (!/benefícios pagos com atraso/i.test(todos) || !/Art\.\s*175/i.test(todos)) erro('Não é a tabela de benefícios pagos com atraso (art. 175).');
    if (!/FATOR SIMPLIFICADO\s*\(MULTIPLICAR\)/i.test(todos)) erro('Não encontrei a coluna "Fator simplificado (multiplicar)". O formato da planilha pode ter mudado.');
    const r = todos.match(/Mês de Referência:\s*([a-zç]+)\s*\/\s*(\d{4})/i), mes = r ? MESES.indexOf(r[1].toLowerCase()) : -1;
    if (mes < 0) erro('Não encontrei o mês de referência na planilha.');
    const ref = `${r[2]}-${String(mes+1).padStart(2,'0')}`;
    const portaria = (todos.match(/\(\s*(Portaria[^)\n]*)\)/i)?.[1] || '').trim();
    if (!portaria) erro('Não encontrei a portaria na planilha.');
    // linhas de dados: coluna B = data do Excel, coluna C = fator
    const dados = linhas.filter(o => typeof o.B === 'number').map(o => {
      const d = new Date(Date.UTC(1899, 11, 30) + o.B * 864e5);
      if (!Number.isInteger(o.B) || d.getUTCDate() !== 1) erro('Há uma data fora do padrão na coluna de meses.');
      const c = d.toISOString().slice(0,7);
      if (typeof o.C !== 'number' || !(o.C > 0.5 && o.C < 100)) erro(`Fator ausente ou inválido em ${br(c)}.`);
      return [c, Math.round(o.C * 1e6)];
    });
    if (!dados.length) erro('Não encontrei os fatores na planilha.');
    dados.forEach(([c], i) => { if (i && num(c) !== num(dados[i-1][0]) + 1) erro(`Falta mês ou há mês repetido perto de ${br(c)}.`); });
    if (dados[0][0] > '1994-07') erro('A planilha não começa em 07/1994 ou antes.');
    if (num(dados.at(-1)[0]) !== num(ref) - 1) erro(`A planilha é de ${br(ref)}, mas o último fator é de ${br(dados.at(-1)[0])}; deveria ser o do mês anterior.`);
    return {ref, portaria, inicio: '1994-07', fatores: dados.filter(([c]) => c >= '1994-07').map(x => x[1])};
  }

  // Compara com o que o programa já conhece. Diferença tolerada: arredondamento (0,0015%).
  const TOL = 1.5e-5;
  function confere(nova, T) {
    const erros = [], notas = [], val = (p, c) => p.fatores[num(c) - num(p.inicio)];
    const confereLinhas = (nome, esperado) => {
      const ruins = []; let n = 0;
      for (let k = num(nova.inicio); k < num(nova.ref); k++) {
        const c = comp(k), e = esperado(c); if (e === undefined) continue;
        n++; if (Math.abs(val(nova, c) / e - 1) > TOL) ruins.push(c);
      }
      if (ruins.length) erros.push(`${ruins.length} de ${n} fatores não batem com ${nome}. Primeiros meses: ${ruins.slice(0,5).map(br).join(', ')}.`);
      else if (n) notas.push(`${n} fatores conferidos com ${nome}.`);
      return n;
    };
    // 1) com a planilha oficial mais próxima: a razão entre as duas deve ser a mesma em todos os meses
    const refs = Object.keys(T.oficiais).filter(r => r !== nova.ref).sort((a,b) => Math.abs(num(a)-num(nova.ref)) - Math.abs(num(b)-num(nova.ref)));
    if (refs.length) {
      const velha = T.oficiais[refs[0]], antes = velha.ref < nova.ref ? velha : nova, depois = antes === velha ? nova : velha;
      const base = comp(num(antes.ref) - 1), razao = val(depois, base) / val(antes, base);
      if (!(razao > 0.9 && razao < 1.25)) erros.push(`A variação em relação à planilha de ${br(velha.ref)} está fora do esperado.`);
      else {
        notas.push(`Variação de ${br(antes.ref)} para ${br(depois.ref)}: ${((razao-1)*100).toFixed(4).replace('.', ',')}%.`);
        confereLinhas(`a planilha de ${br(velha.ref)}`, c => c >= antes.ref ? undefined : nova === depois ? val(velha, c) * razao : val(velha, c) / razao);
      }
    }
    // 2) com os índices mensais que vieram no programa, quando cobrem o mês
    if (T.correcao[nova.ref]) confereLinhas('os índices mensais do programa', c => {
      let f = 1; for (let k = num(c) + 1; k <= num(nova.ref); k++) { const i = T.correcao[comp(k)]; if (!i) return undefined; f *= Number(i[0].replace(',', '.')); }
      return f * 1e6;
    });
    const atual = T.oficiais[nova.ref];
    if (atual) {
      const n = nova.fatores.filter((v,i) => v !== atual.fatores[i]).length;
      notas.push(n || nova.portaria !== atual.portaria ? `ATENÇÃO: já existe uma planilha de ${br(nova.ref)} e esta é diferente em ${n} fatores. Confirme só se for uma republicação oficial.` : `A planilha de ${br(nova.ref)} já está cadastrada com os mesmos valores.`);
    } else {
      const maior = Object.keys(T.oficiais).sort().pop();
      if (maior && num(nova.ref) > num(maior) + 1) notas.push(`ATENÇÃO: há meses sem planilha entre ${br(maior)} e ${br(nova.ref)}. Correção até esses meses continua sem fator oficial.`);
    }
    return {erros, notas};
  }
  // o que foi salvo no navegador precisa ter o formato certo
  const valida = (p, ref) => !!p && p.ref === ref && /^\d{4}-\d{2}$/.test(ref) && p.inicio === '1994-07' && typeof p.portaria === 'string' &&
    Array.isArray(p.fatores) && p.fatores.length === num(ref) - num(p.inicio) && p.fatores.every(v => Number.isInteger(v) && v > 500000);
  return {ler, confere, valida};
})();
if (typeof module !== 'undefined') module.exports = Planilha;
