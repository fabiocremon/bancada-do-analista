const motor = Motor(TABELAS), $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl = v => { const s = v.toString().padStart(3,'0'); return s.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,'.') + ',' + s.slice(-2); };
const dBR = d => d ? d.split('-').reverse().join('/') : '—';
const cBR = c => c.slice(5) + '/' + c.slice(0,4);
const fatorBR = f => { const s = f.toString().padStart(7,'0'); return s.slice(0,-6) + ',' + s.slice(-6); };
const centavos = s => { const t = s.trim().replace(/^R\$\s*/,''); return /^(\d{1,3}(\.\d{3})*|\d+),\d{2}$/.test(t) ? BigInt(t.replace(/[.,]/g,'')) : null; };
const competencia = s => { const m = s.trim().match(/^(0[1-9]|1[0-2])\/(\d{4})$/); return m ? `${m[2]}-${m[1]}` : ''; };
const indice = s => /^[1-9],\d{1,6}$/.test(s.trim()) ? s.trim() : '';
// Planilhas importadas ficam salvas neste navegador (só índices, nenhum dado de segurado)
const CHAVE = 'calculadora-planilhas-v1', DE_FABRICA = Object.assign({}, TABELAS.oficiais);
let problemaSalvos = '';
function salvos() {
  try {
    const o = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    for (const [ref, p] of Object.entries(o)) if (!Planilha.valida(p, ref)) { delete o[ref]; problemaSalvos = 'Há índices salvos com defeito, que foram ignorados. Importe a planilha novamente.'; }
    return o;
  } catch (e) { problemaSalvos = 'Não foi possível ler os índices salvos neste navegador.'; return {}; }
}
Object.assign(TABELAS.oficiais, salvos());
// meses até onde se pode corrigir: planilhas oficiais ou índices mensais do programa
const mesesCorrecao = () => [...new Set([...Object.keys(TABELAS.correcao), ...Object.keys(TABELAS.oficiais)])].sort().reverse();
const ultima = () => mesesCorrecao()[0];
const ESPECIES = {31:'Auxílio por incapacidade temporária previdenciário',32:'Aposentadoria por incapacidade permanente previdenciária',41:'Aposentadoria por idade',42:'Aposentadoria por tempo de contribuição',46:'Aposentadoria especial',57:'Aposentadoria de professor',91:'Auxílio por incapacidade temporária acidentário',92:'Aposentadoria por incapacidade permanente acidentária',36:'Auxílio-acidente previdenciário',94:'Auxílio-acidente por acidente do trabalho',87:'Benefício assistencial à pessoa com deficiência',88:'Benefício assistencial à pessoa idosa'};
const CAMPOS = ['nb','nome','especie','dib','dip','ddb','rmi','mrBase','compMr','ini','fim','corr','dcb','motivoOpc','motivo','ini13','ini13cn','vConhecida','mConhecida','tIni','t20','t41'];
const MARCAS = ['acumulacao','acompanhante','cessa','umDia','paga13','ciente','usaConhecida','pago13'];
let finalidade = '', passo = 1, resultado = null, telas = {}, meses = {}, mesesEditados = {};
// Complemento Negativo: meses das parcelas escolhidos na tela e data inicial dos avos digitada
let mesesCN = {}, ini13Manual = false;
const ehCN = () => finalidade === 'consignacao';
const contaDesde = () => $(ehCN() ? 'ini13cn' : 'ini13').value;
let temDados = false, convertidos = {};
let apertado = false, pendente = null, tocados = new Set();
// desenhos que mudam a altura da tela esperam o fim do clique
const desenhaDepois = f => { if (apertado) pendente = f; else { pendente = null; f(); } };
const soltou = () => { if (!apertado) return; apertado = false; setTimeout(() => { if (!apertado && pendente) { const f = pendente; pendente = null; f(); } }, 0); };
document.addEventListener('pointerdown', () => apertado = true, true);
['pointerup','pointercancel','dragend','contextmenu'].forEach(e => document.addEventListener(e, soltou, true));
window.addEventListener('blur', soltou);

// Topo: verde no mês do índice, amarelo do dia 1 ao 12 do mês seguinte, vermelho depois (com faixa ao abrir)
let faixaFechada = false;
function mostraSituacaoIndices(o) {
  const h = new Date(), ano = h.getFullYear(), mes = h.getMonth() + 1, estado = motor.estadoIndice(o, ano, mes, h.getDate());
  const rotulo = {ok: '✓ em dia', aviso: '⚠ o índice do mês costuma sair até o dia 12', atrasado: '⚠ pode haver índice novo'}[estado];
  const s = $('situacao'); s.className = 'sit-' + estado; s.textContent = `Índice de correção atualizado até: ${cBR(o)} · ${rotulo}`;
  $('faixaTexto').textContent = `Confira se saiu o índice de ${cBR(`${ano}-${String(mes).padStart(2,'0')}`)}. O programa tem a planilha oficial de ${cBR(o)}. Abra a Página de índices e, se houver planilha mais nova, use Atualizar índices.`;
  $('faixaIndice').classList.toggle('oculto', estado !== 'atrasado' || faixaFechada);
}
$('bFaixaIndices').onclick = () => $('bIndices').click();
$('bFaixaFecha').onclick = () => { faixaFechada = true; $('faixaIndice').classList.add('oculto'); };

function montaMeses(escolhido) {
  $('corr').innerHTML = mesesCorrecao().slice(0,60).map(c => `<option value="${c}">${cBR(c)}${TABELAS.oficiais[c] ? ' — planilha oficial' : ''}</option>`).join('');
  $('corr').value = escolhido && mesesCorrecao().includes(escolhido) ? escolhido : ultima();
  const o = Object.keys(TABELAS.oficiais).sort().pop();
  mostraSituacaoIndices(o);
  $('atual').innerHTML = `O programa tem a planilha oficial de <b>${esc(cBR(o))}</b> (${esc(TABELAS.oficiais[o].portaria)}).`;
}

function ir(n) {
  passo = n; [1,2,3,4].forEach(i => $('p'+i).classList.toggle('oculto', i !== n)); document.body.dataset.passo = n;
  const nomes = ['Dados','Conferência','Resultado','PDF'];
  $('passos').innerHTML = nomes.map((t,i) => { const p = i+1, livre = p <= n || (p === 2 && temDados);
    return `<button type="button" data-p="${p}" class="${p===n?'atual':p<n?'feito':''}" ${p===n?'aria-current="step"':''} ${livre?'':'disabled'}>${p<n?'✓':p+'.'} ${t}</button>`; }).join('');
  faixa(); window.scrollTo(0,0);
}
// ao trocar de etapa, o foco do teclado vai para o título dela
function abre(n) {
  if (n === 2) { ir(2); revisa(); } else ir(n);
  const alvo = n === 2 && !$('resumo').classList.contains('oculto') ? $('resumo') : $('p'+n).querySelector('h2');
  // o resumo pode ainda estar à espera do fim do clique
  if (n === 2 && pendente) { const f = pendente; pendente = null; f(); return abreFoco(); }
  alvo.focus({preventScroll: true});
}
function abreFoco() { ($('resumo').classList.contains('oculto') ? $('p2').querySelector('h2') : $('resumo')).focus({preventScroll: true}); }
$('passos').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled && +b.dataset.p !== passo) abre(+b.dataset.p); };
const msg = (tipo, t) => `<div class="msg ${tipo}">${esc(t)}</div>`;
// faixa com o caso em andamento, para a finalidade ficar sempre à vista
function faixa() {
  const v = id => $(id).value.trim(), f = {pagamento: 'Pagamento', consignacao: 'Consignação'}[finalidade];
  $('faixa').classList.toggle('oculto', passo === 1 || !temDados);
  $('faixa').innerHTML = [`<b>${f || '—'}</b>`, v('especie') ? `espécie ${esc(v('especie'))}` : '', v('nb') ? `NB ${esc(v('nb'))}` : '',
    v('ini') && v('fim') ? `${dBR(v('ini'))} a ${dBR(v('fim'))}` : 'período não definido'].filter(x => x).join(' · ');
}
function escolheFinalidade(f) {
  finalidade = f; document.querySelectorAll('.opcao').forEach(o => { o.classList.toggle('sel', o.dataset.fin === f); o.setAttribute('aria-pressed', o.dataset.fin === f); });
}
document.querySelectorAll('.opcao').forEach(b => b.onclick = () => {
  if (finalidade !== b.dataset.fin) $('ciente').checked = false;
  escolheFinalidade(b.dataset.fin); $('erroFin').innerHTML = '';
});

