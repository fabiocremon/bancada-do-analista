// Lê o texto copiado do SIBE. Extrai só o necessário ao cálculo.
// Aceita o valor ao lado do nome do campo, na linha de baixo ou com vários campos na mesma linha.
const Leitor = (() => {
  const normaliza = t => t.normalize('NFC').replace(/\r\n?|\u2028|\u2029/g, '\n')
    .replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, ' ');
  const DATA = '(\\d{2}/\\d{2}/\\d{4})', VALOR = '(?:R\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})(?!\\d)';
  // Procura o rótulo e pega o valor logo depois dele.
  // Se o valor está em outra linha, o rótulo precisa estar sozinho no começo da sua linha
  // (evita pegar o valor de outro campo quando o texto vem em colunas).
  function campo(t, rotulo, valor) {
    const re = new RegExp('(?<![\\p{L}\\p{N}])' + rotulo + '(?![\\p{L}])([ \\t]*:?\\s*)' + valor, 'gu');
    for (let m; (m = re.exec(t)); re.lastIndex = m.index + 1) {
      const inicioLinha = t.slice(t.lastIndexOf('\n', m.index) + 1, m.index);
      if (!m[1].includes('\n') || !inicioLinha.trim()) return m[2];
    }
    return '';
  }
  const iso = s => s ? s.split('/').reverse().join('-') : '';
  const FIM_NOME = '(?=[ \\t]*\\n|[ \\t]*$|\\t| {2}| (?:CPF|NIT|Situação|Nome|Sexo|Data|Dados|Motivo|OL|Titular|Dependentes|Identidade|Espécie|Empregador)(?![\\p{L}]))';
  function nome(t, rotulo) {
    // só aceita o rótulo seguido de dois-pontos ou de quebra de linha/tabulação
    return campo(t, rotulo + '(?=[ \\t]*[:\\n\\t])', "(?![^\\n\\t]*:[ \\t]*(?:\\n|$))([\\p{L}][\\p{L} .'’\\-]*?)(?![ \\t]*:)" + FIM_NOME).trim();
  }
  // "Índice de Reajuste Teto": até três índices separados por barra, na mesma linha ou na de baixo
  function indicesTeto(t) {
    const m = t.match(/[ÍI]ndice\s+(?:de\s+)?Reajuste\s+(?:do\s+)?Teto[ \t]*:?/iu);
    if (!m) return {achou: false, indices: []};
    const trecho = t.slice(m.index + m[0].length).replace(/^\s*\n/, '').split('\n')[0];
    const r = trecho.match(/^[ \t]*(\d,\d{4,6}(?:[ \t]*\/[ \t]*\d,\d{4,6}){0,2})/);
    return {achou: true, indices: r ? r[1].split('/').map(x => x.trim()) : [], vazio: !trecho.trim() || /^[ \t]*Grupo/i.test(trecho)};
  }
  function ler(texto, tela) {
    const t = normaliza(texto);
    if (!t.includes(`(${tela})`)) throw new Error(`O texto colado em ${tela} não parece ser essa tela (não encontrei "(${tela})").`);
    const nb = t.match(/(?<![\p{L}])NB\s*:?\s*(\d{2})\s*\/\s*(\d[\d.\-]+)/u);
    if (!nb) throw new Error(`Não encontrei a espécie e o número do benefício no topo da tela ${tela}.`);
    const data = r => iso(campo(t, r, DATA));
    const d = {especie: nb[1], nb: nb[2], dib: data('DIB'), dcb: data('DCB'), ddb: data('DDB')};
    if (tela === 'INFBEN') {
      const ac = campo(t, 'Acompanhante', '(Sim|SIM|Não|NÃO|Nao|NAO)(?![\\p{L}])');
      Object.assign(d, {
        nome: nome(t, 'Titular') || nome(t, 'Nome\\s+do\\s+Recebedor\\s*\\(\\s*Titular\\s*/\\s*RL\\s*\\)'),
        mrBase: campo(t, 'MR\\s*\\.?\\s*Base', VALOR), compMr: campo(t, 'Competência\\s+do\\s+Último\\s+Cálculo', '(\\d{2}/\\d{4})'),
        acompanhante: /^s/i.test(ac), achouAcompanhante: !!ac, acumulacao: /possui\s+acumula[çc][ãa]o/i.test(t)});
    } else Object.assign(d, {dip: data('DIP\\s+Atual'), rmi: campo(t, 'Renda\\s+Mensal\\s+Inicial\\s*[-–—]\\s*RMI', VALOR), teto: indicesTeto(t)});
    return d;
  }
  // Campos que deveriam ter vindo e não vieram
  function faltantes(inf, con) {
    return [[inf.nome,'Nome do segurado (INFBEN)'],[con.dib || inf.dib,'DIB'],[con.dip,'DIP Atual (CONBAS)'],[con.ddb || inf.ddb,'DDB'],
      [con.rmi,'RMI (CONBAS)'],[inf.mrBase,'MR Base (INFBEN)'],[inf.compMr,'Competência do último cálculo (INFBEN)'],
      [inf.achouAcompanhante,'Acompanhante (INFBEN)'],[inf.dcb || con.dcb,'DCB (normal se o benefício estiver ativo)']].filter(x => !x[0]).map(x => x[1]);
  }
  // Mostra só o formato das linhas: mantém os nomes dos campos e esconde todo o resto.
  const ROTULOS = /(\(INFBEN\)|\(CONBAS\)|Nome\s+do\s+Recebedor\s*\(\s*Titular\s*\/\s*RL\s*\)|Competência\s+do\s+Último\s+Cálculo|Renda\s+Mensal\s+Inicial\s*[-–—]\s*RMI|DIP\s+Atual|MR\s*\.?\s*Base|MR\s*\.?\s*Paga|[ÍI]ndice\s+(?:de\s+)?Reajuste\s+(?:do\s+)?Teto|(?<![\p{L}])(?:Titular|Acompanhante|DIB|DDB|DCB|NB)(?![\p{L}]))/gu;
  const mascara = s => s.replace(/\p{M}/gu, '').replace(/\p{L}+/gu, 'x').replace(/\p{N}/gu, '9');
  const visivel = s => s.replace(/\t/g, '[TAB]').replace(/[^\S\n ]|[\u200b-\u200f\u2060\ufeff\u00ad]/g, c => `[U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')}]`);
  function diagnostico(texto, tela) {
    const linhas = texto.normalize('NFC').replace(/\r\n?/g, '\n').split('\n'), usar = new Set();
    linhas.forEach((l, i) => { ROTULOS.lastIndex = 0; if (ROTULOS.test(normaliza(l))) [i, i+1, i+2].forEach(j => j < linhas.length && usar.add(j)); });
    const saida = [...usar].sort((a,b) => a-b).map(i => {
      const partes = linhas[i].split(ROTULOS);
      return `${String(i+1).padStart(4)}| ` + visivel(partes.map((p, k) => k % 2 ? p : mascara(p)).join(''));
    });
    return `--- ${tela}: ${linhas.length} linhas ---\n` + (saida.join('\n') || 'nenhum nome de campo encontrado');
  }
  return {ler, faltantes, diagnostico};
})();
if (typeof module !== 'undefined') module.exports = Leitor;
