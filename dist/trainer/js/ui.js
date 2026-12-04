(function () {
  'use strict';

  const SKILL_KEYS = ['assign', 'loop', 'compare'];
  const PRACTICE_SIZE = 3;
  const NOX = mood => 'assets/nox-' + mood + '.png';

  const app = {
    game: Quiz.newGame(),
    practice: null,
    practiceAnswers: [],
    trace: null,
    seed: Date.now() % 1000000007
  };

  ['thinking', 'happy', 'confused', 'sad', 'excited', 'playful', 'celebrating'].forEach(m => { new Image().src = NOX(m); });

  const screen = document.getElementById('screen');
  const side = document.getElementById('side');
  const chips = document.getElementById('chips');

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(3)) {
      if (c == null || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  function beep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      app.audio = app.audio || new Ctx();
      const o = app.audio.createOscillator(), g = app.audio.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, app.audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, app.audio.currentTime + 0.18);
      o.connect(g).connect(app.audio.destination);
      o.start(); o.stop(app.audio.currentTime + 0.2);
    } catch (e) { /* звук необязателен */ }
  }

  // ---------- данные для панелей ----------

  // Все ответы ученика для ML.analyze: карточки задания + задачи закрепления.
  function answers() {
    return app.game.log.map(e => ({ cardId: e.cardId, selected: e.selected })).concat(app.practiceAnswers);
  }

  function analysis() {
    return ML.analyze(answers(), app.seed);
  }

  function correctness() {
    return app.game.log.map(e => e.correct).concat(app.practiceAnswers.map(a => a.selected === a.task.answer));
  }

  function streaks() {
    let cur = 0, best = 0;
    for (const ok of correctness()) { cur = ok ? cur + 1 : 0; best = Math.max(best, cur); }
    return { cur, best };
  }

  function solvedCards() {
    return new Set(app.game.log.filter(e => e.correct).map(e => e.cardId)).size;
  }

  // ---------- общие элементы ----------

  function nox(mood, alt) {
    return h('div', { class: 'nox' }, h('img', { src: NOX(mood), alt: alt || 'Нокс', width: 240, height: 240 }));
  }

  function noxSays(mood, ...content) {
    return h('div', { class: 'nox-row' }, nox(mood), h('div', { class: 'bubble' }, content));
  }

  function path(total, results, idx, locked) {
    const items = [];
    for (let i = 0; i < total; i++) {
      if (i > 0) items.push(h('span', { class: 'link' + (i <= results.length ? ' done' : '') }));
      let cls = 'node', label = i + 1;
      if (i < results.length) { cls += results[i] ? ' ok' : ' bad'; label = results[i] ? '✓' : '✗'; }
      else if (i === idx && !locked) cls += ' now';
      items.push(h('span', { class: cls }, label));
    }
    return h('div', { class: 'path', 'aria-hidden': 'true' }, items);
  }

  function optionList(task, selected, locked, onPick) {
    return h('div', { class: 'options', role: 'radiogroup', 'aria-label': 'Варианты ответа' },
      task.options.map((o, i) => {
        let cls = 'opt', mark = null;
        if (locked && o === task.answer) { cls += ' correct'; mark = '✓'; }
        else if (locked && o === selected) { cls += ' wrong'; mark = '✗'; }
        return h('button', {
          class: cls, translate: 'no', role: 'radio', 'aria-checked': String(o === selected),
          disabled: locked, onclick: () => onPick(o)
        }, h('span', { class: 'num' }, i + 1), o, mark && h('span', { class: 'mark' }, mark));
      }));
  }

  function feedbackBubble(task, selected, correct, misconception) {
    return noxSays(correct ? 'happy' : 'confused',
      correct ? h('b', { class: 'ok' }, 'Верно! ✨') : h('b', { class: 'bad' }, 'Неверно. Правильный ответ: ' + task.answer),
      h('p', null, task.explain),
      !correct && misconception && h('div', { class: 'why' },
        h('b', null, 'Похоже, причина: ' + misconception.title), h('p', null, misconception.hint)));
  }

  function primaryBtn(label, disabled, onclick) {
    return h('button', { class: 'btn', id: 'primary', disabled, onclick: onclick || doPrimary }, h('span', { class: 'play' }), label);
  }

  function traceBlock(task) {
    const steps = Trace.trace(task);
    const i = app.trace.step;
    const s = steps[i];
    const done = i >= steps.length - 1;
    let body;
    if (task.type === 'compare') {
      body = h('div', { class: 'nline' }, steps.slice(0, i + 1).map(st =>
        h('div', { class: 'npt ' + (st.pass ? 'pass' : 'fail') + (st.highlight ? ' me' : '') },
          st.line, h('br'), st.pass ? '✅ Зачёт' : '❌ Незачёт')));
    } else if (task.type === 'loop') {
      body = [
        h('div', { class: 'code' }, s.line),
        h('div', { class: 'bells', 'aria-label': 'Сигналов: ' + s.vars['сигналов'] }, '🔔'.repeat(s.vars['сигналов']))
      ];
    } else {
      body = [
        h('div', { class: 'code' }, steps.slice(0, i + 1).map((st, j) => (j === i ? '▶ ' : '  ') + st.line).join('\n')),
        h('div', { class: 'vars' }, Object.entries(s.vars).map(([k, v]) => h('span', { class: 'var' }, k + ' = ', h('b', null, v))))
      ];
    }
    return h('div', { class: 'trace' },
      body,
      h('p', { class: 'note' }, s.note),
      h('div', { class: 'actions' },
        !done && h('button', { class: 'btn ghost', onclick: () => {
          app.trace.step++;
          if (task.type === 'loop') for (let b = 0; b < task.params.k; b++) setTimeout(beep, b * 220);
          render();
        } }, 'Следующий шаг ▶'),
        done && h('span', { class: 'hint' }, 'Готово: шаг ' + (i + 1) + ' из ' + steps.length)));
  }

  function traceToggle(key) {
    const open = app.trace && app.trace.key === key;
    return h('button', { class: 'btn ghost', onclick: () => {
      app.trace = open ? null : { key, step: 0 };
      if (!open && key.type === 'loop') beep();
      render();
    } }, open ? 'Скрыть шаги' : '🔍 Покажи по шагам');
  }

  // ---------- основной режим (строго по заданию) ----------

  function questionScreen(g) {
    const card = Quiz.currentCard(g);
    const locked = g.phase === 'feedback';
    const last = g.log[g.log.length - 1];
    const misconception = locked && !g.lastCorrect ? Diagnosis.diagnose(card.id, last.selected) : null;
    const results = g.log.filter(e => e.round === g.round).map(e => e.correct);
    if (!locked) app.trace = null;

    let tip;
    if (g.round > 0) tip = 'Это карточка, где была ошибка. Попробуем ещё раз — у тебя получится!';
    else if (g.idx === 0) tip = 'Привет! Я Нокс. Выбери ответ и нажми «Подтвердить».';
    else tip = 'Не спеши: представь, что делает каждая команда.';

    return [
      h('div', { class: 'quest-head' },
        h('span', { class: 'pill' }, '🗺️ ' + Quiz.roundLabel(g.round)),
        h('span', { class: 'counter' }, 'Вопрос ' + (g.idx + 1) + ' из ' + g.queue.length)),
      path(g.queue.length, results, g.idx, locked),
      locked ? feedbackBubble(card, g.selected, g.lastCorrect, misconception) : noxSays('thinking', tip),
      h('p', { class: 'q', translate: 'no' }, card.q),
      optionList(card, g.selected, locked, o => { app.game = Quiz.select(app.game, o); render(); }),
      locked && app.trace && app.trace.key === card && traceBlock(card),
      h('div', { class: 'actions' },
        !locked && primaryBtn('Подтвердить', g.selected === null),
        locked && primaryBtn(g.idx + 1 < g.queue.length ? 'Далее' : 'К результату'),
        locked && traceToggle(card))
    ];
  }

  function resultScreen(g) {
    if (!g.wrong.length) { try { localStorage.setItem(NoxelStorage.key('algoquest-trainer-cleared'), '1'); } catch {} }
    const last = g.history[g.history.length - 1];
    const finished = Quiz.isFinished(g);
    const perfectFirst = finished && g.history.length === 1;
    const mis = Diagnosis.summarize(g.log);
    const weak = analysis().weakest;
    const label = last.round === 0 ? 'Основная попытка завершена' : Quiz.roundLabel(last.round) + ' завершён';

    let mood = 'sad', line = 'Ошибок осталось: ' + g.wrong.length + '. Повторим только эти карточки.';
    if (perfectFirst) { mood = 'excited'; line = 'Все карточки с первой попытки!'; }
    else if (finished) { mood = 'celebrating'; line = 'Все ошибки исправлены.'; }

    return [
      h('div', { class: 'quest-head' }, h('span', { class: 'pill' }, '🏁 ' + label)),
      h('div', { class: 'result-hero' + (mood === 'celebrating' ? ' big' : '') },
        nox(mood),
        h('div', null,
          h('p', { class: 'score' }, last.correct + ' из ' + last.total, h('small', null, 'верных')),
          finished ? h('p', { class: 'congrats' }, '🎉 Тренировка завершена!') : null,
          h('p', { class: 'verdict-line' }, line))),

      h('h3', null, '📜 История раундов'),
      h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Раунд'), h('th', null, 'Верно'), h('th', null, 'Карточек'))),
        h('tbody', null, g.history.map((r, i) => h('tr', { class: i === g.history.length - 1 ? 'last' : null },
          h('td', null, Quiz.roundLabel(r.round)), h('td', { class: 'n' }, r.correct), h('td', { class: 'n' }, r.total))))),

      mis.length > 0 && [
        h('h3', null, '🔎 Найденные причины ошибок'),
        h('ul', { class: 'causes' }, mis.map(x => h('li', null, x.title + (x.count > 1 ? ' (×' + x.count + ')' : ''))))
      ],

      h('div', { class: 'actions', style: 'margin-top:22px' },
        !finished && primaryBtn('Повторить ошибки (' + g.wrong.length + ')'),
        finished && primaryBtn('Закрепить: ' + Diagnosis.SKILLS[weak], false, startPractice),
        h('button', { class: 'btn ghost', onclick: restart }, '↺ Начать заново'))
    ];
  }

  // ---------- режим «Закрепить» (вне задания, не трогает историю) ----------

  // Каждая следующая задача подбирается ML.analyze по всем ответам: под неисправленное заблуждение
  // или самую слабую тему.
  function startPractice() {
    const r = analysis();
    app.practice = { task: r.nextTask, reason: r.reason, idx: 0, selected: null, phase: 'question', correct: 0, lastCorrect: null, results: [] };
    app.trace = null;
    render();
  }

  function practiceScreen(p) {
    const t = p.task;
    const tag = h('span', { class: 'pill practice' }, '✨ Закрепление · ' + Diagnosis.SKILLS[t.skill]);
    if (p.phase === 'done') {
      return [
        h('div', { class: 'quest-head' }, h('span', { class: 'pill practice' }, '✨ Закрепление')),
        h('div', { class: 'result-hero' },
          nox(p.correct === PRACTICE_SIZE ? 'excited' : 'playful'),
          h('div', null,
            h('p', { class: 'score' }, p.correct + ' из ' + PRACTICE_SIZE, h('small', null, 'в новых задачах')),
            h('p', { class: 'verdict-line' }, 'Задачи подобрала ML-модель под твои ошибки, ответы вычислены программой. История основной тренировки не изменилась.'))),
        h('div', { class: 'actions', style: 'margin-top:22px' },
          primaryBtn('Ещё задачи', false, startPractice),
          h('button', { class: 'btn ghost', onclick: () => { app.practice = null; render(); } }, 'К результатам'))
      ];
    }
    const locked = p.phase === 'feedback';
    if (!locked) app.trace = null;
    return [
      h('div', { class: 'quest-head' }, tag, h('span', { class: 'counter' }, 'Задача ' + (p.idx + 1) + ' из ' + PRACTICE_SIZE)),
      path(PRACTICE_SIZE, p.results, p.idx, locked),
      locked ? feedbackBubble(t, p.selected, p.lastCorrect, t.misconceptions[p.selected])
        : noxSays('playful', h('b', null, p.reason), h('p', null, 'Я подобрал эту задачу специально для тебя!')),
      h('p', { class: 'q', translate: 'no' }, t.q),
      optionList(t, p.selected, locked, o => { if (!locked) { p.selected = o; render(); } }),
      locked && app.trace && app.trace.key === t && traceBlock(t),
      h('div', { class: 'actions' },
        !locked && primaryBtn('Подтвердить', p.selected === null),
        locked && primaryBtn(p.idx + 1 < PRACTICE_SIZE ? 'Далее' : 'Итог'),
        locked && traceToggle(t))
    ];
  }

  // ---------- боковые панели ----------

  function renderSide() {
    const r = analysis();
    const m = {};
    for (const k of r.knowledge) m[k.skill] = k.percent / 100;
    const weak = correctness().length > 0 ? r.weakest : null;
    const avg = Math.round(SKILL_KEYS.reduce((s, k) => s + m[k], 0) / SKILL_KEYS.length * 100);
    const solved = solvedCards();
    const st = streaks();

    side.replaceChildren(
      h('section', { class: 'panel' },
        h('h2', { class: 'card-title' }, h('span', { class: 'ico' }, '📊'), 'Освоение навыков'),
        h('div', { class: 'ring-row' },
          h('div', { class: 'ring', style: '--p:' + avg }, h('span', null, avg + '%')),
          h('div', { class: 'ring-text' }, h('b', null, 'Основы алгоритмов'),
            h('small', null, 'BKT: вероятность, что навык освоен'))),
        SKILL_KEYS.map(k => {
          const pct = Math.round(m[k] * 100);
          return h('div', { class: 'skill' + (k === weak && m[k] < 0.6 ? ' weak' : '') },
            h('div', { class: 'row' }, h('span', null, Diagnosis.SKILLS[k]), h('span', null, pct + '%')),
            h('div', { class: 'track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': Diagnosis.SKILLS[k] },
              h('i', { style: 'width:' + pct + '%' })));
        })),
      h('section', { class: 'panel' },
        h('h2', { class: 'card-title' }, h('span', { class: 'ico' }, '🎯'), 'Цель тренировки'),
        h('div', { class: 'big-num' }, solved + ' / ' + Quiz.CARDS.length, h('small', null, ' карточки решены')),
        h('div', { class: 'track' }, h('i', { style: 'width:' + Math.round(solved / Quiz.CARDS.length * 100) + '%' }))),
      h('section', { class: 'panel streak' },
        h('div', null,
          h('h2', { class: 'card-title' }, h('span', { class: 'ico' }, '🔥'), 'Серия'),
          h('div', { class: 'big-num' }, st.cur, h('small', null, ' подряд верно')),
          h('div', { class: 'hint' }, 'Лучшая: ' + st.best)),
        h('div', { class: 'flame', 'aria-hidden': 'true' }, '🔥'))
    );
  }

  function renderChips() {
    const g = app.game;
    const correct = correctness().filter(Boolean).length;
    chips.replaceChildren(
      h('span', { class: 'chip' }, h('span', { class: 'ico' }, '🗺️'), app.practice ? 'Закрепление' : Quiz.roundLabel(g.round)),
      h('span', { class: 'chip', title: 'Всего верных ответов' }, h('span', { class: 'ico' }, '💎'), correct)
    );
  }

  // ---------- действия ----------

  function doPrimary() {
    const p = app.practice;
    if (p) {
      if (p.phase === 'question' && p.selected !== null) {
        p.lastCorrect = p.selected === p.task.answer;
        if (p.lastCorrect) p.correct++;
        p.results.push(p.lastCorrect);
        Learning.record("code", p.task.skill, p.task.q, p.lastCorrect, 1 / p.task.options.length, p.task.misconceptions[p.selected]?.code);
        p.phase = 'feedback';
        app.practiceAnswers.push({ task: p.task, selected: p.selected });
      } else if (p.phase === 'feedback') {
        if (p.idx + 1 < PRACTICE_SIZE) {
          const r = analysis();
          Object.assign(p, { task: r.nextTask, reason: r.reason, idx: p.idx + 1, selected: null, phase: 'question' });
        } else p.phase = 'done';
      }
    } else {
      const g = app.game;
      if (g.phase === 'question') {
        app.game = Quiz.confirm(g);
        if (app.game.phase === 'feedback') {
          const card = Quiz.currentCard(g);
          Learning.record("code", card.skill, "card-" + card.id, app.game.lastCorrect,
            1 / card.options.length, Diagnosis.diagnose(card.id, g.selected)?.code);
        }
      }
      else if (g.phase === 'feedback') app.game = Quiz.next(g);
      else if (g.phase === 'result') app.game = Quiz.startRetry(g);
    }
    render();
    const btn = document.getElementById('primary');
    if (btn) btn.focus();
  }

  function restart() {
    app.game = Quiz.newGame();
    app.practice = null;
    app.practiceAnswers = [];
    app.trace = null;
    render();
  }

  function render() {
    const view = app.practice ? practiceScreen(app.practice)
      : app.game.phase === 'result' ? resultScreen(app.game)
      : questionScreen(app.game);
    screen.replaceChildren(...view.flat(3).filter(Boolean));
    renderSide();
    renderChips();
  }

  // Клавиатура: 1–3 — выбор, Enter — основная кнопка. Так же работает аппаратный пульт (USB-клавиатура).
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return;
    const n = Number(e.key);
    if (n >= 1 && n <= 3) {
      const p = app.practice;
      if (p && p.phase === 'question') {
        const o = p.task.options[n - 1];
        if (o) { p.selected = o; render(); }
      } else if (!p && app.game.phase === 'question') {
        const o = Quiz.currentCard(app.game).options[n - 1];
        if (o) { app.game = Quiz.select(app.game, o); render(); }
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const btn = document.getElementById('primary');
      if (btn && !btn.disabled) btn.click();
    }
  });

  render();
})();
