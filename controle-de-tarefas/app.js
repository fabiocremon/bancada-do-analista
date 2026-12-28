'use strict';

// Situações iniciais. Novas situações são incluídas pelo botão "+" do formulário
// e ficam guardadas no navegador.
// A situação CONCLUIDA tira a tarefa do painel "Para hoje".
const SITUACOES_INICIAIS = [
  'Selecione', 'Concluído', 'Exigência', 'Enviado p/ Análise de PPP', 'Aguardando reconhecimento de direito',
  'Aberto chamado', 'LC Aguardando PMF e AS', 'Sobrestado', 'Agendada PM Dep Maior Inválido'
];
const CONCLUIDA = 'Concluído';
const SITUACAO_PADRAO = 'Selecione';   // valor inicial do campo; não vale para salvar
const SITUACAO_ANTIGA = 'Não processada';   // nome anterior de "Selecione" (migrado ao abrir)
const CHAVE = 'controle-tarefas-v1';
const CHAVE_SIT = 'controle-situacoes-v1';
const CHAVE_SIT_REMOVIDAS = 'controle-situacoes-removidas-v1';   // situações iniciais que o usuário tirou da lista
const CHAVE_TIPOS = 'controle-tipos-v1';
const CHAVE_FILAS = 'controle-filas-v1';   // lista de filas e a fila escolhida (sem dados pessoais)
const FILAS_INICIAIS = ['GT', 'PGB', 'PGD'];
const CHAVE_REMOVIDAS = 'controle-removidas-v1';   // por fila (CHAVE_REMOVIDAS + ':' + id): tarefas excluídas, usadas na sincronização

const COLUNAS = [
  ['data', 'Data'], ['tarefa', 'Tarefa'], ['interessado', 'Interessado'], ['cpf', 'CPF'], ['especie', 'Espécie'],
  ['nb', 'NB'], ['situacao', 'Situação'], ['vencimento', 'Vencimento'],
  ['analisarApos', 'Analisar a partir de'], ['observacao', 'Observação'],
  ['concluidaEm', 'Concluída em']
];
const COLUNAS_DATA = ['data', 'vencimento', 'analisarApos', 'concluidaEm'];

let filas = carregarFilas();
let tarefas = carregar();
let SITUACOES = carregarSituacoes();
let ordem = { col: 'data', asc: false };
let editandoId = null;
let origemHojeId = null;   // tarefa do painel "Para hoje" que foi levada para o cadastro como base de uma nova tarefa
let adiandoId = null;
const selecionadas = new Set();   // ids das tarefas marcadas nas caixas de seleção
let modoDia = true;          // true = "Tarefas do dia"; false = "Todas as tarefas"
let diaAtual = hojeISO();    // dia exibido no modo "Tarefas do dia"

const $ = id => document.getElementById(id);

// ---------- datas ----------
function hojeISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// "Analisar a partir de" = Vencimento + 5 dias corridos.
const DIAS_APOS_VENCIMENTO = 5;

function somarDias(iso, dias) {
  const p = iso.split('-');
  const d = new Date(+p[0], +p[1] - 1, +p[2] + dias, 12);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatarData(iso) {
  if (!iso) return '';
  const p = iso.split('-');
  return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
}

// Aceita dd/mm/aaaa ou aaaa-mm-dd. Devolve ISO ou '' se inválida.
function lerData(texto) {
  const s = String(texto || '').trim();
  let a, m, d;
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (r) { a = +r[1]; m = +r[2]; d = +r[3]; }
  else {
    r = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (!r) return '';
    d = +r[1]; m = +r[2]; a = +r[3];
  }
  const dt = new Date(a, m - 1, d);
  if (dt.getFullYear() !== a || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
  return a + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}

// ---------- CPF ----------
function mascararCpf(valor) {
  const n = String(valor).replace(/\D/g, '').slice(0, 11);
  let r = n.slice(0, 3);
  if (n.length > 3) r += '.' + n.slice(3, 6);
  if (n.length > 6) r += '.' + n.slice(6, 9);
  if (n.length > 9) r += '-' + n.slice(9, 11);
  return r;
}

// ---------- filas ----------
// Cada fila guarda suas tarefas numa chave própria: CHAVE + ':' + id da fila.
// Situações, tipos de tarefa e textos continuam comuns a todas as filas.
function carregarFilas() {
  let dados = null;
  try { dados = JSON.parse(localStorage.getItem(CHAVE_FILAS) || 'null'); } catch (e) { /* recria abaixo */ }
  if (!dados || !Array.isArray(dados.lista) || !dados.lista.length) {
    dados = { lista: FILAS_INICIAIS.map(n => ({ id: n.toLowerCase(), nome: n })), atual: 'gt' };
    // tarefas guardadas antes das filas passam para a GT; a chave antiga fica como cópia de segurança
    try {
      const antigo = localStorage.getItem(CHAVE);
      if (antigo && !localStorage.getItem(CHAVE + ':gt')) localStorage.setItem(CHAVE + ':gt', antigo);
      localStorage.setItem(CHAVE_FILAS, JSON.stringify(dados));
    } catch (e) { /* segue só em memória */ }
  }
  if (!dados.lista.some(f => f.id === dados.atual)) dados.atual = dados.lista[0].id;
  if (!dados.removidas || typeof dados.removidas !== 'object') dados.removidas = {};   // filas excluídas (id -> momento)
  return dados;
}

function lerJson(chave, padrao) {
  try {
    const v = JSON.parse(localStorage.getItem(chave));
    return v == null ? padrao : v;
  } catch (e) { return padrao; }
}

function salvarFilas() {
  try { localStorage.setItem(CHAVE_FILAS, JSON.stringify(filas)); } catch (e) { /* ignora */ }
}

function filaAtual() { return filas.lista.find(f => f.id === filas.atual); }
function chaveTarefas() { return CHAVE + ':' + filas.atual; }
function nomeArquivoFila() { return filaAtual().nome.replace(/[^\w\-]+/g, '_'); }

function montarFilas() {
  const sel = $('sel-fila');
  sel.textContent = '';
  filas.lista.forEach(f => {
    const o = document.createElement('option');
    o.value = f.id;
    o.textContent = f.nome;
    sel.appendChild(o);
  });
  sel.value = filas.atual;
}

function trocarFila(id) {
  if (id === filas.atual) return;
  if (editandoId) cancelarEdicao();
  filas.atual = id;
  salvarFilas();
  tarefas = carregar();
  SITUACOES = carregarSituacoes();
  limparSelecao();
  modoDia = true;
  diaAtual = hojeISO();
  $('busca').value = '';
  $('filtro-situacao').value = '';
  montarFilas();
  montarSituacoes();
  renderizar();
}

function novaFila() {
  const nome = (prompt('Nome da nova fila:') || '').trim();
  if (!nome) return;
  if (filas.lista.some(f => normalizar(f.nome) === normalizar(nome))) {
    alert('Já existe uma fila chamada "' + nome + '".');
    return;
  }
  const id = novoId();
  filas.lista.push({ id: id, nome: nome, nomeEm: Date.now() });
  salvarFilas();
  trocarFila(id);
}

function renomearFila() {
  const f = filaAtual();
  const nome = (prompt('Novo nome da fila "' + f.nome + '":', f.nome) || '').trim();
  if (!nome || nome === f.nome) return;
  if (filas.lista.some(x => x !== f && normalizar(x.nome) === normalizar(nome))) {
    alert('Já existe uma fila chamada "' + nome + '".');
    return;
  }
  f.nome = nome;
  f.nomeEm = Date.now();
  salvarFilas();
  montarFilas();
  if (window.Sinc) window.Sinc.agendar();
}

function excluirFila() {
  if (filas.lista.length < 2) { alert('Não é possível excluir a única fila.'); return; }
  const f = filaAtual();
  if (!confirm('Excluir a fila "' + f.nome + '" e as ' + tarefas.length + ' tarefa(s) dela?\n' +
      'Isso não pode ser desfeito. Exporte o CSV antes, se precisar guardar.')) return;
  try {
    localStorage.removeItem(chaveTarefas());
    localStorage.removeItem(CHAVE_REMOVIDAS + ':' + f.id);
  } catch (e) { /* ignora */ }
  filas.lista = filas.lista.filter(x => x !== f);
  filas.removidas[f.id] = Date.now();   // para a exclusão valer também no outro computador
  filas.atual = '';           // força a troca abaixo
  const proxima = filas.lista[0].id;
  salvarFilas();
  trocarFila(proxima);
  if (window.Sinc) window.Sinc.agendar();
}

// Chamado pela sincronização depois de gravar os dados mesclados no navegador.
function aplicarSincronia() {
  filas = carregarFilas();
  tarefas = carregar();
  SITUACOES = carregarSituacoes();
  tipos = carregarTipos();
  if (editandoId && !tarefas.some(t => t.id === editandoId)) cancelarEdicao();
  limparSelecao();
  montarFilas();
  montarSituacoes();
  renderizarTipos();
  renderizar();
}

// ---------- armazenamento ----------
function carregar() {
  try {
    const lista = JSON.parse(localStorage.getItem(chaveTarefas()) || '[]');
    if (!Array.isArray(lista)) return [];
    lista.forEach(t => { if (t.situacao === SITUACAO_ANTIGA) t.situacao = SITUACAO_PADRAO; });
    return lista;
  } catch (e) {
    return [];
  }
}

function carregarSituacoesRemovidas() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE_SIT_REMOVIDAS) || '[]');
    return Array.isArray(l) ? l : [];
  } catch (e) { return []; }
}