function limpaErros1() { ['erroFin','erroCon','erroInf','erro1','diag1'].forEach(i => $(i).innerHTML = ''); ['txCon','txInf'].forEach(i => $(i).removeAttribute('aria-invalid')); }
function limpa() {
  $('gTeto').open = false; CAMPOS.forEach(i => $(i).value = ''); MARCAS.forEach(i => $(i).checked = false);
  $('paga13').checked = true; montaMeses(); telas = {}; meses = {}; mesesEditados = {}; mesesCN = {}; ini13Manual = false; delete $('pago13').dataset.ano; resultado = null; convertidos = {}; temDados = false; tocados = new Set(); pendente = null;
  ['folha','tabela','totais','avisos','leitura','resumo','totalBarra'].forEach(i => $(i).innerHTML = '');
  $('g13').querySelectorAll('.ano').forEach(e => e.remove()); limpaTab13();
}
function exigeFinalidade() {
  if (finalidade) return true;
  $('erroFin').innerHTML = msg('erro','Escolha primeiro: pagamento ou consignação.'); document.querySelector('.opcao').focus(); return false;
}
// só pergunta se houver algo preenchido
const preenchido = () => temDados && (CAMPOS.some(i => i !== 'corr' && $(i).value.trim()) || MARCAS.some(i => !['paga13','ciente'].includes(i) && $(i).checked));
const podeApagar = () => !preenchido() || confirm('Os dados já preenchidos na conferência serão apagados. Continuar?');

$('bManual').onclick = () => { limpaErros1(); if (!exigeFinalidade() || !podeApagar()) return; limpa(); temDados = true; abre(2); };
// Caixa com o diagnóstico mascarado, para o usuário ver antes de enviar
function caixaDiag(onde, texto) {
  $(onde).innerHTML = `<details class="msg aviso"><summary><b>Algum campo não foi lido? Abrir o diagnóstico</b></summary><p>Mostra só o formato das linhas: letras viram "x" e números viram "9". Confira antes de enviar.</p><textarea readonly rows="10" style="font:12px Consolas,monospace"></textarea><div class="botoes"><button type="button" class="b">Copiar diagnóstico</button><span></span></div></details>`;
  const area = $(onde).querySelector('textarea'), aviso = $(onde).querySelector('span'); area.value = texto;
  $(onde).querySelector('button').onclick = () => {
    area.select();
    const falhou = () => aviso.textContent = document.execCommand('copy') ? 'Copiado.' : 'Use Ctrl+C: o texto já está selecionado.';
    navigator.clipboard ? navigator.clipboard.writeText(texto).then(() => aviso.textContent = 'Copiado.', falhou) : falhou();
  };
}
$('bLer').onclick = () => {
  limpaErros1();
  if (!exigeFinalidade()) return;
  const diag = ['CONBAS','INFBEN'].map(t => Leitor.diagnostico($(t === 'CONBAS' ? 'txCon' : 'txInf').value, t)).join('\n');
  // cada tela é lida à parte (CONBAS primeiro), para o erro aparecer junto da caixa certa
  const lidas = {};
  for (const [t, caixa, onde] of [['CONBAS','txCon','erroCon'], ['INFBEN','txInf','erroInf']]) {
    try {
      if (!$(caixa).value.trim()) throw new Error(`Cole aqui a tela ${t}.`);
      lidas[t] = Leitor.ler($(caixa).value, t);
    } catch (e) { $(onde).innerHTML = msg('erro', e.message); $(caixa).setAttribute('aria-invalid', 'true'); }
  }
  if (!lidas.CONBAS || !lidas.INFBEN) { $(lidas.CONBAS ? 'txInf' : 'txCon').focus(); if ($('txCon').value || $('txInf').value) caixaDiag('diag1', diag); return; }
  try {
    const i = lidas.INFBEN, c = lidas.CONBAS;
    if (i.nb.replace(/\D/g,'') !== c.nb.replace(/\D/g,'')) throw new Error('As duas telas são de benefícios diferentes. Confira o que foi copiado.');
    if (!podeApagar()) return;
    limpa(); telas = {inf: i, con: c};
    const poe = (id, v) => $(id).value = v || '';
    poe('nb', i.nb); poe('nome', i.nome); poe('especie', i.especie); poe('dib', c.dib || i.dib); poe('dip', c.dip); poe('ddb', c.ddb || i.ddb); poe('dcb', c.dcb);
    poe('rmi', c.rmi); poe('mrBase', i.mrBase); poe('compMr', i.compMr);
    $('acumulacao').checked = i.acumulacao; $('acompanhante').checked = i.acompanhante; poe('ini13', c.dip || c.dib);
    const falta = Leitor.faltantes(i, c);
    const difere = [['DIB','dib'],['DDB','ddb']].filter(([,k]) => i[k] && c[k] && i[k] !== c[k]).map(([n,k]) => ({t: `${n} diferente nas telas: INFBEN ${dBR(i[k])} e CONBAS ${dBR(c[k])}. Foi usada a do CONBAS; confira.`, c: [k], nota: `Telas diferentes: INFBEN ${dBR(i[k])}, CONBAS ${dBR(c[k])}.`}));
    const tt = c.teto.indices.map(x => /^0,0+$/.test(x) ? '' : x), dibLida = c.dib || i.dib, avisoTeto = [];
    if (tt.some(x => x)) {
      const ordem = dibLida < '1998-12' ? ['tIni','t20','t41'] : dibLida < '2004-01' ? ['tIni','t41'] : ['tIni'];
      ordem.forEach((id, k) => poe(id, tt[k])); $('gTeto').open = true;
      avisoTeto.push({t: `Índices de reajuste do teto lidos no CONBAS: ${c.teto.indices.join(' / ')}. Confira os campos preenchidos.`, c: ['tIni'], nota: 'Lido no CONBAS; confira.'});
    } else if (c.teto.achou && !c.teto.indices.length && !c.teto.vazio) avisoTeto.push({t: 'O CONBAS tem "Índice de Reajuste Teto", mas não consegui ler o valor. Confira e preencha, se houver.', c: ['tIni'], nota: 'Não consegui ler no CONBAS.'});
    const campoDe = [['Nome','nome'],['DIB','dib'],['DIP','dip'],['DDB','ddb'],['RMI','rmi'],['MR Base','mrBase'],['Competência','compMr'],['Acompanhante','acompanhante'],['DCB','dcb']];
    const semLer = falta.map(f => campoDe.find(x => f.startsWith(x[0]))?.[1]).filter(x => x);
    telas.leitura = [...avisoTeto, ...(falta.length ? [{t: `Não encontrei nas telas: ${falta.join('; ')}. Confira e preencha o que faltar.`, c: semLer, nota: 'Não foi lido nas telas.', soVazio: true}] : []), ...difere];
    $('txInf').value = $('txCon').value = ''; limpaErros1(); temDados = true;
    if (falta.length) caixaDiag('leitura', diag);
    abre(2);
  } catch (e) { $('erro1').innerHTML = msg('erro', e.message); caixaDiag('diag1', diag); }
};
$('bExemplo').onclick = () => {
  limpaErros1(); const marcou = !finalidade; if (marcou) escolheFinalidade('consignacao');
  $('txInf').value = `NB: 31 / 000.000.000-0
Informações de Benefício (INFBEN)
Titular: SEGURADO FICTÍCIO
DIB: 12/08/2025
DDB: 01/10/2025
DCB: 10/07/2026
MR. Base: 2.073,70
MR. Paga: 2.073,70
Acompanhante: Não
Competência do Último Cálculo: 07/2026`;
  $('txCon').value = `NB: 31 / 000.000.000-0
Dados Básicos da Concessão (CONBAS)
DIB: 12/08/2025
DDB: 01/10/2025
DCB: 14/08/2025
DIP Atual: 12/08/2025
Renda Mensal Inicial - RMI: R$2.061,75`;
  $('erro1').innerHTML = msg('ok',`Exemplo fictício preenchido${marcou ? ' e finalidade marcada como consignação' : ''}. Clique em "Ler telas".`);
};

