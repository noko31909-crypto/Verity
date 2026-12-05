// Подбор задач из банка (tasks*.json): сложность растёт и падает вместе с учеником,
// а следующая задача выбирается под его ошибку или самую слабую тему.
//
//   Bank.next(tasks, level, answers, start)   answers: [{ id, selected, assisted? }] — ответы на этом уровне по порядку
//   start — стартовые оценки тем из мини-теста и курса (Bank.prior), чтобы все экраны вели одну модель ученика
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
  // Темы банка идут в том же порядке, что 18 уроков курса; вопросы мини-теста носят те же имена, что уроки.
  const SKILLS = Object.values(LEVELS).flatMap(l => Object.keys(l.skills));
  const LESSONS = ['division-remainder', 'comparisons', 'variables', 'if-else', 'loops', 'arrays', 'strings', 'functions', 'nested-loops',
    'maximum', 'dictionaries', 'bubble-sort', 'complexity', 'recursion', 'stack', 'two-pointers', 'prefix-sums', 'binary-search'];
  const STATES = { unknown: 'не проверено', weak: 'слабо', growing: 'растёт', shown: 'показано' };

  // Мини-тест и уроки курса — такие же свидетельства, как ответы в практике: каждое сдвигает стартовую оценку темы
  // на один шаг BKT. Урок весит меньше: его ответ ученик видел в разборе.
  function prior(placement, wins) {
    const q = { ...BKT.DEFAULTS, G: BKT.guessFor(3) };
    const start = {};
    for (const t of (placement && placement.topics) || []) {
      const skill = SKILLS[LESSONS.indexOf(t.id)];
      if (skill && t.done) start[skill] = BKT.update(BKT.DEFAULTS.L0, Boolean(t.ok), q);
    }
    for (const id of wins || []) {
      const skill = SKILLS[LESSONS.indexOf(id)];
      if (skill) start[skill] = BKT.update(skill in start ? start[skill] : BKT.DEFAULTS.L0, true, BKT.afterReveal(q));
    }
    return start;
  }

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
        if (e.seen || e.assisted) continue; // гипотезу снимает только самостоятельный ответ на новую задачу
        const own = codes(e.task);
        for (const a of active) if (own.includes(a.cause.code)) a.left--;
        active = active.filter(a => a.left > 0);
      } else if (e.cause) active = active.filter(a => a.cause.code !== e.cause.code).concat({ cause: e.cause, left: FIX });
    }
    return active.map(a => a.cause).reverse(); // самая свежая — первой
  }

  function next(tasks, level, answers, start) {
    const skills = LEVELS[level].skills;
    const pool = tasks.filter(t => t.level === level);
    const byId = new Map(pool.map(t => [t.id, t]));
    const met = new Set();
    const entries = answers.filter(a => byId.has(a.id)).map(a => {
      const task = byId.get(a.id);
      const seen = met.has(task.id); // повтор: верный вариант ученик уже видел, BKT верит такому ответу меньше
      met.add(task.id);
      return { task, skill: task.skill, optionsCount: task.options.length, correct: a.selected === task.answer, cause: task.misconceptions[a.selected], seen,
        assisted: Boolean(a.assisted) }; // ответ после разговора с Ноксом — не самостоятельный
    });

    const mastery = {}, evidence = {}, alone = {};
    for (const s of Object.keys(skills)) {
      const known = Boolean(start) && s in start;
      mastery[s] = known ? start[s] : BKT.DEFAULTS.L0;
      evidence[s] = known ? 1 : 0;
      alone[s] = 0;
    }
    for (const e of entries) {
      const q = { ...BKT.DEFAULTS, G: BKT.guessFor(e.optionsCount) };
      mastery[e.skill] = BKT.update(mastery[e.skill], e.correct, e.seen || e.assisted ? BKT.afterReveal(q) : q);
      evidence[e.skill]++;
      if (e.correct && !e.seen && !e.assisted) alone[e.skill]++;
    }
    const stateOf = s => !evidence[s] ? 'unknown' : mastery[s] >= 0.8 && alone[s] >= 2 ? 'shown' : mastery[s] < 0.4 ? 'weak' : 'growing';
    const step = stepAfter(entries);
    // Попытка — ещё не решение: задача с ошибкой возвращается, когда новые закончились,
    // и уровень пройден только тогда, когда каждая задача решена верно.
    const last = new Map(entries.map(e => [e.task.id, e]));
    const fresh = pool.filter(t => !last.has(t.id));
    const again = pool.filter(t => last.has(t.id) && !last.get(t.id).correct);
    const lastId = entries.length ? entries[entries.length - 1].task.id : null;
    const retry = !fresh.length && again.length > 0;
    const left = fresh.length ? fresh : again.length > 1 ? again.filter(t => t.id !== lastId) : again;
    const result = {
      task: null, reason: '', step,
      knowledge: Object.keys(skills).map(s => ({ skill: s, name: skills[s], percent: Math.round(mastery[s] * 100), state: stateOf(s), label: STATES[stateOf(s)] })),
      solved: [...last.values()].filter(e => e.correct).length, assisted: [...last.values()].filter(e => e.correct && e.assisted).length,
      answered: last.size, total: pool.length, retry: retry ? again.length : 0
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
      : start && start[result.task.skill] < BKT.DEFAULTS.L0 ? 'Начнём с темы, где была ошибка в мини-тесте: ' + skills[result.task.skill]
      : 'Начнём с первой ступени';
    return result;
  }

  const api = { LEVELS, STATES, next, stepAfter, prior };
  if (node) module.exports = api;
  else {
    // Одна модель ученика на все экраны: мини-тест (js/onboarding.js) и пройденные уроки курса (dist/app.js) с этого устройства.
    api.learnerPrior = () => {
      const read = name => {
        try { return JSON.parse(localStorage.getItem(root.NoxelStorage ? root.NoxelStorage.key(name) : name) || 'null'); } catch (e) { return null; }
      };
      const player = read('algoquest-player-v1');
      return prior(read('noxel-placement'), Object.keys((player && player.wins) || {}));
    };
    root.Bank = api;
  }
})(this);
