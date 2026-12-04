// Единая точка входа в ML для интерфейса.
//
//   const r = ML.analyze(answers);
//
// answers — все ответы ученика по порядку:
//   { cardId, selected }  — карточка из задания (подходит game.log как есть)
//   { task, selected }    — сгенерированная задача (r.nextTask)
//
// Результат:
//   r.correct    верен ли последний ответ (null, если ответов ещё нет)
//   r.cause      причина последней ошибки { code, title, hint } или null
//   r.knowledge  [{ skill, name, percent }] — знание по темам, 0–100
//   r.weakest    самая слабая тема: 'assign' | 'loop' | 'compare'
//   r.nextTask   следующая задача { q, options, answer, explain, ... }
//   r.reason     почему выбрана именно она (готовый текст для экрана)
//
// Одни и те же answers дают один и тот же результат, поэтому вызывать можно при каждой
// перерисовке. Чтобы задачи отличались от запуска к запуску, передайте свой seed вторым аргументом.
(function (root) {
  'use strict';

  const node = typeof module !== 'undefined' && module.exports;
  const Quiz = node ? require('./quiz.js') : root.Quiz;
  const Diagnosis = node ? require('./diagnosis.js') : root.Diagnosis;
  const BKT = node ? require('./bkt.js') : root.BKT;
  const Generator = node ? require('./generator.js') : root.Generator;

  const SKILLS = Object.keys(Diagnosis.SKILLS);

  // Сколько новых задач подряд надо решить, чтобы заблуждение считалось исправленным.
  const PROOFS = 2;

  // Если давать только ≥ на границе, ответ всегда «Зачёт» и его можно угадывать.
  // Поэтому такие задачи чередуются с парными.
  const CONTRAST = { 'compare-strict': 'compare-inclusive', 'compare-inclusive': 'compare-strict' };

  function causeOf(task, selected) {
    if (selected === task.answer) return null;
    return (task.misconceptions ? task.misconceptions[selected] : Diagnosis.diagnose(task.id, selected)) || null;
  }

  // Какие заблуждения задача способна выявить.
  function detects(task) {
    return new Set(task.options.map(o => causeOf(task, o)).filter(Boolean).map(m => m.code));
  }

  function normalize(answers) {
    const shown = new Set();
    return answers.map(a => {
      const task = a.task || Quiz.cardById(a.cardId);
      const seen = shown.has(task.q);
      shown.add(task.q);
      return {
        task, seen, skill: task.skill, optionsCount: task.options.length,
        correct: a.selected === task.answer, cause: causeOf(task, a.selected)
      };
    });
  }

  // Неисправленные заблуждения. Ответ на уже показанную задачу ничего не доказывает.
  function activeCauses(entries) {
    const active = {};
    entries.forEach((e, i) => {
      if (e.cause) {
        active[e.cause.code] = { ...e.cause, skill: e.skill, left: PROOFS, last: i };
      } else if (e.correct && !e.seen) {
        for (const code of detects(e.task)) {
          if (active[code] && --active[code].left === 0) delete active[code];
        }
      }
    });
    return Object.values(active);
  }

  function pickNext(entries, mastery, weakest, seed) {
    const target = activeCauses(entries)
      .sort((a, b) => mastery[a.skill] - mastery[b.skill] || b.last - a.last)[0];
    const skill = target ? target.skill : weakest;
    let focus = target && target.code;

    const last = entries[entries.length - 1];
    if (focus in CONTRAST && last.task.misconceptions && last.correct && detects(last.task).has(focus)) {
      focus = CONTRAST[focus];
    }

    // Не повторяем вопросы, которые ученик уже видел.
    const shown = new Set(entries.map(e => e.task.q));
    const rand = Generator.rng(seed + entries.length * 7919);
    let task;
    for (let i = 0; i < 50; i++) {
      task = Generator.generate(skill, rand, focus);
      if (!shown.has(task.q)) break;
    }
    return {
      nextTask: task,
      reason: target ? 'Тренируем слабое место: ' + target.title : 'Самая слабая тема: ' + Diagnosis.SKILLS[skill]
    };
  }

  function analyze(answers, seed) {
    const entries = normalize(answers);
    const mastery = BKT.mastery(entries, SKILLS);
    const weakest = BKT.weakest(mastery);
    const last = entries[entries.length - 1];
    return {
      correct: last ? last.correct : null,
      cause: last ? last.cause : null,
      knowledge: SKILLS.map(s => ({ skill: s, name: Diagnosis.SKILLS[s], percent: Math.round(mastery[s] * 100) })),
      weakest,
      ...pickNext(entries, mastery, weakest, seed || 0)
    };
  }

  const api = { analyze };
  if (node) module.exports = api;
  else root.ML = api;
})(this);
