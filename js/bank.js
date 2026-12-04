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

  // Последняя ошибка, которую ученик ещё не исправил на другой задаче с тем же подвохом.
  function activeCause(entries) {
    let active = [];
    for (const e of entries) {
      if (e.correct) active = active.filter(c => !codes(e.task).includes(c.code));
      else if (e.cause) active = active.filter(c => c.code !== e.cause.code).concat(e.cause);
    }
    return active[active.length - 1] || null;
  }

  function next(tasks, level, answers) {
    const skills = LEVELS[level].skills;
    const pool = tasks.filter(t => t.level === level);
    const byId = new Map(pool.map(t => [t.id, t]));
    const entries = answers.filter(a => byId.has(a.id)).map(a => {
      const task = byId.get(a.id);
      return { task, skill: task.skill, optionsCount: task.options.length, correct: a.selected === task.answer, cause: task.misconceptions[a.selected] };
    });

    const mastery = BKT.mastery(entries, Object.keys(skills));
    const step = stepAfter(entries);
    const done = new Set(entries.map(e => e.task.id));
    const left = pool.filter(t => !done.has(t.id));
    const result = {
      task: null, reason: '', step,
      knowledge: Object.keys(skills).map(s => ({ skill: s, name: skills[s], percent: Math.round(mastery[s] * 100) })),
      solved: entries.filter(e => e.correct).length, answered: done.size, total: pool.length
    };
    if (!left.length) return result;

    const gap = Math.min(...left.map(t => Math.abs(t.step - step)));
    const near = left.filter(t => Math.abs(t.step - step) === gap);
    const cause = activeCause(entries);
    // Похожую задачу ищем и на соседних ступенях, но сначала на ближайшей.
    const onCause = cause ? left.filter(t => Math.abs(t.step - step) <= 1 && codes(t).includes(cause.code))
      .sort((x, y) => Math.abs(x.step - step) - Math.abs(y.step - step)).slice(0, 1) : [];
    const from = onCause.length ? onCause : near;
    result.task = from.reduce((a, b) => (mastery[b.skill] < mastery[a.skill] ? b : a));
    result.reason = onCause.length ? 'Проверим ту же ошибку: ' + cause.title
      : entries.length ? 'Тема, которую стоит подтянуть: ' + skills[result.task.skill]
      : 'Начнём с первой ступени';
    return result;
  }

  const api = { LEVELS, next, stepAfter };
  if (node) module.exports = api;
  else root.Bank = api;
})(this);
