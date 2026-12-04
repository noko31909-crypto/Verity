// Bayesian Knowledge Tracing (Corbett & Anderson, 1994).
// Для каждого навыка храним P(L) — вероятность, что ученик им владеет.
(function (root) {
  'use strict';

  // L0 — начальное знание, T — вероятность научиться после попытки,
  // S — ошибся, хотя знает (slip). G (guess) зависит от числа вариантов: 1 / n.
  const DEFAULTS = { L0: 0.3, T: 0.15, S: 0.1 };

  function guessFor(optionsCount) {
    return 1 / optionsCount;
  }

  // Один шаг BKT: апостериорная вероятность по ответу + переход «научился».
  function update(pL, correct, p) {
    const { S, G, T } = p;
    const posterior = correct
      ? (pL * (1 - S)) / (pL * (1 - S) + (1 - pL) * G)
      : (pL * S) / (pL * S + (1 - pL) * (1 - G));
    return posterior + (1 - posterior) * T;
  }

  // Освоение по навыкам из лога ответов. entries: [{skill, correct, optionsCount}]
  function mastery(entries, skills, params) {
    const p = { ...DEFAULTS, ...(params || {}) };
    const m = {};
    for (const s of skills) m[s] = p.L0;
    for (const e of entries) {
      if (!(e.skill in m)) continue;
      m[e.skill] = update(m[e.skill], e.correct, { ...p, G: guessFor(e.optionsCount) });
    }
    return m;
  }

  function weakest(m) {
    return Object.keys(m).reduce((a, b) => (m[b] < m[a] ? b : a));
  }

  const api = { DEFAULTS, guessFor, update, mastery, weakest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BKT = api;
})(this);
