// Bayesian Knowledge Tracing (Corbett & Anderson, 1994).
// Для каждого навыка храним P(L) — вероятность, что ученик им владеет.
(function (root) {
  'use strict';

  // L0 — начальное знание, T — вероятность научиться после попытки,
  // S — ошибся, хотя знает (slip). G (guess) зависит от числа вариантов: 1 / n.
  // R — вероятность, что ученик просто помнит ответ, который ему уже показали.
  const DEFAULTS = { L0: 0.3, T: 0.15, S: 0.1, R: 0.8 };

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

  // Повтор задачи, ответ на которую уже показан: с вероятностью R ученик ответит верно по памяти,
  // и только иначе ответ зависит от знания. Верный ответ почти ничего не доказывает,
  // а неверный остаётся таким же сильным сигналом, как в первый раз.
  function afterReveal(p) {
    return { ...p, G: p.R + (1 - p.R) * p.G, S: (1 - p.R) * p.S };
  }

  // Освоение по навыкам из лога ответов. entries: [{skill, correct, optionsCount, seen}]
  // seen — ученик уже отвечал на эту же задачу и видел правильный ответ.
  function mastery(entries, skills, params) {
    const p = { ...DEFAULTS, ...(params || {}) };
    const m = {};
    for (const s of skills) m[s] = p.L0;
    for (const e of entries) {
      if (!(e.skill in m)) continue;
      const q = { ...p, G: guessFor(e.optionsCount) };
      m[e.skill] = update(m[e.skill], e.correct, e.seen ? afterReveal(q) : q);
    }
    return m;
  }

  function weakest(m) {
    return Object.keys(m).reduce((a, b) => (m[b] < m[a] ? b : a));
  }

  const api = { DEFAULTS, guessFor, update, afterReveal, mastery, weakest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BKT = api;
})(this);
