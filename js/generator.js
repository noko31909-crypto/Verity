// Генератор новых задач под навык. Ответ всегда вычисляется кодом,
// неверные варианты строятся из типичных заблуждений.
(function (root) {
  'use strict';

  // Детерминированный ГПСЧ (mulberry32): тесты воспроизводимы по seed.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function int(r, min, max) {
    return min + Math.floor(r() * (max - min + 1));
  }

  function shuffle(arr, r) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function genAssign(r) {
    // b ≥ 3 гарантирует, что a, a + b и a · b различны.
    const a = int(r, 2, 9), b = int(r, 3, 9);
    const answer = String(a + b);
    const mis = {
      [String(a)]: { code: 'assign-no-change', title: 'Кажется, что присваивание не меняет переменную',
        hint: `Сначала считаем x + ${b} = ${a + b}, потом записываем результат обратно в x.` },
      [String(a * b)]: { code: 'assign-wrong-op', title: 'Перепутана операция',
        hint: `В команде «+», а не «×»: ${a} + ${b} = ${a + b}.` }
    };
    return {
      skill: 'assign', type: 'assign', params: { a, b },
      q: `x = ${a}, затем x = x + ${b}. Чему равно x?`,
      options: shuffle([answer, String(a), String(a * b)], r),
      answer, misconceptions: mis,
      explain: `К прежнему значению ${a} прибавили ${b}: x = ${a + b}.`
    };
  }

  function genLoop(r) {
    // n ≥ 3, чтобы k и (n − 1) · k не совпали.
    const n = int(r, 3, 7), k = int(r, 1, 3);
    const answer = String(n * k);
    const body = k === 1 ? 'подать сигнал' : `подать сигнал ${k} раза`;
    const mis = {
      [String(k)]: { code: 'loop-once', title: 'Кажется, что тело цикла выполняется один раз',
        hint: `Тело цикла выполняется на каждом из ${n} повторов.` },
      [String((n - 1) * k)]: { code: 'loop-off-by-one', title: 'Ошибка на единицу (off-by-one)',
        hint: `Повторов ровно ${n}, не ${n - 1}. Посчитайте их по одному.` }
    };
    return {
      skill: 'loop', type: 'loop', params: { n, k },
      q: `Сколько сигналов прозвучит по команде «повторить ${n} раз: ${body}»?`,
      options: shuffle([answer, String(k), String((n - 1) * k)], r),
      answer, misconceptions: mis,
      explain: `${n} повторов × ${k} сигн. = ${n * k}.`
    };
  }

  function genCompare(r) {
    const op = r() < 0.5 ? '>=' : '>';
    const t = 50 + 5 * int(r, 0, 8);
    const score = t + int(r, -1, 1); // граничные случаи: t − 1, t, t + 1
    const pass = op === '>=' ? score >= t : score > t;
    const sign = op === '>=' ? '≥' : '>';
    const answer = pass ? 'Зачёт' : 'Незачёт';
    const wrong = pass ? 'Незачёт' : 'Зачёт';
    let m;
    if (score === t) {
      m = op === '>='
        ? { code: 'compare-strict', title: 'Знак ≥ перепутан со знаком >', hint: `≥ включает равенство: ${score} ≥ ${t} — верно.` }
        : { code: 'compare-inclusive', title: 'Знак > перепутан со знаком ≥', hint: `> не включает равенство: ${score} > ${t} — неверно.` };
    } else {
      m = { code: 'compare-misread', title: 'Числа сравнены неверно',
        hint: `Сравните ${score} и ${t}: ${score} ${score > t ? 'больше' : 'меньше'} ${t}.` };
    }
    return {
      skill: 'compare', type: 'compare', params: { op, t, score },
      q: `Зачёт дают при балле ${sign} ${t}. Что получит ученик с ${score} баллами?`,
      options: ['Зачёт', 'Незачёт'],
      answer, misconceptions: { [wrong]: m },
      explain: `${score} ${sign} ${t} — ${pass ? 'верно' : 'неверно'}, поэтому «${answer}».`
    };
  }

  const GENERATORS = { assign: genAssign, loop: genLoop, compare: genCompare };

  function generate(skill, r) {
    return GENERATORS[skill](r);
  }

  // Ответ «заново», независимо от генератора — для самопроверки в тестах.
  function solve(task) {
    const p = task.params;
    if (task.type === 'assign') return String(p.a + p.b);
    if (task.type === 'loop') return String(p.n * p.k);
    if (task.type === 'compare') return (p.op === '>=' ? p.score >= p.t : p.score > p.t) ? 'Зачёт' : 'Незачёт';
    throw new Error('unknown type');
  }

  const api = { rng, generate, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Generator = api;
})(this);