const NOMES_MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
// opções do 13º no Complemento Negativo, no formato que o motor recebe
const opcoes13CN = () => ({pagoInteiro: $('pago13').checked, meses: mesesCN});
function desenha13() {
  const g = $('g13'), ini = $('ini').value, fim = $('fim').value, anos = []; meses = {};
  const cn = ehCN(), assist = motor.assistencial(+$('especie').value);
  const valido = !!(ini && fim && fim >= ini && ini >= '1994-07-01' && +fim.slice(0,4) - +ini.slice(0,4) < 40);
  const mostra = cn && !assist && $('paga13').checked && valido;
  const quer = $('paga13').checked;
  [['b13s', quer], ['b13n', !quer]].forEach(([id, sim]) => { $(id).setAttribute('aria-pressed', sim); $(id).disabled = assist; });
  $('c13').classList.toggle('oculto', !quer);
  $('cessaL').classList.toggle('oculto', cn);
  $('ini13L').classList.toggle('oculto', cn); $('ini13cnL').classList.toggle('oculto', !cn);
  if (cn && !ini13Manual) $('ini13cn').value = ini;
  // a marca de "pago integralmente" vale só para o ano em que foi feita
  const anoFim = fim.slice(0,4), caixa = $('pago13');
  if (valido) { if (caixa.dataset.ano && caixa.dataset.ano !== anoFim) caixa.checked = false; caixa.dataset.ano = anoFim; }
  $('pago13L').classList.toggle('oculto', !mostra); $('pago13T').textContent = '13º já pago integralmente';
  caixa.setAttribute('aria-label', `O 13º de ${anoFim} já foi pago integralmente`);
  if (cn) { desenha13CN(mostra); return; }
  limpaTab13();
  if (ini && fim && fim >= ini && ini >= '1994-07-01' && $('paga13').checked)
    for (let a = +ini.slice(0,4); a <= +fim.slice(0,4) && a - +ini.slice(0,4) < 40; a++) { anos.push(a); meses[a] = mesesEditados[a] ?? motor.mesPadrao13(a, $('ini13').value || $('dip').value, $('ddb').value); }
  // só recria as listas quando os anos mudam, para o foco não se perder
  if ([...g.querySelectorAll('select')].map(s => s.dataset.ano).join() !== anos.join()) {
    g.querySelectorAll('.ano').forEach(e => e.remove());
    anos.forEach(a => g.insertAdjacentHTML('beforeend', `<label class="ano">Mês do 13º de ${a}<select data-ano="${a}">${NOMES_MES.map((n,m) => `<option value="${m+1}">${String(m+1).padStart(2,'0')} – ${n}</option>`).join('')}</select></label>`));
  }
  g.querySelectorAll('select').forEach(s => s.value = meses[s.dataset.ano]);
}
// tira a caixa de "pago integralmente" da tabela antes de apagá-la, para não perdê-la
function limpaTab13() { $('guarda13').append($('pago13L')); $('tab13').innerHTML = ''; $('tab13').classList.add('oculto'); delete $('tab13').dataset.anos; }
// CN: uma linha por ano, com avos, meses das parcelas e onde o valor será lançado
function desenha13CN(mostra) {
  const ini = $('ini').value, tab = $('tab13');
  $('g13').querySelectorAll('.ano').forEach(e => e.remove());
  const plano = mostra && contaDesde() ? motor.plano13({ini, fim: $('fim').value, ini13: contaDesde(), cn13: opcoes13CN()}) : [];
  if (!plano.length) { limpaTab13(); return; }
  const anos = plano.map(a => a.ano).join();
  // só recria a tabela quando os anos mudam, para o foco não se perder
  if (tab.dataset.anos !== anos) {
    limpaTab13(); tab.dataset.anos = anos;
    const lista = NOMES_MES.map((n,m) => `<option value="${m+1}">${String(m+1).padStart(2,'0')} – ${n}</option>`).join('');
    const parcela = (a, k, rot) => `<label class="parcela"><span class="rot">${rot}</span><select aria-label="13º de ${a}: ${rot}" data-ano="${a}" data-p="${k}">${k === 'p1' ? '<option value="0">Não houve</option>' : ''}${lista}</select></label>`;
    tab.innerHTML = '<div class="lin13 cab" aria-hidden="true"><span>Ano</span><span>Avos</span><span>1ª parcela</span><span>2ª parcela ou única</span><span>Onde será lançado</span></div>' +
      plano.map(({ano}) => `<div class="lin13" data-linha="${ano}"><b class="ano13">${ano}</b><span><b class="avos13"></b></span>${parcela(ano, 'p1', '1ª parcela')}${parcela(ano, 'p2', '2ª parcela ou única')}<div class="res13"><b></b><span class="porque"></span></div></div>`).join('');
    tab.querySelector('.lin13:last-child .res13').append($('pago13L'));
  }
  tab.classList.remove('oculto');
  tab.querySelectorAll('select').forEach(s => s.value = plano.find(a => a.ano === +s.dataset.ano)[s.dataset.p]);
  plano.forEach(a => {
    const l = tab.querySelector(`[data-linha="${a.ano}"]`);
    l.querySelector('.avos13').textContent = `${a.avos}/12`;
    l.querySelector('.res13 > b').textContent = !a.avos ? 'Não há 13º a lançar' : a.lanc.length === 2 ? `Metade em ${a.lanc.map(cBR).join(' e metade em ')}` : `Tudo em ${cBR(a.lanc[0])}`;
    const porque = !a.avos ? '' : a.regra === 'antes' ? 'O período termina antes das parcelas' : a.regra === 'depois' ? (a.parcelas.every(c => c < ini.slice(0,7)) ? 'O período começou depois das parcelas' : 'Nenhuma parcela está dentro do período') : a.regra === 'uma' ? 'Só uma parcela está no período' : a.regra === 'unica' ? 'Parcela única' : '';
    l.querySelector('.porque').textContent = [a.inteiro ? 'Ano inteiro' : '', porque].filter(x => x).join(' · ');
  });
}
// mostra só os campos que valem para a espécie e a DIB
function ajustaCampos() {
  const esp = +$('especie').value, dib = $('dib').value, assist = motor.assistencial(esp), antiga = !!dib && dib < '1994-07-01';
  $('cRenda').classList.toggle('oculto', assist);
  if (antiga && !assist) $('usaConhecida').checked = true;
  $('usaConhecida').disabled = antiga;
  $('dicaRenda').textContent = antiga ? 'DIB anterior a 07/1994: informe uma renda já conhecida (a partir de 07/1994) e o mês dela, por exemplo a MR base da tela.' : 'Normalmente a conta parte da RMI, na DIB. Para benefício antigo, é possível partir de uma renda já conhecida, como a MR base da tela.';
  $('gConhecida').classList.toggle('oculto', !$('usaConhecida').checked);
  if (assist) $('paga13').checked = false; else if ($('paga13').disabled) $('paga13').checked = true;
  $('paga13').disabled = assist; $('sem13').classList.toggle('oculto', !assist);
}
// consignação escolhe o motivo na lista; "Outro" e pagamento usam o texto digitado
const usaTexto = () => finalidade !== 'consignacao' || $('motivoOpc').value === 'outro';
const motivoFinal = () => (usaTexto() ? $('motivo').value : $('motivoOpc').value).trim();
function ajustaMotivo() {
  $('gMotivoOpc').classList.toggle('oculto', finalidade !== 'consignacao');
  $('gMotivo').classList.toggle('oculto', !usaTexto());
  $('tMotivo').textContent = finalidade === 'consignacao' ? 'Descreva o motivo (aparece no PDF)' : 'Motivo (aparece no PDF)';
}
// o que o motor precisa saber além de DIB e valor
function opcoes() {
  const assist = motor.assistencial(+$('especie').value), conhecida = !assist && $('usaConhecida').checked;
  // MR base e competência informadas: a conta parte delas; sem elas, parte da RMI
  const mrC = competencia($('compMr').value), mrV = centavos($('mrBase').value);
  return {especie: +$('especie').value, conhecida: conhecida ? competencia($('mConhecida').value) : undefined,
    mr: !assist && !conhecida && mrC && mrV ? {c: mrC, valor: mrV} : undefined,
    valor: centavos(conhecida ? $('vConhecida').value : $('rmi').value),
    tetos: assist ? {} : {inicial: indice($('tIni').value), ec20: indice($('t20').value), ec41: indice($('t41').value)}};
}