function carregarSituacoes() {
  const removidas = carregarSituacoesRemovidas();
  let lista = SITUACOES_INICIAIS.filter(s => !removidas.includes(s));
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE_SIT) || '[]');
    if (Array.isArray(salvas)) lista = lista.concat(salvas);
  } catch (e) { /* usa só as iniciais */ }
  // situações já usadas em tarefas guardadas também entram na lista
  tarefas.forEach(t => { if (t.situacao) lista.push(t.situacao); });
  return lista.filter((s, i) => s && lista.indexOf(s) === i);
}

function salvarSituacoes() {
  const extras = SITUACOES.filter(s => !SITUACOES_INICIAIS.includes(s));
  const removidas = SITUACOES_INICIAIS.filter(s => !SITUACOES.includes(s));
  try {
    localStorage.setItem(CHAVE_SIT, JSON.stringify(extras));
    localStorage.setItem(CHAVE_SIT_REMOVIDAS, JSON.stringify(removidas));
  } catch (e) { /* ignora */ }
  if (window.Sinc) window.Sinc.agendar();
}

function montarSituacoes() {
  const atualForm = $('f-situacao').value;
  const atualFiltro = $('filtro-situacao').value;
  const opcoes = SITUACOES.map(s => '<option>' + s.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</option>').join('');
  $('f-situacao').innerHTML = opcoes;
  $('sel-v-situacao').innerHTML = opcoes;
  $('filtro-situacao').innerHTML = '<option value="">Todas as situações</option>' +
    '<option value="__abertas">Somente em aberto</option>' + opcoes;
  $('f-situacao').value = SITUACOES.includes(atualForm) ? atualForm : SITUACAO_PADRAO;
  $('filtro-situacao').value = atualFiltro;
}

function excluirSituacao() {
  const nome = $('f-situacao').value;
  if (!nome) return;
  if (nome === CONCLUIDA || nome === SITUACAO_PADRAO) {
    alert('A situação "' + nome + '" é usada pelo programa e não pode ser excluída.');
    return;
  }
  const emUso = tarefas.filter(t => t.situacao === nome).length;
  if (emUso) {
    alert('Não dá para excluir "' + nome + '": ' + emUso + (emUso === 1 ? ' tarefa usa' : ' tarefas usam') +
      ' essa situação. Mude a situação delas (a alteração em lote ajuda) e tente de novo.');
    return;
  }
  if (!confirm('Excluir a situação "' + nome + '" da lista?')) return;
  SITUACOES = SITUACOES.filter(s => s !== nome);
  salvarSituacoes();
  montarSituacoes();
}

function incluirSituacao() {
  const nome = (prompt('Nome da nova situação:') || '').trim();
  if (!nome) return;
  const existente = SITUACOES.find(s => normalizar(s) === normalizar(nome));
  if (!existente) {
    SITUACOES.push(nome);
    salvarSituacoes();
    montarSituacoes();
  }
  $('f-situacao').value = existente || nome;
}

// Carimba "alteradoEm" nas tarefas novas ou modificadas e registra as excluídas,
// comparando com o que já estava gravado. A sincronização usa isso para escolher a versão mais recente.
function marcarAlteracoes() {
  const agora = Date.now();
  const antes = new Map(lerJson(chaveTarefas(), []).map(t => [t.id, t]));
  const semData = t => { const c = Object.assign({}, t); delete c.alteradoEm; return JSON.stringify(c); };
  tarefas.forEach(t => {
    const a = antes.get(t.id);
    if (!a || semData(a) !== semData(t)) t.alteradoEm = agora;
    antes.delete(t.id);
  });
  if (antes.size) {
    const chave = CHAVE_REMOVIDAS + ':' + filas.atual;
    const rem = lerJson(chave, {});
    antes.forEach((t, id) => { rem[id] = agora; });
    try { localStorage.setItem(chave, JSON.stringify(rem)); } catch (e) { /* ignora */ }
  }
}

function salvar() {
  marcarAlteracoes();
  try {
    localStorage.setItem(chaveTarefas(), JSON.stringify(tarefas));
  } catch (e) {
    alert('Não foi possível salvar no navegador. Exporte o CSV para não perder os dados.');
  }
  if (window.Sinc) window.Sinc.agendar();
}

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- regras do painel ----------
function pendente(t) { return t.situacao !== CONCLUIDA; }
function estaVencida(t, hoje) { return pendente(t) && !!t.vencimento && t.vencimento < hoje; }
// O painel "Para hoje" considera só a data "Analisar a partir de" (o Vencimento só colore a linha).
function paraHoje(t, hoje) {
  return pendente(t) && !!t.analisarApos && t.analisarApos <= hoje;
}

// ---------- tabela ----------
function criarCelula(texto, classe) {
  const td = document.createElement('td');
  td.textContent = texto || '';
  if (classe) td.className = classe;
  return td;
}

function botao(rotulo, classe, acao) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = rotulo;
  b.className = 'peq ' + classe;
  b.addEventListener('click', acao);
  return b;
}

