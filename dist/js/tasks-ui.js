(function () {
  'use strict';

  const KEY = 'algoquest-tasks';
  const STEPS = ['', '+', '++', '+++'];
  const screen = document.getElementById('screen');
  const side = document.getElementById('side');
  const live = document.getElementById('live');

  const state = load();
  let current = null;   // результат Bank.next, по которому нарисован вопрос
  let selected = null;
  let locked = false;
  let confirmReset = false;

  function load() {
    const empty = { level: 'easy', answers: { easy: [], medium: [], hard: [] } };
    try {
      const s = JSON.parse(localStorage.getItem(NoxelStorage.key(KEY)));
      if (s && Bank.LEVELS[s.level] && Object.keys(Bank.LEVELS).every(l => Array.isArray(s.answers[l]))) return s;
    } catch (e) { /* нет сохранения — начинаем заново */ }
    return empty;
  }
  function save() {
    try { localStorage.setItem(NoxelStorage.key(KEY), JSON.stringify(state)); } catch (e) { /* хранилище недоступно */ }
  }

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...children.flat(3).filter(c => c != null && c !== false));
    return el;
  }

  // Старт модели — мини-тест и пройденные уроки курса с этого устройства.
  const prior = Bank.learnerPrior();
  const analyze = () => Bank.next(TASKS, state.level, state.answers[state.level], prior);

  function open(level) {
    state.level = level;
    current = analyze();
    selected = null; locked = false; confirmReset = false;
    save(); render();
  }

  function pick(option) {
    if (locked) return;
    selected = option;
    render();
    const btn = [...screen.querySelectorAll('.opt')].find(b => b.getAttribute('aria-checked') === 'true');
    if (btn) btn.focus();
  }

  function primary() {
    if (!current.task) return;
    if (locked) open(state.level);
    else if (selected !== null) {
      locked = true;
      state.answers[state.level].push({ id: current.task.id, selected });
      save(); render();
      const task = current.task;
      const ok = selected === task.answer;
      Learning.record("code", task.skill, task.id, ok, 1 / task.options.length, task.misconceptions[selected]?.code);
      live.textContent = (ok ? 'Верно. ' : 'Неверно. Правильный ответ: ' + current.task.answer + '. ') + current.task.explain;
      if (window.FX) { FX.sound(ok ? 'ok' : 'bad'); if (ok) FX.confetti(false); }
    }
    const btn = document.getElementById('primary');
    if (btn) btn.focus();
  }

  function nox(mood, ...content) {
    return h('div', { class: 'nox-row' },
      h('div', { class: 'nox' }, h('img', { src: 'assets/nox-' + mood + '.webp', alt: '', width: 240, height: 240 })),
      h('div', { class: 'bubble' }, content));
  }

  function question() {
    const t = current.task;
    const cut = t.q.indexOf('\n\n');
    const text = cut < 0 ? t.q : t.q.slice(0, cut);
    const code = cut < 0 ? null : t.q.slice(cut + 2);
    const ok = selected === t.answer;
    return [
      h('div', { class: 'quest-head' },
        h('span', { class: 'pill' }, t.label),
        h('span', { class: 'counter' }, current.retry ? 'Повтор ошибок: осталось ' + current.retry : 'Задача ' + (current.answered + 1) + ' из ' + current.total)),
      !locked ? nox('thinking', current.reason)
        : nox(ok ? 'happy' : 'confused',
          h('b', { class: ok ? 'ok' : 'bad' }, ok ? 'Верно!' : 'Неверно. Правильный ответ: ' + t.answer),
          h('p', {}, t.explain),
          !ok && h('div', { class: 'why' }, h('b', {}, 'Похоже, причина: ' + t.misconceptions[selected].title), h('p', {}, t.misconceptions[selected].hint))),
      h('p', { class: 'q', translate: 'no' }, text),
      code && h('pre', { class: 'program', tabindex: 0, 'aria-label': 'Код программы' }, code),
      h('div', { class: 'options', role: 'radiogroup', 'aria-label': 'Варианты ответа' }, t.options.map((o, i) => h('button', {
        class: 'opt' + (locked && o === t.answer ? ' correct' : locked && o === selected ? ' wrong' : ''),
        translate: 'no', role: 'radio', 'aria-checked': String(o === selected), disabled: locked, onclick: () => pick(o)
      }, h('span', { class: 'num' }, String(i + 1)), h('span', { class: 'val' }, o),
      locked && o === t.answer && h('span', { class: 'mark' }, '✓'), locked && o === selected && !ok && h('span', { class: 'mark' }, '✗')))),
      h('div', { class: 'actions' }, h('button', { class: 'btn', id: 'primary', disabled: !locked && selected === null, onclick: primary },
        h('span', { class: 'play' }), locked ? 'Дальше' : 'Подтвердить'))
    ];
  }

  function finished() {
    return [
      h('div', { class: 'quest-head' }, h('span', { class: 'pill' }, Bank.LEVELS[state.level].name)),
      nox('celebrating', h('b', {}, 'Все задачи уровня пройдены!'), h('p', {}, 'Верно: ' + current.solved + ' из ' + current.total + '. Выбери другой уровень или начни этот заново.'))
    ];
  }

  function render() {
    const now = analyze();
    screen.replaceChildren(
      h('div', { class: 'levels', role: 'group', 'aria-label': 'Уровень' }, Object.entries(Bank.LEVELS).map(([k, l]) =>
        h('button', { class: 'level', 'aria-pressed': String(k === state.level), onclick: () => open(k) }, l.name))),
      ...(current.task ? question() : finished()).flat(3).filter(Boolean));

    side.replaceChildren(
      h('section', { class: 'panel' },
        h('h2', { class: 'card-title' }, 'Знания по темам'),
        h('p', { class: 'model-note' }, 'Оценка модели, а не измерение: она уточняется с каждым ответом.'),
        now.knowledge.map(k => h('div', { class: 'skill' },
          h('div', { class: 'row' }, h('span', {}, k.name), h('span', {}, k.percent + '% · ' + k.label)),
          h('div', { class: 'track', role: 'progressbar', 'aria-valuenow': k.percent, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': k.name },
            h('i', { style: 'width:' + k.percent + '%' }))))),
      h('section', { class: 'panel' },
        h('h2', { class: 'card-title' }, 'Сложность'),
        h('ol', { class: 'steps' }, STEPS.map((s, i) => h('li', { 'aria-current': i === now.step && 'step' }, s + Bank.LEVELS[state.level].name.toLowerCase())))),
      h('section', { class: 'panel' },
        h('h2', { class: 'card-title' }, 'Решено верно'),
        h('div', { class: 'big-num' }, now.solved + ' / ' + now.total),
        now.answered > 0 && h('p', {}, h('button', { class: 'btn ghost', onclick: () => {
          if (!confirmReset) { confirmReset = true; render(); return; }
          state.answers[state.level] = [];
          open(state.level);
        } }, confirmReset ? 'Точно стереть ответы?' : 'Начать уровень заново'))));
  }

  // Клавиши те же, что в тренажёре и на пульте: 1–3 — выбор, Enter — подтвердить / далее.
  document.addEventListener('keydown', e => {
    const n = Number(e.key);
    if (n >= 1 && n <= 3 && current.task) pick(current.task.options[n - 1]);
    else if (e.key === 'Enter' && (e.target.tagName !== 'BUTTON' || e.target.classList.contains('opt')) && e.target.tagName !== 'A') {
      e.preventDefault();
      primary();
    }
  });

  open(state.level);
})();
