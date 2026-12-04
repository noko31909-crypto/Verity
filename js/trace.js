// «Покажи по шагам»: пошаговое выполнение задачи для визуализатора.
(function (root) {
  'use strict';

  function trace(task) {
    const p = task.params;
    if (task.type === 'assign') {
      let x = p.a;
      const steps = [{ line: `x = ${x}`, vars: { x }, note: `В x записали ${x}.` }];
      for (const [op, v] of p.ops || [['+', p.b]]) {
        const old = x, line = `x = x ${op} ${v}`;
        x = op === '+' ? x + v : x * v;
        steps.push(
          { line, vars: { x: old }, note: `Справа считаем x ${op} ${v} = ${old} ${op} ${v} = ${x}.` },
          { line, vars: { x }, note: `Результат ${x} записали обратно в x. Старое значение ${old} стёрто.` });
      }
      return steps;
    }
    if (task.type === 'loop') {
      const steps = [];
      let total = 0;
      for (let i = 1; i <= p.n; i++) {
        total += p.k;
        steps.push({ line: `повтор ${i} из ${p.n}`, vars: { 'повтор': i, 'сигналов': total },
          bells: p.k, note: `Повтор ${i}: ${p.k === 1 ? 'один сигнал' : p.k + ' сигнала'}. Всего ${total}.` });
      }
      return steps;
    }
    if (task.type === 'compare') {
      const sign = p.op === '>=' ? '≥' : '>';
      const check = s => (p.op === '>=' ? s >= p.t : s > p.t);
      return [p.t - 1, p.t, p.t + 1].map(s => ({
        line: `${s} ${sign} ${p.t}`, value: s, pass: check(s), highlight: s === p.score,
        note: `${s} ${sign} ${p.t} — ${check(s) ? 'верно → Зачёт' : 'неверно → Незачёт'}.`
      }));
    }
    return [];
  }

  const api = { trace };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Trace = api;
})(this);