function criarLinha(t, hoje, noPainelHoje) {
  const tr = document.createElement('tr');
  if (!pendente(t)) tr.className = 'concluida';
  else if (estaVencida(t, hoje)) tr.className = 'vencida';
  else if (paraHoje(t, hoje)) tr.className = 'hoje';

  const tdSel = document.createElement('td');
  tdSel.className = 'col-sel';
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.className = 'chk-linha';
  chk.dataset.id = t.id;
  chk.title = 'Selecionar';
  chk.checked = selecionadas.has(t.id);
  tdSel.appendChild(chk);
  tr.appendChild(tdSel);
  if (chk.checked) tr.classList.add('sel');

  tr.appendChild(criarCelula(formatarData(t.data)));
  tr.appendChild(criarCelula(t.tarefa));
  tr.appendChild(criarCelula(t.cpf));
  tr.appendChild(criarCelula(t.especie));
  tr.appendChild(criarCelula((t.nb || '').replace(/\D/g, '')));   // só os números, sem pontos e traço
  tr.appendChild(criarCelula(t.situacao));
  tr.appendChild(criarCelula(formatarData(t.vencimento)));
  tr.appendChild(criarCelula(formatarData(t.analisarApos)));
  tr.appendChild(criarCelula(t.observacao, 'obs'));

  const ac = document.createElement('td');
  ac.className = 'acoes';
  if (noPainelHoje) {
    // painel "Para hoje": só as três ações do fluxo de análise
    const jc = botao('Já concluído', 'ok', () => concluir(t.id, 'hoje'));
    jc.title = 'Tarefa já analisada: tira do painel "Para hoje" (fica como Concluído, sem contar em "Finalizadas hoje").';
    ac.appendChild(jc);
    ac.appendChild(document.createTextNode(' '));
    const an = botao('Analisar', 'sec', () => novaAPartirDe(t.id));
    an.title = 'Leva os dados para o cadastro. Ao salvar, vira uma nova tarefa e esta sai do painel.';
    ac.appendChild(an);
    ac.appendChild(document.createTextNode(' '));
    ac.appendChild(botao('Adiar análise', 'sec', () => abrirAdiar(t.id)));
  } else {
    if (pendente(t)) {
      ac.appendChild(botao('Concluir', 'ok', () => concluir(t.id)));
      ac.appendChild(document.createTextNode(' '));
      ac.appendChild(botao('Adiar', 'sec', () => abrirAdiar(t.id)));
      ac.appendChild(document.createTextNode(' '));
    }
    ac.appendChild(botao('Editar', 'sec', () => editar(t.id)));
    ac.appendChild(document.createTextNode(' '));
    ac.appendChild(botao('Excluir', 'perigo', () => excluir(t.id)));
  }
  tr.appendChild(ac);
  return tr;
}

function comparar(a, b) {
  const va = a[ordem.col] || '';
  const vb = b[ordem.col] || '';
  if (va === vb) return 0;
  if (va === '') return 1;   // vazios sempre no fim
  if (vb === '') return -1;
  const r = va.localeCompare(vb, 'pt-BR', { numeric: true });
  return ordem.asc ? r : -r;
}

function normalizar(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function renderizar() {
  const hoje = hojeISO();

  // painel "Para hoje"
  const lista = tarefas.filter(t => paraHoje(t, hoje))
    .sort((a, b) => a.analisarApos.localeCompare(b.analisarApos));
  const painel = $('lista-hoje');
  painel.textContent = '';
  $('qtd-hoje').textContent = lista.length ? String(lista.length) : '';
  if (lista.length) {
    const tab = document.createElement('table');
    tab.appendChild($('tabela').tHead.cloneNode(true));
    const corpo = document.createElement('tbody');
    lista.forEach(t => corpo.appendChild(criarLinha(t, hoje, true)));
    tab.appendChild(corpo);
    const rol = document.createElement('div');
    rol.className = 'rolagem';
    rol.appendChild(tab);
    painel.appendChild(rol);
  } else {
    const p = document.createElement('p');
    p.textContent = 'Nenhuma tarefa para retomar hoje.';
    painel.appendChild(p);
  }

  // tabela geral
  const termo = normalizar($('busca').value);
  const sit = $('filtro-situacao').value;
  const passaFiltros = t => {
    if (sit === '__abertas' && !pendente(t)) return false;
    if (sit && sit !== '__abertas' && t.situacao !== sit) return false;
    if (!termo) return true;
    return normalizar([t.tarefa, t.interessado, t.cpf, t.nb, t.especie, t.observacao].join(' ')).includes(termo);
  };
  // mesma regra do "Gerar Excel do dia": a tarefa pertence só ao dia do campo Data
  const doDia = t => t.data === diaAtual;
  const filtradas = tarefas.filter(t => (!modoDia || doDia(t)) && passaFiltros(t)).sort(comparar);

  const corpo = $('tabela').tBodies[0];
  corpo.textContent = '';
  filtradas.forEach(t => corpo.appendChild(criarLinha(t, hoje)));

  // a seleção só vale para linhas visíveis (evita alterar ou excluir o que não se está vendo)
  const visiveis = new Set(lista.map(t => t.id).concat(filtradas.map(t => t.id)));
  selecionadas.forEach(id => { if (!visiveis.has(id)) selecionadas.delete(id); });

  // título e controles conforme o modo
  $('titulo-geral').textContent = (modoDia ? 'Tarefas do dia ' + formatarData(diaAtual) : 'Todas as tarefas') +
    ' (' + filtradas.length + ')';
  $('nav-dia').hidden = !modoDia;
  $('btn-voltar-dia').hidden = modoDia;
  // caixas de seleção (as duas tabelas) e barra de ações em lote
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.classList.contains('chk-linha')) {
      if (el.checked) selecionadas.add(el.dataset.id); else selecionadas.delete(el.dataset.id);
      renderizar();
    } else if (el.classList.contains('chk-todos')) {
      el.closest('table').querySelectorAll('.chk-linha').forEach(c => {
        if (el.checked) selecionadas.add(c.dataset.id); else selecionadas.delete(c.dataset.id);
      });
      renderizar();
    }
  });
  $('sel-campo').addEventListener('change', mostrarCampoLote);
  $('sel-aplicar').addEventListener('click', aplicarLote);
  $('sel-excluir').addEventListener('click', excluirLote);
  $('sel-limpar').addEventListener('click', () => { limparSelecao(); renderizar(); });
  $('btn-excel').hidden = !modoDia;
  $('dia-atual').value = diaAtual;

  // aviso quando não há linhas
  $('vazio').hidden = filtradas.length > 0;
  $('btn-vazio-todas').hidden = true;
  if (!filtradas.length) {
    let msg = 'Nenhuma tarefa encontrada.';
    if (modoDia && (termo || sit)) {
      if (tarefas.some(passaFiltros)) {
        msg = 'Nenhum resultado neste dia.';
        $('btn-vazio-todas').hidden = false;
      }
    } else if (modoDia) {
      msg = 'Nenhuma tarefa neste dia.';
    }
    $('vazio-texto').textContent = msg;
  }

  // marcador de ordenação
  document.querySelectorAll('#tabela th[data-col]').forEach(th => {
    const base = th.textContent.replace(/ [▲▼]$/, '');
    th.textContent = th.dataset.col === ordem.col ? base + (ordem.asc ? ' ▲' : ' ▼') : base;
  });

  // resumo
  // "Já concluído" (tarefa que já estava analisada) não entra em "Finalizadas hoje"
  const feitasHoje = tarefas.filter(t => t.concluidaEm === hoje && !t.naoContar).length;
  const abertas = tarefas.filter(pendente).length;
  $('resumo').textContent = 'Finalizadas hoje: ' + feitasHoje + '  |  Em aberto: ' + abertas + '  |  Total: ' + tarefas.length;

  atualizarSelecaoUI();
}

