(() => {
  const find = id => document.getElementById(id);
  const dialog = find('sync-dialog');
  const keyName = 'corpo-forte-sync-key';
  const baseName = 'corpo-forte-sync-base';
  const snapshot = ({ drafts, ...data }) => ({ ...data, drafts: {} });
  const canonical = value => JSON.stringify(value, (_, item) =>
    isObject(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item
  );
  const same = (a, b) => canonical(a) === canonical(b);
  let key = localStorage.getItem(keyName) || '';
  let base = readBase();
  let conflict;
  let busy = false;
  let again = false;
  let applying = false;
  let timer;
  let message = key ? 'Pronto para sincronizar.' : 'Digite a chave pessoal configurada na Vercel.';

  function readBase() {
    try { return JSON.parse(localStorage.getItem(baseName)); }
    catch { return null; }
  }

  function show(text = message) {
    message = text;
    find('sync-status').textContent = message;
    find('sync-pair').hidden = Boolean(key);
    find('sync-linked').hidden = !key;
    find('sync-conflict').hidden = !conflict;
    find('open-sync').textContent = conflict ? 'Sincronização pendente' : 'Sincronização';
    for (const id of ['sync-now', 'sync-unpair', 'sync-use-cloud', 'sync-use-local']) find(id).disabled = busy;
  }

  function remember(data) {
    localStorage.setItem(baseName, JSON.stringify(data));
    base = data;
  }

  async function request(method = 'GET', data) {
    const response = await fetch('/api/sync', {
      method,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: data && JSON.stringify(data)
    });
    if (!response.ok) {
      const error = new Error('sync');
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function normalize(remote) {
    if (remote.snapshot?.plan) remote.snapshot.plan = withABStages(remote.snapshot.plan);
    if (!Number.isInteger(remote.revision) || remote.revision < 0 ||
        (remote.revision === 0 ? remote.snapshot !== null : !validBackup(remote.snapshot))) {
      throw new Error('Dados da nuvem incompatíveis com esta versão.');
    }
    return remote;
  }

  function apply(data) {
    applying = true;
    try {
      if (!commit({ ...data, drafts: state.drafts })) throw new Error('Falha ao salvar localmente.');
      render();
    } finally { applying = false; }
  }

  function mergeAppendOnly(local, remote, baseline, identity) {
    const left = new Map(local.map(item => [identity(item), item]));
    const right = new Map(remote.map(item => [identity(item), item]));
    for (const item of baseline) {
      const id = identity(item);
      if (!same(item, left.get(id)) || !same(item, right.get(id))) return null;
    }
    for (const [id, item] of left) {
      if (right.has(id) && !same(item, right.get(id))) return null;
      right.set(id, item);
    }
    return [...right.values()].sort((a, b) => a.date.localeCompare(b.date));
  }

  function merge(local, remote, baseline) {
    const result = { ...remote };
    for (const field of Object.keys(local)) {
      if (same(local[field], remote[field])) continue;
      if (same(baseline[field], remote[field])) result[field] = local[field];
      else if (!same(baseline[field], local[field])) {
        if (field === 'sessions') {
          result.sessions = mergeAppendOnly(local.sessions, remote.sessions, baseline.sessions, s => s.key);
          if (!result.sessions) return null;
        } else if (field === 'upgrades') {
          result.upgrades = mergeAppendOnly(local.upgrades, remote.upgrades, baseline.upgrades, canonical);
          if (!result.upgrades) return null;
        } else return null;
      }
    }
    return validBackup(result) ? result : null;
  }

  async function write(data, revision) {
    const saved = await request('PUT', { revision, snapshot: data });
    return { revision: saved.revision, snapshot: data };
  }

  async function reconcile(preference) {
    const remote = normalize(await request());
    const local = snapshot(state);
    if (preference && (!conflict || remote.revision !== conflict.revision)) preference = undefined;
    conflict = null;
    if (!remote.snapshot) {
      remember(await write(local, 0));
    } else if (same(local, remote.snapshot)) {
      remember(remote);
    } else if (preference === 'cloud' || same(local, base?.snapshot) || (!base && same(local, emptyState()))) {
      apply(remote.snapshot);
      remember(remote);
    } else if (preference === 'local' || same(remote.snapshot, base?.snapshot)) {
      remember(await write(local, remote.revision));
    } else {
      const combined = base && merge(local, remote.snapshot, base.snapshot);
      if (!combined) {
        conflict = remote;
        show('Há versões diferentes neste aparelho e na nuvem. Exporte um backup antes de escolher qual versão manter.');
        return;
      }
      const saved = await write(combined, remote.revision);
      if (same(local, snapshot(state))) apply(combined);
      else {
        const updated = merge(snapshot(state), combined, local);
        if (updated) {
          apply(updated);
          again = !same(updated, combined);
        }
        else {
          conflict = saved;
          show('O histórico mudou durante a sincronização. Exporte um backup antes de escolher qual versão manter.');
          return;
        }
      }
      remember(saved);
    }
    show('Sincronizado às ' + new Date().toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) + '.');
  }

  async function synchronize(preference) {
    if (!key) return;
    if (conflict && !preference) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) { show('Sem conexão. Os dados continuam neste aparelho.'); return; }
    busy = true;
    show('Sincronizando…');
    try {
      try { await reconcile(preference); }
      catch (error) {
        if (error.status !== 409) throw error;
        await reconcile();
      }
    } catch (error) {
      if (error.status === 401) {
        key = '';
        localStorage.removeItem(keyName);
        show('Chave pessoal inválida. Confira o valor configurado na Vercel.');
      } else if (error.status === 503 || error.status === 502 || error.status === 404) {
        show('A sincronização está indisponível. Confira as variáveis da Vercel e a tabela do Supabase.');
      } else if (error.status === 413) {
        show('O histórico excedeu o limite da sincronização. Exporte um backup para guardar os registros.');
      } else {
        show('Não foi possível sincronizar. Os dados deste aparelho continuam salvos.');
      }
    } finally {
      busy = false;
      show();
      if (again) {
        again = false;
        if (!conflict) queue();
      }
    }
  }

  function queue() {
    if (!key || applying || conflict) return;
    clearTimeout(timer);
    timer = setTimeout(() => synchronize(), 500);
  }

  find('open-sync').onclick = () => {
    dialog.showModal();
    if (!conflict) synchronize();
  };
  find('sync-pair').onsubmit = event => {
    event.preventDefault();
    key = find('sync-key').value.trim();
    if (key.length < 24) { key = ''; show('Use a chave pessoal configurada na Vercel, com pelo menos 24 caracteres.'); return; }
    localStorage.setItem(keyName, key);
    find('sync-key').value = '';
    synchronize();
  };
  find('sync-now').onclick = () => synchronize();
  find('sync-unpair').onclick = () => {
    key = '';
    conflict = null;
    localStorage.removeItem(keyName);
    show('Aparelho desvinculado. Os dados locais continuam salvos.');
  };
  find('sync-use-cloud').onclick = () => {
    if (confirm('Substituir a versão deste aparelho pela versão da nuvem?')) synchronize('cloud');
  };
  find('sync-use-local').onclick = () => {
    if (confirm('Substituir a versão da nuvem pelos dados deste aparelho?')) synchronize('local');
  };
  let observed = canonical(snapshot(state));
  window.addEventListener('corpo-forte-saved', () => {
    const current = canonical(snapshot(state));
    if (current !== observed) { observed = current; queue(); }
  });
  window.addEventListener('online', queue);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) queue();
  });
  show();
  queue();
})();
