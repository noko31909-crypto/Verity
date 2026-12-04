(function () {
  'use strict';

  const SKILL_KEYS = ['assign', 'loop', 'compare'];
  const PRACTICE_SIZE = 3;

  const app = {
    game: Quiz.newGame(),
    practice: null,
    practiceLog: [],
    trace: null,
    rand: Generator.rng(Date.now())
  };

  const screen = document.getElementById('screen');
  const masteryBox = document.getElementById('mastery');

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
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

  function masteryEntries() {
    const main = app.game.log.map(e => {
      const c = Quiz.cardById(e.cardId);
      return { skill: c.skill, correct: e.correct, optionsCount: c.options.length };
    });
    return main.concat(app.practiceLog);
  }

  function renderMastery() {
    const m = BKT.mastery(masteryEntries(), SKILL_KEYS);
    const weak = masteryEntries().length ? BKT.weakest(m) : null;
    masteryBox.replaceChildren(...SKILL_KEYS.map(k => {
      const pct = Math.round(m[k] * 100);
      return h('div', { class: 'skill' + (k === weak && m[k] < 0.6 ? ' weak' : '') },
        h('div', { class: 'row' }, h('span', null, Diagnosis.SKILLS[k]), h('span', null, pct + '%')),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': Diagnosis.SKILLS[k] },
          h('i', { style: 'width:' + pct + '%' })));
    }));
  }

  // ---------- общие куски экранов ----------

  function optionList(task, selected, locked, onPick) {
    return h('div', { class: 'options', role: 'radiogroup', 'aria-label': 'Варианты ответа' },
      task.options.map((o, i) => {
        let cls = 'opt';
        if (locked && o === task.answer) cls += ' correct';
        else if (locked && o === selected) cls += ' wrong';
        return h('button', {
          class: cls, role: 'radio', 'aria-checked': String(o === selected),
          disabled: locked, onclick: () => onPick(o)
        }, h('span', { class: 'num' }, i + 1), o);
      }));
  }

  function feedbackBlock(task, selected, correct, misconception) {
    return [
      h('div', { class: 'verdict ' + (correct ? 'ok' : 'bad') },
        correct ? '✅ Верно' : '❌ Неверно. Правильный ответ: ' + task.answer,
        h('p', null, task.explain)),
      !correct && misconception && h('div', { class: 'why' },
        h('b', null, 'Похоже, причина: ' + misconception.title), misconception.hint)
    ];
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
        h('div', { class: 'code' }, steps.map((st, j) => j <= i ? (j === i ? '▶ ' : '  ') + st.line + '\n' : '').join('').trimEnd()),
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
    } }, open ? 'Скрыть шаги' : 'Покажи по шагам');
  }

  // ---------- основной режим (строго по заданию) ----------

  function questionScreen(g) {
    const card = Quiz.currentCard(g);
    const locked = g.phase === 'feedback';
    const last = g.log[g.log.length - 1];
    const misconception = locked && !g.lastCorrect ? Diagnosis.diagnose(card.id, last.selected) : null;
    if (!locked) app.trace = null;

    return [
      h('div', { class: 'meta' },
        h('span', { class: 'tag' }, Quiz.roundLabel(g.round)),
        h('span', null, 'Вопрос ' + (g.idx + 1) + ' из ' + g.queue.length)),
      h('div', { class: 'dots', 'aria-hidden': 'true' }, g.queue.map((_, i) =>
        h('span', { class: 'dot' + (i < g.idx || (i === g.idx && locked) ? ' done' : i === g.idx ? ' now' : '') }))),
      h('p', { class: 'q' }, card.q),
      optionList(card, g.selected, locked, o => { app.game = Quiz.select(app.game, o); render(); }),
      locked && feedbackBlock(card, g.selected, g.lastCorrect, misconception),
      locked && app.trace && app.trace.key === card && traceBlock(card),
      h('div', { class: 'actions' },
        !locked && h('button', { class: 'btn', id: 'primary', disabled: g.selected === null, onclick: doPrimary }, 'Подтвердить'),
        locked && h('button', { class: 'btn', id: 'primary', onclick: doPrimary },
          g.idx + 1 < g.queue.length ? 'Далее' : 'К результату'),
        locked && traceToggle(card))
    ];
  }

  function resultScreen(g) {
    const last = g.history[g.history.length - 1];
    const finished = Quiz.isFinished(g);
    const mis = Diagnosis.summarize(g.log);
    const m = BKT.mastery(masteryEntries(), SKILL_KEYS);
    const weak = BKT.weakest(m);

    return [
      h('div', { class: 'meta' }, h('span', { class: 'tag' }, last.round === 0 ? 'Основная попытка завершена' : Quiz.roundLabel(last.round) + ' завершён')),
      h('p', { class: 'score' }, last.correct + ' из ' + last.total, h('small', null, ' верных')),
      finished
        ? h('div', { class: 'congrats' }, '🎉 Тренировка завершена! Все карточки решены верно.')
        : h('p', null, 'Ошибок осталось: ' + g.wrong.length + '. Повторим только эти карточки.'),

      h('h3', null, 'История раундов'),
      h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Раунд'), h('th', null, 'Верно'), h('th', null, 'Карточек'))),
        h('tbody', null, g.history.map(r => h('tr', null,
          h('td', null, Quiz.roundLabel(r.round)), h('td', { class: 'n' }, r.correct), h('td', { class: 'n' }, r.total))))),

      mis.length > 0 && [
        h('h3', null, 'Найденные причины ошибок'),
        h('ul', null, mis.map(x => h('li', null, x.title + (x.count > 1 ? ' (×' + x.count + ')' : ''))))
      ],

      h('div', { class: 'actions' },
        !finished && h('button', { class: 'btn', id: 'primary', onclick: doPrimary }, 'Повторить ошибки (' + g.wrong.length + ')'),
        finished && h('button', { class: 'btn', id: 'primary', onclick: () => startPractice(weak) },
          'Закрепить: ' + Diagnosis.SKILLS[weak]),
        h('button', { class: 'btn ghost', onclick: restart }, 'Начать заново'))
    ];
  }

  // ---------- режим «Закрепить» (вне задания, не трогает историю) ----------

  function startPractice(skill) {
    const tasks = Array.from({ length: PRACTICE_SIZE }, () => Generator.generate(skill, app.rand));
    app.practice = { skill, tasks, idx: 0, selected: null, phase: 'question', correct: 0, lastCorrect: null };
    app.trace = null;
    render();
  }

  function practiceScreen(p) {
    if (p.phase === 'done') {
      return [
        h('div', { class: 'meta' }, h('span', { class: 'tag practice' }, 'Закрепление · ' + Diagnosis.SKILLS[p.skill])),
        h('p', { class: 'score' }, p.correct + ' из ' + p.tasks.length, h('small', null, ' в новых задачах')),
        h('p', { class: 'hint' }, 'Задачи созданы генератором, ответы вычислены программой. История основной тренировки не изменилась.'),
        h('div', { class: 'actions' },
          h('button', { class: 'btn', id: 'primary', onclick: () => startPractice(BKT.weakest(BKT.mastery(masteryEntries(), SKILL_KEYS))) }, 'Ещё задачи'),
          h('button', { class: 'btn ghost', onclick: () => { app.practice = null; render(); } }, 'К результатам'))
      ];
    }
    const t = p.tasks[p.idx];
    const locked = p.phase === 'feedback';
    if (!locked) app.trace = null;
    return [
      h('div', { class: 'meta' },
        h('span', { class: 'tag practice' }, 'Закрепление · ' + Diagnosis.SKILLS[p.skill]),
        h('span', null, 'Задача ' + (p.idx + 1) + ' из ' + p.tasks.length)),
      h('p', { class: 'q' }, t.q),
      optionList(t, p.selected, locked, o => { if (!locked) { p.selected = o; render(); } }),
      locked && feedbackBlock(t, p.selected, p.lastCorrect, t.misconceptions[p.selected]),
      locked && app.trace && app.trace.key === t && traceBlock(t),
      h('div', { class: 'actions' },
        !locked && h('button', { class: 'btn', id: 'primary', disabled: p.selected === null, onclick: doPrimary }, 'Подтвердить'),
        locked && h('button', { class: 'btn', id: 'primary', onclick: doPrimary }, p.idx + 1 < p.tasks.length ? 'Далее' : 'Итог'),
        locked && traceToggle(t))
    ];
  }

  // ---------- действия ----------

  function doPrimary() {
    const p = app.practice;
    if (p) {
      if (p.phase === 'question' && p.selected !== null) {
        const t = p.tasks[p.idx];
        p.lastCorrect = p.selected === t.answer;
        if (p.lastCorrect) p.correct++;
        p.phase = 'feedback';
        app.practiceLog.push({ skill: t.skill, correct: p.lastCorrect, optionsCount: t.options.length });
      } else if (p.phase === 'feedback') {
        if (p.idx + 1 < p.tasks.length) { p.idx++; p.selected = null; p.phase = 'question'; }
        else p.phase = 'done';
      }
    } else {
      const g = app.game;
      if (g.phase === 'question') app.game = Quiz.confirm(g);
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
    app.practiceLog = [];
    app.trace = null;
    render();
  }

  function render() {
    const view = app.practice ? practiceScreen(app.practice)
      : app.game.phase === 'result' ? resultScreen(app.game)
      : questionScreen(app.game);
    screen.replaceChildren(...view.flat(2).filter(Boolean));
    renderMastery();
  }

  // Клавиатура: 1–3 — выбор, Enter — основная кнопка. Так же работает аппаратный пульт (USB-клавиатура).
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return;
    const n = Number(e.key);
    if (n >= 1 && n <= 3) {
      const p = app.practice;
      if (p && p.phase === 'question') {
        const o = p.tasks[p.idx].options[n - 1];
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