// ---------- seleção em lote ----------
function atualizarSelecaoUI() {
  document.querySelectorAll('.chk-todos').forEach(h => {
    const linhas = Array.from(h.closest('table').querySelectorAll('.chk-linha'));
    const marcadas = linhas.filter(c => c.checked).length;
    h.checked = linhas.length > 0 && marcadas === linhas.length;
    h.indeterminate = marcadas > 0 && marcadas < linhas.length;
  });
  const n = selecionadas.size;
  $('barra-sel').hidden = n === 0;
  document.body.classList.toggle('com-barra', n > 0);
  $('sel-qtd').textContent = n + (n === 1 ? ' tarefa selecionada' : ' tarefas selecionadas');
  mostrarCampoLote();
}

function mostrarCampoLote() {
  const campo = $('sel-campo').value;
  $('sel-v-situacao').hidden = campo !== 'situacao';
  $('sel-v-data').hidden = campo !== 'vencimento' && campo !== 'analisarApos';
  $('sel-v-texto').hidden = campo !== 'especie' && campo !== 'observacao';
  $('sel-v-texto').setAttribute('list', campo === 'especie' ? 'lista-especies' : '');
}

function limparSelecao() { selecionadas.clear(); }

function aplicarLote() {
  const campo = $('sel-campo').value;
  const alvo = tarefas.filter(t => selecionadas.has(t.id));
  if (!alvo.length) return;
  const rotulos = { situacao: 'Situação', vencimento: 'Vencimento', analisarApos: 'Analisar a partir de',
                    especie: 'Espécie', observacao: 'Observação' };
  let valor, exibido, aviso = '';
  if (campo === 'situacao') {
    valor = exibido = $('sel-v-situacao').value;
  } else if (campo === 'vencimento' || campo === 'analisarApos') {
    valor = $('sel-v-data').value;
    if (!valor) { alert('Informe a data.'); return; }
    exibido = formatarData(valor);
    if (campo === 'vencimento') aviso = '\n"Analisar a partir de" será recalculado (Vencimento + ' + DIAS_APOS_VENCIMENTO + ' dias).';
  } else {
    valor = $('sel-v-texto').value.trim();
    exibido = valor || '(vazio)';
    aviso = '\nO conteúdo atual será substituído.';
  }
  if (!confirm('Alterar ' + rotulos[campo] + ' de ' + alvo.length + ' tarefa(s) para "' + exibido + '"?' + aviso)) return;

  const hoje = hojeISO();
  alvo.forEach(t => {
    t[campo] = valor;
    if (campo === 'situacao') {
      if (valor === CONCLUIDA) { if (!t.concluidaEm) t.concluidaEm = hoje; }
      else { t.concluidaEm = ''; delete t.naoContar; }
    }
    if (campo === 'vencimento') t.analisarApos = somarDias(valor, DIAS_APOS_VENCIMENTO);
  });
  salvar();
  limparSelecao();
  renderizar();
}

function excluirLote() {
  const alvo = tarefas.filter(t => selecionadas.has(t.id));
  if (!alvo.length) return;
  if (!confirm('Excluir ' + alvo.length + ' tarefa(s) selecionada(s)?\nA exclusão não pode ser desfeita. Se precisar, exporte o CSV antes.')) return;
  tarefas = tarefas.filter(t => !selecionadas.has(t.id));
  if (editandoId && !tarefas.some(t => t.id === editandoId)) cancelarEdicao();
  salvar();
  limparSelecao();
  renderizar();
}

// ---------- ações ----------
function concluir(id, origem) {
  const t = tarefas.find(x => x.id === id);
  if (!t) return;
  t.situacao = CONCLUIDA;
  t.concluidaEm = hojeISO();
  // vindo do botão "Já concluído" do painel "Para hoje": não conta em "Finalizadas hoje"
  if (origem === 'hoje') t.naoContar = true; else delete t.naoContar;
  salvar();
  renderizar();
}

function excluir(id) {
  const t = tarefas.find(x => x.id === id);
  if (!t) return;
  if (!confirm('Excluir a tarefa "' + t.tarefa + '"?')) return;
  tarefas = tarefas.filter(x => x.id !== id);
  if (editandoId === id) cancelarEdicao();
  salvar();
  renderizar();
}

function abrirAdiar(id) {
  adiandoId = id;
  $('adiar-data').value = '';
  $('dlg-adiar').showModal();
}

// se a seção "Nova tarefa" estiver recolhida, abre antes de levar o usuário até ela
function expandirCadastro() {
  const sec = $('cadastro');
  if (sec.classList.contains('recolhida')) sec.querySelector('.seta-secao').click();
}

function preencherFormulario(t) {
  $('f-data').value = t.data || '';
  $('f-tarefa').value = t.tarefa || '';
  $('f-interessado').value = t.interessado || '';
  $('f-cpf').value = t.cpf || '';
  $('f-especie').value = t.especie || '';
  $('f-nb').value = t.nb || '';
  $('f-situacao').value = t.situacao;
  $('f-vencimento').value = t.vencimento || '';
  $('f-analisar').value = t.analisarApos || '';
  $('f-obs').value = t.observacao || '';
}

