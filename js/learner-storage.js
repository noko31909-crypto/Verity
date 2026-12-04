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
