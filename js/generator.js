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

  function plural(n, one, few, many) {
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return one;
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
    return many;
  }

  // focus — код заблуждения (см. diagnosis.js). С ним задача строится так,
  // чтобы ученик с этим заблуждением ошибся, а без него — нет.

  function genAssign(r, focus) {
    if (focus === 'assign-no-change') return genAssignChain(r);
    // b ≥ 3 гарантирует, что a, a + b и a · b различны.
    const a = int(r, 2, 9), b = int(r, 3, 9);
    const op = focus === 'assign-wrong-op' && r() < 0.5 ? '×' : '+';
    const res = op === '+' ? a + b : a * b;
    const swapped = op === '+' ? a * b : a + b;
    const mis = {
      [String(a)]: { code: 'assign-no-change', title: 'Кажется, что присваивание не меняет переменную',
        hint: `Сначала считаем x ${op} ${b} = ${res}, потом записываем результат обратно в x.` },
      [String(swapped)]: { code: 'assign-wrong-op', title: 'Перепутана операция',
        hint: `В команде «${op}», а не «${op === '+' ? '×' : '+'}»: ${a} ${op} ${b} = ${res}.` }
    };
    return {
      skill: 'assign', type: 'assign', params: { a, ops: [[op, b]] },
      q: `x = ${a}, затем x = x ${op} ${b}. Чему равно x?`,
      options: shuffle([String(res), String(a), String(swapped)], r),
      answer: String(res), misconceptions: mis,
      explain: op === '+' ? `К прежнему значению ${a} прибавили ${b}: x = ${res}.`
        : `Прежнее значение ${a} умножили на ${b}: x = ${res}.`
    };
  }

  // Два присваивания подряд: видно, что x меняется каждый раз.
  function genAssignChain(r) {
    const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9);
    const answer = String(a + b + c);
    const m = { code: 'assign-no-change', title: 'Кажется, что присваивание не меняет переменную',
      hint: `x меняется после каждой команды: ${a} → ${a + b} → ${a + b + c}.` };
    return {
      skill: 'assign', type: 'assign', params: { a, ops: [['+', b], ['+', c]] },
      q: `x = ${a}, затем x = x + ${b}, затем x = x + ${c}. Чему равно x?`,
      options: shuffle([answer, String(a), String(a + b)], r),
      answer, misconceptions: { [String(a)]: m, [String(a + b)]: m },
      explain: `${a} + ${b} = ${a + b}, затем ${a + b} + ${c} = ${answer}.`
    };
  }

  function genLoop(r, focus) {
    if (focus === 'loop-off-by-one') return genLoopRange(r);
    // n ≥ 3, чтобы k и (n − 1) · k не совпали.
    const n = int(r, 3, 7), k = focus === 'loop-once' ? int(r, 2, 4) : int(r, 1, 3);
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
      q: `Сколько сигналов прозвучит по команде «повторить ${n} ${plural(n, 'раз', 'раза', 'раз')}: ${body}»?`,
      options: shuffle([answer, String(k), String((n - 1) * k)], r),
      answer, misconceptions: mis,
      explain: `${n} ${plural(n, 'повтор', 'повтора', 'повторов')} × ${k} сигн. = ${n * k}.`
    };
  }

  // Цикл с границами: здесь чаще всего теряют один повтор (5 − 2 = 3 вместо 4).
  function genLoopRange(r) {
    const n = int(r, 3, 6), from = int(r, 2, 5), to = from + n - 1;
    const answer = String(n);
    const list = Array.from({ length: n }, (_, i) => from + i).join(', ');
    return {
      skill: 'loop', type: 'loop', params: { n, k: 1, from, to },
      q: `Сколько сигналов прозвучит по команде «для i от ${from} до ${to} включительно: подать сигнал»?`,
      options: shuffle([answer, String(n - 1), '1'], r),
      answer,
      misconceptions: {
        [String(n - 1)]: { code: 'loop-off-by-one', title: 'Ошибка на единицу (off-by-one)',
          hint: `${to} − ${from} = ${n - 1}, но оба края входят в цикл: i = ${list}.` },
        '1': { code: 'loop-once', title: 'Кажется, что тело цикла выполняется один раз',
          hint: `Сигнал звучит для каждого i: ${list}.` }
      },
      explain: `i = ${list} — это ${n} ${plural(n, 'повтор', 'повтора', 'повторов')}.`
    };
  }

  function genCompare(r, focus) {
    const op = focus === 'compare-strict' ? '>=' : focus === 'compare-inclusive' ? '>' : r() < 0.5 ? '>=' : '>';
    const t = int(r, 50, 90);
    // Граничные случаи: t − 1, t, t + 1. Путаницу ≥ и > ловит только score = t.
    const score = focus === 'compare-strict' || focus === 'compare-inclusive' ? t
      : focus === 'compare-misread' ? t + (r() < 0.5 ? -1 : 1)
      : t + int(r, -1, 1);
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
      q: `Зачёт дают при балле ${sign} ${t}. Что получит ученик с ${score} ${plural(score, 'баллом', 'баллами', 'баллами')}?`,
      options: ['Зачёт', 'Незачёт'],
      answer, misconceptions: { [wrong]: m },
      explain: `${score} ${sign} ${t} — ${pass ? 'верно' : 'неверно'}, поэтому «${answer}».`
    };
  }

  const GENERATORS = { assign: genAssign, loop: genLoop, compare: genCompare };

  function generate(skill, r, focus) {
    return GENERATORS[skill](r, focus);
  }

  // Ответ «заново», независимо от генератора — для самопроверки в тестах.
  function solve(task) {
    const p = task.params;
    if (task.type === 'assign') {
      return String(p.ops.reduce((x, [op, v]) => (op === '+' ? x + v : x * v), p.a));
    }
    if (task.type === 'loop') {
      let total = 0;
      for (let i = p.from || 1; i <= (p.to || p.n); i++) total += p.k;
      return String(total);
    }
    if (task.type === 'compare') return (p.op === '>=' ? p.score >= p.t : p.score > p.t) ? 'Зачёт' : 'Незачёт';
    throw new Error('unknown type');
  }

  const api = { rng, generate, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Generator = api;
})(this);