function editar(id) {
  const t = tarefas.find(x => x.id === id);
  if (!t) return;
  editandoId = id;
  origemHojeId = null;
  preencherFormulario(t);
  $('titulo-form').textContent = 'Editando tarefa';
  $('btn-salvar').textContent = 'Salvar alterações';
  $('btn-cancelar').hidden = false;
  expandirCadastro();
  $('cadastro').scrollIntoView({ behavior: 'smooth' });
}

// Botão "Nova tarefa" do painel "Para hoje": leva os dados para o cadastro como uma NOVA tarefa.
// Ao salvar, a nova tarefa é criada e a original sai da lista (veja enviarFormulario).
function novaAPartirDe(id) {
  const t = tarefas.find(x => x.id === id);
  if (!t) return;
  editandoId = null;
  origemHojeId = id;
  preencherFormulario(t);
  $('f-data').value = hojeISO();   // a nova tarefa é do dia em que está sendo cadastrada
  // a análise começa do zero: situação, vencimento, "analisar a partir de" e observação ficam em branco
  $('f-situacao').value = SITUACAO_PADRAO;
  $('f-vencimento').value = '';
  $('f-analisar').value = '';
  $('f-obs').value = '';
  $('pat-texto').value = '';
  $('pat-aviso').textContent = '';
  $('titulo-form').textContent = 'Nova tarefa (a partir de ' + (t.tarefa || 'tarefa do painel') + ')';
  $('btn-salvar').textContent = 'Salvar como nova tarefa';
  $('btn-cancelar').textContent = 'Cancelar';
  $('btn-cancelar').hidden = false;
  expandirCadastro();
  $('cadastro').scrollIntoView({ behavior: 'smooth' });
  $('f-tarefa').focus();
}

function limparFormulario() {
  $('form').reset();
  $('f-data').value = hojeISO();
  $('f-situacao').value = SITUACAO_PADRAO;
}

function cancelarEdicao() {
  editandoId = null;
  origemHojeId = null;
  limparFormulario();
  $('titulo-form').textContent = 'Nova tarefa';
  $('btn-salvar').textContent = 'Salvar';
  $('btn-cancelar').textContent = 'Cancelar edição';
  $('btn-cancelar').hidden = true;
}

function enviarFormulario(ev) {
  ev.preventDefault();
  const cpf = $('f-cpf').value.trim();
  // campos obrigatórios, na ordem em que aparecem no formulário
  const obrigatorios = [['f-data', 'Data'], ['f-tarefa', 'Tarefa'], ['f-cpf', 'CPF'], ['f-situacao', 'Situação']];
  const faltando = obrigatorios.filter(([id]) => !$(id).value.trim());
  if (faltando.length) {
    alert('Para salvar, preencha: ' + faltando.map(f => f[1]).join(', ') + '.');
    $(faltando[0][0]).focus();
    return;
  }
  if ($('f-situacao').value === SITUACAO_PADRAO) {
    alert('Para salvar, escolha uma Situação diferente de "' + SITUACAO_PADRAO + '".');
    $('f-situacao').focus();
    return;
  }
  if (cpf.replace(/\D/g, '').length !== 11) {
    alert('CPF incompleto. Informe os 11 dígitos.');
    $('f-cpf').focus();
    return;
  }
  const dados = {
    data: $('f-data').value,
    tarefa: $('f-tarefa').value.trim(),
    interessado: $('f-interessado').value.trim(),
    cpf: cpf,
    especie: $('f-especie').value.trim(),
    nb: $('f-nb').value.trim(),
    situacao: $('f-situacao').value,
    vencimento: $('f-vencimento').value,
    analisarApos: $('f-analisar').value,
    observacao: $('f-obs').value.trim()
  };
  if (editandoId) {
    const t = tarefas.find(x => x.id === editandoId);
    Object.assign(t, dados);
    if (t.situacao === CONCLUIDA) { if (!t.concluidaEm) t.concluidaEm = hojeISO(); }
    else { t.concluidaEm = ''; delete t.naoContar; }
  } else {
    const t = Object.assign({ id: novoId(), concluidaEm: '' }, dados);
    if (t.situacao === CONCLUIDA) t.concluidaEm = hojeISO();
    // veio do botão "Nova tarefa" do painel "Para hoje": a original é substituída pela nova
    if (origemHojeId) tarefas = tarefas.filter(x => x.id !== origemHojeId);
    tarefas.push(t);
  }
  salvar();
  if (modoDia && dados.data) diaAtual = dados.data;   // mostra o dia da tarefa salva
  cancelarEdicao();
  renderizar();
}

// ---------- CSV ----------
function campoCsv(v) {
  const s = String(v == null ? '' : v);
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportar() {
  if (!tarefas.length) { alert('Não há tarefas para exportar.'); return; }
  const linhas = [COLUNAS.map(c => campoCsv(c[1])).join(';')];
  tarefas.forEach(t => {
    linhas.push(COLUNAS.map(c => {
      const v = t[c[0]] || '';
      return campoCsv(COLUNAS_DATA.includes(c[0]) ? formatarData(v) : v);
    }).join(';'));
  });
  baixar(new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
    'tarefas-' + nomeArquivoFila() + '-' + hojeISO() + '.csv');
}

function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Excel (.xlsx) das tarefas do dia ----------
const TAB_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = TAB_CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// ZIP sem compressão (suficiente para o xlsx). arquivos: [{ nome, dados: Uint8Array }]
function criarZip(arquivos) {
  const enc = new TextEncoder();
  const partes = [], central = [];
  let deslocamento = 0, tamCentral = 0;
  arquivos.forEach(a => {
    const nome = enc.encode(a.nome);
    const crc = crc32(a.dados);
    const tam = a.dados.length;

    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(12, 0x21, true);          // data 01/01/1980
    lh.setUint32(14, crc, true);
    lh.setUint32(18, tam, true);
    lh.setUint32(22, tam, true);
    lh.setUint16(26, nome.length, true);
    partes.push(new Uint8Array(lh.buffer), nome, a.dados);

    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, tam, true);
    ch.setUint32(24, tam, true);
    ch.setUint16(28, nome.length, true);
    ch.setUint32(42, deslocamento, true);
    central.push(new Uint8Array(ch.buffer), nome);

    deslocamento += 30 + nome.length + tam;
    tamCentral += 46 + nome.length;
  });
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true);
  fim.setUint32(16, deslocamento, true);
  return new Blob(partes.concat(central, [new Uint8Array(fim.buffer)]),
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function xmlEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
}

function serialExcel(iso) {
  const p = iso.split('-');
  return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000 + 25569;
}

// Colunas da planilha: mesmas da tabela usada no dia a dia.
const COLUNAS_EXCEL = [
  ['data', 'Data', 12, true], ['tarefa', 'Tarefa', 30], ['cpf', 'CPF', 16], ['especie', 'Espécie', 10],
  ['nb', 'NB', 16], ['situacao', 'Situação', 34], ['vencimento', 'Vencimento', 12, true],
  ['analisarApos', 'Analisar a partir de', 14, true], ['observacao', 'Observação', 60]
];

