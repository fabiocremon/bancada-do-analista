/* Textos de exigências e despachos (página própria da Bancada do Analista; antes ficava dentro do Controle de tarefas diárias).
   Código isolado em uma função própria para não misturar nomes com o app.js.
   Só os modelos são guardados (localStorage e o arquivo .json escolhido pela pessoa); dados digitados nos campos ficam na memória. */
(function(){
/* ===== estrutura da tela (montada ao iniciar; os ids levam o prefixo tx-) ===== */
const MARCACAO = `
<div class="tx-topo no-print">
  <h1>Exigências e Despachos</h1>
  <button id="tx-bNovo" type="button">+ Novo modelo</button>
  <button id="tx-bExp" type="button">Exportar backup</button>
  <button id="tx-bImp" type="button">Importar backup</button>
  <span id="tx-arqArea" style="display:contents"></span>
  <input id="tx-arqImp" type="file" accept=".json,application/json" hidden>
</div>
<div class="tx-app">
  <aside class="tx-lista no-print">
    <h2>Modelos</h2>
    <div class="tx-corpo">
      <div class="tx-filtros">
        <input id="tx-busca" type="text" placeholder="Buscar modelo..." aria-label="Buscar modelo">
        <select id="tx-fTipo" aria-label="Filtrar por tipo">
          <option value="">Todos os tipos</option>
          <option value="exigencia">Exigência</option>
          <option value="despacho">Despacho</option>
        </select>
        <select id="tx-fBenef" aria-label="Filtrar por benefício"></select>
      </div>
      <div class="meta" id="tx-contagem"></div>
      <ul id="tx-lista" class="tx-itens"></ul>
    </div>
  </aside>
  <div class="tx-direita">
    <div class="tx-interessado no-print" id="tx-interessado">
      <h2>Dados do interessado</h2>
      <div class="tx-corpo">
        <div class="tx-dados" id="tx-dados"></div>
        <div class="barra">
          <button type="button" id="tx-limparDados">Limpar dados do interessado</button>
          <span class="dica">Preenchem os campos {{nome}}, {{cpf}}, {{nb}} e {{protocolo}} de qualquer modelo. Não são gravados: somem ao recarregar a página.</span>
        </div>
      </div>
    </div>
    <div class="tx-principal" id="tx-principal"></div>
  </div>
</div>
<div id="tx-aviso" role="status"></div>`;

/* ===== dados iniciais ===== */
const MODELOS_INICIAIS = [];

/* ===== estado ===== */
const CHAVE = 'exigdesp.v1.modelos';
const CHAVE_ESP = 'exigdesp.v1.especies';
const ESPECIES_BASE = [
  {codigo:'GERAL', nome:'Geral (qualquer espécie)'},
  {codigo:'B21', nome:'B21 – Pensão por morte'},
  {codigo:'B25', nome:'B25 – Auxílio-reclusão'},
  {codigo:'B31', nome:'B31 – Auxílio por incapacidade temporária'},
  {codigo:'B41', nome:'B41 – Aposentadoria por idade'},
  {codigo:'B42', nome:'B42 – Aposentadoria por tempo de contribuição'},
  {codigo:'B80', nome:'B80 – Salário-maternidade'},
  {codigo:'B88', nome:'B88 – Amparo social'},
  {codigo:'B91', nome:'B91 – Auxílio por incapacidade temporária acidentário'}
];
const CAMPOS_FIXOS = ['nome','cpf','nb','protocolo'];   // preenchidos no bloco "Dados do interessado"; não podem ser alterados
const CAMPOS_PADRAO = ['empresa','data','prazo_dias','documentos'];   // lista inicial dos botões de campo do editor
const CHAVE_CAMPOS = 'exigdesp.v1.campos';   // {lista: [...], em: momento} (só os campos que não são fixos)
const DADOS_INTERESSADO = [['nome','Nome'], ['cpf','CPF'], ['nb','NB'], ['protocolo','Protocolo']];
const estado = {
  modelos: [], especies: [], campos: CAMPOS_PADRAO.slice(), selId: null, modo: 'usar', rascunho: null,
  valores: {},            // dados digitados: só na memória, nunca gravados
  busca: '', fTipo: '', fBenef: ''
};

/* ===== armazenamento ===== */
function ler(chave, padrao){
  try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; }
  catch(e){ return padrao; }
}
function gravar(chave, valor){
  try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
  catch(e){ avisar('Não foi possível salvar no navegador. Exporte um backup em JSON.'); return false; }
}
const CHAVE_REM = 'exigdesp.v1.removidos';   // modelos excluídos (id -> momento), usado na sincronização
function salvarModelos(){
  // registra os modelos que sumiram desde a última gravação, para a exclusão valer no outro computador
  const antes = ler(CHAVE, []);
  if (Array.isArray(antes)){
    const ids = new Set(estado.modelos.map(m => m.id));
    const sumiram = antes.filter(m => m && !ids.has(m.id));
    if (sumiram.length){ const rem = ler(CHAVE_REM, {}); sumiram.forEach(m => { rem[m.id] = Date.now(); }); gravar(CHAVE_REM, rem); }
  }
  const ok = gravar(CHAVE, estado.modelos);
  if (window.Sinc) window.Sinc.agendar();
  agendarGravacaoArquivo();
  return ok;
}
function carregarCampos(){
  const c = ler(CHAVE_CAMPOS, null);
  const lista = c && Array.isArray(c.lista) ? c.lista.filter(x => typeof x === 'string' && /^[a-z0-9_]+$/.test(x) && !CAMPOS_FIXOS.includes(x)) : CAMPOS_PADRAO;
  return lista.filter((x, i) => lista.indexOf(x) === i);
}
function salvarCampos(){
  const ok = gravar(CHAVE_CAMPOS, {lista: estado.campos, em: Date.now()});
  if (window.Sinc) window.Sinc.agendar();
  agendarGravacaoArquivo();
  return ok;
}
const todosCampos = () => CAMPOS_FIXOS.concat(estado.campos);
// "Prazo dias", "Data da decisão" etc. viram prazo_dias, data_da_decisao
function nomeDeCampo(s){
  return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
}
function salvarEspecies(){ const ok = gravar(CHAVE_ESP, estado.especies); if (window.Sinc) window.Sinc.agendar(); agendarGravacaoArquivo(); return ok; }

/* ===== utilidades ===== */
function h(tag, attrs, ...filhos){
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs || {})){
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const f of filhos.flat()) if (f != null) el.append(f);
  return el;
}
const raiz = document.getElementById('vista-textos');
const $ = id => document.getElementById('tx-' + id);
let tAviso;
function avisar(msg){
  const a = $('aviso'); a.textContent = msg; a.classList.add('on');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200);
}
function novoId(){
  return (crypto.randomUUID ? crypto.randomUUID() : 'm' + Date.now() + Math.random().toString(16).slice(2));
}
function agora(){ return new Date().toISOString(); }
function todasEspecies(){ return ESPECIES_BASE.concat(estado.especies); }
function nomeEspecie(cod){ const e = todasEspecies().find(x => x.codigo === cod); return e ? e.nome : cod; }
function baixar(nome, blob){
  const a = h('a', {href: URL.createObjectURL(blob), download: nome});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function nomeArquivo(m){
  return (m.titulo || 'texto').normalize('NFD').replace(/[̀-ͯ]/g,'')
    .replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,60) || 'texto';
}

