// «Покажи по шагам»: пошаговое выполнение задачи для визуализатора.
(function (root) {
  'use strict';

  function trace(task) {
    const p = task.params;
    if (task.type === 'assign') {
      return [
        { line: `x = ${p.a}`, vars: { x: p.a }, note: `В x записали ${p.a}.` },
        { line: `x = x + ${p.b}`, vars: { x: p.a }, note: `Справа считаем x + ${p.b} = ${p.a} + ${p.b} = ${p.a + p.b}.` },
        { line: `x = x + ${p.b}`, vars: { x: p.a + p.b }, note: `Результат ${p.a + p.b} записали обратно в x. Старое значение ${p.a} стёрто.` }
      ];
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