function gerarExcelDoDia() {
  const dia = diaAtual;
  const lista = tarefas.filter(t => t.data === dia)
    .sort((a, b) => (a.data || '').localeCompare(b.data || ''));
  if (!lista.length) {
    alert('Nenhuma tarefa trabalhada em ' + formatarData(dia) + '.');
    return;
  }
  const letra = i => String.fromCharCode(65 + i);
  let linhasXml = '<row r="1" ht="32" customHeight="1">' + COLUNAS_EXCEL.map((c, i) =>
    '<c r="' + letra(i) + '1" s="1" t="inlineStr"><is><t>' + xmlEsc(c[1]) + '</t></is></c>').join('') + '</row>';
  lista.forEach((t, n) => {
    const r = n + 2;
    linhasXml += '<row r="' + r + '">' + COLUNAS_EXCEL.map((c, i) => {
      const ref = letra(i) + r, v = t[c[0]] || '';
      if (c[3]) return v ? '<c r="' + ref + '" s="3"><v>' + serialExcel(v) + '</v></c>' : '<c r="' + ref + '" s="3"/>';
      return '<c r="' + ref + '" s="2" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
    }).join('') + '</row>';
  });

  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const nsRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const arquivos = {
    '[Content_Types].xml': cab + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': cab + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + nsRel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': cab + '<workbook ' + ns + ' xmlns:r="' + nsRel + '"><sheets>' +
      '<sheet name="Tarefas" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': cab + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + nsRel + '/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="' + nsRel + '/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': cab + '<styleSheet ' + ns + '>' +
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right>' +
      '<top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' +
      '</cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': cab + '<worksheet ' + ns + '>' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<cols>' + COLUNAS_EXCEL.map((c, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + c[2] + '" customWidth="1"/>').join('') + '</cols>' +
      '<sheetData>' + linhasXml + '</sheetData></worksheet>'
  };
  const enc = new TextEncoder();
  baixar(criarZip(Object.keys(arquivos).map(n => ({ nome: n, dados: enc.encode(arquivos[n]) }))),
    'tarefas-trabalhadas-' + nomeArquivoFila() + '-' + dia + '.xlsx');
}

function lerCsv(texto) {
  texto = texto.replace(/^﻿/, '');
  const primeira = texto.split(/\r?\n/)[0] || '';
  const sep = primeira.includes(';') ? ';' : (primeira.includes('\t') ? '\t' : ',');
  const linhas = [];
  let linha = [], campo = '', aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false;
      } else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      linhas.push(linha); linha = [];
    } else campo += c;
  }
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas.filter(l => l.some(c => c.trim() !== ''));
}

function importar(buffer) {
  let texto;
  try { texto = new TextDecoder('utf-8', { fatal: true }).decode(buffer); }
  catch (e) { texto = new TextDecoder('windows-1252').decode(buffer); }

  const linhas = lerCsv(texto);
  if (linhas.length < 2) { alert('O arquivo não tem linhas de dados.'); return; }

  // mapeia cabeçalho -> campo
  const mapa = {};
  COLUNAS.forEach(c => { mapa[normalizar(c[1]).replace(/\s+/g, ' ')] = c[0]; });
  const indices = linhas[0].map(h => mapa[normalizar(h).trim().replace(/\s+/g, ' ')] || null);
  if (!indices.includes('tarefa')) {
    alert('Cabeçalho não reconhecido. A primeira linha deve ter as colunas: ' + COLUNAS.map(c => c[1]).join(', ') + '.');
    return;
  }

  const chave = t => [t.data, String(t.tarefa).trim(), String(t.cpf || '').replace(/\D/g, ''), String(t.nb || '').replace(/\D/g, '')].join('|');   // CPF e NB só pelos números
  const existentes = new Set(tarefas.map(chave));
  const novas = [];
  let ignoradas = 0, invalidas = 0, novasSituacoes = false;

  linhas.slice(1).forEach(l => {
    const t = { id: novoId(), data: '', tarefa: '', interessado: '', cpf: '', especie: '', nb: '', situacao: SITUACAO_PADRAO,
                vencimento: '', analisarApos: '', observacao: '', concluidaEm: '' };
    indices.forEach((campo, i) => {
      if (!campo) return;
      const v = (l[i] || '').trim();
      t[campo] = COLUNAS_DATA.includes(campo) ? lerData(v) : v;
    });
    if (t.cpf) t.cpf = mascararCpf(t.cpf);
    if (t.vencimento && !t.analisarApos) t.analisarApos = somarDias(t.vencimento, DIAS_APOS_VENCIMENTO);
    if (!t.tarefa) { invalidas++; return; }
    // situação nova no arquivo entra na lista; vazia usa a padrão
    if (!t.situacao || t.situacao === SITUACAO_ANTIGA) t.situacao = SITUACAO_PADRAO;
    const achada = SITUACOES.find(s => normalizar(s) === normalizar(t.situacao));
    if (achada) t.situacao = achada;
    else { SITUACOES.push(t.situacao); novasSituacoes = true; }
    if (t.situacao === CONCLUIDA && !t.concluidaEm) t.concluidaEm = t.data;
    if (existentes.has(chave(t))) { ignoradas++; return; }
    existentes.add(chave(t));
    novas.push(t);
  });

  if (!novas.length) {
    alert('Nada a importar. Repetidas ignoradas: ' + ignoradas + '. Sem tarefa: ' + invalidas + '.');
    return;
  }
  if (!confirm('Importar ' + novas.length + ' tarefa(s) na fila ' + filaAtual().nome + '? Serão adicionadas às existentes.\nRepetidas ignoradas: ' + ignoradas + '. Linhas sem tarefa: ' + invalidas + '.')) return;
  tarefas = tarefas.concat(novas);
  if (novasSituacoes) { salvarSituacoes(); montarSituacoes(); }
  salvar();
  renderizar();
}

// ---------- colar a tela do PAT ----------
// Valor que aparece na linha seguinte a um rótulo (ex.: "Status" -> "EXIGÊNCIA").
function valorDoRotulo(linhas, rotulo) {
  const alvo = normalizar(rotulo);
  const i = linhas.findIndex(l => normalizar(l) === alvo);
  return i >= 0 && linhas[i + 1] ? linhas[i + 1] : '';
}

