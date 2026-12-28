'use strict';

/* Sincronização entre computadores por um arquivo .json numa pasta do OneDrive.
   Junta (mescla) o que está no navegador com o que está no arquivo e grava o resultado nos dois lugares.
   Para cada tarefa vale a versão alterada por último ("alteradoEm"); exclusões são lembradas para valerem nos dois lados.
   Usa as variáveis e funções do app.js (filas, CHAVE, lerJson, aplicarSincronia...). Carregar depois dele. */
(function () {
  const ARQUIVO_SUGERIDO = 'tarefas-sincronizacao.json';
  const TIPOS_ARQ = [{ description: 'Arquivo de sincronização (JSON)', accept: { 'application/json': ['.json'] } }];
  const suporta = 'showOpenFilePicker' in window && 'showSaveFilePicker' in window && 'indexedDB' in window;
  const q = id => document.getElementById(id);

  // chaves do gerador de textos (textos.js)
  const CH_MODELOS = 'exigdesp.v1.modelos';
  const CH_ESPECIES = 'exigdesp.v1.especies';
  const CH_CAMPOS = 'exigdesp.v1.campos';   // campos {{...}} dos modelos: {lista, em}; vale o mais recente
  const CH_MODELOS_REM = 'exigdesp.v1.removidos';   // modelos excluídos (id -> momento)
  const tsModelo = m => Date.parse(m.atualizadoEm) || 0;

  let handle = null;
  let ocupado = false;
  let repetir = false;
  let temporizador = null;
  let ultimaSinc = 0;

  /* ---------- guarda o vínculo com o arquivo (IndexedDB) ---------- */
  function abrirBanco() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('controle-tarefas-sinc', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function banco(modo, fn) {
    const db = await abrirBanco();
    return new Promise((res, rej) => {
      const r = fn(db.transaction('kv', modo).objectStore('kv'));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  const guardarVinculo = h => banco('readwrite', s => s.put(h, 'arquivo'));
  const lerVinculo = () => banco('readonly', s => s.get('arquivo'));
  const apagarVinculo = () => banco('readwrite', s => s.delete('arquivo'));

  /* ---------- mensagens ---------- */
  function status(texto) { q('sinc-status').textContent = texto; }
  function hora() { return new Date().toTimeString().slice(0, 5); }

  /* ---------- estado local e mesclagem ---------- */
  function estadoLocal() {
    const t = {}, r = {};
    filas.lista.forEach(f => {
      t[f.id] = lerJson(CHAVE + ':' + f.id, []);
      r[f.id] = lerJson(CHAVE_REMOVIDAS + ':' + f.id, {});
    });
    return {
      versao: 1,
      filas: filas.lista.map(f => ({ id: f.id, nome: f.nome, nomeEm: f.nomeEm || 0 })),
      filasRemovidas: Object.assign({}, filas.removidas),
      tarefas: t,
      removidas: r,
      tipos: lerJson(CHAVE_TIPOS, []),
      situacoes: lerJson(CHAVE_SIT, []),
      modelos: lerJson(CH_MODELOS, []),
      modelosRemovidos: lerJson(CH_MODELOS_REM, {}),
      especiesModelos: lerJson(CH_ESPECIES, []),
      camposModelos: lerJson(CH_CAMPOS, null)
    };
  }

  function estadoVazio() {
    return { versao: 1, filas: [], filasRemovidas: {}, tarefas: {}, removidas: {}, tipos: [], situacoes: [],
             modelos: [], modelosRemovidos: {}, especiesModelos: [], camposModelos: null };
  }

  function validar(d) {
    return d && typeof d === 'object' && Array.isArray(d.filas) && d.tarefas && typeof d.tarefas === 'object';
  }

  function maxMapas(a, b) {
    const r = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => { r[k] = Math.max(r[k] || 0, b[k]); });
    return r;
  }

  function mesclar(a, b) {
    const res = { versao: 1 };
    res.filasRemovidas = maxMapas(a.filasRemovidas, b.filasRemovidas);

    // filas: união por id; o nome mais recente vence; filas excluídas em qualquer lado saem
    const porId = new Map();
    a.filas.concat(b.filas).forEach(f => {
      const atual = porId.get(f.id);
      if (!atual) porId.set(f.id, { id: f.id, nome: f.nome, nomeEm: f.nomeEm || 0 });
      else if ((f.nomeEm || 0) > atual.nomeEm) { atual.nome = f.nome; atual.nomeEm = f.nomeEm || 0; }
    });
    res.filas = Array.from(porId.values()).filter(f => !res.filasRemovidas[f.id]);

    res.tarefas = {};
    res.removidas = {};
    res.filas.forEach(f => {
      const rem = maxMapas((a.removidas || {})[f.id], (b.removidas || {})[f.id]);
      const mapa = new Map();
      ((a.tarefas || {})[f.id] || []).concat(((b.tarefas || {})[f.id] || [])).forEach((t, i, todas) => {
        const atual = mapa.get(t.id);
        // a primeira ocorrência é a local (a lista local vem primeiro); em empate fica a local
        if (!atual || (t.alteradoEm || 0) > (atual.alteradoEm || 0)) mapa.set(t.id, t);
      });
      let lista = [];
      mapa.forEach((t, id) => {
        if (rem[id] && rem[id] >= (t.alteradoEm || 0)) return;   // excluída depois da última alteração
        lista.push(t);
      });
      // Tarefas repetidas (mesma Data, Tarefa, CPF, NB e Situação, mas ids diferentes, como acontece quando o mesmo CSV é importado
      // nos dois computadores): fica uma só, a alterada por último; em empate, a de menor id (assim os dois lados escolhem
      // a mesma). As outras entram na lista de excluídas para não voltarem.
      const grupos = new Map();
      lista.forEach(t => {
        if (!t.tarefa) return;
        // CPF e NB só pelos números (a mesma tarefa pode estar com ou sem pontos e traço) e Situação sem diferenciar maiúsculas
        const dig = v => String(v || '').replace(/\D/g, '');
        const k = [t.data, String(t.tarefa).trim(), dig(t.cpf), dig(t.nb), String(t.situacao || '').trim().toLowerCase()].join('|');
        if (!grupos.has(k)) grupos.set(k, []);
        grupos.get(k).push(t);
      });
      const repetidas = new Set();
      const agora = Date.now();
      grupos.forEach(g => {
        if (g.length < 2) return;
        g.sort((p, q) => ((q.alteradoEm || 0) - (p.alteradoEm || 0)) || (p.id < q.id ? -1 : 1));
        g.slice(1).forEach(t => { repetidas.add(t.id); rem[t.id] = Math.max(rem[t.id] || 0, agora); });
      });
      if (repetidas.size) lista = lista.filter(t => !repetidas.has(t.id));
      res.tarefas[f.id] = lista;
      res.removidas[f.id] = rem;
    });

    // tipos de tarefa e situações: só somam (exclusões feitas num lado não são levadas ao outro)
    const tipos = new Map();
    (a.tipos || []).concat(b.tipos || []).forEach(t => {
      const k = normalizar(t.tipo);
      if (!tipos.has(k)) tipos.set(k, t);
    });
    res.tipos = Array.from(tipos.values());
    const sit = [];
    (a.situacoes || []).concat(b.situacoes || []).forEach(s => { if (!sit.includes(s)) sit.push(s); });
    res.situacoes = sit;

    // modelos de exigências e despachos: vale o de "atualizadoEm" mais recente; exclusões valem nos dois lados
    res.modelosRemovidos = maxMapas(a.modelosRemovidos, b.modelosRemovidos);
    const modelos = new Map();
    (a.modelos || []).concat(b.modelos || []).forEach(m => {
      const atual = modelos.get(m.id);
      if (!atual || tsModelo(m) > tsModelo(atual)) modelos.set(m.id, m);
    });
    res.modelos = Array.from(modelos.values()).filter(m => {
      const rem = res.modelosRemovidos[m.id];
      return !(rem && rem >= tsModelo(m));
    });
    const esp = new Map();
    (a.especiesModelos || []).concat(b.especiesModelos || []).forEach(e => { if (!esp.has(e.codigo)) esp.set(e.codigo, e); });
    res.especiesModelos = Array.from(esp.values());
    // lista de campos dos modelos: vale a alterada por último (como inclui exclusões e renomeações, não dá para somar)
    const ca = a.camposModelos, cb = b.camposModelos;
    res.camposModelos = ca && cb ? ((cb.em || 0) > (ca.em || 0) ? cb : ca) : (ca || cb || null);
    return res;
  }

  // forma estável para comparar dois estados (ignora a ordem das listas)
  function canonico(x) {
    if (Array.isArray(x)) {
      return x.map(canonico).sort((p, r) => {
        const u = JSON.stringify(p), v = JSON.stringify(r);
        return u < v ? -1 : (u > v ? 1 : 0);
      });
    }
    if (x && typeof x === 'object') {
      const o = {};
      Object.keys(x).sort().forEach(k => { o[k] = canonico(x[k]); });
      return o;
    }
    return x;
  }
  const igual = (x, y) => JSON.stringify(canonico(x)) === JSON.stringify(canonico(y));

  function contar(antes, depois) {
    let novas = 0, atualizadas = 0, removidas = 0;
    Object.keys(depois.tarefas).forEach(fid => {
      const ant = new Map(((antes.tarefas || {})[fid] || []).map(t => [t.id, t]));
      depois.tarefas[fid].forEach(t => {
        const a = ant.get(t.id);
        if (!a) novas++;
        else if ((a.alteradoEm || 0) !== (t.alteradoEm || 0)) atualizadas++;
        ant.delete(t.id);
      });
      removidas += ant.size;
    });
    return { novas, atualizadas, removidas };
  }

  // grava o estado mesclado no navegador, nas mesmas chaves que o app.js usa
  function gravarLocal(res) {
    const velhas = filas.lista.map(f => f.id);
    res.filas.forEach(f => {
      localStorage.setItem(CHAVE + ':' + f.id, JSON.stringify(res.tarefas[f.id]));
      localStorage.setItem(CHAVE_REMOVIDAS + ':' + f.id, JSON.stringify(res.removidas[f.id]));
    });
    velhas.filter(id => !res.filas.some(f => f.id === id)).forEach(id => {
      localStorage.removeItem(CHAVE + ':' + id);
      localStorage.removeItem(CHAVE_REMOVIDAS + ':' + id);
    });
    const atual = res.filas.some(f => f.id === filas.atual) ? filas.atual : res.filas[0].id;
    localStorage.setItem(CHAVE_FILAS, JSON.stringify({ lista: res.filas, atual: atual, removidas: res.filasRemovidas }));
    localStorage.setItem(CHAVE_TIPOS, JSON.stringify(res.tipos));
    localStorage.setItem(CHAVE_SIT, JSON.stringify(res.situacoes));
    localStorage.setItem(CH_MODELOS, JSON.stringify(res.modelos));
    localStorage.setItem(CH_MODELOS_REM, JSON.stringify(res.modelosRemovidos));
    localStorage.setItem(CH_ESPECIES, JSON.stringify(res.especiesModelos));
    if (res.camposModelos) localStorage.setItem(CH_CAMPOS, JSON.stringify(res.camposModelos));
  }

  async function gravarArquivo(res) {
    const w = await handle.createWritable();
    await w.write(JSON.stringify(Object.assign({}, res, { salvoEm: Date.now() })));
    await w.close();
  }

  /* ---------- vínculo ---------- */
  async function vincular(h) {
    if (await h.requestPermission({ mode: 'readwrite' }) !== 'granted') {
      alert('Sem permissão para usar o arquivo.');
      return false;
    }
    handle = h;
    await guardarVinculo(h);
    atualizarInfo();
    return true;
  }

  function fecharDialogos() {
    ['dlg-sinc', 'dlg-inicio'].forEach(id => { const d = q(id); if (d && d.open) d.close(); });
  }

  // aviso de boas-vindas: aparece a cada abertura enquanto não houver arquivo vinculado ("Agora não" só fecha)
  function avisoInicio() {
    const d = q('dlg-inicio');
    if (!d || !d.showModal || d.open) return;
    q('inicio-com').hidden = !suporta;
    q('inicio-sem').hidden = suporta;
    d.showModal();
  }

  async function escolherExistente() {
    try {
      const [h] = await window.showOpenFilePicker({ types: TIPOS_ARQ });
      if (await vincular(h)) { fecharDialogos(); await sincronizar(true); }
    } catch (e) { /* cancelado */ }
  }

  async function criarNovo() {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: ARQUIVO_SUGERIDO, types: TIPOS_ARQ });
      if (await vincular(h)) { fecharDialogos(); await sincronizar(true); }
    } catch (e) { /* cancelado */ }
  }

  async function desvincular() {
    if (!confirm('Desvincular o arquivo? As tarefas continuam neste navegador, mas deixam de ser sincronizadas.')) return;
    handle = null;
    try { await apagarVinculo(); } catch (e) { /* ignora */ }
    atualizarInfo();
    status('Sem arquivo vinculado');
  }

  function atualizarInfo() {
    q('sinc-info').textContent = handle
      ? 'Arquivo vinculado: ' + handle.name
      : 'Nenhum arquivo vinculado. Escolha o arquivo que já existe na pasta do OneDrive (em casa, o mesmo arquivo) ou crie um novo.';
    q('sinc-desvincular').hidden = !handle;
  }

  /* ---------- sincronizar ---------- */
  // manual = true quando veio do clique no botão (pode pedir permissão e mostrar avisos)
  async function sincronizar(manual) {
    if (!suporta) {
      if (manual) alert('A sincronização funciona só no Chrome e no Edge.');
      return;
    }
    if (ocupado) { repetir = true; return; }
    if (!handle) {
      if (manual) { atualizarInfo(); q('dlg-sinc').showModal(); }
      return;
    }
    ocupado = true;
    try {
      let perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        if (!manual) { status('Clique em Sincronizar para reconectar'); return; }
        perm = await handle.requestPermission({ mode: 'readwrite' });
        if (perm !== 'granted') { status('Sem permissão para o arquivo'); return; }
      }
      status('Sincronizando...');
      const arquivo = await handle.getFile();
      const texto = await arquivo.text();
      let remoto = estadoVazio();
      if (texto.trim()) {
        try { remoto = JSON.parse(texto); } catch (e) { remoto = null; }
        if (!validar(remoto)) {
          // não sobrescreve um arquivo que não entendemos
          status('Arquivo inválido');
          if (manual) alert('O arquivo vinculado não é um arquivo de sincronização válido. Nada foi alterado.');
          return;
        }
      }
      const local = estadoLocal();
      const res = mesclar(local, remoto);
      if (!igual(local, res)) {
        gravarLocal(res);
        aplicarSincronia();
        if (window.Textos && window.Textos.recarregar) window.Textos.recarregar();
      }
      if (!igual(remoto, res)) await gravarArquivo(res);
      ultimaSinc = Date.now();
      const c = contar(local, res);
      const partes = [];
      if (c.novas) partes.push(c.novas + (c.novas === 1 ? ' nova' : ' novas'));
      if (c.atualizadas) partes.push(c.atualizadas + (c.atualizadas === 1 ? ' atualizada' : ' atualizadas'));
      if (c.removidas) partes.push(c.removidas + (c.removidas === 1 ? ' removida' : ' removidas'));
      status('Sincronizado às ' + hora() + (partes.length ? ' (' + partes.join(', ') + ')' : ''));
    } catch (e) {
      status('Falha ao sincronizar');
      if (manual) alert('Não foi possível sincronizar. O arquivo pode ter sido movido, apagado ou estar em uso.\nSuas tarefas continuam salvas neste navegador.');
    } finally {
      ocupado = false;
      if (repetir) { repetir = false; agendar(); }
    }
  }

  // chamado pelo app.js depois de cada alteração
  function agendar() {
    if (!handle) return;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => sincronizar(false), 2500);
  }

  async function iniciar() {
    q('btn-sincronizar').addEventListener('click', () => sincronizar(true));
    q('sinc-status').addEventListener('click', () => { atualizarInfo(); q('dlg-sinc').showModal(); });
    q('sinc-existente').addEventListener('click', escolherExistente);
    q('sinc-novo').addEventListener('click', criarNovo);
    q('sinc-desvincular').addEventListener('click', desvincular);
    q('sinc-fechar').addEventListener('click', () => q('dlg-sinc').close());
    q('inicio-novo').addEventListener('click', criarNovo);
    q('inicio-existente').addEventListener('click', escolherExistente);
    q('inicio-depois').addEventListener('click', () => q('dlg-inicio').close());
    q('inicio-depois2').addEventListener('click', () => q('dlg-inicio').close());
    q('inicio-csv').addEventListener('click', () => { q('dlg-inicio').close(); q('btn-exportar').click(); });
    atualizarInfo();
    if (!suporta) { status('Sincronização só no Chrome/Edge'); avisoInicio(); return; }
    try { handle = (await lerVinculo()) || null; } catch (e) { handle = null; }
    atualizarInfo();
    if (!handle) { status('Sem arquivo vinculado'); avisoInicio(); return; }
    sincronizar(false);
    // o OneDrive atualiza o arquivo em segundo plano: ao voltar para a janela, confere de novo
    window.addEventListener('focus', () => {
      if (handle && Date.now() - ultimaSinc > 30000) sincronizar(false);
    });
  }

  window.Sinc = { agendar: agendar, sincronizar: sincronizar };
  iniciar();
})();