/* ===== dados do interessado (só na memória) ===== */
function mascararCpf(v){
  const n = v.replace(/\D/g,'').slice(0,11); let r = n.slice(0,3);
  if (n.length > 3) r += '.' + n.slice(3,6);
  if (n.length > 6) r += '.' + n.slice(6,9);
  if (n.length > 9) r += '-' + n.slice(9);
  return r;
}
function mascararNb(v){   // 000.000.000-0
  const n = v.replace(/\D/g,'').slice(0,10); let r = n.slice(0,3);
  if (n.length > 3) r += '.' + n.slice(3,6);
  if (n.length > 6) r += '.' + n.slice(6,9);
  if (n.length > 9) r += '-' + n.slice(9);
  return r;
}
function montarDadosInteressado(){
  const area = $('dados'); area.replaceChildren();
  for (const [chave, nome] of DADOS_INTERESSADO){
    const entrada = h('input', {type:'text', id:'d_' + chave, autocomplete:'off'});
    if (chave === 'cpf') { entrada.placeholder = '000.000.000-00'; entrada.inputMode = 'numeric'; }
    if (chave === 'nb') { entrada.placeholder = '000.000.000-0'; entrada.inputMode = 'numeric'; }
    entrada.addEventListener('input', () => {
      if (chave === 'cpf') entrada.value = mascararCpf(entrada.value);
      if (chave === 'nb') entrada.value = mascararNb(entrada.value);
      estado.valores[chave] = entrada.value;
      atualizarPrevia();
    });
    area.append(h('div', {}, h('label', {for:'d_' + chave}, nome), entrada));
  }
}
function sincronizarDadosInteressado(){
  for (const [chave] of DADOS_INTERESSADO) $('dados').querySelector('#d_' + chave).value = estado.valores[chave] || '';
}
// usado pelo cadastro de tarefas: recebe nome, cpf, nb e protocolo e preenche o bloco (só na memória)
function definirDadosInteressado(dados){
  for (const [chave] of DADOS_INTERESSADO){
    if (dados[chave] === undefined) continue;
    let v = String(dados[chave] || '').trim();
    if (chave === 'cpf') v = mascararCpf(v);
    if (chave === 'nb') v = mascararNb(v);
    estado.valores[chave] = v;
  }
  sincronizarDadosInteressado();
  atualizarPrevia();
}
// fonteDados é definida pelo cadastro de tarefas (app.js) e devolve {protocolo, nome, cpf, nb}
const Textos = window.Textos = {definirDadosInteressado, limparDadosInteressado: () => limparCampos(), fonteDados: null, recarregar};
// Relê os modelos do navegador depois que a sincronização os atualizou (sincronizar.js)
function recarregar(){
  estado.especies = ler(CHAVE_ESP, []);
  estado.campos = carregarCampos();
  const l = ler(CHAVE, []);
  estado.modelos = Array.isArray(l) ? l.filter(m => !String(m.id).startsWith('ini-')) : [];
  if (estado.modo === 'editar') return;   // não mexe numa edição em andamento
  if (!estado.modelos.some(m => m.id === estado.selId)){ estado.selId = null; estado.rascunho = null; }
  renderTudo();
}

// atualiza a pré-visualização sem refazer a tela (não tira o cursor de onde está)
function atualizarPrevia(){
  const m = modeloAtual(), previa = document.getElementById('previa');
  if (m && previa && estado.modo === 'usar') previa.replaceChildren(...montarFinal(m, true).dom.childNodes);
}

/* ===== campos variáveis ===== */
const RE_CAMPO = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
function nosDeTexto(raiz){
  const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), nos = [];
  while (andador.nextNode()) nos.push(andador.currentNode);
  return nos;
}
// um campo só é reconhecido se estiver inteiro dentro de um mesmo trecho com a mesma formatação
function extrairCampos(raiz){
  const lista = [];
  for (const no of nosDeTexto(raiz))
    for (const m of no.data.matchAll(RE_CAMPO)) if (!lista.includes(m[1])) lista.push(m[1]);
  return lista;
}
function rotulo(nome){
  const r = nome.replace(/_/g,' ');
  return r.charAt(0).toUpperCase() + r.slice(1);
}
const ehData = nome => /^data(_|$)/.test(nome);
function formatarValor(nome, v){
  v = (v || '').trim();
  if (!v) return '';
  if (ehData(nome)){
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
  }
  if (nome === 'documentos')
    return v.split('\n').map(s => s.trim()).filter(Boolean).map((s,i) => `${i+1}. ${s}`).join('\n');
  return v;
}
// troca os {{campos}} pelos valores digitados; devolve quantos ficaram sem preencher
function preencher(raiz, marcar){
  let falta = 0;
  for (const no of nosDeTexto(raiz)){
    const achados = [...no.data.matchAll(RE_CAMPO)];
    if (!achados.length) continue;
    const frag = document.createDocumentFragment(); let pos = 0;
    for (const m of achados){
      if (m.index > pos) frag.append(no.data.slice(pos, m.index));
      const v = formatarValor(m[1], estado.valores[m[1]]);
      if (v) v.split('\n').forEach((linha, i) => { if (i) frag.append(document.createElement('br')); frag.append(linha); });
      else { falta++; frag.append(marcar ? h('span', {class:'falta'}, `{{${m[1]}}}`) : `{{${m[1]}}}`); }
      pos = m.index + m[0].length;
    }
    if (pos < no.data.length) frag.append(no.data.slice(pos));
    no.replaceWith(frag);
  }
  return falta;
}
function montarFinal(m, marcar){
  const dom = domDe(htmlDe(m));
  return {dom, falta: preencher(dom, marcar)};
}

/* ===== texto formatado (negrito, itálico, listas...) ===== */
const TAGS_OK = {B:'b', STRONG:'b', I:'i', EM:'i', U:'u', BLOCKQUOTE:'blockquote', UL:'ul', OL:'ol', LI:'li', BR:'br', DIV:'div', P:'div',
  H1:'div', H2:'div', H3:'div', H4:'div', H5:'div', H6:'div'};
const escHtml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function textoParaHtml(t){
  return t.replace(/\r/g,'').split('\n').map(l => `<div>${l === '' ? '<br>' : escHtml(l)}</div>`).join('');
}
function classeTamanho(no){
  if (no.tagName === 'FONT'){ const s = parseInt(no.getAttribute('size'), 10); return s <= 2 ? 's-p' : s >= 4 ? 's-g' : ''; }
  return no.classList.contains('s-p') ? 's-p' : no.classList.contains('s-g') ? 's-g' : '';
}
// deixa só as marcações permitidas; tudo o mais é descartado (protege contra HTML colado)
function limparNo(origem, destino){
  for (const f of origem.childNodes){
    if (f.nodeType === 3){ destino.append(f.textContent); continue; }
    if (f.nodeType !== 1 || f.tagName === 'SCRIPT' || f.tagName === 'STYLE') continue;
    let el = null;
    if (TAGS_OK[f.tagName]) el = document.createElement(TAGS_OK[f.tagName]);
    else if (f.tagName === 'FONT' || f.tagName === 'SPAN'){
      const c = classeTamanho(f);
      if (c){ el = document.createElement('span'); el.className = c; }
    }
    if (!el){ limparNo(f, destino); continue; }
    if (el.tagName !== 'BR') limparNo(f, el);
    destino.append(el);
  }
}
function limparHtml(html){
  const raiz = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body;
  const saida = document.createElement('div'); limparNo(raiz, saida);
  return saida.innerHTML;
}
function domDe(html){ const d = document.createElement('div'); d.innerHTML = html; return d; }
// modelos antigos (só texto) são convertidos na hora de usar
function htmlDe(m){ return m.html ? limparHtml(m.html) : textoParaHtml(m.texto || ''); }