function lerTelaPat(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const r = {};

  const m = texto.match(/Protocolo:?\s*(\d{6,})/i);
  if (m) {
    r.protocolo = m[1];
    // CPF do interessado: o primeiro depois do protocolo (os do servidor e do solicitante vêm em outros pontos)
    const cpf = texto.slice(m.index).match(/CPF:?\s*(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i);
    if (cpf) r.cpf = mascararCpf(cpf[1]);
    const i = linhas.findIndex(l => /Protocolo/i.test(l));
    const anterior = i > 0 ? linhas[i - 1] : '';
    if (anterior && !/detalhar_tarefa/i.test(anterior)) r.titulo = anterior;

    // nome do interessado: texto antes de "CPF" na linha seguinte ao protocolo
    const depois = linhas.slice(i + 1);
    const j = depois.findIndex(l => /CPF/i.test(l));
    if (j >= 0 && j <= 2) {
      let nome = depois[j].split(/CPF/i)[0].replace(/[\s\-–:]+$/, '').trim();
      if (!nome && j > 0) nome = depois[j - 1];
      if (nome) r.nome = nome;
    }
  }

  const status = valorDoRotulo(linhas, 'Status');
  if (status) r.status = status;

  // O Prazo do PAT é ignorado de propósito: o Vencimento é definido pelo servidor.

  const nbLinha = valorDoRotulo(linhas, 'NB') || valorDoRotulo(linhas, 'Número do Benefício');
  const nb = (nbLinha.match(/\d[\d.\-]{8,}\d/) || texto.match(/\bNB:?\s*(\d[\d.\-]{8,}\d)/i) || [])[1] ||
             (nbLinha.match(/\d[\d.\-]{8,}\d/) || [])[0];
  if (nb) r.nb = nb;
  return r;
}

function preencherDoPat() {
  const texto = $('pat-texto').value;
  const aviso = $('pat-aviso');
  if (!texto.trim()) { aviso.textContent = 'Cole primeiro o texto da tela do PAT.'; return; }
  const r = lerTelaPat(texto);
  if (!r.protocolo) { aviso.textContent = 'Não encontrei o protocolo. Confira se copiou a tela da tarefa inteira.'; return; }

  // Apaga todos os campos antes de preencher, para não sobrar dado da tarefa anterior (por exemplo, o NB)
  if ((editandoId || origemHojeId) &&
      !confirm('Preencher com a tela do PAT apaga todos os campos do cadastro (inclusive Observação, Vencimento e Analisar a partir de). Continuar?')) {
    aviso.textContent = 'Preenchimento cancelado. Os campos continuam como estavam.';
    return;
  }
  limparFormulario();

  $('f-tarefa').value = r.protocolo;
  if (r.nome) $('f-interessado').value = r.nome;
  if (r.cpf) $('f-cpf').value = r.cpf;
  if (r.nb) $('f-nb').value = r.nb;
  let avisoSituacao = '';
  if (r.status) {
    const sit = SITUACOES.find(s => normalizar(s) === normalizar(r.status));
    if (sit) $('f-situacao').value = sit;
    else avisoSituacao = ' Situação "' + r.status + '" não cadastrada: escolha a situação.';
  }

  // espécie a partir da tabela de tipos de tarefa
  let avisoEspecie = '';
  $('f-especie').value = '';
  const tipo = r.titulo ? tipos.find(t => normalizar(t.tipo) === normalizar(r.titulo)) : null;
  if (tipo && tipo.especies.length === 1) {
    $('f-especie').value = tipo.especies[0];
  } else if (tipo && tipo.especies.length > 1) {
    avisoEspecie = ' Escolha a espécie (' + tipo.especies.join(' ou ') + ').';
    $('f-especie').focus();
  } else if (r.titulo) {
    $('tipo-nome').value = r.titulo;
    avisoEspecie = ' Tipo não cadastrado: informe a espécie e cadastre no botão + ao lado de Espécie.';
  }

  const faltou = [];
  if (!r.nome) faltou.push('nome do interessado');
  if (!r.cpf) faltou.push('CPF');
  if (!r.nb) faltou.push('NB');
  if (!r.titulo) faltou.push('tipo da tarefa');
  aviso.textContent = 'Campos apagados e preenchidos com a tela do PAT. Confira e clique em Salvar.' + avisoEspecie + avisoSituacao +
    (faltou.length ? ' Não encontrei: ' + faltou.join(', ') + '.' : '');
  $('pat-texto').value = '';   // não deixa dados do segurado na caixa
}

// ---------- copiar nome_CPF ----------
function copiarNomeCpf() {
  const btn = $('btn-copiar-nome-cpf');
  const nome = $('f-interessado').value.trim();
  const cpf = $('f-cpf').value.trim();
  const aviso = (msg) => {
    const antes = 'Copiar nome_CPF';
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = antes; }, 1500);
  };
  if (!nome || !cpf) { aviso('Preencha nome e CPF'); return; }
  const texto = nome + '_' + cpf + '_';
  const reserva = () => {
    const t = document.createElement('textarea');
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    let copiou = false;
    try { copiou = document.execCommand('copy'); } catch (e) { /* sem cópia */ }
    t.remove();
    aviso(copiou ? 'Copiado' : 'Não foi possível copiar');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(() => aviso('Copiado'), reserva);
  } else reserva();
}

// ---------- copiar campo ----------
function copiarCampo(idCampo, btn) {
  const campo = $(idCampo);
  const texto = campo.value;
  if (!texto) return;
  const ok = () => {
    const antes = btn.textContent;
    btn.textContent = 'Copiado';
    setTimeout(() => { btn.textContent = antes; }, 1000);
  };
  const reserva = () => {
    campo.select();
    try { if (document.execCommand('copy')) ok(); } catch (e) { /* sem cópia */ }
    campo.setSelectionRange(texto.length, texto.length);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(ok, reserva);
  } else reserva();
}

// ---------- tipos de tarefa e espécies ----------
let tipos = carregarTipos();

function carregarTipos() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE_TIPOS) || '[]');
    return Array.isArray(l) ? l : [];
  } catch (e) { return []; }
}

function salvarTipos() {
  try { localStorage.setItem(CHAVE_TIPOS, JSON.stringify(tipos)); }
  catch (e) { alert('Não foi possível salvar os tipos no navegador.'); }
  if (window.Sinc) window.Sinc.agendar();
}

// "31 ou 91", "31, 91" ou "31/91" viram ['31', '91']
function separarEspecies(texto) {
  return texto.split(/\s*(?:,|;|\/|\bou\b)\s*/i).map(s => s.trim()).filter((s, i, a) => s && a.indexOf(s) === i);
}

function renderizarTipos() {
  const corpo = $('tabela-tipos').tBodies[0];
  corpo.textContent = '';
  tipos.slice().sort((a, b) => a.tipo.localeCompare(b.tipo, 'pt-BR')).forEach(t => {
    const tr = document.createElement('tr');
    tr.appendChild(criarCelula(t.tipo));
    tr.appendChild(criarCelula(t.especies.join(' ou ')));
    const ac = document.createElement('td');
    ac.className = 'acoes';
    ac.appendChild(botao('Editar', 'sec', () => {
      $('tipo-nome').value = t.tipo;
      $('tipo-especies').value = t.especies.join(' ou ');
      $('tipo-especies').focus();
    }));
    ac.appendChild(document.createTextNode(' '));
    ac.appendChild(botao('Excluir', 'perigo', () => {
      if (!confirm('Excluir o tipo "' + t.tipo + '"?')) return;
      tipos = tipos.filter(x => x !== t);
      salvarTipos();
      renderizarTipos();
    }));
    tr.appendChild(ac);
    corpo.appendChild(tr);
  });
  $('vazio-tipos').hidden = tipos.length > 0;

  // sugestões do campo Espécie: todas as espécies cadastradas
  const todas = [];
  tipos.forEach(t => t.especies.forEach(e => { if (!todas.includes(e)) todas.push(e); }));
  const lista = $('lista-especies');
  lista.textContent = '';
  todas.forEach(e => { const o = document.createElement('option'); o.value = e; lista.appendChild(o); });
}