// valida, calcula e mostra avisos
function revisa() {
  ajustaCampos(); ajustaMotivo(); desenha13();
  const v = id => $(id).value.trim(), erros = [], avisos = []; resultado = null;
  const marcas = {}, campoDaMensagem = new Map();
  const marca = (tipo, ids, nota) => ids.forEach(id => {
    const m = marcas[id] || (marcas[id] = {tipo, notas: []});
    if (tipo === 'erro') { m.tipo = 'erro'; m.notas.unshift(nota); } else if (!m.notas.includes(nota)) m.notas.push(nota);
  });
  const erro = (t, ids = [], nota = t) => { erros.push(t); campoDaMensagem.set(t, ids[0]); marca('erro', ids, nota); };
  const aviso = (t, ids = [], nota = t) => { avisos.push(t); campoDaMensagem.set(t, ids[0]); marca('aviso', ids, nota); };
  (telas.leitura || []).forEach(a => aviso(a.t, a.soVazio ? a.c.filter(id => $(id).type === 'checkbox' || !v(id)) : a.c, a.nota));
  const esp = +v('especie'), ini = v('ini'), fim = v('fim'), dib = v('dib'), dip = v('dip'), corr = v('corr'), rmi = centavos(v('rmi'));
  const assist = motor.assistencial(esp), o = opcoes(), conhecida = !assist && $('usaConhecida').checked, valor = assist ? 0n : o.valor;
  $('umDiaL').classList.toggle('oculto', !(ini && ini.endsWith('-31')));
  const obrig = [['especie','espécie'],['dib','DIB'],['dip','DIP'],['rmi','RMI'],['vConhecida','valor da renda conhecida'],['mConhecida','mês da renda conhecida'],['ini','início do período'],['fim','fim do período']]
    .filter(([i]) => i === 'rmi' ? !assist && !conhecida : i === 'vConhecida' || i === 'mConhecida' ? conhecida : true);
  const falta = obrig.filter(([i]) => !v(i)).map(x => x[1]);
  if (falta.length) erro('Preencha: ' + falta.join(', ') + '.', obrig.filter(([i]) => !v(i)).map(x => x[0]), 'Preencha este campo.');
  // na digitação manual, campo obrigatório ainda não visitado aparece como "obrigatório", sem cor de erro
  // N2: motivo escrito para a outra finalidade
  if (finalidade === 'consignacao' && !v('motivoOpc')) aviso('O motivo da consignação não foi escolhido; o PDF sairá sem motivo.', ['motivoOpc'], 'Escolha o motivo.');
  if (finalidade === 'consignacao' && v('motivoOpc') === 'outro' && !v('motivo')) erro('Digite o motivo da opção "Outro".', ['motivo']);
  if (usaTexto() && v('motivo') && telas.motivoDe && telas.motivoDe !== finalidade) aviso('O motivo foi escrito antes da troca de finalidade. Confira o texto, que vai para o PDF.', ['motivo'], 'Escrito para a outra finalidade; confira.');
  const inf = telas.inf, con = telas.con;
  // divergência de DCB sempre entra nos avisos e no PDF; o campo DCB usa só o CONBAS
  if (inf && con && inf.dcb && inf.dcb !== con.dcb) {
    const periodo = ini && fim ? `Período calculado: ${dBR(ini)} a ${dBR(fim)}.` : 'Período ainda não definido.';
    if (con.dcb) aviso(`DCB diferente nas telas: INFBEN ${dBR(inf.dcb)} e CONBAS ${dBR(con.dcb)}. O campo DCB recebeu a do CONBAS. ${periodo}`, ['dcb'], `Telas diferentes: INFBEN ${dBR(inf.dcb)}, CONBAS ${dBR(con.dcb)}.`);
    else aviso(`DCB só no INFBEN (${dBR(inf.dcb)}); o CONBAS não traz. O campo DCB usa o CONBAS; confira. ${periodo}`, ['dcb'], `Só no INFBEN: ${dBR(inf.dcb)}.`);
  }
  if (v('rmi') && !rmi) erro('RMI inválida. Use o formato 1.234,56.' + (assist ? ' Nesta espécie ela não entra na conta, mas deve estar correta ou vazia.' : ''), ['rmi']);
  if (conhecida && v('vConhecida') && !o.valor) erro('Valor da renda conhecida inválido. Use o formato 1.234,56.', ['vConhecida']);
  if (conhecida && v('mConhecida') && !o.conhecida) erro('Mês da renda conhecida inválido. Use mm/aaaa.', ['mConhecida']);
  if (!assist) [['tIni','primeiro reajuste'],['t20','Emenda 20'],['t41','Emenda 41']].forEach(([i,n]) => { if (v(i) && !indice(v(i))) erro(`Índice do teto (${n}) inválido. Use o formato 1,0452.`, [i]); });
  if (v('especie') && !ESPECIES[esp]) erro(`A espécie ${v('especie')} ainda não é calculada: falta incluir e conferir a regra dela.`, ['especie']);
  if ($('acumulacao').checked && ![31,91,36,94,87,88].includes(esp)) erro('Benefício com acumulação: a redução ainda não é calculada nesta versão.', ['acumulacao']);
  else if ($('acumulacao').checked) aviso('A tela indica acumulação. Esta versão não aplica nenhuma redução; confira se a acumulação é permitida.', ['acumulacao']);
  if ($('acompanhante').checked) erro('O adicional de acompanhante ainda não é calculado nesta versão.', ['acompanhante']);
  if (ini && ini < '1994-07-01') erro('O período não pode começar antes de 07/1994.', ['ini']);
  if (ini && fim && fim < ini) erro('O fim do período é anterior ao início.', ['fim']);
  if (ini && dib && ini < dib) erro('O período começa antes da DIB.', ['ini']);
  if (fim && fim.slice(0,7) > corr) erro('O fim do período não pode passar do mês da correção.', ['fim']);
  const campo13 = ehCN() ? 'ini13cn' : 'ini13', desde13 = v(campo13);
  if ($('paga13').checked && !desde13 && (!ehCN() || ini)) erro('Informe a partir de quando contar o 13º.', [campo13]);
  // início e fim vêm sempre em branco, então também começam como "obrigatório" depois de ler as telas
  (telas.inf ? ['ini','fim'] : [...obrig.map(x => x[0]), 'ini13', 'ini13cn']).forEach(id => { if (!v(id) && !tocados.has(id) && marcas[id]?.tipo === 'erro') marcas[id] = {tipo: 'falta', notas: ['Obrigatório.']}; });
  if (!erros.length) {
    try {
      const entrada = {...o, dib, rmi: valor, ini, fim, corr, paga13: $('paga13').checked, ini13: desde13, cessa: $('cessa').checked, mes13: meses, cn13: ehCN() ? opcoes13CN() : undefined, umDia: $('umDia').checked};
      resultado = motor.calcular(entrada);
      const anos = [];
      resultado.avisos.forEach(a => { const m = a.match(/^13º de (\d{4}): houve calendário de adiantamento/); if (m) anos.push(m[1]); else avisos.push(a); });
      if (anos.length) avisos.push(`13º de ${anos.join(', ')}: houve calendário de adiantamento. Esta versão lança o 13º em um único mês; se houve adiantamento pago, confira no histórico de créditos.`);
      if (ESPECIES[esp] && ![31,94].includes(esp)) avisos.push(`A espécie ${esp} ainda não foi conferida com um caso real.`);
      if (dip && ini < dip) aviso('O período começa antes da DIP.', ['ini']);
      if (desde13 < ini && $('paga13').checked && desde13.slice(0,7) !== ini.slice(0,7)) aviso(`O 13º está sendo contado desde ${dBR(desde13)}, antes do início do período. Confira.`, [campo13]);
      if ($('paga13').checked && ini < '2020') avisos.push('13º anterior a 2020: o programa não tem o calendário completo desses anos e sugere novembro para a parcela final. Confira os meses de cada ano.');
      if (ehCN() && $('paga13').checked && v('ddb')) {
        const tarde = [...new Set(resultado.linhas.filter(l => l.a13 !== null && l.c < v('ddb').slice(0,7)).map(l => cBR(l.c)))];
        if (tarde.length) aviso(`13º lançado em ${tarde.join(', ')}, antes da concessão (DDB ${dBR(v('ddb'))}). Confira no histórico de créditos quando foi pago.`, ['ddb']);
      }
      // parcelas do último ano dentro do período: o 13º desse ano foi pago por inteiro, mas a conta usa só os avos até o fim
      if (ehCN() && $('paga13').checked && !$('pago13').checked && !assist) {
        const ult = motor.plano13({ini, fim, ini13: desde13, cn13: opcoes13CN()}).at(-1);
        if (ult && ult.avos && ult.avos < 12 && !ult.inteiro && ult.parcelas.length && ult.parcelas.every(c => c <= fim.slice(0,7)))
          aviso(`13º de ${ult.ano}: as parcelas (${ult.parcelas.map(cBR).join(' e ')}) estão dentro do período, o que indica que o 13º do ano foi pago por inteiro, mas a conta usou ${ult.avos}/12. Se foi pago integralmente (confira no histórico de créditos), marque "13º já pago integralmente".`, ['pago13']);
      }
      if (finalidade === 'pagamento') avisos.push('Os valores são brutos: não há desconto de contribuição, imposto ou consignação.');
      const mapa = motor.rendas(dib, valor, corr, {...o, desde: ini.slice(0,7)}), dibC = dib.slice(0,7);
      resultado.origemRenda = {origem: mapa.origem, mr: o.mr};
      if (conhecida) avisos.push(`A conta parte da renda de R$ ${brl(o.valor)} em ${cBR(o.conhecida)}, informada por você; a RMI não foi usada.`);
      if (Object.values(o.tetos).some(x => x)) aviso('Há índice de reajuste do teto aplicado. Confira no CONBAS.', ['tIni']);
      else if (!assist && !conhecida && TABELAS.teto[dibC] && rmi >= BigInt(TABELAS.teto[dibC].replace(/\D/g,''))) aviso('A RMI está no teto. Veja se o CONBAS traz "Índice de Reajuste Teto" e preencha.', ['rmi']);
      if (assist && rmi && TABELAS.sm[dibC] && rmi !== BigInt(TABELAS.sm[dibC].replace(/\D/g,''))) aviso(`A RMI informada (${brl(rmi)}) difere do salário mínimo da DIB (${TABELAS.sm[dibC]}). A conta usa o salário mínimo de cada mês.`, ['rmi']);
      if ((esp === 36 || esp === 94) && resultado.linhas.some(l => l.renda > mapa.get(l.c).base)) avisos.push(`Em parte do período a renda foi elevada ao piso de ${motor.piso(esp, dib)}% do salário mínimo.`);
      const c = competencia(v('compMr')), mrTela = centavos(v('mrBase'));
      if (mapa.origem === 'mr') {
        // a conta partiu da MR base; compara com o que a RMI daria nessa competência
        let pelaRmi; try { pelaRmi = motor.rendas(dib, valor, corr, {...o, mr: undefined, desde: ini.slice(0,7)}).get(o.mr.c)?.base; } catch { pelaRmi = undefined; }
        const meses = `Os meses anteriores à MR foram obtidos dividindo pelos reajustes${mapa.aprox ? ' e podem diferir em centavos' : ''}.`;
        if (pelaRmi !== undefined && pelaRmi !== o.mr.valor) avisos.push(`A conta parte da MR base de R$ ${brl(o.mr.valor)} em ${cBR(o.mr.c)}, e não da RMI: pela RMI o cálculo chegaria a R$ ${brl(pelaRmi)} nessa competência. ${meses} Confira no histórico de créditos.`);
        else if (mapa.aprox) avisos.push('A renda dos meses anteriores à MR foi obtida dividindo pelos reajustes e pode diferir em centavos.');
      } else if (c && mrTela) {
        if (mapa.motivoMR) avisos.push(`A MR base não foi usada como ponto de partida (${mapa.motivoMR}); a conta partiu da RMI.`);
        if (!mapa.has(c)) avisos.push('Não foi possível conferir a MR: competência fora do intervalo calculado.');
        else if (conhecida && c === o.conhecida) avisos.push('A MR não foi conferida: a própria renda desse mês é o ponto de partida.');
        else { const calc = mapa.get(c).base; if (calc !== mrTela) aviso(`MR divergente em ${v('compMr')}: a tela mostra ${brl(mrTela)} e o cálculo chegou a ${brl(calc)}. Confira RMI e reajustes.`, ['mrBase']); }
      } else aviso('A MR não foi conferida: informe a MR base e a competência do último cálculo. Sem elas, a conta parte da RMI.', [!mrTela && 'mrBase', !c && 'compMr'].filter(x => x), 'Falta para conferir a MR.');
      const hoje = new Date(), atual = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
      if (atual > ultima()) avisos.push(`Os índices vão até ${cBR(ultima())}. Use "Atualizar índices" para importar a planilha do mês atual.`);
      if (!TABELAS.oficiais[corr]) aviso(`Não há planilha oficial de ${cBR(corr)}: foi usado o método de índices mensais, que pode diferir em centavos. Importe a planilha desse mês em "Atualizar índices".`, ['corr']);
      if (problemaSalvos) avisos.push(problemaSalvos);
    } catch (e) { erro(e.message); }
  }
  const bloqueado = !!erros.length || (avisos.length > 0 && !$('ciente').checked);
  $('bCalc').disabled = bloqueado;
  if (erros.length) resultado = null; else resultado.todosAvisos = avisos;
  desenhaDepois(() => {
    const linha = (tipo, t, n) => `<div class="msg ${tipo}" id="msg_${tipo}${n}" tabindex="-1">${esc(t)}</div>`;
    $('avisos').innerHTML = erros.map((t,n) => linha('erro',t,n)).join('') + avisos.map((t,n) => linha('aviso',t,n)).join('') + (!erros.length && !avisos.length ? msg('ok','Nenhum aviso.') : '');
    $('cienteL').classList.toggle('oculto', !!erros.length || !avisos.length);
    mostraProblemas(erros, avisos, marcas, campoDaMensagem); faixa();
  });
}
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const nomeCampo = id => { const l = $(id).closest('label'); return [...l.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(); };
// nome curto de cada mensagem, para o resumo
const CURTOS = [[/^Preencha/,'Campos vazios'],[/^DCB diferente/,'DCB diferente'],[/^DCB só no INFBEN/,'DCB só no INFBEN'],[/^DIB diferente/,'DIB diferente'],[/^DDB diferente/,'DDB diferente'],[/^Não encontrei/,'Não lido nas telas'],
  [/motivo/i,'Motivo'],[/adiantamento/,'13º: adiantamento'],[/não foi conferida com um caso/,'Espécie não conferida'],[/espécie .* não é calculada|ainda não é calculada: falta/,'Espécie'],[/^MR divergente/,'MR divergente'],[/MR não foi conferida|conferir a MR/,'MR não conferida'],
  [/são brutos/,'Valores brutos'],[/acumulação/i,'Acumulação'],[/acompanhante/,'Acompanhante'],[/teto/i,'Teto'],[/planilha|índices/i,'Índices'],[/13º/,'13º salário'],[/^RMI|^A RMI/,'RMI'],[/renda/i,'Renda'],[/período|DIP/i,'Período']];
const curto = t => CURTOS.find(([re]) => re.test(t))?.[1] || (t.length > 32 ? t.slice(0,30) + '…' : t);
// marca cada campo com problema e monta o resumo do alto da conferência
function mostraProblemas(erros, avisos, marcas, campos) {
  $('p2').querySelectorAll('.nota').forEach(e => e.remove());
  $('p2').querySelectorAll('.tem-erro,.tem-aviso,.tem-falta').forEach(e => e.classList.remove('tem-erro','tem-aviso','tem-falta'));
  $('p2').querySelectorAll('input,select,textarea').forEach(e => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  const anota = (id, tipo, textos) => {
    const campo = $(id), l = campo.closest('label'), sinal = {erro: '✕ ', aviso: '⚠ '}[tipo] || ''; l.classList.add('tem-' + tipo);
    l.insertAdjacentHTML('beforeend', `<small class="nota ${tipo}" id="nota_${id}" aria-hidden="true">${textos.map(t => sinal + esc(t)).join('<br>')}</small>`);
    campo.setAttribute('aria-describedby', 'nota_' + id); if (tipo === 'erro') campo.setAttribute('aria-invalid', 'true');
    if (tipo === 'falta') campo.setAttribute('aria-required', 'true');
  };
  for (const [id, m] of Object.entries(marcas)) anota(id, m.tipo, m.notas);
  for (const [id, t] of Object.entries(convertidos)) if (!marcas[id]) anota(id, 'ok', [t]);
  const partes = [erros.length && plural(erros.length,'erro','erros'), avisos.length && plural(avisos.length,'aviso','avisos')].filter(x => x).join(' e ');
  $('resumo').classList.toggle('oculto', !partes);
  $('resumo').classList.toggle('comErro', !!erros.length);
  const atalho = (tipo, t, n) => {
    const vazios = /^Preencha: (.*)\.$/.exec(t), nome = vazios ? plural(vazios[1].split(', ').length, 'campo vazio', 'campos vazios') : curto(t);
    return `<button type="button" class="ir ${tipo}" data-ir="${campos.get(t) || `msg_${tipo}${n}`}">${tipo === 'erro' ? '✕' : '⚠'} ${esc(nome)}</button>`;
  };
  const html = partes ? `<b>${partes} para conferir</b><div>${erros.map((t,n) => atalho('erro',t,n)).join('')}${avisos.map((t,n) => atalho('aviso',t,n)).join('')}<button type="button" class="link" data-ir="avisos">Ver a lista completa</button></div>` : '';
  if ($('resumo').innerHTML !== html) $('resumo').innerHTML = html;
  const espera = !erros.length && avisos.length && !$('ciente').checked;
  const texto = erros.length ? `Corrija ${plural(erros.length,'erro','erros')} para ver o resultado.` : espera ? `${plural(avisos.length,'aviso','avisos')}: marque a confirmação para continuar.` : 'Pronto para ver o resultado.';
  if ($('contagem').textContent !== texto) $('contagem').textContent = texto;
  $('bIrAvisos').classList.toggle('oculto', !erros.length && !espera);
}
function irPara(id) {
  if (id === 'avisos') { const a = $('cienteL').classList.contains('oculto') ? $('cAvisos').querySelector('h2') : $('ciente'); $('cAvisos').scrollIntoView(); a.focus({preventScroll: true}); return; }
  if ($(id).closest('details')) $(id).closest('details').open = true;
  $(id).scrollIntoView({block: 'center'}); $(id).focus({preventScroll: true});
}
$('resumo').onclick = e => { const b = e.target.closest('[data-ir]'); if (b) irPara(b.dataset.ir); };
$('bIrAvisos').onclick = () => irPara('avisos');
// os botões Sim e Não comandam a marca (escondida) que o cálculo lê
[['b13s', true], ['b13n', false]].forEach(([id, sim]) => $(id).onclick = () => { if ($('paga13').checked !== sim) $('paga13').click(); });
$('bUsaMr').onclick = () => { $('vConhecida').value = $('mrBase').value; $('mConhecida').value = $('compMr').value; $('ciente').checked = false; revisa(); };
$('p2').addEventListener('focusout', e => {
  const id = e.target.id;
  if (telas.inf && !['ini','fim'].includes(id) || !['especie','dib','dip','rmi','vConhecida','mConhecida','ini','fim','ini13','ini13cn'].includes(id) || tocados.has(id)) return;
  tocados.add(id); if (!e.target.value && passo === 2) revisa();
});
$('motivo').addEventListener('input', () => telas.motivoDe = $('motivo').value.trim() ? finalidade : '');
$('p2').addEventListener('change', e => {
  const {ano, p} = e.target.dataset;
  if (p) (mesesCN[ano] || (mesesCN[ano] = {}))[p] = +e.target.value;
  else if (ano && e.target.tagName === 'SELECT') mesesEditados[ano] = +e.target.value;
  if (e.target.id === 'ini13cn') ini13Manual = !!e.target.value;
  if (e.target.id !== 'ciente') $('ciente').checked = false;
  // aceita ponto decimal sem separador de milhar (2061.75), mostrando como foi entendido
  const id = e.target.id;
  if (['rmi','mrBase','vConhecida'].includes(id)) {
    const t = e.target.value.trim(); delete convertidos[id];
    if (/^\d+\.\d{2}$/.test(t)) { e.target.value = brl(BigInt(t.replace('.',''))); convertidos[id] = `Digitado ${t}; entendido como ${e.target.value}.`; }
  }
  revisa();
});

function conta(l) {
  let t = `Mensalidade: ${l.dias}/30 de ${brl(l.renda)} = <b>${brl(l.v101)}</b>.`;
  if (l.indice) t += ` Reajuste do mês: ${l.indice}.`;
  if (l.a13 !== null) t += l.parte ? ` 13º: ${l.a13}/12 = ${brl(l.total13)}; ${l.parte}ª parcela (metade) = <b>${brl(l.v104)}</b>.` : ` 13º: ${l.a13}/12 de ${brl(l.renda)} = <b>${brl(l.v104)}</b>.`;
  return t + ` Correção: ${brl(l.valor)} × (${fatorBR(l.fator)} − 1) = <b>${brl(l.cor)}</b>${l.fator < 1000000n ? ' (fator menor que 1: não reduz o valor)' : ''}.`;
}
$('bCalc').onclick = () => {
  const r = resultado, t = r.totais;
  $('totais').innerHTML = [['Mensalidades',t.v101],['13º salário',t.v104],['Correção',t.cor],['Total atualizado',t.total]].map((x,i) => `<div class="tot ${i===3?'p':''}"><span>${x[0]}</span><b>R$ ${brl(x[1])}</b></div>`).join('');
  $('totalBarra').innerHTML = `Total atualizado: <b>R$ ${brl(t.total)}</b>`;
  $('tabela').innerHTML = `<table><thead><tr><th>Competência</th><th>Mensalidade</th><th>13º</th><th>Fator</th><th>Correção</th><th>Total</th></tr></thead><tbody>${r.linhas.map((l,n) => `<tr class="mes${n && l.c.slice(0,4) !== r.linhas[n-1].c.slice(0,4) ? ' ano-novo' : ''}${l.a13!==null||l.indice?' destaque':''}"><td><button type="button" class="abre" aria-expanded="false"><i aria-hidden="true">▸</i> ${cBR(l.c)}</button>${l.a13!==null?' <span class="etq">13º</span>':''}${l.indice?' <span class="etq">reajuste</span>':''}</td><td>${brl(l.v101)}</td><td>${l.a13!==null?brl(l.v104):'—'}</td><td>${fatorBR(l.fator)}</td><td>${brl(l.cor)}</td><td><b>${brl(l.total)}</b></td></tr><tr class="exp oculto"><td colspan="6">${conta(l)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Totais</td><td>${brl(t.v101)}</td><td>${brl(t.v104)}</td><td></td><td>${brl(t.cor)}</td><td>${brl(t.total)}</td></tr></tfoot></table>`;
  $('tabela').querySelectorAll('tr.mes').forEach(tr => tr.onclick = () => {
    const aberto = !tr.nextElementSibling.classList.toggle('oculto');
    tr.querySelector('.abre').setAttribute('aria-expanded', aberto); tr.querySelector('i').textContent = aberto ? '▾' : '▸';
  });
  abre(3);
};

function criteriosRenda() {
  const esp = +$('especie').value, dib = $('dib').value, o = opcoes();
  if (motor.assistencial(esp)) return ['Valor de um salário mínimo em cada competência. Sem 13º (art. 22 do Decreto 6.214/2007).'];
  const limite = esp === 36 || esp === 94 ? `piso de ${motor.piso(esp, dib)}% do salário mínimo` : 'piso de um salário mínimo';
  const tetos = [['inicial','no primeiro reajuste'],['ec20','EC 20 (12/1998)'],['ec41','EC 41 (01/2004)']].filter(([k]) => o.tetos[k]).map(([k,n]) => `${o.tetos[k]} ${n}`);
  return [`Reajustes da política previdenciária ${o.conhecida ? `a partir da renda conhecida de R$ ${brl(o.valor)} em ${cBR(o.conhecida)}` : resultado?.origemRenda?.origem === 'mr' ? `a partir da MR base de R$ ${brl(o.mr.valor)} em ${cBR(o.mr.c)}, com os meses anteriores obtidos dividindo pelos reajustes` : 'a partir da DIB'}, com limite no teto e ${limite}.`,
    ...(tetos.length ? [`Índices de reajuste do teto: ${tetos.join('; ')}.`] : [])];
}
function folha() {
  const r = resultado, t = r.totais, v = id => esc($(id).value.trim()), hoje = new Date().toLocaleDateString('pt-BR');
  const ini = $('ini').value, fim = $('fim').value, corr = $('corr').value, u = TABELAS.correcao[corr], of = TABELAS.oficiais[corr];
  const titulo = finalidade === 'consignacao' ? ['Planilha de valores atualizados — consignação','Apuração do valor atualizado recebido indevidamente'] : ['Planilha de valores atualizados — pagamento','Apuração do valor atualizado de créditos não recebidos'];
  const m13 = [...new Set(r.linhas.filter(l => l.a13 !== null).map(l => cBR(l.c)))];
  // CN: anos em que o servidor trocou o mês de alguma parcela em relação ao calendário do programa
  const plano = ehCN() && $('paga13').checked && !motor.assistencial(+$('especie').value) ? motor.plano13({ini, fim, ini13: contaDesde(), cn13: opcoes13CN()}).filter(a => a.avos) : [];
  const nomeMes = n => n ? NOMES_MES[n-1] : 'não houve';
  const trocados = plano.map(a => ({...a, c1: TABELAS.adiant13[a.ano] ?? 0, c2: TABELAS.mes13[a.ano] ?? 11})).filter(a => a.p1 !== a.c1 || a.p2 !== a.c2)
    .map(a => `${a.ano}, 1ª parcela: ${nomeMes(a.p1)}; 2ª ou única: ${nomeMes(a.p2)} (calendário do programa: ${a.c1 ? `${nomeMes(a.c1)} e ` : ''}${nomeMes(a.c2)})`);
  const metade = !trocados.length || plano.some(a => a.lanc.length === 2) ? ' Metade em cada parcela quando as duas estão no período.' : '';
  const parcelas13 = `${trocados.length ? ` Meses das parcelas alterados pelo servidor: ${trocados.join('. ')}.` : ''}${metade} Lançado em ${m13.join(', ') || 'nenhum mês'}.`;
  const regras = ['Valores brutos, sem descontos e sem abatimento de outro benefício.','Mês parcial em base de 30 dias; o último dia do mês equivale ao dia 30.',
    ...criteriosRenda(),
    motor.assistencial(+$('especie').value) ? '' : !$('paga13').checked ? '13º não incluído.' : !ehCN() ? `13º: um avo por mês com 15 dias ou mais, contado desde ${dBR($('ini13').value)}; lançado em ${m13.join(', ') || 'nenhum mês'}; sem separação de adiantamento.`
      : `13º: um avo por mês com 15 dias ou mais, contado desde ${dBR(contaDesde())} até o fim do período${$('pago13').checked ? `; o de ${fim.slice(0,4)} contado até dezembro, informado como pago integralmente` : ''}.${parcelas13}`,
    `Correção: valor × (fator − 1), fator mínimo 1, até ${cBR(corr)}. Centavos truncados.`,
    ...(of ? [`Fator: tabela oficial de benefícios pagos com atraso (art. 175 do Decreto 3.048/99), referência ${cBR(corr)}, ${esc(of.portaria)}; usada a linha do mês seguinte à competência.`,
        `Arquivo: ${esc(of.arquivo || '—')}${of.sha ? ' (SHA-256 ' + esc(of.sha) + ')' : ''}.`]
      : [`Fator calculado pelos índices mensais do segundo mês seguinte à competência (sem planilha oficial de ${cBR(corr)}). Último índice: ${esc(u[0])} — ${esc(u[1])}.`]),
    `Salário mínimo, teto e reajustes: tabelas SHA-256 ${TABELAS.sha}. Calculadora de Complementos de Valores, versão 0.6.12 (em teste).`];
  const longa = r.linhas.length > LINHAS_UMA_PAGINA;
  $('estiloPagina').textContent = r.linhas.length > 12 ? '@page{@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8px sans-serif}}' : '';
  const idPagina = longa ? `<tr class="idp"><th colspan="10">NB ${v('especie')}/${v('nb')||'—'} · ${v('nome')||'—'} · período ${dBR(ini)} a ${dBR(fim)}</th></tr>` : '';
  const lin = (a,b,c,d) => `<tr><td class="r">${a}</td><td>${b}</td><td class="r">${c}</td><td>${d}</td></tr>`;
  $('folha').innerHTML = `<h2>${titulo[0]}</h2><div>${titulo[1]} · Emitida em ${hoje}</div>
  <table class="id" style="margin-top:6px">${lin('Benefício',`NB ${v('especie')}/${v('nb')||'—'} — ${ESPECIES[+$('especie').value]}`,'Segurado',v('nome')||'—')}${lin('DIB / DIP',`${dBR($('dib').value)} / ${dBR($('dip').value)}`,'RMI',v('rmi') ? `R$ ${v('rmi')}` : '—')}${$('dcb').value?`<tr><td class="r">DCB</td><td colspan="3">${dBR($('dcb').value)}</td></tr>`:''}${lin('Período apurado',`${dBR(ini)} a ${dBR(fim)}`,'Correção até',cBR(corr))}<tr><td class="r">Motivo</td><td colspan="3">${esc(motivoFinal())||'—'}</td></tr></table>
  <h3>Demonstrativo mensal (R$)</h3><table><thead>${idPagina}<tr><th>Compet.</th><th>Dias / avos</th><th>Renda</th><th>Reajuste</th><th>Mensalidade (101)</th><th>13º (104)</th><th>Valor do mês</th><th>Fator</th><th>Correção (110)</th><th>Total atualizado</th></tr></thead><tbody>${r.linhas.map(l => `<tr><td>${cBR(l.c)}</td><td>${l.dias}/30${l.a13!==null?` · 13º ${l.a13}/12${l.parte?` (${l.parte}ª de 2)`:''}`:''}</td><td>${brl(l.renda)}</td><td>${l.indice||''}</td><td>${brl(l.v101)}</td><td>${l.a13!==null?brl(l.v104):'—'}</td><td>${brl(l.valor)}</td><td>${fatorBR(l.fator)}</td><td>${brl(l.cor)}</td><td><b>${brl(l.total)}</b></td></tr>`).join('')}</tbody><tfoot><tr><td>Totais</td><td></td><td></td><td></td><td>${brl(t.v101)}</td><td>${brl(t.v104)}</td><td>${brl(t.valor)}</td><td></td><td>${brl(t.cor)}</td><td>${brl(t.total)}</td></tr></tfoot></table>
  <div class="fecho"><div class="rodape"><div><h3>Resumo por rubrica</h3><table><tr><td>101 — Mensalidades</td><td>${brl(t.v101)}</td></tr><tr><td>104 — 13º salário</td><td>${brl(t.v104)}</td></tr><tr><td>110 — Correção monetária</td><td>${brl(t.cor)}</td></tr><tr><td><b>TOTAL ATUALIZADO</b></td><td style="font-size:13px"><b>R$ ${brl(t.total)}</b></td></tr></table></div><div><h3>Critérios e fontes</h3><ul>${regras.filter(x => x).map(x => `<li>${x}</li>`).join('')}</ul>${r.todosAvisos.length?`<h3>Ressalvas confirmadas pelo servidor</h3><ul>${r.todosAvisos.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`:''}</div></div>
  <div class="ref">Referência: NB ${v('especie')}/${v('nb')||'—'} · ${v('nome')||'—'} · período ${dBR(ini)} a ${dBR(fim)} · total atualizado R$ ${brl(t.total)}</div></div>`;
}
const LINHAS_UMA_PAGINA = 16;
document.head.insertAdjacentHTML('beforeend', '<style id="estiloPagina"></style>');
// Janela de atualização dos índices
let candidata = null;
function janelaLimpa() { candidata = null; $('arquivo').value = ''; $('resultado').innerHTML = ''; $('bConfirmar').classList.add('oculto');
  $('bRestaurar').classList.toggle('oculto', !Object.keys(salvos()).length); }
// depois de trocar índices, o resultado antigo deixa de valer
function aposTroca(antes) {
  const sel = $('corr').value; montaMeses(sel === antes ? '' : sel);
  if (temDados) { $('ciente').checked = false; ['folha','tabela','totais'].forEach(i => $(i).innerHTML = ''); if (passo > 1) ir(2); revisa(); }
}
$('bIndices').onclick = () => { janelaLimpa(); montaMeses($('corr').value); $('janela').showModal(); };
$('bFechar').onclick = () => $('janela').close();
$('bEscolher').onclick = () => { $('arquivo').value = ''; $('arquivo').click(); };
$('arquivo').onchange = async () => {
  const f = $('arquivo').files[0]; if (!f) return;
  candidata = null; $('bConfirmar').classList.add('oculto'); $('resultado').innerHTML = msg('aviso','Conferindo a planilha…');
  try {
    if (f.size > 2e6) throw new Error('Arquivo grande demais para ser a planilha de fatores.');
    const buf = await f.arrayBuffer(), p = await Planilha.ler(buf);
    p.arquivo = f.name; p.importada = new Date().toISOString().slice(0,10);
    if (crypto.subtle) p.sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(x => x.toString(16).padStart(2,'0')).join('');
    const r = Planilha.confere(p, TABELAS);
    const cab = msg('ok', `Planilha de ${cBR(p.ref)} — ${p.portaria}. ${p.fatores.length} fatores lidos desde 07/1994.`);
    if (r.erros.length) $('resultado').innerHTML = cab + r.erros.map(t => msg('erro',t)).join('') + '<p>Nada foi alterado. Confira se o arquivo é o oficial.</p>';
    else { candidata = p; $('resultado').innerHTML = cab + r.notas.map(t => msg(t.startsWith('ATENÇÃO') ? 'aviso' : 'ok', t)).join(''); $('bConfirmar').classList.remove('oculto'); }
  } catch (e) { $('resultado').innerHTML = msg('erro', e.message) + '<p>Nada foi alterado.</p>'; }
};
$('bConfirmar').onclick = () => {
  const p = candidata; if (!p) return;
  const antes = ultima(); TABELAS.oficiais[p.ref] = p; let gravou = true;
  try { localStorage.setItem(CHAVE, JSON.stringify({...salvos(), [p.ref]: p})); gravou = !!salvos()[p.ref]; } catch (e) { gravou = false; }
  if (gravou) problemaSalvos = '';
  aposTroca(antes); janelaLimpa();
  $('resultado').innerHTML = gravou ? msg('ok', `Índices de ${cBR(p.ref)} atualizados e salvos neste navegador.`)
    : msg('aviso', `Índices de ${cBR(p.ref)} atualizados, mas o navegador não deixou salvar: valem só até fechar a página.`);
};
$('bRestaurar').onclick = () => {
  if (!confirm('Apagar as planilhas importadas neste navegador?')) return;
  const antes = ultima();
  try { localStorage.removeItem(CHAVE); } catch (e) {}
  for (const r in TABELAS.oficiais) delete TABELAS.oficiais[r];
  Object.assign(TABELAS.oficiais, DE_FABRICA); problemaSalvos = ''; aposTroca(antes); janelaLimpa();
  $('resultado').innerHTML = msg('ok','Voltaram a valer só os índices que vieram no programa.');
};
$('bPdf').onclick = () => { folha(); abre(4); };
$('bImprimir').onclick = () => window.print();
$('bVolta1').onclick = () => abre(1); $('bVolta2').onclick = () => abre(2); $('bVolta3').onclick = () => abre(3);
$('bNovo').onclick = () => { if (!podeApagar()) return; limpa(); limpaErros1(); escolheFinalidade(''); $('txInf').value = $('txCon').value = ''; abre(1); };
// ⓘ ao lado de cada título: abre ao passar o mouse ou ao clicar; fecha ao sair, clicar fora, mudar o foco ou Esc
const ajudas = [...document.querySelectorAll('[data-ajuda]')].map((el, n) => {
  const nome = el.textContent.trim(), caixa = document.createElement('span'), b = document.createElement('button'), balao = document.createElement('span');
  caixa.className = 'ajuda'; b.type = 'button'; b.textContent = 'i';
  b.setAttribute('aria-label', `Ajuda: ${nome}`); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', `balao${n}`);
  balao.className = 'balao'; balao.id = `balao${n}`; balao.setAttribute('role', 'tooltip'); balao.textContent = el.dataset.ajuda; balao.hidden = true;
  b.setAttribute('aria-describedby', balao.id); caixa.append(b, balao);
  if (el.tagName === 'SUMMARY') el.append(caixa);
  else { const tit = document.createElement('div'); tit.className = 'tit'; el.replaceWith(tit); tit.append(el, caixa); }
  let fixo = false, espera;
  const mostra = sim => { clearTimeout(espera); balao.hidden = !sim; b.setAttribute('aria-expanded', String(sim)); if (!sim) fixo = false; };
  caixa.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; fechaAjudas(caixa); mostra(true); });
  // a pequena espera permite levar o mouse do ⓘ até o balão
  caixa.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !fixo) espera = setTimeout(() => mostra(false), 250); });
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (fixo) mostra(false); else { fechaAjudas(caixa); mostra(true); fixo = true; } });
  balao.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  caixa.addEventListener('focusout', e => { if (!caixa.contains(e.relatedTarget) && fixo) mostra(false); });
  return {caixa, mostra};
});
function fechaAjudas(menos) { ajudas.forEach(a => { if (a.caixa !== menos) a.mostra(false); }); }
document.addEventListener('pointerdown', e => { const dentro = e.target.closest?.('.ajuda'); fechaAjudas(dentro); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fechaAjudas(); });
limpa(); ir(1);
