// Первый вход в Noxel: аккаунт (email и пароль, Supabase Auth), самооценка и мини-тест из 7 вопросов,
// каждый ответ проверяется сразу. Итог — уровень, урок для старта и уровень задач.
// Экран открывается сам при первом визите (можно пропустить), потом — кнопкой «Войти» в шапке и из профиля 3D-мира.
// Строки написаны по-русски, переводит их js/i18n.js по словарю js/i18n-dict.js.
// Вход идёт через REST Supabase Auth, сборка не нужна. Сессия кладётся под ключ supabase-js (sb-<проект>-auth-token),
// поэтому облако 3D-мира (dist/cloud.js) подхватывает её и отправляет попытки от имени ученика.
// Открыть вручную: #welcome в адресе или NoxelOnboarding.open().
(() => {
  'use strict';
  const script = document.currentScript;
  const opts = (script && script.dataset) || {};
  const DONE = 'noxel-onboarded';      // 'done' — тест пройден, 'skipped' — экран пропущен
  const PLACE = 'noxel-placement';     // итог мини-теста
  const PENDING = 'noxel-account';     // аккаунт ждёт подтверждения почты
  const PLAYER = 'algoquest-player-v1';
  const TASKS = 'algoquest-tasks';

  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } };
  const del = k => { try { localStorage.removeItem(k); } catch (e) { } };
  const lang = () => (window.NoxelI18n && NoxelI18n.lang) || 'ru';
  const t = s => (window.NoxelI18n ? NoxelI18n.t(s) : s);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
    (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));

  // ---------- вопросы ----------
  // Правильный ответ всегда первый, на экране варианты перемешиваются. why — причина для каждого неверного варианта.
  const Q = [
    { id: 'variables', lesson: 3, topic: 'Переменные', code: 'x = 5\nx = x + 3\nprint(x)',
      opts: ['8', '5', '53'], why: ['', 'Считает, что переменная не меняется', 'Склеивает числа, как строки'],
      exp: 'Сначала x = 5, потом в x записали 5 + 3 = 8.' },
    { id: 'division-remainder', lesson: 1, topic: 'Деление и остаток', code: 'print(17 // 5, 17 % 5)',
      opts: ['3 2', '3.4 2', '2 3'], why: ['', 'Путает // с обычным делением /', 'Путает // и %'],
      exp: '17 // 5 = 3 — целая часть, 17 % 5 = 2 — остаток: 17 = 5 · 3 + 2.' },
    { id: 'if-else', lesson: 4, topic: 'if / elif / else', code: 't = 25\nif t > 10:\n    print("A")\nelif t > 20:\n    print("B")\nelse:\n    print("C")',
      opts: ['A', 'B', 'A B'], why: ['', 'Думает, что срабатывает самое точное условие', 'Думает, что выполняются все верные ветки'],
      exp: 't > 10 уже верно, поэтому работает первая ветка, а elif и else пропускаются.' },
    { id: 'loops', lesson: 5, topic: 'Циклы for и while', code: 's = 0\nfor i in range(4):\n    s = s + i\nprint(s)',
      opts: ['6', '10', '4'], why: ['', 'Думает, что range(4) — это 1, 2, 3, 4', 'Считает повторы, а не сумму'],
      exp: 'range(4) даёт 0, 1, 2, 3, поэтому s = 0 + 1 + 2 + 3 = 6.' },
    { id: 'arrays', lesson: 6, topic: 'Списки', code: 'a = [4, 7, 1, 9]\nprint(a[1] + a[-1])',
      opts: ['16', '13', '11'], why: ['', 'Считает индексы с 1, а не с 0', 'Думает, что a[-1] — первый элемент'],
      exp: 'Индексы начинаются с 0: a[1] = 7, а a[-1] — последний элемент, 9. 7 + 9 = 16.' },
    { id: 'nested-loops', lesson: 9, topic: 'Цикл в цикле', code: 'k = 0\nfor i in range(3):\n    for j in range(i):\n        k = k + 1\nprint(k)',
      opts: ['3', '9', '6'], why: ['', 'Не заметил, что внутренний цикл зависит от i', 'Думает, что range(i) включает само i'],
      exp: 'При i = 0, 1, 2 внутренний цикл делает 0, 1 и 2 шага: 0 + 1 + 2 = 3.' },
    { id: 'recursion', lesson: 14, topic: 'Рекурсия', code: 'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\n\nprint(f(4))',
      opts: ['24', '10', '4'], why: ['', 'Складывает вместо умножения', 'Не разворачивает рекурсивные вызовы'],
      exp: 'f(4) = 4 · f(3) = 4 · 3 · f(2) = 4 · 3 · 2 · f(1) = 24.' }
  ];
  const TITLES = { 1: 'Деление и остаток', 3: 'Переменные', 4: 'if / elif / else', 5: 'Циклы for и while', 6: 'Списки',
    9: 'Цикл в цикле', 14: 'Рекурсия', 15: 'Стек и очередь' };
  const LEVELS = ['start', 'basic', 'sure', 'pro'];
  const LEVEL = {
    start: { name: 'Новичок', tasks: 'easy', nox: 'nox-thinking' },
    basic: { name: 'Базовый', tasks: 'easy', nox: 'nox-happy' },
    sure: { name: 'Уверенный', tasks: 'medium', nox: 'nox-excited' },
    pro: { name: 'Продвинутый', tasks: 'hard', nox: 'nox-celebrating' }
  };
  const SELF = [
    { id: 'start', title: 'Только начинаю', sub: 'Ещё не писал код' },
    { id: 'basic', title: 'Знаю основы', sub: 'Переменные, print, if' },
    { id: 'sure', title: 'Уверенно пишу', sub: 'Циклы, списки, функции' },
    { id: 'pro', title: 'Решаю олимпиадные', sub: 'Сортировки, рекурсия, сложность' }
  ];
  const TASK_LABEL = { easy: 'Задачи: лёгкий уровень', medium: 'Задачи: средний уровень', hard: 'Задачи: сложный уровень' };
  const levelFor = score => score <= 2 ? 'start' : score <= 4 ? 'basic' : score <= 6 ? 'sure' : 'pro';

  // ---------- Supabase Auth ----------
  const cfg = () => window.NoxelConfig || {};
  const authOn = () => Boolean(cfg().supabaseUrl && cfg().publishableKey);
  const base = () => String(cfg().supabaseUrl || '').replace(/\/$/, '');
  function sessKey() {
    try { return 'sb-' + new URL(cfg().supabaseUrl).hostname.split('.')[0] + '-auth-token'; } catch (e) { return ''; }
  }
  const session = () => { const k = sessKey(); return k ? get(k) : null; };
  function account() {
    const s = session();
    if (s && s.user && s.user.email && !s.user.is_anonymous) return { email: s.user.email, id: s.user.id, meta: s.user.user_metadata || {} };
    const p = get(PENDING);
    return p && p.email ? { email: p.email, pending: true } : null;
  }
  const signedIn = () => { const a = account(); return Boolean(a && !a.pending); };
  const here = () => location.origin + location.pathname;

  async function api(path, body, token, method) {
    const headers = { 'Content-Type': 'application/json', apikey: cfg().publishableKey, 'X-Supabase-Api-Version': '2024-01-01' };
    if (token) headers.Authorization = 'Bearer ' + token;
    let r;
    try {
      r = await fetch(base() + path, { method: method || 'POST', headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      const err = new Error('network'); err.code = 'network'; throw err;
    }
    const text = await r.text();
    let j = {};
    try { j = text ? JSON.parse(text) : {}; } catch (e) { }
    if (!r.ok) {
      const err = new Error(j.msg || j.message || j.error_description || 'HTTP ' + r.status);
      err.code = j.error_code || (typeof j.code === 'string' ? j.code : '') || j.error || (r.status === 429 ? 'rate_limit' : '');
      err.status = r.status;
      throw err;
    }
    return j;
  }
  function saveSession(j) {
    const now = Math.round(Date.now() / 1000);
    const life = Number(j.expires_in) || 3600;
    const s = { access_token: j.access_token, token_type: j.token_type || 'bearer', expires_in: life,
      expires_at: Number(j.expires_at) || now + life, refresh_token: j.refresh_token, user: j.user };
    put(sessKey(), s);
    del(PENDING);
    changed();
    if (window.NoxelCloud && NoxelCloud.sync) { try { NoxelCloud.sync(); } catch (e) { } }
    return s;
  }
  // Действующая сессия ученика с почтой; при необходимости обновляется по refresh_token.
  async function fresh() {
    const s = session();
    if (!s || !s.access_token || !s.user || s.user.is_anonymous) return null;
    if (s.expires_at && s.expires_at > Date.now() / 1000 + 60) return s;
    if (!s.refresh_token) return null;
    try { return saveSession(await api('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
    catch (e) { return null; }
  }

  // Невидимая капча (hCaptcha или Turnstile), если она включена в проекте Supabase.
  const captchaOn = () => ['hcaptcha', 'turnstile'].includes(cfg().captchaProvider) && Boolean(cfg().captchaSiteKey);
  let captchaLoad = null;
  function captchaApi() {
    const kind = cfg().captchaProvider, name = kind === 'hcaptcha' ? 'hcaptcha' : 'turnstile';
    if (window[name] && window[name].render) return Promise.resolve(window[name]);
    if (!captchaLoad) captchaLoad = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.async = true;
      s.src = kind === 'hcaptcha' ? 'https://js.hcaptcha.com/1/api.js?render=explicit&hl=' + lang()
        : 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      const fail = () => { clearTimeout(timer); s.remove(); captchaLoad = null; reject(Object.assign(new Error('captcha'), { code: 'captcha_unavailable' })); };
      const timer = setTimeout(fail, 12000);
      s.onerror = fail;
      s.onload = () => {
        let n = 0;
        (function wait() {
          if (window[name] && window[name].render) { clearTimeout(timer); resolve(window[name]); }
          else if (n++ < 60) setTimeout(wait, 100);
          else fail();
        })();
      };
      document.head.appendChild(s);
    });
    return captchaLoad;
  }
  async function captchaToken(holder) {
    if (!captchaOn()) return undefined;
    const api_ = await captchaApi();
    const c = cfg();
    if (c.captchaProvider === 'hcaptcha') {
      if (holder._cap == null) holder._cap = api_.render(holder, { sitekey: c.captchaSiteKey, size: 'invisible' });
      try { return (await api_.execute(holder._cap, { async: true })).response; }
      catch (e) { throw Object.assign(new Error('captcha'), { code: e === 'challenge-closed' ? 'captcha_closed' : 'captcha_failed' }); }
    }
    return new Promise((resolve, reject) => {
      holder._ok = resolve; holder._bad = reject;
      if (holder._cap == null) holder._cap = api_.render(holder, { sitekey: c.captchaSiteKey, execution: 'execute', appearance: 'interaction-only',
        callback: tok => holder._ok && holder._ok(tok),
        'error-callback': () => holder._bad && holder._bad(Object.assign(new Error('captcha'), { code: 'captcha_failed' })) });
      api_.execute(holder._cap);
    });
  }
  function captchaReset(holder) {
    const a = window[cfg().captchaProvider === 'hcaptcha' ? 'hcaptcha' : 'turnstile'];
    try { if (a && holder && holder._cap != null) a.reset(holder._cap); } catch (e) { }
  }
  function errorText(e) {
    const c = String((e && e.code) || '');
    if (/invalid_credentials|invalid_grant/.test(c)) return 'Неверный email или пароль.';
    if (c === 'email_not_confirmed') return 'Почта ещё не подтверждена. Открой письмо от Noxel или отправь его ещё раз.';
    if (/user_already_exists|email_exists/.test(c)) return 'Такой email уже зарегистрирован. Войди в аккаунт.';
    if (c === 'weak_password') return 'Пароль слишком простой. Сделай его длиннее и добавь цифры.';
    if (/email_address_invalid|validation_failed/.test(c)) return 'Проверь адрес почты.';
    if (/rate_limit|over_/.test(c) || (e && e.status === 429)) return 'Слишком много попыток. Подожди минуту и попробуй снова.';
    if (c === 'captcha_closed') return 'Проверка закрыта. Нажми кнопку ещё раз.';
    if (c === 'captcha_failed') return 'Проверка «я не робот» не прошла. Попробуй ещё раз.';
    if (/signup_disabled|provider_disabled/.test(c)) return 'Регистрация по email сейчас выключена. Можно продолжить без аккаунта.';
    if (/network|captcha_unavailable/.test(c)) return 'Нет связи с сервером входа. Проверь интернет или продолжи без аккаунта.';
    if (/otp_expired|access_denied/.test(c)) return 'Ссылка из письма устарела. Войди или запроси новое письмо.';
    return 'Не получилось войти. Попробуй ещё раз или продолжи без аккаунта.';
  }

  // ---------- прогресс ----------
  function saveName(name) {
    name = String(name || '').trim().slice(0, 26);
    if (!name) return;
    const p = get(PLAYER) || {};
    p.name = name;
    put(PLAYER, p);
  }
  function playerName() {
    const n = (get(PLAYER) || {}).name;
    return n && n !== 'Zhantore' ? n : '';
  }
  function presetTasks(level, force) {
    let s = get(TASKS);
    if (s && s.answers && !force) return;
    if (!s || !s.answers) s = { level, answers: { easy: [], medium: [], hard: [] } };
    s.level = level;
    put(TASKS, s);
  }
  const meta = p => ({ noxel_level: p.level, noxel_score: p.score, noxel_total: p.total, noxel_start: p.start, noxel_at: p.at,
    name: p.name || playerName() || undefined, grade: p.grade || undefined });
  // Итог из аккаунта, если на этом устройстве теста ещё не было.
  function restore(user) {
    const m = (user && user.user_metadata) || {};
    if (m.name && !playerName()) saveName(m.name);
    if (get(PLACE)) return true;
    if (!LEVEL[m.noxel_level]) return false;
    put(PLACE, { v: 1, at: m.noxel_at || new Date().toISOString(), level: m.noxel_level, score: Number(m.noxel_score) || 0,
      total: Number(m.noxel_total) || Q.length, start: Number(m.noxel_start) || 1, tasks: LEVEL[m.noxel_level].tasks, restored: true });
    put(DONE, 'done');
    return true;
  }
  // Ответы теста — в общий журнал попыток (его читает облако 3D-мира) и сразу в Supabase, если ученик вошёл.
  function record(rows) {
    for (const e of rows) put('noxel-attempt:' + e.event_id, e);
    window.dispatchEvent(new Event('noxel-attempt'));
  }
  async function pushToAccount(p, rows) {
    const s = await fresh();
    if (!s) return false;
    let saved = false;
    try {
      const u = await api('/auth/v1/user', { data: meta(p) }, s.access_token, 'PUT');
      if (u && u.id) { const cur = session(); if (cur) { cur.user = u; put(sessKey(), cur); } }
      saved = true;
    } catch (e) { }
    if (rows && rows.length) {
      try {
        const r = await fetch(base() + '/rest/v1/noxel_attempts?on_conflict=user_id,event_id', {
          method: 'POST',
          headers: { apikey: cfg().publishableKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json',
            Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify(rows.map(e => Object.assign({ user_id: s.user.id }, e)))
        });
        if (r.ok) for (const e of rows) put('noxel-sent:' + s.user.id + ':' + e.event_id, '1');
      } catch (e) { }
    }
    return saved;
  }

  // ---------- разметка ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const asset = name => new URL('../assets/' + name + '.webp', script.src).href;
  function href(kind, n) {
    const map = { world: opts.world || 'map.html', lessons: opts.lessons || 'lessons.html', tasks: opts.tasks || 'tasks.html' };
    const u = new URL(map[kind], document.baseURI);
    if (n) u.searchParams.set('lesson', n);
    return u.href;
  }
  function code(src) {
    const out = h('code');
    const re = /("[^"]*")|(\b\d+\b)|\b(def|if|elif|else|for|in|return|while)\b|\b(print|range|len)\b/g;
    let last = 0, m;
    while ((m = re.exec(src))) {
      if (m.index > last) out.append(src.slice(last, m.index));
      out.append(h('span', { class: m[1] ? 'str' : m[2] ? 'num' : m[3] ? 'kw' : 'fn' }, m[0]));
      last = re.lastIndex;
    }
    out.append(src.slice(last));
    return h('pre', { class: 'ob-code', translate: 'no' }, out);
  }
  const nox = (name, size) => h('img', { src: asset(name), alt: '', width: size, height: size, decoding: 'async' });
  const bars = (n, cls) => h('span', { class: cls || 'ob-bars', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(i => h('i', { class: i < n ? 'on' : null })));
  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }

  // ---------- окно ----------
  let ui = null;
  let st = null;
  let cssReady = null;
  function css() {
    if (!cssReady) cssReady = new Promise(resolve => {
      const l = h('link', { rel: 'stylesheet', href: new URL('onboarding.css', script.src).href, id: 'onboarding-css' });
      l.onload = l.onerror = () => resolve();
      document.head.appendChild(l);
    });
    return cssReady;
  }
  const STEPS = ['Вход', 'О тебе', 'Тест', 'Итог'];
  const STEP_OF = { auth: 0, forgot: 0, newpass: 0, check: 0, account: 0, about: 1, quiz: 2, result: 3 };

  async function open(step, extra) {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    await css();
    const first = !raw(DONE) && !(extra && extra.manual);
    if (!st) st = { tab: 'in', email: '', self: null, name: playerName(), grade: null, i: 0, answers: [], order: null, first };
    if (!ui) build(first);
    go(step || (signedIn() || !authOn() ? 'about' : 'auth'), extra);
  }
  function build(first) {
    const steps = h('div', { class: 'ob-steps', role: 'img' }, STEPS.map(() => h('i')));
    const closeBtn = first
      ? h('button', { type: 'button', class: 'ob-skip', onclick: () => close(true) }, 'Пропустить')
      : h('button', { type: 'button', class: 'ob-x', 'aria-label': 'Закрыть', onclick: () => close(false) }, '✕');
    const body = h('div', { class: 'ob-body' });
    const card = h('div', { class: 'ob-card' },
      h('header', { class: 'ob-top' },
        h('span', { class: 'ob-brand' }, h('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true',
          html: '<path fill="#FFC466" d="M12 1.5c.5 4.9 3.6 8 8.5 8.5-4.9.5-8 3.6-8.5 8.5-.5-4.9-3.6-8-8.5-8.5 4.9-.5 8-3.6 8.5-8.5Z"/>' }),
          h('span', { translate: 'no' }, 'Noxel')),
        steps, h('span', { 'data-lang-switch': '' }), closeBtn),
      body);
    const root = h('div', { class: 'ob', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Вход и мини-тест Noxel' }, card);
    root.addEventListener('keydown', trap);
    root.addEventListener('mousedown', e => { if (e.target === root && st && !st.first) close(false); });
    ui = { root, card, body, steps, opener: document.activeElement, overflow: document.documentElement.style.overflow };
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(root);
    if (window.NoxelI18n && NoxelI18n.mount) NoxelI18n.mount();
    requestAnimationFrame(() => root.classList.add('on'));
  }
  function trap(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(st.first); return; }
    if (e.key !== 'Tab') return;
    const all = [...ui.card.querySelectorAll('button:not([disabled]), a[href], input:not([disabled])')]
      .filter(x => x.type === 'radio' || x.offsetParent !== null);
    const radios = all.filter(x => x.type === 'radio');
    const keep = radios.find(r => r.checked) || radios[0];
    const list = all.filter(x => x.type !== 'radio' || x === keep);
    if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); list[list.length - 1].focus(); }
    else if (!e.shiftKey && i === list.length - 1) { e.preventDefault(); list[0].focus(); }
  }
  function close(skip) {
    if (!ui) return;
    if (skip && !raw(DONE)) put(DONE, 'skipped');
    const { root, opener, overflow } = ui;
    ui = null;
    st = null;
    document.documentElement.style.overflow = overflow;
    root.classList.remove('on');
    setTimeout(() => root.remove(), 250);
    if (opener && opener.focus && opener.isConnected) opener.focus();
  }
  function go(step, extra) {
    st.step = step;
    const n = STEP_OF[step];
    [...ui.steps.children].forEach((el, i) => { el.className = i < n ? 'done' : i === n ? 'on' : ''; });
    ui.steps.setAttribute('aria-label', 'Шаг ' + (n + 1) + ' из ' + STEPS.length + ': ' + STEPS[n]);
    const view = VIEWS[step](extra || {});
    ui.body.replaceChildren(view);
    ui.card.scrollTop = 0;
    // На телефоне не открываем клавиатуру сразу: фокус на заголовок, а не в поле ввода.
    let focus = view.querySelector('[data-focus]');
    if (!focus || (focus.tagName === 'INPUT' && focus.type !== 'radio' && matchMedia('(pointer: coarse)').matches)) focus = view.querySelector('h2, .ob-bubble b');
    if (focus) { if (!/^(BUTTON|INPUT|A)$/.test(focus.tagName)) focus.tabIndex = -1; focus.focus({ preventScroll: true }); }
  }
  function busy(btn, on, label) {
    btn.disabled = on;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }
  function say(box, text, kind) {
    box.className = 'ob-msg' + (kind ? ' ' + kind : '');
    box.textContent = text || '';
  }
  function hero(img, title, text) {
    return h('div', { class: 'ob-hero' }, nox(img, 96), h('div', { class: 'ob-bubble' }, h('b', null, title), text ? h('span', null, text) : null));
  }

  // ---------- шаги ----------
  const VIEWS = {
    auth(extra) {
      const up = st.tab === 'up';
      const msg = h('p', { class: 'ob-msg', role: 'alert' });
      const email = h('input', { id: 'ob-email', type: 'email', name: 'email', autocomplete: 'email', inputmode: 'email', required: true,
        placeholder: 'you@mail.kz', value: st.email || (account() || {}).email || '', 'data-focus': '' });
      const pass = h('input', { id: 'ob-pass', type: 'password', name: 'password', required: true, minlength: '6',
        autocomplete: up ? 'new-password' : 'current-password', placeholder: up ? 'Не меньше 6 символов' : '' });
      const eye = h('button', { type: 'button', class: 'ob-eye', 'aria-label': 'Показать пароль', 'aria-pressed': 'false', onclick: () => {
        const show = pass.type === 'password';
        pass.type = show ? 'text' : 'password';
        eye.setAttribute('aria-pressed', String(show));
        eye.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
        eye.replaceChildren(eyeIcon(show));
      } }, eyeIcon(false));
      const holder = h('div', { class: 'ob-captcha' });
      const submit = h('button', { type: 'submit', class: 'ob-btn wide' }, up ? 'Создать аккаунт' : 'Войти');
      const resend = h('button', { type: 'button', class: 'ob-link', hidden: true, onclick: async () => {
        busy(resend, true, 'Отправляем…');
        try {
          const token = await captchaToken(holder);
          await api('/auth/v1/resend?redirect_to=' + encodeURIComponent(here()), { type: 'signup', email: email.value.trim(),
            gotrue_meta_security: { captcha_token: token } });
          say(msg, 'Письмо отправлено.', 'ok');
        } catch (e) { say(msg, errorText(e), 'bad'); }
        finally { captchaReset(holder); busy(resend, false); }
      } }, 'Отправить письмо ещё раз');
      const form = h('form', { class: 'ob-form', novalidate: true, onsubmit: async e => {
        e.preventDefault();
        st.email = email.value.trim();
        if (!email.checkValidity() || !st.email) { say(msg, 'Проверь адрес почты.', 'bad'); email.focus(); return; }
        if (pass.value.length < 6) { say(msg, up ? 'Пароль — не меньше 6 символов.' : 'Введи пароль.', 'bad'); pass.focus(); return; }
        say(msg, '');
        resend.hidden = true;
        busy(submit, true, up ? 'Создаём аккаунт…' : 'Входим…');
        try {
          const token = await captchaToken(holder);
          const security = { captcha_token: token };
          if (up) {
            const j = await api('/auth/v1/signup?redirect_to=' + encodeURIComponent(here()), { email: st.email, password: pass.value,
              data: { name: playerName() || undefined }, gotrue_meta_security: security });
            if (j.access_token) { saveSession(j); afterLogin(j.user, true); return; }
            const user = j.user || j;
            if (Array.isArray(user.identities) && user.identities.length === 0) {
              st.tab = 'in'; go('auth', { message: 'Такой email уже зарегистрирован. Войди в аккаунт.' }); return;
            }
            put(PENDING, { email: st.email, at: Date.now() });
            changed();
            go('check');
          } else {
            const j = await api('/auth/v1/token?grant_type=password', { email: st.email, password: pass.value, gotrue_meta_security: security });
            saveSession(j);
            afterLogin(j.user, false);
          }
        } catch (err) {
          say(msg, errorText(err), 'bad');
          if (err.code === 'email_not_confirmed') resend.hidden = false;
          if (/user_already_exists|email_exists/.test(err.code || '')) { st.tab = 'in'; go('auth', { message: errorText(err) }); }
        } finally {
          captchaReset(holder);
          if (submit.isConnected) busy(submit, false);
        }
      } },
        h('label', { class: 'ob-field', for: 'ob-email' }, h('span', null, 'Почта'), h('span', { class: 'ob-input' }, email)),
        h('label', { class: 'ob-field', for: 'ob-pass' }, h('span', null, 'Пароль'), h('span', { class: 'ob-input' }, pass, eye)),
        msg, resend, submit, holder);
      if (extra.message) say(msg, extra.message, extra.kind || 'bad');
      const tab = (id, label) => h('button', { type: 'button', role: 'tab', id: 'ob-tab-' + id, 'aria-selected': String(st.tab === id),
        tabindex: st.tab === id ? '0' : '-1', onclick: () => { if (st.tab !== id) { st.tab = id; st.email = email.value.trim(); go('auth'); } },
        onkeydown: e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { st.tab = st.tab === 'in' ? 'up' : 'in'; st.email = email.value.trim(); go('auth'); ui.card.querySelector('#ob-tab-' + st.tab).focus(); } } }, label);
      return h('div', { class: 'ob-view' },
        hero('nox-happy', 'Привет! Я Нокс.', 'Войди, чтобы прогресс и уровень были с тобой на любом устройстве. Потом — мини-тест на 2 минуты.'),
        h('div', { class: 'ob-tabs', role: 'tablist', 'aria-label': 'Аккаунт' }, tab('in', 'Вход'), tab('up', 'Регистрация')),
        form,
        h('div', { class: 'ob-under' },
          up ? null : h('button', { type: 'button', class: 'ob-link', onclick: () => { st.email = email.value.trim(); go('forgot'); } }, 'Забыл пароль?'),
          captchaOn() ? h('small', { class: 'ob-legal' }, 'Вход защищает hCaptcha', ' · ',
            h('a', { href: 'https://www.hcaptcha.com/privacy', target: '_blank', rel: 'noopener' }, 'Конфиденциальность'), ' · ',
            h('a', { href: 'https://www.hcaptcha.com/terms', target: '_blank', rel: 'noopener' }, 'Условия')) : null),
        h('div', { class: 'ob-or' }, h('span', null, 'или')),
        get(PLACE) ? h('button', { type: 'button', class: 'ob-btn ghost wide', onclick: () => close(false) }, 'Закрыть')
          : h('button', { type: 'button', class: 'ob-btn ghost wide', onclick: () => go('about') }, 'Продолжить без аккаунта'));
    },

    check() {
      const a = account() || {};
      return h('div', { class: 'ob-view' },
        hero('nox-excited', 'Проверь почту', 'Мы отправили письмо на ' + (a.email || st.email) + '. Открой ссылку из него — и вход завершится.'),
        h('p', { class: 'ob-lead' }, 'А пока пройди мини-тест — результат сохранится.'),
        h('div', { class: 'ob-actions' },
          h('button', { type: 'button', class: 'ob-btn ghost', onclick: () => { st.tab = 'in'; go('auth'); } }, 'Назад'),
          get(PLACE) ? h('button', { type: 'button', class: 'ob-btn', 'data-focus': '', onclick: () => close(false) }, 'Готово')
            : h('button', { type: 'button', class: 'ob-btn', 'data-focus': '', onclick: () => go('about') }, 'К мини-тесту')));
    },

    forgot() {
      const msg = h('p', { class: 'ob-msg', role: 'alert' });
      const email = h('input', { id: 'ob-email', type: 'email', autocomplete: 'email', inputmode: 'email', required: true,
        placeholder: 'you@mail.kz', value: st.email || '', 'data-focus': '' });
      const holder = h('div', { class: 'ob-captcha' });
      const submit = h('button', { type: 'submit', class: 'ob-btn wide' }, 'Прислать ссылку');
      return h('div', { class: 'ob-view' },
        hero('nox-thinking', 'Восстановить пароль', 'Пришлём ссылку, по которой можно задать новый пароль.'),
        h('form', { class: 'ob-form', novalidate: true, onsubmit: async e => {
          e.preventDefault();
          st.email = email.value.trim();
          if (!email.checkValidity() || !st.email) { say(msg, 'Проверь адрес почты.', 'bad'); return; }
          busy(submit, true, 'Отправляем…');
          try {
            const token = await captchaToken(holder);
            await api('/auth/v1/recover?redirect_to=' + encodeURIComponent(here()), { email: st.email, gotrue_meta_security: { captcha_token: token } });
            say(msg, 'Ссылка отправлена на ' + st.email + '.', 'ok');
          } catch (err) { say(msg, errorText(err), 'bad'); }
          finally { captchaReset(holder); busy(submit, false); }
        } },
          h('label', { class: 'ob-field', for: 'ob-email' }, h('span', null, 'Почта'), h('span', { class: 'ob-input' }, email)),
          msg, submit, holder),
        h('div', { class: 'ob-under' }, h('button', { type: 'button', class: 'ob-link', onclick: () => go('auth') }, 'Назад')));
    },

    newpass() {
      const msg = h('p', { class: 'ob-msg', role: 'alert' });
      const pass = h('input', { id: 'ob-pass', type: 'password', autocomplete: 'new-password', minlength: '6', required: true,
        placeholder: 'Не меньше 6 символов', 'data-focus': '' });
      const submit = h('button', { type: 'submit', class: 'ob-btn wide' }, 'Сохранить пароль');
      return h('div', { class: 'ob-view' },
        hero('nox-thinking', 'Новый пароль', null),
        h('form', { class: 'ob-form', novalidate: true, onsubmit: async e => {
          e.preventDefault();
          if (pass.value.length < 6) { say(msg, 'Пароль — не меньше 6 символов.', 'bad'); return; }
          busy(submit, true, 'Сохраняем…');
          try {
            const s = await fresh();
            if (!s) throw Object.assign(new Error('expired'), { code: 'otp_expired' });
            const u = await api('/auth/v1/user', { password: pass.value }, s.access_token, 'PUT');
            const cur = session(); if (cur && u && u.id) { cur.user = u; put(sessKey(), cur); }
            toast('Пароль обновлён.');
            afterLogin(u, false);
          } catch (err) { say(msg, errorText(err), 'bad'); busy(submit, false); }
        } },
          h('label', { class: 'ob-field', for: 'ob-pass' }, h('span', null, 'Пароль'), h('span', { class: 'ob-input' }, pass)),
          msg, submit));
    },

    account() {
      const a = account() || {};
      const p = get(PLACE);
      return h('div', { class: 'ob-view' },
        hero('nox-happy', 'Аккаунт', 'Ты вошёл как ' + a.email),
        p ? h('div', { class: 'ob-rec' }, h('small', null, 'Твой уровень'),
          h('h3', null, bars(LEVELS.indexOf(p.level) + 1, 'ob-bars inline'), ' ', LEVEL[p.level].name, ' · ', p.score + ' из ' + p.total + ' верно'))
          : h('p', { class: 'ob-lead' }, 'Мини-тест ещё не пройден.'),
        h('div', { class: 'ob-actions' },
          h('button', { type: 'button', class: 'ob-btn ghost', onclick: signOut }, 'Выйти'),
          h('button', { type: 'button', class: 'ob-btn', 'data-focus': '', onclick: () => go('about') }, p ? 'Пройти заново' : 'Пройти мини-тест')));
    },

    about() {
      const msg = h('p', { class: 'ob-msg', role: 'alert' });
      const levels = h('div', { class: 'ob-levels', role: 'radiogroup', 'aria-label': 'Насколько ты знаешь программирование?' },
        SELF.map((o, i) => {
          const input = h('input', { type: 'radio', name: 'ob-self', value: o.id, checked: st.self === o.id, 'data-focus': i === 0 && !st.self ? '' : null,
            onchange: () => { st.self = o.id; levels.querySelectorAll('.ob-level').forEach(l => l.classList.toggle('sel', l.contains(input))); say(msg, ''); } });
          if (st.self === o.id) input.setAttribute('data-focus', '');
          return h('label', { class: 'ob-level' + (st.self === o.id ? ' sel' : '') }, input, bars(i + 1),
            h('span', null, h('b', null, o.title), h('small', null, o.sub)));
        }));
      const name = h('input', { id: 'ob-name', maxlength: '26', autocomplete: 'given-name', value: st.name || '', placeholder: 'Например, Айгерим',
        oninput: () => { st.name = name.value; } });
      const grades = h('div', { class: 'ob-grades', role: 'group', 'aria-label': 'Класс' }, [5, 6, 7, 8, 9, 10, 11].map(g =>
        h('button', { type: 'button', 'aria-pressed': String(st.grade === g), onclick: e => {
          st.grade = st.grade === g ? null : g;
          grades.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.textContent) === st.grade)));
          e.currentTarget.focus();
        } }, String(g))));
      return h('div', { class: 'ob-view' },
        h('h2', null, 'Насколько ты знаешь программирование?'),
        levels,
        h('div', { class: 'ob-row2' },
          h('label', { class: 'ob-field', for: 'ob-name' }, h('span', null, 'Как тебя зовут?'), h('span', { class: 'ob-input' }, name)),
          h('div', { class: 'ob-field' }, h('span', null, 'Класс'), grades)),
        msg,
        h('div', { class: 'ob-actions split' },
          h('small', { class: 'ob-hint' }, '7 вопросов · около 2 минут'),
          h('button', { type: 'button', class: 'ob-btn', onclick: () => {
            if (!st.self) { say(msg, 'Выбери один вариант.', 'bad'); (levels.querySelector('input') || {}).focus && levels.querySelector('input').focus(); return; }
            saveName(st.name);
            st.i = 0; st.answers = []; st.order = Q.map(q => shuffle(q.opts.map((_, k) => k)));
            go('quiz');
          } }, 'Начать мини-тест')));
    },

    quiz() {
      const q = Q[st.i];
      const order = st.order[st.i];
      const dots = h('div', { class: 'ob-dots', 'aria-hidden': 'true' }, Q.map((_, i) => {
        const a = st.answers[i];
        return h('i', { class: a ? (a.ok ? 'ok' : 'bad') : i === st.i ? 'cur' : null });
      }));
      const fb = h('div', { class: 'ob-fbwrap', 'aria-live': 'polite' });
      const next = h('div', { class: 'ob-actions' });
      const buttons = order.map(k => h('button', { type: 'button', class: 'ob-opt', translate: 'no', 'data-focus': k === order[0] ? '' : null,
        onclick: () => answer(k) }, q.opts[k]));
      function answer(k) {
        if (st.answers[st.i]) return;
        const ok = k === 0;
        st.answers[st.i] = { pick: k, ok, cause: ok ? '' : q.why[k] };
        buttons.forEach((b, j) => {
          b.disabled = true;
          const kk = order[j];
          if (kk === 0) b.classList.add('ok');
          else if (kk === k) b.classList.add('bad');
        });
        dots.children[st.i].className = ok ? 'ok' : 'bad';
        const prev = st.answers[st.i - 1];
        const stop = !ok && prev && !prev.ok && st.i >= 2 && st.i < Q.length - 1;
        const last = st.i === Q.length - 1 || stop;
        fb.replaceChildren(h('div', { class: 'ob-fb' + (ok ? '' : ' bad') }, nox(ok ? 'nox-happy' : 'nox-confused', 56),
          h('div', null,
            h('b', null, ok ? 'Верно!' : 'Неверно.'),
            ok ? null : h('p', null, h('span', null, 'Правильный ответ:'), ' ', h('code', { translate: 'no' }, q.opts[0])),
            ok ? null : h('p', { class: 'cause' }, h('span', null, 'Похоже, причина:'), ' ', h('span', null, q.why[k])),
            h('p', null, q.exp),
            stop ? h('p', { class: 'note' }, 'Дальше темы сложнее — остановимся здесь.') : null)));
        const btn = h('button', { type: 'button', class: 'ob-btn', onclick: () => {
          if (last) finish(); else { st.i++; go('quiz'); }
        } }, last ? 'Узнать результат' : 'Дальше');
        next.replaceChildren(btn);
        btn.focus({ preventScroll: true });
        btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return h('div', { class: 'ob-view' },
        h('div', { class: 'ob-qhead' }, h('span', { class: 'ob-pill' }, q.topic), h('span', { class: 'ob-count' }, 'Вопрос ' + (st.i + 1) + ' из ' + Q.length)),
        dots,
        h('h2', { class: 'ob-q' }, 'Что выведет программа?'),
        code(q.code),
        h('div', { class: 'ob-opts', role: 'group', 'aria-label': 'Варианты ответа' }, buttons),
        fb, next);
    },

    result() {
      const p = get(PLACE);
      if (!p) return VIEWS.about();
      const L = LEVEL[p.level];
      const a = account();
      const self = SELF.find(s => s.id === p.self);
      const diff = self ? LEVELS.indexOf(p.level) - LEVELS.indexOf(self.id) : null;
      const onWorld = opts.here === 'world';
      const status = h('p', { class: 'ob-status', role: 'status' });
      if (a && !a.pending) status.textContent = 'Результат сохранён в аккаунте ' + a.email;
      else {
        status.append(h('span', null, 'Результат сохранён на этом устройстве.'), ' ');
        if (authOn()) status.append(h('button', { type: 'button', class: 'ob-link', onclick: () => go('auth') }, a && a.pending ? 'Войти' : 'Войти, чтобы не потерять его'));
      }
      return h('div', { class: 'ob-view' },
        h('div', { class: 'ob-result' }, nox(L.nox, 128),
          h('div', null,
            h('div', { class: 'ob-kicker' }, 'Твой уровень'),
            h('h2', { class: 'ob-level-name' }, L.name),
            h('div', { class: 'ob-scoreline' }, bars(LEVELS.indexOf(p.level) + 1, 'ob-gauge'), h('b', null, p.score + ' из ' + p.total + ' верно')),
            diff == null ? null : h('p', { class: 'ob-self' },
              h('span', null, 'Самооценка: ' + self.title), ' · ',
              h('span', null, diff > 0 ? 'Ты знаешь больше, чем думал.' : diff === 0 ? 'Самооценка совпала с тестом.' : 'Начнём чуть раньше — так быстрее дойдём до сложного.')))),
        p.topics ? h('ul', { class: 'ob-topics', 'aria-label': 'Темы теста' }, p.topics.map(x => {
          const q = Q.find(z => z.id === x.id);
          return q ? h('li', { class: x.ok ? 'ok' : x.done ? 'bad' : 'skip' }, h('span', { class: 'sr' }, x.ok ? 'Верно' : x.done ? 'Неверно' : 'Не было'), q.topic) : null;
        })) : null,
        h('div', { class: 'ob-rec' },
          h('small', null, 'Рекомендуем начать'),
          h('h3', null, 'Урок ' + p.start + ' · ' + (TITLES[p.start] || '')),
          h('div', { class: 'ob-actions start' },
            h('a', { class: 'ob-btn', href: href('lessons', p.start), 'data-focus': '' }, 'Смотреть урок'),
            h('a', { class: 'ob-btn ghost', href: href('tasks'), onclick: () => presetTasks(p.tasks, true) }, TASK_LABEL[p.tasks]))),
        status,
        h('div', { class: 'ob-actions split' },
          h('button', { type: 'button', class: 'ob-link', onclick: () => go('about') }, 'Пройти заново'),
          onWorld ? h('button', { type: 'button', class: 'ob-btn ghost', onclick: () => close(false) }, 'Готово')
            : h('a', { class: 'ob-btn ghost', href: href('world') }, 'В 3D-мир')));
    }
  };
  function eyeIcon(open) {
    return h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': 'true', html: open
      ? '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-3 3.4M6.5 7.5C4.3 9 3 12 3 12s4 6 9 6c1.6 0 3-.4 4.3-1.1M9.9 10a3 3 0 0 0 4.1 4.1"/>'
      : '<path fill="none" stroke="currentColor" stroke-width="2" d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>' });
  }

  function finish() {
    const topics = Q.map((q, i) => ({ id: q.id, ok: Boolean(st.answers[i] && st.answers[i].ok), done: Boolean(st.answers[i]) }));
    const score = topics.filter(x => x.ok).length;
    const level = levelFor(score);
    const wrong = Q.filter((q, i) => !topics[i].ok).map(q => q.lesson);
    const start = score <= 2 ? 1 : wrong.length ? Math.min(...wrong) : 15;
    const p = { v: 1, at: new Date().toISOString(), level, score, total: Q.length, start, tasks: LEVEL[level].tasks,
      self: st.self, name: (st.name || '').trim(), grade: st.grade, topics };
    put(PLACE, p);
    put(DONE, 'done');
    presetTasks(p.tasks, false);
    const now = Date.now();
    const rows = Q.map((q, i) => st.answers[i] && { event_id: uuid(), at: new Date(now + i).toISOString(), domain: 'course', skill: q.id,
      item: 'placement:' + q.id, correct: st.answers[i].ok, guess: 1 / q.opts.length, cause: st.answers[i].cause || '' }).filter(Boolean);
    record(rows);
    changed();
    go('result');
    pushToAccount(p, rows);
  }
  function afterLogin(user, isNew) {
    const has = restore(user);
    const p = get(PLACE);
    if (p && !(user && user.user_metadata && user.user_metadata.noxel_level)) pushToAccount(p, []);
    changed();
    if (has && !isNew) {
      close(false);
      toast(p ? 'С возвращением! Уровень: ' + LEVEL[p.level].name + '.' : 'Ты вошёл как ' + (user && user.email));
      return;
    }
    if (!ui) open(p ? 'result' : 'about', { manual: true });
    else go(p ? 'result' : 'about');
  }
  async function signOut() {
    const s = session();
    if (s && s.access_token) api('/auth/v1/logout?scope=local', null, s.access_token).catch(() => { });
    del(sessKey());
    del(PENDING);
    changed();
    close(false);
    toast('Ты вышел из аккаунта.');
  }

  // ---------- уведомления, кнопки в шапке, карточка профиля ----------
  function toast(text) {
    css().then(() => {
      const el = h('div', { class: 'ob-toast', role: 'status' }, text);
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('on'));
      setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, 4200);
    });
  }
  function changed() {
    const a = account();
    document.querySelectorAll('[data-account]').forEach(b => {
      b.hidden = !authOn() && !get(PLACE);
      const label = b.querySelector('span') || b;
      const name = a && !a.pending ? (playerName() || a.email.split('@')[0]) : '';
      label.textContent = name || 'Войти';
      b.setAttribute('title', a && !a.pending ? a.email : t('Войти'));
      b.classList.toggle('in', Boolean(name));
    });
    document.querySelectorAll('[data-onboarding-card]').forEach(fill);
    window.dispatchEvent(new Event('noxel-account'));
  }
  function fill(el) {
    const a = account();
    const p = get(PLACE);
    el.replaceChildren(h('section', { class: 'ob-pcard' },
      h('h3', null, 'Аккаунт и уровень'),
      h('p', null, a && !a.pending ? 'Ты вошёл как ' + a.email : a && a.pending ? 'Письмо отправлено на ' + a.email + '. Подтверди почту и войди.'
        : 'Без аккаунта прогресс хранится только на этом устройстве.'),
      h('p', null, p ? 'Уровень: ' + LEVEL[p.level].name + ' · ' + p.score + ' из ' + p.total : 'Мини-тест ещё не пройден.'),
      h('div', { class: 'action-row' },
        authOn() ? (a && !a.pending
          ? h('button', { type: 'button', class: 'soft', onclick: signOut }, 'Выйти')
          : h('button', { type: 'button', class: 'primary', onclick: () => open('auth', { manual: true }) }, 'Войти или создать аккаунт')) : null,
        h('button', { type: 'button', class: a && !a.pending ? 'primary' : 'soft', onclick: () => open('about', { manual: true }) },
          p ? 'Пройти заново' : 'Пройти мини-тест'))));
  }

  // Возврат по ссылке из письма: #access_token=…&type=signup|recovery или #error_code=…
  async function fromEmailLink() {
    const hash = location.hash;
    if (!/access_token=|error_code=|error_description=/.test(hash) || !authOn()) return false;
    const q = new URLSearchParams(hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    if (!q.get('access_token')) {
      open('auth', { manual: true, message: errorText({ code: q.get('error_code') || 'otp_expired' }) });
      return true;
    }
    try {
      const token = q.get('access_token');
      const user = await api('/auth/v1/user', null, token, 'GET');
      saveSession({ access_token: token, refresh_token: q.get('refresh_token'), expires_in: q.get('expires_in'), expires_at: q.get('expires_at'),
        token_type: q.get('token_type'), user });
      if (q.get('type') === 'recovery') { open('newpass', { manual: true }); return true; }
      restore(user);
      toast('Почта подтверждена. Ты вошёл как ' + user.email + '.');
      if (!get(PLACE)) open('about', { manual: true });
      else pushToAccount(get(PLACE), []);
    } catch (e) {
      open('auth', { manual: true, message: errorText(e) });
    }
    return true;
  }

  function boot() {
    if (document.querySelector('[data-onboarding-card]')) css();
    document.querySelectorAll('[data-account]').forEach(b => b.addEventListener('click', () =>
      open(signedIn() ? 'account' : authOn() ? 'auth' : 'result', { manual: true })));
    changed();
    fromEmailLink().then(handled => {
      if (handled) return;
      const forced = /(^|[#?&])welcome(\b|=)/.test(location.hash + '&' + location.search.slice(1));
      const quiet = /render=1/.test(location.hash) || navigator.webdriver;
      if (forced || (!raw(DONE) && !quiet)) setTimeout(() => { if (!ui) open(); }, forced ? 0 : 600);
    });
  }
  window.NoxelOnboarding = { open: (step, extra) => open(step, Object.assign({ manual: true }, extra)), card: el => { el.setAttribute('data-onboarding-card', ''); css(); fill(el); },
    account, placement: () => get(PLACE) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
