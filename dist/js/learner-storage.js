// The first learner keeps the original device history. Later accounts and guests
// use separate keys, including when two people share a browser.
(() => {
  const active = 'noxel.active-user';
  const first = 'noxel.original-user';
  function owner() {
    try { return localStorage.getItem(active) || ''; } catch { return ''; }
  }
  let tabOwner = owner();
  function key(name) {
    try {
      const original = localStorage.getItem(first);
      const id = tabOwner;
      return !original || id === original ? name : 'noxel.user.' + (id || 'guest') + '.' + name;
    } catch { return name; }
  }
  function activate(id) {
    id = id || '';
    try {
      if (id === owner() && id === tabOwner) return;
      tabOwner = id;
      if (id && !localStorage.getItem(first)) localStorage.setItem(first, id);
      if (id) localStorage.setItem(active, id);
      else localStorage.removeItem(active);
      window.dispatchEvent(new Event('noxel-learner'));
    } catch {}
  }
  window.NoxelStorage = { key, activate, owner };
  window.addEventListener('storage', e => { if (e.key === active) location.reload(); });
})();

// Копия прогресса в аккаунте (таблица noxel_progress): вошёл на другом устройстве — курс, задачи и итог
// мини-теста возвращаются. Гостям и без сети всё работает как раньше, только на этом устройстве.
(() => {
  const NAMES = ['algoquest-tasks', 'algoquest-player-v1', 'noxel-placement'];
  const STAMP = 'noxel-sync-stamp';
  const cfg = () => window.NoxelConfig || {};
  const read = name => { try { return localStorage.getItem(NoxelStorage.key(name)); } catch { return null; } };
  const write = (name, value) => { try { localStorage.setItem(NoxelStorage.key(name), value); } catch {} };
  function local() {
    const data = {};
    for (const n of NAMES) { const v = read(n); if (v && v.length < 80000) data[n] = v; }
    return data;
  }
  // Сколько в копии сделано: ответы на задачи, победы в курсе, мини-тест. Более полную копию не затирает более бедная.
  function weight(data) {
    let n = data['noxel-placement'] ? 1 : 0;
    try { n += Object.values(JSON.parse(data['algoquest-tasks'] || '{}').answers || {}).flat().length; } catch {}
    try { n += Object.keys(JSON.parse(data['algoquest-player-v1'] || '{}').wins || {}).length; } catch {}
    return n;
  }
  async function call(method, query, body, keepalive) {
    if (!window.NoxelAuth || !cfg().supabaseUrl) return null;
    const { data } = await NoxelAuth.getSession();
    const s = data && data.session;
    if (!s || !s.user || s.user.is_anonymous || s.user.id !== NoxelStorage.owner()) return null;
    const r = await fetch(cfg().supabaseUrl.replace(/\/$/, '') + '/rest/v1/noxel_progress' + query, { method, keepalive,
      headers: { apikey: cfg().publishableKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: body ? JSON.stringify({ user_id: s.user.id, ...body }) : undefined });
    if (!r.ok) throw new Error('sync ' + r.status);
    return method === 'GET' ? r.json() : true;
  }
  let known = null; // снимок, который уже лежит в аккаунте
  async function push(keepalive) {
    const data = local();
    if (!weight(data)) return;
    const stamp = Number(read(STAMP)) || Date.now();
    write(STAMP, String(stamp));
    if (await call('POST', '?on_conflict=user_id', { data, stamp }, keepalive)) known = JSON.stringify(data);
  }
  async function pull() {
    const rows = await call('GET', '?select=data,stamp');
    if (!rows) return;
    const remote = rows[0], mine = local(), stamp = Number(read(STAMP)) || 0;
    if (!remote || !remote.data) return push();
    if (JSON.stringify(mine) === JSON.stringify(remote.data)) { write(STAMP, String(remote.stamp)); known = JSON.stringify(mine); return; }
    if (remote.stamp > stamp && weight(remote.data) >= weight(mine)) {
      for (const n of NAMES) if (typeof remote.data[n] === 'string') write(n, remote.data[n]);
      write(STAMP, String(remote.stamp));
      known = JSON.stringify(local());
      // Экран нарисован по старым данным: перерисовываем один раз, но не посреди входа и мини-теста.
      let shown = '';
      try { shown = sessionStorage.getItem(STAMP); sessionStorage.setItem(STAMP, String(remote.stamp)); } catch {}
      if (shown !== String(remote.stamp) && !document.querySelector('.ob')) location.reload();
      return;
    }
    write(STAMP, String(Math.max(stamp, Date.now())));
    return push();
  }
  let seen = null, timer = 0;
  function tick(keepalive) {
    if (known === null) return;
    const now = JSON.stringify(local());
    if (now === known) return;
    if (now !== seen) { seen = now; write(STAMP, String(Date.now())); }
    push(keepalive).catch(() => {});
  }
  // Прогресс меняется только после действий ученика: проверяем вскоре после клика, клавиши или ответа.
  const later = () => { clearTimeout(timer); timer = setTimeout(tick, 1500); };
  const start = () => { known = null; pull().then(() => { if (known === null) known = JSON.stringify(local()); }).catch(() => {}); };
  window.addEventListener('load', start);
  window.addEventListener('noxel-learner', start);
  window.addEventListener('pagehide', () => tick(true));
  for (const type of ['click', 'keydown', 'noxel-attempt']) window.addEventListener(type, later, true);
  window.NoxelSync = { pull: start, push };
})();