// divide o conteúdo em parágrafos com trechos formatados; serve para o texto simples e para o DOCX
function paragrafosDe(raiz){
  const out = [], pilha = []; let cur = null, bq = 0, idLista = 0;
  const fechar = () => { if (cur){ out.push(cur); cur = null; } };
  const abrir = () => {
    if (cur) return cur;
    const l = pilha[pilha.length - 1];
    cur = {runs: [], recuo: bq, nivel: pilha.length, item: null};
    if (l && l.novoItem){ cur.item = {tipo: l.tipo, n: l.n, id: l.id}; l.novoItem = false; }
    return cur;
  };
  const andar = (no, f) => {
    for (const c of no.childNodes){
      if (c.nodeType === 3){
        c.data.split('\n').forEach((parte, i) => {
          if (i){ abrir(); fechar(); }
          if (parte !== '') abrir().runs.push({t: parte, ...f});
        });
        continue;
      }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName;
      if (tag === 'BR'){ abrir(); fechar(); }
      else if (tag === 'B') andar(c, {...f, b: true});
      else if (tag === 'I') andar(c, {...f, i: true});
      else if (tag === 'U') andar(c, {...f, u: true});
      else if (tag === 'SPAN') andar(c, {...f, sz: c.classList.contains('s-p') ? 'p' : c.classList.contains('s-g') ? 'g' : f.sz});
      else if (tag === 'UL' || tag === 'OL'){
        fechar(); pilha.push({tipo: tag === 'OL' ? 'ol' : 'ul', n: 0, id: ++idLista, novoItem: false});
        andar(c, f); fechar(); pilha.pop();
      } else if (tag === 'LI'){
        fechar(); const l = pilha[pilha.length - 1];
        if (l){ l.n++; l.novoItem = true; }
        andar(c, f); fechar();
        if (l && l.novoItem){ abrir(); fechar(); }   // item vazio
      } else if (tag === 'BLOCKQUOTE'){ fechar(); bq++; andar(c, f); fechar(); bq--; }
      else { fechar(); andar(c, f); fechar(); }
    }
  };
  andar(raiz, {}); fechar();
  return out;
}
function paragrafosParaTexto(ps){
  return ps.map(p => {
    const txt = p.runs.map(r => r.t).join('');
    if (p.item) return '    '.repeat(p.recuo + p.nivel - 1) + (p.item.tipo === 'ol' ? `${p.item.n}. ` : '• ') + txt;
    return '    '.repeat(p.recuo + p.nivel) + txt;
  }).join('\n').replace(/\n+$/, '');
}
const textoDoDom = dom => paragrafosParaTexto(paragrafosDe(dom));
// versão para colar em Word ou e-mail: os tamanhos viram estilo direto, pois as classes não viajam
function htmlParaCopia(dom){
  const c = dom.cloneNode(true);
  for (const [cls, pt] of [['s-p', '10pt'], ['s-g', '14pt']])
    c.querySelectorAll('span.' + cls).forEach(s => { s.removeAttribute('class'); s.style.fontSize = pt; });
  c.querySelectorAll('blockquote').forEach(b => { b.style.margin = '0 0 0 36pt'; });
  return `<div style="font-family:Arial,sans-serif;font-size:12pt;white-space:pre-wrap">${c.innerHTML}</div>`;
}

