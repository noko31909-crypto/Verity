// Ядро тренажёра — строго по заданию. Чистые функции: принимают состояние, возвращают новое.
(function (root) {
  'use strict';

  // Карточки из задания (менять нельзя: на них построены проверки жюри).
  // type/params нужны визуализатору «Покажи по шагам» и диагностике.
  const CARDS = [
    {
      id: 1,
      skill: 'assign',
      type: 'assign', params: { a: 3, b: 2 },
      q: 'x = 3, затем x = x + 2. Чему равно x?',
      options: ['3', '5', '6'],
      answer: '5',
      explain: 'К прежнему значению 3 прибавили 2.'
    },
    {
      id: 2,
      skill: 'loop',
      type: 'loop', params: { n: 4, k: 1 },
      q: 'Сколько раз прозвучит сигнал по команде «повторить 4 раза: подать сигнал»?',
      options: ['1', '3', '4'],
      answer: '4',
      explain: 'На каждом из четырёх повторов звучит один сигнал.'
    },
    {
      id: 3,
      skill: 'compare',
      type: 'compare', params: { op: '>=', t: 70, score: 70 },
      q: 'Зачёт дают при балле ≥ 70. Что получит ученик с 70 баллами?',
      options: ['Зачёт', 'Незачёт'],
      answer: 'Зачёт',
      explain: 'Знак ≥ включает равенство.'
    }
  ];

  function cardById(id) {
    return CARDS.find(c => c.id === id);
  }

  // Новая попытка очищает историю.
  function newGame() {
    return {
      phase: 'question',      // question | feedback | result
      round: 0,               // 0 — основная попытка, 1..N — повторы
      queue: CARDS.map(c => c.id),
      idx: 0,
      selected: null,
      lastCorrect: null,
      roundCorrect: 0,
      wrong: [],              // ошибки текущего раунда
      history: [],            // [{round, correct, total}]
      log: []                 // [{round, cardId, selected, correct}] — для диагностики и BKT
    };
  }

  function currentCard(s) {
    return cardById(s.queue[s.idx]);
  }

  // Выбор варианта — только пока ответ не подтверждён.
  function select(s, option) {
    if (s.phase !== 'question') return s;
    if (!currentCard(s).options.includes(option)) return s;
    return { ...s, selected: option };
  }

  // Подтверждение. Без выбора — ничего не меняется. Засчитывается один раз:
  // после подтверждения фаза уже feedback, повторный вызов игнорируется.
  function confirm(s) {
    if (s.phase !== 'question' || s.selected === null) return s;
    const card = currentCard(s);
    const correct = s.selected === card.answer;
    return {
      ...s,
      phase: 'feedback',
      lastCorrect: correct,
      roundCorrect: s.roundCorrect + (correct ? 1 : 0),
      wrong: correct ? s.wrong : [...s.wrong, card.id],
      log: [...s.log, { round: s.round, cardId: card.id, selected: s.selected, correct }]
    };
  }

  // Переход дальше. После последнего вопроса раунда — результат и запись в историю.
  function next(s) {
    if (s.phase !== 'feedback') return s;
    if (s.idx + 1 < s.queue.length) {
      return { ...s, phase: 'question', idx: s.idx + 1, selected: null, lastCorrect: null };
    }
    return {
      ...s,
      phase: 'result',
      selected: null,
      lastCorrect: null,
      history: [...s.history, { round: s.round, correct: s.roundCorrect, total: s.queue.length }]
    };
  }

  // Повтор — только по ошибкам последнего раунда.
  function startRetry(s) {
    if (s.phase !== 'result' || s.wrong.length === 0) return s;
    return {
      ...s,
      phase: 'question',
      round: s.round + 1,
      queue: [...s.wrong],
      idx: 0,
      selected: null,
      lastCorrect: null,
      roundCorrect: 0,
      wrong: []
    };
  }

  function isFinished(s) {
    return s.phase === 'result' && s.wrong.length === 0;
  }

  function roundLabel(round) {
    return round === 0 ? 'Основная попытка' : 'Повтор № ' + round;
  }

  const api = { CARDS, cardById, newGame, currentCard, select, confirm, next, startRetry, isFinished, roundLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Quiz = api;
})(this);
