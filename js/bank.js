// Подбор задач из банка (tasks*.json): сложность растёт и падает вместе с учеником,
// а следующая задача выбирается под его ошибку или самую слабую тему.
//
//   Bank.next(tasks, level, answers)   answers: [{ id, selected }] — ответы на этом уровне по порядку
//   → { task, reason, step, knowledge, solved, total }   task = null, если все задачи уровня решены
(function (root) {
  'use strict';

  const node = typeof module !== 'undefined' && module.exports;
  const BKT = node ? require('./bkt.js') : root.BKT;

  const LEVELS = {
    easy: { name: 'Лёгкие', skills: { remainder: 'Деление и остаток', compare: 'Условия и логика', assign: 'Переменные', branch: 'if / elif / else', loop: 'Циклы', list: 'Списки' } },
    medium: { name: 'Средние', skills: { strings: 'Строки и срезы', functions: 'Функции', nested: 'Цикл в цикле', search: 'Поиск и максимум', dicts: 'Словари', sorting: 'Сортировка' } },
    hard: { name: 'Трудные', skills: { complexity: 'Скорость алгоритма', recursion: 'Рекурсия', stack: 'Стек и очередь', pointers: 'Два указателя', prefix: 'Префиксные суммы', binsearch: 'Бинарный поиск' } }
  };
  const MAX_STEP = 3;
  const STREAK = 2; // столько верных (или неверных) ответов подряд меняют ступень

  function stepAfter(entries) {
    let step = 0, streak = 0;
    for (const e of entries) {
      streak = e.correct ? Math.max(streak, 0) + 1 : Math.min(streak, 0) - 1;
      if (Math.abs(streak) < STREAK) continue;
      step = Math.min(MAX_STEP, Math.max(0, step + Math.sign(streak)));
      streak = 0;
    }
    return step;
  }

  function codes(task) {
    return Object.values(task.misconceptions).map(m => m.code);
  }

  // Ошибки, которые ученик ещё не исправил. Как и в тренажёре, причина — это гипотеза: она снимается
  // после FIX верных ответов на другие задачи с тем же подвохом (повтор уже виденной задачи не считается).
  const FIX = 2;
  function activeCauses(entries) {
    let active = [];
    for (const e of entries) {
      if (e.correct) {
        if (e.seen) continue;
        const own = codes(e.task);
        for (const a of active) if (own.includes(a.cause.code)) a.left--;
        active = active.filter(a => a.left > 0);
      } else if (e.cause) active = active.filter(a => a.cause.code !== e.cause.code).concat({ cause: e.cause, left: FIX });
    }
    return active.map(a => a.cause).reverse(); // самая свежая — первой
  }

  function next(tasks, level, answers) {
    const skills = LEVELS[level].skills;
    const pool = tasks.filter(t => t.level === level);
    const byId = new Map(pool.map(t => [t.id, t]));
    const met = new Set();
    const entries = answers.filter(a => byId.has(a.id)).map(a => {
      const task = byId.get(a.id);
      const seen = met.has(task.id); // повтор: верный вариант ученик уже видел, BKT верит такому ответу меньше
      met.add(task.id);
      return { task, skill: task.skill, optionsCount: task.options.length, correct: a.selected === task.answer, cause: task.misconceptions[a.selected], seen };
    });

    const mastery = BKT.mastery(entries, Object.keys(skills));
    const step = stepAfter(entries);
    // Попытка — ещё не решение: задача с ошибкой возвращается, когда новые закончились,
    // и уровень пройден только тогда, когда каждая задача решена верно.
    const last = new Map(entries.map(e => [e.task.id, e.correct]));
    const fresh = pool.filter(t => !last.has(t.id));
    const again = pool.filter(t => last.get(t.id) === false);
    const lastId = entries.length ? entries[entries.length - 1].task.id : null;
    const retry = !fresh.length && again.length > 0;
    const left = fresh.length ? fresh : again.length > 1 ? again.filter(t => t.id !== lastId) : again;
    const result = {
      task: null, reason: '', step,
      knowledge: Object.keys(skills).map(s => ({ skill: s, name: skills[s], percent: Math.round(mastery[s] * 100) })),
      solved: [...last.values()].filter(Boolean).length, answered: last.size, total: pool.length, retry: retry ? again.length : 0
    };
    if (!left.length) return result;

    const gap = Math.min(...left.map(t => Math.abs(t.step - step)));
    const near = left.filter(t => Math.abs(t.step - step) === gap);
    // Похожую задачу ищем и на соседних ступенях, но сначала на ближайшей; берём самую свежую причину, для которой задача есть.
    let cause = null, onCause = [];
    for (const c of retry ? [] : activeCauses(entries)) {
      onCause = left.filter(t => Math.abs(t.step - step) <= 1 && codes(t).includes(c.code))
        .sort((x, y) => Math.abs(x.step - step) - Math.abs(y.step - step)).slice(0, 1);
      if (onCause.length) { cause = c; break; }
    }
    const from = onCause.length ? onCause : near;
    result.task = from.reduce((a, b) => (mastery[b.skill] < mastery[a.skill] ? b : a));
    result.reason = retry ? 'Вернёмся к задаче, где была ошибка'
      : onCause.length ? 'Проверим ту же ошибку: ' + cause.title
      : entries.length ? 'Тема, которую стоит подтянуть: ' + skills[result.task.skill]
      : 'Начнём с первой ступени';
    return result;
  }

  const api = { LEVELS, next, stepAfter };
  if (node) module.exports = api;
  else root.Bank = api;
})(this);