function adicionarTipo(ev) {
  ev.preventDefault();
  const nome = $('tipo-nome').value.trim();
  const especies = separarEspecies($('tipo-especies').value);
  if (!nome || !especies.length) { alert('Informe o tipo da tarefa e pelo menos uma espécie.'); return; }
  const existente = tipos.find(t => normalizar(t.tipo) === normalizar(nome));
  if (existente) { existente.tipo = nome; existente.especies = especies; }
  else tipos.push({ tipo: nome, especies: especies });
  salvarTipos();
  renderizarTipos();
  $('form-tipo').reset();
}

// botão "Limpar campos": esvazia o cadastro e a caixa de colar a tela do PAT
function limparCadastro() {
  $('pat-texto').value = '';
  $('pat-aviso').textContent = '';
  limparFormulario();
}

// ---------- inicialização ----------
function iniciar() {
  montarFilas();
  $('sel-fila').addEventListener('change', e => trocarFila(e.target.value));
  $('btn-fila-nova').addEventListener('click', novaFila);
  $('btn-fila-renomear').addEventListener('click', renomearFila);
  $('btn-fila-excluir').addEventListener('click', excluirFila);
  montarSituacoes();
  limparFormulario();

  $('btn-nova-situacao').addEventListener('click', incluirSituacao);
  $('btn-excluir-situacao').addEventListener('click', excluirSituacao);
  $('btn-ler-pat').addEventListener('click', preencherDoPat);
  $('pat-texto').addEventListener('paste', () => setTimeout(preencherDoPat, 0));
  document.querySelectorAll('[data-copiar]').forEach(b =>
    b.addEventListener('click', () => copiarCampo(b.dataset.copiar, b)));
  $('form-tipo').addEventListener('submit', adicionarTipo);
  $('btn-novo-tipo').addEventListener('click', () => {
    $('dlg-tipos').showModal();
    $('tipo-nome').focus();
  });
  $('fechar-tipos').addEventListener('click', () => $('dlg-tipos').close());
  renderizarTipos();
  $('form').addEventListener('submit', enviarFormulario);
  $('btn-cancelar').addEventListener('click', cancelarEdicao);
  $('btn-limpar-cad').addEventListener('click', limparCadastro);
  $('btn-copiar-nome-cpf').addEventListener('click', copiarNomeCpf);
  $('f-vencimento').addEventListener('change', e => {
    $('f-analisar').value = e.target.value ? somarDias(e.target.value, DIAS_APOS_VENCIMENTO) : '';
  });
  $('f-cpf').addEventListener('input', e => { e.target.value = mascararCpf(e.target.value); });
  $('busca').addEventListener('input', () => { limparSelecao(); renderizar(); });
  $('filtro-situacao').addEventListener('change', () => { limparSelecao(); renderizar(); });
  $('btn-exportar').addEventListener('click', exportar);
  $('dia-atual').addEventListener('change', e => { diaAtual = e.target.value || hojeISO(); limparSelecao(); renderizar(); });
  $('dia-ant').addEventListener('click', () => { diaAtual = somarDias(diaAtual, -1); limparSelecao(); renderizar(); });
  $('dia-prox').addEventListener('click', () => { diaAtual = somarDias(diaAtual, 1); limparSelecao(); renderizar(); });
  $('dia-hoje').addEventListener('click', () => { diaAtual = hojeISO(); limparSelecao(); renderizar(); });
  const verTodas = () => { modoDia = false; limparSelecao(); renderizar(); };
  $('btn-todas').addEventListener('click', verTodas);
  $('btn-vazio-todas').addEventListener('click', verTodas);
  $('btn-voltar-dia').addEventListener('click', () => { modoDia = true; limparSelecao(); renderizar(); });
  $('btn-excel').addEventListener('click', gerarExcelDoDia);
  $('btn-importar').addEventListener('click', () => $('arq-importar').click());
  $('arq-importar').addEventListener('change', e => {
    const arq = e.target.files[0];
    e.target.value = '';
    if (!arq) return;
    arq.arrayBuffer().then(importar);
  });

  document.querySelectorAll('#tabela th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      ordem = { col: col, asc: ordem.col === col ? !ordem.asc : true };
      renderizar();
    });
  });

  $('adiar-cancelar').addEventListener('click', () => $('dlg-adiar').close());
  $('form-adiar').addEventListener('submit', ev => {
    ev.preventDefault();
    const t = tarefas.find(x => x.id === adiandoId);
    if (t) { t.analisarApos = $('adiar-data').value; salvar(); }
    $('dlg-adiar').close();
    renderizar();
  });

  prepararSetasSecoes();
  renderizar();
  // atualiza o painel se a página ficar aberta de um dia para o outro
  setInterval(renderizar, 10 * 60 * 1000);
}

// Setinha no canto direito da faixa azul de cada seção: recolhe e expande. A escolha fica guardada neste navegador (só ids das seções, sem dados pessoais).
const CHAVE_SECOES = 'controle-secoes-v1';
function prepararSetasSecoes() {
  let recolhidas = [];
  try { recolhidas = JSON.parse(localStorage.getItem(CHAVE_SECOES) || '[]'); } catch (e) { recolhidas = []; }
  document.querySelectorAll('main > section[id]').forEach(sec => {
    const botaoSeta = document.createElement('button');
    botaoSeta.type = 'button';
    botaoSeta.className = 'seta-secao';
    botaoSeta.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const aplicar = recolhida => {
      sec.classList.toggle('recolhida', recolhida);
      botaoSeta.setAttribute('aria-expanded', recolhida ? 'false' : 'true');
      botaoSeta.title = recolhida ? 'Expandir esta seção' : 'Recolher esta seção';
    };
    aplicar(recolhidas.includes(sec.id));
    botaoSeta.addEventListener('click', () => {
      const agora = !sec.classList.contains('recolhida');
      aplicar(agora);
      recolhidas = recolhidas.filter(id => id !== sec.id);
      if (agora) recolhidas.push(sec.id);
      try { localStorage.setItem(CHAVE_SECOES, JSON.stringify(recolhidas)); } catch (e) { /* ignora */ }
    });
    sec.insertBefore(botaoSeta, sec.firstChild);   // no começo, para não mudar quem é o último filho da seção
  });
}

iniciar();
