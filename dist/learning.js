// One immutable observation per submission, shared by the math, course and code views.
const Learning = (() => {
  const prefix = () => NoxelStorage.key("noxel-attempt:");
  const memory = new Map();
  window.addEventListener("noxel-learner", () => memory.clear());
  let lastTime = 0;
  function entries() {
    const all = new Map(memory);
    let size = 0;
    try { size = localStorage.length; } catch {}
    for (let i = 0; i < size; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix())) continue;
      try {
        const item = JSON.parse(localStorage.getItem(key));
        if (item?.event_id) all.set(item.event_id, item);
      } catch {}
    }
    return [...all.values()].sort((a,b) => a.at.localeCompare(b.at) || a.event_id.localeCompare(b.event_id));
  }
  function record(domain, skill, item, correct, guess, cause = "") {
    lastTime = Math.max(Date.now(), lastTime + 1);
    const event = {event_id: crypto.randomUUID(), at: new Date(lastTime).toISOString(), domain, skill,
      item: String(item).slice(0,240), correct, guess, cause};
    try { localStorage.setItem(prefix() + event.event_id, JSON.stringify(event)); }
    catch { memory.set(event.event_id, event); }
    window.dispatchEvent(new Event("noxel-attempt"));
  }
  function mathStats(topics) {
    const results = Object.fromEntries(topics.map(t => [t.id,{p:BKT.DEFAULTS.L0, tried:0, remaining:0, seen:new Set()}]));
    for (const e of entries()) {
      const s = results[e.skill];
      if (e.domain !== "math" || !s || s.seen.has(e.item)) continue;
      // Only the first unassisted response to a distinct example is evidence.
      s.seen.add(e.item);
      s.tried++;
      s.p=BKT.update(s.p,e.correct,{...BKT.DEFAULTS,G:e.guess});
      s.remaining=e.correct ? Math.max(0,s.remaining-1) : 2;
    }
    return results;
  }
  function recommend(topics,stats) {
    return topics.slice().sort((a,b) => {
      const x=stats[a.id],y=stats[b.id];
      return Number(y.remaining>0)-Number(x.remaining>0) || x.p-y.p || x.tried-y.tried;
    })[0];
  }
  return {entries,record,mathStats,recommend};
})();