/* ===== lista de modelos ===== */
function modeloAtual(){ return estado.modelos.find(m => m.id === estado.selId) || null; }
function filtrados(){
  const q = estado.busca.trim().toLowerCase();
  return estado.modelos.filter(m => {
    if (estado.fTipo && m.tipo !== estado.fTipo) return false;
    if (estado.fBenef && !(m.beneficios.includes(estado.fBenef) || m.beneficios.includes('GERAL'))) return false;
    if (!q) return true;
    return [m.titulo, m.texto, m.baseLegal, (m.etiquetas || []).join(' ')].join(' ').toLowerCase().includes(q);
  }).sort((a,b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
function renderLista(){
  const ul = $('lista'); ul.replaceChildren();
  const itens = filtrados();
  $('contagem').textContent = `${itens.length} de ${estado.modelos.length} modelos`;
  for (const m of itens){
    ul.append(h('li', {}, h('button', {type:'button', class: m.id === estado.selId ? 'sel' : '', onclick: () => selecionar(m.id)},
      h('div', {class:'t'}, m.titulo || '(sem título)'),
      h('div', {class:'meta'},
        h('span', {class: 'tag' + (m.tipo === 'despacho' ? ' desp' : '')}, m.tipo === 'despacho' ? 'Despacho' : 'Exigência'),
        m.beneficios.map(c => c === 'GERAL' ? 'Geral' : c).join(', ')))));
  }
}
function renderFiltroBenef(){
  const s = $('fBenef'); const atual = estado.fBenef; s.replaceChildren(h('option', {value:''}, 'Todos os benefícios'));
  for (const e of todasEspecies()) s.append(h('option', {value:e.codigo}, e.nome));
  s.value = atual;
}
function selecionar(id){
  if (estado.modo === 'editar' && estado.rascunho && !confirm('Descartar as alterações não salvas?')) return;
  estado.selId = id; estado.modo = 'usar'; estado.rascunho = null;
  renderTudo();
}

/* ===== tela de uso ===== */
function renderUso(m){
  const campos = extrairCampos(domDe(htmlDe(m)));
  const previa = h('div', {class:'previa', id:'previa', 'aria-live':'polite'});
  const atualizar = () => previa.replaceChildren(...montarFinal(m, true).dom.childNodes);
  const form = h('div', {class:'campos no-print'});
  const doBloco = c => DADOS_INTERESSADO.some(d => d[0] === c);   // preenchidos no bloco "Dados do interessado"
  const camposForm = campos.filter(c => !doBloco(c));
  for (const c of camposForm){
    const id = 'c_' + c;
    const comum = c === 'documentos' || /^vinculos?$|competencias|empresa/.test(c);
    const entrada = c === 'documentos'
      ? h('textarea', {id, rows:4, placeholder:'Um documento por linha'})
      : ehData(c) ? h('input', {id, type:'date'}) : h('input', {id, type:'text'});
    entrada.value = estado.valores[c] || '';
    entrada.addEventListener('input', () => { estado.valores[c] = entrada.value; atualizar(); });
    form.append(h('div', {}, h('label', {for:id}, rotulo(c)), entrada));
  }
  atualizar();
  return h('div', {class:'tx-bloco'},
    h('h2', {class:'no-print'}, m.titulo),
    h('div', {class:'tx-corpo'},
    h('div', {class:'meta no-print'},
        h('span', {class:'tag' + (m.tipo === 'despacho' ? ' desp' : '')}, m.tipo === 'despacho' ? 'Despacho' : 'Exigência'),
        m.beneficios.map(nomeEspecie).join(' · '),
        m.baseLegal ? ` · Base legal: ${m.baseLegal}` : ''),
    camposForm.length ? form : h('p', {class:'dica no-print'},
      campos.length ? 'Os campos deste modelo são preenchidos no bloco "Dados do interessado".' : 'Este modelo não tem campos para preencher.'),
    h('div', {class:'barra no-print'},
      h('button', {type:'button', class:'pri', onclick: () => copiar(m)}, 'Copiar texto'),
      h('button', {type:'button', onclick: () => editar(m)}, 'Editar modelo'),
      h('button', {type:'button', onclick: () => limparCampos()}, 'Limpar campos'),
      h('button', {type:'button', class:'perigo', onclick: () => excluirModelo(m)}, 'Excluir modelo')),
    previa,
    h('p', {class:'dica no-print'}, 'Campos em amarelo ainda não foram preenchidos. Os dados digitados não são gravados: somem ao recarregar a página. Revise o texto antes de usar.')));
}
function limparCampos(){ estado.valores = {}; sincronizarDadosInteressado(); renderPrincipal(); }

async function copiar(m){
  const {dom, falta} = montarFinal(m, false);
  if (falta && !confirm(`Há ${falta} campo(s) sem preencher. Copiar mesmo assim?`)) return;
  const t = textoDoDom(dom);
  try {
    if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({
      'text/plain': new Blob([t], {type:'text/plain'}),
      'text/html': new Blob([htmlParaCopia(dom)], {type:'text/html'})})]);
    else await navigator.clipboard.writeText(t);
  } catch(e){
    const ta = h('textarea', {style:'position:fixed;opacity:0'}); ta.value = t;
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  avisar('Texto copiado.');
}
function imprimir(m){
  const falta = montarFinal(m, false).falta;
  if (falta && !confirm(`Há ${falta} campo(s) sem preencher. Imprimir mesmo assim?`)) return;
  window.print();
}

/* ===== DOCX (sem bibliotecas) ===== */
const TABELA_CRC = (() => { const t = []; for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = -1; for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function criarZip(arquivos){   // arquivos: [{nome, dados:Uint8Array}] sem compressão
  const enc = new TextEncoder(), partes = [], central = []; let desloc = 0;
  for (const a of arquivos){
    const nome = enc.encode(a.nome), crc = crc32(a.dados), tam = a.dados.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(12, 33, true); lh.setUint32(14, crc, true); lh.setUint32(18, tam, true);
    lh.setUint32(22, tam, true); lh.setUint16(26, nome.length, true);
    partes.push(new Uint8Array(lh.buffer), nome, a.dados);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(14, 33, true); ch.setUint32(16, crc, true); ch.setUint32(20, tam, true);
    ch.setUint32(24, tam, true); ch.setUint16(28, nome.length, true); ch.setUint32(42, desloc, true);
    central.push(new Uint8Array(ch.buffer), nome);
    desloc += 30 + nome.length + tam;
  }
  const tamCentral = central.reduce((s, p) => s + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, desloc, true);
  return new Blob([...partes, ...central, new Uint8Array(fim.buffer)],
    {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
const escXml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function exportarDocx(m){
  const {dom, falta} = montarFinal(m, false);
  if (falta && !confirm(`Há ${falta} campo(s) sem preencher. Baixar mesmo assim?`)) return;
  const enc = new TextEncoder();
  const TAMANHO = {p: 20, g: 28};   // meios-pontos: 10 pt e 14 pt (normal: 12 pt)
  const trecho = r => '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>'
    + (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + `<w:sz w:val="${TAMANHO[r.sz] || 24}"/>` + (r.u ? '<w:u w:val="single"/>' : '')
    + `</w:rPr><w:t xml:space="preserve">${escXml(r.t)}</w:t></w:r>`;
  const listasNumeradas = [];
  const pars = paragrafosDe(dom).map(p => {
    let ppr = '';
    if (p.item){
      if (p.item.tipo === 'ol' && !listasNumeradas.includes(p.item.id)) listasNumeradas.push(p.item.id);
      ppr += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${p.item.tipo === 'ol' ? 100 + p.item.id : 1}"/></w:numPr>`;
    }
    const esquerda = 720 * (p.recuo + p.nivel);
    if (esquerda) ppr += `<w:ind w:left="${esquerda}"${p.item ? ' w:hanging="360"' : ''}/>`;
    return `<w:p><w:pPr>${ppr}<w:jc w:val="both"/></w:pPr>${p.runs.map(trecho).join('')}</w:p>`;
  }).join('');
  const nivelNumeracao = (formato, marca) => `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${formato}"/><w:lvlText w:val="${marca}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr></w:lvl>`;
  const numeracao = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + `<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${nivelNumeracao('bullet', '•')}</w:abstractNum>`
    + `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${nivelNumeracao('decimal', '%1.')}</w:abstractNum>`
    + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    + listasNumeradas.map(id => `<w:num w:numId="${100 + id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')
    + '</w:numbering>';
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + pars + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1134" w:bottom="1417" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const tipos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>';
  const relsDoc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>';
  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  baixar(nomeArquivo(m) + '.docx', criarZip([
    {nome:'[Content_Types].xml', dados: enc.encode(tipos)},
    {nome:'_rels/.rels', dados: enc.encode(rels)},
    {nome:'word/document.xml', dados: enc.encode(doc)},
    {nome:'word/numbering.xml', dados: enc.encode(numeracao)},
    {nome:'word/_rels/document.xml.rels', dados: enc.encode(relsDoc)}]));
}

/* ===== tela de edição ===== */
function novoModelo(){
  if (estado.modo === 'editar' && estado.rascunho && !confirm('Descartar as alterações não salvas?')) return;
  estado.rascunho = {id:null, titulo:'', tipo:'exigencia', beneficios:['GERAL'], etiquetas:[], baseLegal:'', texto:'', html:''};
  estado.selId = null; estado.modo = 'editar'; renderTudo();
}
function editar(m){ estado.rascunho = JSON.parse(JSON.stringify(m)); estado.modo = 'editar'; renderPrincipal(); }
function renderEdicao(){
  const r = estado.rascunho;
  const titulo = h('input', {type:'text', id:'eTitulo'}); titulo.value = r.titulo;
  const tipo = h('select', {id:'eTipo'}, h('option', {value:'exigencia'}, 'Exigência'), h('option', {value:'despacho'}, 'Despacho')); tipo.value = r.tipo;
  const base = h('input', {type:'text', id:'eBase', placeholder:'Ex.: Lei 8.213/91, art. 26'}); base.value = r.baseLegal || '';
  const etiq = h('input', {type:'text', id:'eEtiq', placeholder:'Separe por vírgula'}); etiq.value = (r.etiquetas || []).join(', ');
  const editor = h('div', {id:'eTexto', class:'previa editor', contenteditable:'true', role:'textbox',
    'aria-multiline':'true', 'aria-label':'Texto do modelo'});
  editor.innerHTML = htmlDe(r);   // já passou por limparHtml
  const sync = () => {
    r.titulo = titulo.value; r.tipo = tipo.value; r.baseLegal = base.value;
    r.html = limparHtml(editor.innerHTML);
    const dom = domDe(r.html); r.texto = textoDoDom(dom);
    r.etiquetas = etiq.value.split(',').map(s => s.trim()).filter(Boolean);
    campos.textContent = 'Campos detectados: ' + (extrairCampos(dom).join(', ') || 'nenhum');
  };
  const campos = h('div', {class:'dica'});
  for (const el of [titulo, tipo, base, etiq, editor]) el.addEventListener('input', sync);
  // cola só o texto: a formatação é refeita pelos botões
  editor.addEventListener('paste', e => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r/g, ''));
  });

  /* barra de formatação */
  const ancestral = (teste) => {
    const no = getSelection().anchorNode;
    for (let n = no && no.nodeType === 3 ? no.parentNode : no; n && n !== editor; n = n.parentNode) if (teste(n)) return n;
    return null;
  };
  const nivelTamanho = () => {
    const el = ancestral(n => n.tagName === 'FONT' || n.classList && (n.classList.contains('s-p') || n.classList.contains('s-g')));
    return el ? (classeTamanho(el) === 's-p' ? 2 : classeTamanho(el) === 's-g' ? 4 : 3) : 3;
  };
  const botoes = {};
  const atualizarBotoes = () => {
    if (document.activeElement !== editor) return;
    for (const [chave, estadoCmd] of [['b','bold'], ['i','italic'], ['u','underline'], ['ul','insertUnorderedList'], ['ol','insertOrderedList']])
      botoes[chave].classList.toggle('on', document.queryCommandState(estadoCmd));
    botoes.cit.classList.toggle('on', !!ancestral(n => n.tagName === 'BLOCKQUOTE'));
  };
  const comando = (nome, valor) => {
    editor.focus(); document.execCommand('styleWithCSS', false, false);
    document.execCommand(nome, false, valor); sync(); atualizarBotoes();
  };
  const botao = (chave, rotuloBtn, ajuda, acao, classe) => {
    const b = h('button', {type:'button', class:'fmt ' + (classe || ''), title: ajuda, 'aria-label': ajuda}, rotuloBtn);
    b.addEventListener('mousedown', e => e.preventDefault());   // mantém o trecho selecionado
    b.addEventListener('click', acao); botoes[chave] = b; return b;
  };
  const mudarTamanho = passo => { editor.focus(); comando('fontSize', String(Math.min(4, Math.max(2, nivelTamanho() + passo)))); };
  const barraFmt = h('div', {class:'barra-fmt', role:'toolbar', 'aria-label':'Formatação do texto'},
    botao('b', 'B', 'Negrito (Ctrl+B)', () => comando('bold'), 'fmt-b'),
    botao('i', 'I', 'Itálico (Ctrl+I)', () => comando('italic'), 'fmt-i'),
    botao('u', 'U', 'Sublinhado (Ctrl+U)', () => comando('underline'), 'fmt-u'),
    botao('mais', 'A', 'Aumentar a letra', () => mudarTamanho(1)),
    botao('menos', 'a', 'Diminuir a letra', () => mudarTamanho(-1)),
    botao('cit', '“', 'Citação (recuo do parágrafo)', () => comando('formatBlock', ancestral(n => n.tagName === 'BLOCKQUOTE') ? '<div>' : '<blockquote>')),
    botao('ul', '• —', 'Lista com marcadores', () => comando('insertUnorderedList')),
    botao('ol', '1.', 'Lista numerada', () => comando('insertOrderedList')));
  for (const ev of ['keyup', 'mouseup', 'focus']) editor.addEventListener(ev, atualizarBotoes);
  const benefs = h('div', {class:'benefs'});
  const desenharBenefs = () => {
    benefs.replaceChildren(...todasEspecies().map(e => {
      const cb = h('input', {type:'checkbox'}); cb.checked = r.beneficios.includes(e.codigo);
      cb.addEventListener('change', () => {
        r.beneficios = r.beneficios.filter(c => c !== e.codigo);
        if (cb.checked) r.beneficios.push(e.codigo);
      });
      return h('label', {}, cb, e.nome);
    }));
  };
  desenharBenefs();
  const chips = h('div', {class:'chips'});
  const desenharChips = () => {
    chips.replaceChildren(...todosCampos().map(c => {
      const b = h('button', {type:'button', onclick: () => {
        editor.focus(); document.execCommand('insertText', false, `{{${c}}}`); sync();
      }}, `{{${c}}}`);
      b.addEventListener('mousedown', e => e.preventDefault());
      return b;
    }));
    const g = h('button', {type:'button', class:'gerenciar', title:'Adicionar, renomear ou excluir campos', onclick: () => abrirCampos(desenharChips, trocarNoEditor)}, 'Gerenciar campos');
    g.addEventListener('mousedown', e => e.preventDefault());
    chips.append(g);
  };
  // troca {{antigo}} por {{novo}} no texto que está aberto no editor
  const trocarNoEditor = (antigo, novo) => {
    const re = new RegExp('\\{\\{\\s*' + antigo + '\\s*\\}\\}', 'g');
    if (re.test(editor.innerHTML)){ editor.innerHTML = editor.innerHTML.replace(re, `{{${novo}}}`); sync(); }
  };
  desenharChips();
  sync();
  return h('div', {class:'tx-bloco'},
    h('h2', {}, r.id ? 'Editar modelo' : 'Novo modelo'),
    h('div', {class:'tx-corpo'},
    h('div', {class:'campos'},
      h('div', {}, h('label', {for:'eTitulo'}, 'Título'), titulo),
      h('div', {}, h('label', {for:'eTipo'}, 'Tipo'), tipo),
      h('div', {}, h('label', {for:'eBase'}, 'Base legal (opcional)'), base),
      h('div', {}, h('label', {for:'eEtiq'}, 'Etiquetas (opcional)'), etiq)),
    h('label', {}, 'Espécies de benefício'), benefs,
    h('button', {type:'button', onclick: () => {
      const cod = (prompt('Código da espécie (ex.: B87):') || '').trim().toUpperCase();
      if (!cod) return;
      if (todasEspecies().some(e => e.codigo === cod)) return avisar('Essa espécie já existe.');
      const nome = (prompt('Nome da espécie (ex.: Amparo social à pessoa com deficiência):') || '').trim();
      estado.especies.push({codigo: cod, nome: nome ? `${cod} – ${nome}` : cod});
      salvarEspecies(); desenharBenefs(); renderFiltroBenef();
    }}, '+ Adicionar espécie'),
    h('div', {}, h('label', {}, 'Texto do modelo'),
      h('div', {class:'dica'}, 'Use {{nome_do_campo}} onde o texto muda a cada processo. Clique para inserir um campo comum. Não formate só uma parte do campo: ele precisa ficar inteiro com a mesma formatação.'),
      chips, barraFmt, editor, campos),
    h('div', {class:'barra'},
      h('button', {type:'button', class:'pri', onclick: salvarRascunho}, 'Salvar (Ctrl+S)'),
      h('button', {type:'button', onclick: cancelarEdicao}, 'Cancelar'),
      r.id ? h('button', {type:'button', onclick: duplicar}, 'Duplicar') : null,
      r.id ? h('button', {type:'button', class:'perigo', onclick: () => excluirModelo(r)}, 'Excluir') : null)));
}
/* ===== gerenciar campos ({{campo}}) usados nos modelos ===== */
function modelosComCampo(nome){
  const re = new RegExp('\\{\\{\\s*' + nome + '\\s*\\}\\}');
  return estado.modelos.filter(m => re.test(m.html || '') || re.test(m.texto || ''));
}
function abrirCampos(redesenhar, trocarNoEditor){
  const dlg = h('dialog', {class:'tx-dlg'});
  const corpo = h('div', {class:'tx-corpo'});
  const lista = h('ul', {class:'tx-campos'});
  const entrada = h('input', {type:'text', placeholder:'Nome do novo campo (ex.: data da decisão)', maxlength:'40'});
  const desenhar = () => {
    lista.replaceChildren(...todosCampos().map(c => {
      const fixo = CAMPOS_FIXOS.includes(c);
      const linha = h('li', {}, h('code', {}, `{{${c}}}`));
      if (fixo) linha.append(h('span', {class:'dica'}, 'fixo (preenchido em "Dados do interessado")'));
      else {
        const uso = modelosComCampo(c).length;
        linha.append(h('span', {class:'dica'}, uso ? `usado em ${uso} modelo(s)` : 'não usado em modelos'),
          h('button', {type:'button', onclick: () => renomear(c)}, 'Renomear'),
          h('button', {type:'button', class:'perigo', onclick: () => excluir(c)}, 'Excluir'));
      }
      return linha;
    }));
    redesenhar();
  };
  const validar = (bruto, atual) => {
    const n = nomeDeCampo(bruto);
    if (!n) { avisar('Informe um nome para o campo.'); return null; }
    if (n !== atual && todosCampos().includes(n)) { avisar(`O campo {{${n}}} já existe.`); return null; }
    return n;
  };
  const adicionar = () => {
    const n = validar(entrada.value, null); if (!n) return;
    estado.campos.push(n); salvarCampos(); entrada.value = ''; desenhar(); avisar(`Campo {{${n}}} adicionado.`);
  };
  const renomear = c => {
    const n = validar(prompt(`Novo nome para {{${c}}}:`, c) || '', c);
    if (!n || n === c) return;
    const usam = modelosComCampo(c);
    let trocar = false;
    if (usam.length) trocar = confirm(`Trocar também {{${c}}} por {{${n}}} no texto de ${usam.length} modelo(s) que usam esse campo?\n\nOK = trocar nos modelos. Cancelar = só renomear o botão (os modelos continuam com {{${c}}}).`);
    estado.campos = estado.campos.map(x => x === c ? n : x); salvarCampos();
    if (trocar){
      const re = new RegExp('\\{\\{\\s*' + c + '\\s*\\}\\}', 'g');
      usam.forEach(m => {
        if (m.html) m.html = m.html.replace(re, `{{${n}}}`);
        if (m.texto) m.texto = m.texto.replace(re, `{{${n}}}`);
        m.atualizadoEm = agora();
      });
      salvarModelos();
      if (estado.valores[c] !== undefined){ estado.valores[n] = estado.valores[c]; delete estado.valores[c]; }
      trocarNoEditor(c, n);
    }
    desenhar(); avisar(`Campo renomeado para {{${n}}}.`);
  };
  const excluir = c => {
    const usam = modelosComCampo(c).length;
    const aviso = usam ? `\n\n${usam} modelo(s) usam {{${c}}}: eles continuam funcionando; só some o botão do editor.` : '';
    if (!confirm(`Excluir o campo {{${c}}} da lista?${aviso}`)) return;
    estado.campos = estado.campos.filter(x => x !== c); salvarCampos(); desenhar(); avisar(`Campo {{${c}}} excluído.`);
  };
  entrada.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); adicionar(); } });
  corpo.append(
    h('p', {class:'dica'}, 'Estes são os botões de campo do editor de modelos. Use letras, números e "_" (acentos e espaços são ajustados). Nomes que começam com "data" viram campo de data; "documentos" vira lista numerada.'),
    lista,
    h('div', {class:'barra'}, entrada, h('button', {type:'button', class:'pri', onclick: adicionar}, 'Adicionar campo')),
    h('div', {class:'barra'}, h('button', {type:'button', onclick: () => dlg.close()}, 'Fechar')));
  dlg.append(h('h2', {}, 'Campos dos textos'), corpo);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  desenhar();
  dlg.showModal();
  entrada.focus();
}

function salvarRascunho(){
  const r = estado.rascunho; if (!r) return;
  if (!r.titulo.trim()) return avisar('Informe o título do modelo.');
  if (!r.texto.trim()) return avisar('O texto do modelo está vazio.');
  if (!r.beneficios.length) r.beneficios = ['GERAL'];
  r.atualizadoEm = agora();
  if (!r.id){ r.id = novoId(); r.criadoEm = r.atualizadoEm; estado.modelos.push(r); }
  else estado.modelos = estado.modelos.map(m => m.id === r.id ? r : m);
  const ok = salvarModelos();
  estado.selId = r.id; estado.modo = 'usar'; estado.rascunho = null; renderTudo();
  if (ok){ avisar(arq.ok ? 'Modelo salvo (também no arquivo ' + arq.handle.name + ').' : 'Modelo salvo neste navegador.'); renderArquivo(); perguntarOndeGuardar(); }
}
function cancelarEdicao(){
  if (estado.rascunho && !confirm('Descartar as alterações?')) return;
  estado.modo = 'usar'; estado.rascunho = null; renderTudo();
}
function duplicar(){
  const r = estado.rascunho;
  const c = JSON.parse(JSON.stringify(r)); c.id = novoId(); c.titulo = r.titulo + ' (cópia)';
  c.criadoEm = c.atualizadoEm = agora(); estado.modelos.push(c); salvarModelos();
  estado.selId = c.id; editar(c); renderTudo(); avisar('Modelo duplicado.');
}
function excluirModelo(r){
  if (!confirm(`Excluir o modelo "${r.titulo}"? Esta ação não pode ser desfeita.`)) return;
  estado.modelos = estado.modelos.filter(m => m.id !== r.id); salvarModelos();
  estado.selId = null; estado.modo = 'usar'; estado.rascunho = null; renderTudo(); avisar('Modelo excluído.');
}

/* ===== backup ===== */
function exportarBackup(){
  const dados = {versao:1, exportadoEm: agora(), especies: estado.especies, campos: estado.campos, modelos: estado.modelos};
  baixar('backup-modelos-' + agora().slice(0,10) + '.json', new Blob([JSON.stringify(dados, null, 2)], {type:'application/json'}));
  avisar('Backup exportado (só modelos, sem dados pessoais).');
}
function importarBackup(arquivo){
  const leitor = new FileReader();
  leitor.onload = () => {
    try {
      const d = JSON.parse(leitor.result);
      const lista = Array.isArray(d) ? d : d.modelos;
      if (!Array.isArray(lista) || lista.some(m => typeof m.titulo !== 'string' || typeof m.texto !== 'string')) throw new Error('formato');
      if (!confirm(`Importar ${lista.length} modelo(s)? Modelos com o mesmo identificador serão substituídos; os demais permanecem.`)) return;
      for (const m of lista){
        const n = normalizarModelo(m);
        const i = estado.modelos.findIndex(x => x.id === n.id);
        if (i >= 0) estado.modelos[i] = n; else estado.modelos.push(n);
      }
      if (!Array.isArray(d) && Array.isArray(d.especies))
        for (const e of d.especies) if (e.codigo && !todasEspecies().some(x => x.codigo === e.codigo)) estado.especies.push({codigo: e.codigo, nome: e.nome || e.codigo});
      if (!Array.isArray(d) && Array.isArray(d.campos))
        for (const c of d.campos){ const n = nomeDeCampo(c); if (n && !todosCampos().includes(n)) estado.campos.push(n); }
      salvarModelos(); salvarEspecies(); salvarCampos(); renderTudo(); avisar('Backup importado.');
    } catch(e){ avisar('Arquivo inválido: não é um backup deste aplicativo.'); }
  };
  leitor.readAsText(arquivo);
}

function normalizarModelo(m){
  return {id: m.id || novoId(), titulo: m.titulo, tipo: m.tipo === 'despacho' ? 'despacho' : 'exigencia',
    beneficios: Array.isArray(m.beneficios) && m.beneficios.length ? m.beneficios : ['GERAL'],
    etiquetas: Array.isArray(m.etiquetas) ? m.etiquetas : [], baseLegal: m.baseLegal || '', texto: m.texto,
    html: typeof m.html === 'string' ? limparHtml(m.html) : textoParaHtml(m.texto),
    criadoEm: m.criadoEm || agora(), atualizadoEm: m.atualizadoEm || agora()};
}

/* ===== arquivo .json dos modelos (para não perder o que foi criado) =====
   Os modelos ficam no navegador (localStorage) e também num arquivo .json escolhido pela pessoa.
   No primeiro modelo salvo sem arquivo, aparece a pergunta de onde guardar. O vínculo com o arquivo
   fica no IndexedDB; ao reabrir, se o navegador pedir permissão de novo, aparece "Reconectar".
   Navegadores sem a API de arquivos (Firefox, Safari): o aviso sugere Exportar backup.
   Convive com o Sincronizar do Controle de tarefas: os dois mesclam pelo modelo alterado por último. */
const arq = {handle: null, ok: false, ultimaMod: 0, timer: null, perguntou: false};
const suportaArquivo = 'showOpenFilePicker' in window && 'showSaveFilePicker' in window && 'indexedDB' in window;
const TIPOS_ARQ = [{description: 'Arquivo de modelos (JSON)', accept: {'application/json': ['.json']}}];
const CHAVE_ADIADO = 'exigdesp.v1.arquivoAdiado';   // "Agora não": volta a perguntar na próxima vez que abrir a página
const tsModelo = m => Date.parse(m && m.atualizadoEm) || 0;

function abrirBanco(){
  return new Promise((res, rej) => {
    const q = indexedDB.open('exigdesp', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
}
async function bancoPedido(modo, fn){
  const db = await abrirBanco();
  return new Promise((res, rej) => {
    const q = fn(db.transaction('kv', modo).objectStore('kv'));
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
}
const guardarVinculo = h_ => bancoPedido('readwrite', s => s.put(h_, 'arquivo'));
const lerVinculo = () => bancoPedido('readonly', s => s.get('arquivo'));
const apagarVinculo = () => bancoPedido('readwrite', s => s.delete('arquivo'));

// o que está no navegador, no mesmo formato do arquivo
function dadosLocais(){
  return {modelos: estado.modelos, removidos: ler(CHAVE_REM, {}), especies: estado.especies,
    campos: ler(CHAVE_CAMPOS, null)};
}
// lê o arquivo; devolve null se estiver vazio. Recusa o arquivo do Sincronizar do Controle (tem as tarefas).
async function lerArquivo(){
  const f = await arq.handle.getFile(); arq.ultimaMod = f.lastModified;
  const txt = await f.text();
  if (!txt.trim()) return null;
  const d = JSON.parse(txt);
  if (d && !Array.isArray(d) && (d.filas || d.tarefas)) throw new Error('controle');
  const lista = Array.isArray(d) ? d : d.modelos;
  if (!Array.isArray(lista) || lista.some(m => typeof m.titulo !== 'string' || typeof m.texto !== 'string')) throw new Error('formato');
  const campos = Array.isArray(d.campos) ? {lista: d.campos, em: 0} : (d.campos && Array.isArray(d.campos.lista) ? d.campos : null);
  return {modelos: lista.map(normalizarModelo), removidos: d.removidos && typeof d.removidos === 'object' ? d.removidos : {},
    especies: Array.isArray(d.especies) ? d.especies.filter(e => e && e.codigo) : [], campos};
}
// junta navegador e arquivo: vale o modelo alterado por último; excluído depois da última alteração não volta
function mesclar(a, b){
  const removidos = {...a.removidos};
  for (const [k, v] of Object.entries(b.removidos || {})) removidos[k] = Math.max(removidos[k] || 0, v);
  const mapa = new Map();
  for (const m of a.modelos.concat(b.modelos)){ const x = mapa.get(m.id); if (!x || tsModelo(m) > tsModelo(x)) mapa.set(m.id, m); }
  const modelos = [...mapa.values()].filter(m => !(removidos[m.id] && removidos[m.id] >= tsModelo(m)));
  const esp = new Map();
  for (const e of a.especies.concat(b.especies)) if (!esp.has(e.codigo)) esp.set(e.codigo, {codigo: e.codigo, nome: e.nome || e.codigo});
  const ca = a.campos, cb = b.campos;
  const campos = ca && cb ? ((cb.em || 0) > (ca.em || 0) ? cb : ca) : (ca || cb || null);
  return {modelos, removidos, especies: [...esp.values()], campos};
}
function agendarGravacaoArquivo(){
  if (!arq.handle || !arq.ok) return;
  clearTimeout(arq.timer); arq.timer = setTimeout(gravarArquivo, 300);
}
async function gravarArquivo(){
  if (!arq.handle || !arq.ok) return false;
  try {
    const w = await arq.handle.createWritable();
    await w.write(JSON.stringify({aplicativo: 'Textos de exigências e despachos', versao: 1, salvoEm: agora(), ...dadosLocais()}, null, 2));
    await w.close();
    arq.ultimaMod = (await arq.handle.getFile()).lastModified;
    return true;
  } catch(e){
    arq.ok = false; renderArquivo();
    avisar('Não foi possível gravar no arquivo. Os modelos ficaram salvos só neste navegador: clique em Reconectar.');
    return false;
  }
}
// grava o resultado da mescla no navegador (sem disparar outra gravação) e redesenha
function aplicarDados(d){
  estado.modelos = d.modelos; estado.especies = d.especies;
  gravar(CHAVE, estado.modelos); gravar(CHAVE_REM, d.removidos); gravar(CHAVE_ESP, estado.especies);
  if (d.campos){ gravar(CHAVE_CAMPOS, d.campos); estado.campos = carregarCampos(); }
  if (estado.modo !== 'editar' && !estado.modelos.some(m => m.id === estado.selId)){ estado.selId = null; estado.rascunho = null; }
  renderTudo();
}
// lê o arquivo, junta com o navegador e deixa os dois iguais
async function conciliar(){
  const d = await lerArquivo();
  const local = dadosLocais();
  const res = d ? mesclar(local, d) : local;
  const antes = JSON.stringify([local.modelos, local.especies, local.campos]);
  if (JSON.stringify([res.modelos, res.especies, res.campos]) !== antes || JSON.stringify(res.removidos) !== JSON.stringify(local.removidos)) aplicarDados(res);
  await gravarArquivo();
  return {doArquivo: d ? d.modelos.length : 0, total: res.modelos.length};
}
function erroArquivo(e){
  if (e && e.message === 'controle') return 'Esse é o arquivo do Sincronizar do Controle de tarefas. Escolha ou crie outro arquivo só para os modelos.';
  if (e && (e.message === 'formato' || e instanceof SyntaxError)) return 'Esse arquivo não é um arquivo de modelos válido.';
  return 'Não foi possível ler o arquivo. Ele pode ter sido movido ou apagado.';
}
async function vincular(handle){
  try {
    if (await handle.requestPermission({mode:'readwrite'}) !== 'granted'){ avisar('Sem permissão para usar o arquivo.'); return false; }
  } catch(e){ avisar('Sem permissão para usar o arquivo.'); return false; }
  const anterior = arq.handle;
  arq.handle = handle; arq.ok = true;
  try {
    const r = await conciliar();
    try { await guardarVinculo(handle); } catch(e){}
    renderArquivo();
    avisar(`Modelos guardados em ${handle.name}` + (r.doArquivo ? ` (${r.total} no total).` : '.'));
    return true;
  } catch(e){
    arq.handle = anterior; arq.ok = false; renderArquivo(); avisar(erroArquivo(e)); return false;
  }
}
async function escolherArquivo(){
  let hd;
  try { [hd] = await window.showOpenFilePicker({types: TIPOS_ARQ}); } catch(e){ return false; }   // cancelado
  return vincular(hd);
}
async function criarArquivo(){
  let hd;
  try { hd = await window.showSaveFilePicker({suggestedName: 'meus-modelos-exigencias.json', types: TIPOS_ARQ}); } catch(e){ return false; }
  return vincular(hd);
}
async function desvincular(){
  if (!confirm('Parar de guardar no arquivo? Os modelos continuam neste navegador e o arquivo não é apagado, mas as próximas alterações não vão mais para ele.')) return;
  arq.handle = null; arq.ok = false;
  try { await apagarVinculo(); } catch(e){}
  renderArquivo(); avisar('Os modelos não estão mais sendo guardados em arquivo.');
}
async function reconectar(){
  if (!arq.handle) return false;
  try {
    if (await arq.handle.requestPermission({mode:'readwrite'}) !== 'granted'){ avisar('Sem permissão para usar o arquivo.'); return false; }
    arq.ok = true; await conciliar(); renderArquivo(); avisar('Reconectado a ' + arq.handle.name + '.');
    return true;
  } catch(e){ arq.ok = false; renderArquivo(); avisar(erroArquivo(e)); return false; }
}
// ao abrir a página: se o navegador ainda dá permissão, junta com o arquivo; senão mostra "Reconectar"
async function restaurarVinculo(){
  if (!suportaArquivo) { renderArquivo(); return; }
  try {
    arq.handle = (await lerVinculo()) || null;
    if (arq.handle && await arq.handle.queryPermission({mode:'readwrite'}) === 'granted'){ arq.ok = true; await conciliar(); }
  } catch(e){ arq.ok = false; }
  renderArquivo();
}
// o arquivo pode mudar por fora (outro computador, OneDrive): ao voltar para a janela, relê se mudou
async function verificarMudancaArquivo(){
  if (!arq.ok || estado.modo === 'editar') return;
  try {
    const f = await arq.handle.getFile();
    if (f.lastModified <= arq.ultimaMod) return;
    await conciliar();
  } catch(e){ /* tenta de novo na próxima vez */ }
}

// aviso depois de salvar um modelo enquanto nada está guardado em arquivo
function perguntarOndeGuardar(){
  if (arq.ok || arq.perguntou) return;
  try { if (sessionStorage.getItem(CHAVE_ADIADO)) return; } catch(e){}
  arq.perguntou = true;
  const dlg = h('dialog', {class:'tx-dlg tx-dlg-arq'});
  const fechar = () => dlg.close();
  const adiar = () => { try { sessionStorage.setItem(CHAVE_ADIADO, '1'); } catch(e){} fechar(); };
  const acao = fn => async () => { if (await fn()) fechar(); };
  let titulo, texto, botoes;
  if (!suportaArquivo){
    titulo = 'Não perca seus modelos';
    texto = [h('p', {}, 'Por enquanto seus modelos estão guardados só neste navegador. Se o histórico for limpo ou se você trocar de computador, eles se perdem.'),
      h('p', {}, 'Este navegador não deixa o site gravar direto num arquivo. Use Exportar backup para baixar o arquivo .json dos modelos e guarde numa pasta sua; faça isso de novo sempre que criar ou mudar modelos. No Chrome ou no Edge, os modelos são gravados no arquivo sozinhos.')];
    botoes = [h('button', {type:'button', class:'pri', onclick: () => { exportarBackup(); fechar(); }}, 'Exportar backup agora'),
      h('button', {type:'button', onclick: adiar}, 'Agora não')];
  } else if (arq.handle){
    titulo = 'Reconectar ao arquivo dos modelos';
    texto = [h('p', {}, `Seus modelos são guardados no arquivo ${arq.handle.name}, mas o navegador pediu permissão de novo para usar esse arquivo.`),
      h('p', {}, 'Clique em Reconectar e permita o acesso. Enquanto isso, o modelo ficou salvo neste navegador.')];
    botoes = [h('button', {type:'button', class:'pri', onclick: acao(reconectar)}, `Reconectar a ${arq.handle.name}`),
      h('button', {type:'button', onclick: adiar}, 'Agora não')];
  } else {
    titulo = 'Onde você quer guardar seus modelos?';
    texto = [h('p', {}, 'Para não perder o que você criar, escolha um arquivo .json numa pasta sua (de preferência uma pasta com cópia, como o OneDrive). Daqui em diante, cada modelo salvo vai também para esse arquivo.'),
      h('p', {}, 'Se você já tem um arquivo de modelos (de outro computador ou de um backup), escolha ele: os modelos dos dois lados são juntados.'),
      h('p', {class:'dica'}, 'O arquivo guarda só os modelos, nunca o que você digita em Nome, CPF, NB e Protocolo. Não use o arquivo do Sincronizar do Controle de tarefas.')];
    botoes = [h('button', {type:'button', class:'pri', onclick: acao(criarArquivo)}, 'Criar arquivo novo'),
      h('button', {type:'button', onclick: acao(escolherArquivo)}, 'Usar um arquivo que já tenho'),
      h('button', {type:'button', onclick: adiar}, 'Agora não')];
  }
  dlg.append(h('h2', {}, titulo), h('div', {class:'tx-corpo'}, ...texto, h('div', {class:'barra'}, ...botoes)));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function renderArquivo(){
  const area = $('arqArea'); area.replaceChildren();
  if (!suportaArquivo) return;
  if (!arq.handle){
    area.append(h('button', {type:'button', class: estado.modelos.length ? 'alerta' : '', onclick: criarArquivo,
        title:'Cria um arquivo .json para guardar os modelos (escolha uma pasta sua, de preferência com cópia, como o OneDrive)'}, 'Guardar em arquivo'),
      h('button', {type:'button', onclick: escolherArquivo, title:'Usa um arquivo de modelos que você já tem'}, 'Abrir arquivo de modelos'));
  } else if (!arq.ok){
    area.append(h('button', {type:'button', class:'alerta', onclick: reconectar, title:'O navegador pede permissão de novo ao reabrir a página'}, `Reconectar a ${arq.handle.name}`),
      h('button', {type:'button', onclick: desvincular}, 'Parar de usar o arquivo'));
  } else {
    area.append(h('span', {class:'status', title:'Cada modelo salvo vai também para este arquivo'}, `Guardado em: ${arq.handle.name}`),
      h('button', {type:'button', onclick: desvincular}, 'Parar de usar o arquivo'));
  }
}

/* ===== interface ===== */
function renderPrincipal(){
  $('interessado').hidden = estado.modo === 'editar' && !!estado.rascunho;
  const p = $('principal'); p.replaceChildren();
  if (estado.modo === 'editar' && estado.rascunho) p.append(renderEdicao());
  else {
    const m = modeloAtual();
    p.append(m ? renderUso(m) : h('div', {class:'tx-vazio'}, 'Escolha um modelo na lista ou crie um novo.'));
  }
}
function renderTudo(){ renderFiltroBenef(); renderLista(); renderPrincipal(); }

function iniciar(){
  raiz.innerHTML = MARCACAO;
  estado.especies = ler(CHAVE_ESP, []);
  estado.campos = carregarCampos();
  const salvos = ler(CHAVE, null);
  if (Array.isArray(salvos)){
    // remove os modelos de exemplo que vinham na primeira versão do aplicativo
    estado.modelos = salvos.filter(m => !String(m.id).startsWith('ini-'));
    if (estado.modelos.length !== salvos.length) salvarModelos();
  } else { estado.modelos = MODELOS_INICIAIS.map(m => ({...m, criadoEm: agora(), atualizadoEm: agora()})); salvarModelos(); }
  $('busca').addEventListener('input', e => { estado.busca = e.target.value; renderLista(); });
  $('fTipo').addEventListener('change', e => { estado.fTipo = e.target.value; renderLista(); });
  $('fBenef').addEventListener('change', e => { estado.fBenef = e.target.value; renderLista(); });
  montarDadosInteressado();
  $('limparDados').addEventListener('click', limparCampos);
  $('bNovo').addEventListener('click', novoModelo);
  $('bExp').addEventListener('click', exportarBackup);
  $('bImp').addEventListener('click', () => $('arqImp').click());
  $('arqImp').addEventListener('change', e => { if (e.target.files[0]) importarBackup(e.target.files[0]); e.target.value = ''; });
  document.addEventListener('keydown', e => {
    if (raiz.hidden) return;   // atalhos valem só na tela dos textos
    if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 's'){
      e.preventDefault(); if (estado.modo === 'editar') salvarRascunho();
    } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c'){
      const m = modeloAtual(); if (m && estado.modo === 'usar'){ e.preventDefault(); copiar(m); }
    }
  });
  renderTudo();
  // arquivo .json dos modelos: refaz o vínculo salvo e relê o arquivo ao voltar para a janela
  restaurarVinculo();
  window.addEventListener('focus', verificarMudancaArquivo);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verificarMudancaArquivo(); });
  // o Sincronizar do Controle de tarefas (outra aba ou quadro da Bancada) mudou os modelos neste navegador
  window.addEventListener('storage', e => {
    if (e.key && !e.key.startsWith('exigdesp.v1.')) return;
    if (e.key === CHAVE_ADIADO) return;
    recarregar(); agendarGravacaoArquivo();
  });
}
iniciar();
})();
