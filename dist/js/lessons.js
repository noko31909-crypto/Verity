// 30-секундные уроки AlgoQuest на Python. render(stage, lesson, t) рисует кадр урока в момент t (секунды).
// Шаги выполнения кода не написаны руками: run() каждого урока симулирует программу, поэтому
// подсветка строк, значения переменных и вывод всегда совпадают с настоящим Python.
(function (root) {
  'use strict';

  const DURATION = 30;
  const PHASE = { intro: [0, 3], question: [3, 8], mistake: [8, 12], run: [12, 25], answer: [25, 30] };

  // ---------- время и плавность ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const out = u => 1 - Math.pow(1 - u, 3);
  const back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const pop = (u, d = 0) => { const v = clamp((u - d) * 4); return `opacity:${v.toFixed(3)};transform:scale(${(0.6 + 0.4 * back(v)).toFixed(3)})`; };
  const rise = (u, d = 0) => { const v = out(clamp((u - d) * 3)); return `opacity:${v.toFixed(3)};transform:translateY(${((1 - v) * 24).toFixed(1)}px)`; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- подсветка Python ----------
  const KW = new Set(['def', 'return', 'if', 'elif', 'else', 'for', 'in', 'while', 'break', 'and', 'or', 'not', 'True', 'False', 'None']);
  const BI = new Set(['print', 'len', 'range', 'append', 'pop']);
  function py(line) {
    const re = /("(?:[^"\\]|\\.)*")|(\b\d+\b)|(\b[A-Za-z_]\w*\b)|(\s+)|(.)/g;
    let m, html = '', prev = '';
    while ((m = re.exec(line))) {
      if (m[1]) html += `<span class="s">${esc(m[1])}</span>`;
      else if (m[2]) html += `<span class="n">${m[2]}</span>`;
      else if (m[3]) {
        const w = m[3];
        html += KW.has(w) ? `<span class="k">${w}</span>` : BI.has(w) ? `<span class="b">${w}</span>` : prev === 'def' ? `<span class="f">${w}</span>` : `<span class="v">${w}</span>`;
        prev = w;
        continue;
      } else html += esc(m[4] || m[5]);
      if (m[4] === undefined) prev = '';
    }
    return html;
  }

  // ---------- примитивы визуализаций ----------
  const cells = (list, cls = () => '', label = i => i) => `<div class="cells">${list.map((v, i) => `<div class="cell ${cls(i)}"><b>${esc(v)}</b><i>${label(i)}</i></div>`).join('')}</div>`;
  const vbox = (name, value, cls = '', style = '') => `<div class="vb ${cls}" style="${style}"><i>${name}</i><b>${esc(value)}</b></div>`;
  const big = (text, cls = '') => `<div class="bigv ${cls}">${esc(text)}</div>`;
  const cap = text => `<div class="vcap">${esc(text)}</div>`;
  const row = items => `<div class="vrow">${items.join('')}</div>`;

  // ---------- 18 тем ----------
  const L = [];

  L.push({ id: 1, slug: 'division-remainder', section: 'Лёгкий уровень', math: true, title: 'Деление и остаток',
    code: ['x = 47', 'a = x // 10', 'b = x % 10', 'print(a + b)'],
    q: 'Что выведет программа?', options: ['47', '11', '4.7'], answer: '11', wrong: '47',
    mistake: 'склеивает цифры вместо сложения', rule: '// — целые десятки, % — остаток',
    run() {
      const x = 47, a = Math.floor(x / 10), b = x % 10;
      return [
        { line: 0, vars: { x }, stage: 0, say: 'x = 47' },
        { line: 1, vars: { x, a }, stage: 1, say: '47 // 10 = 4 — целых десятков' },
        { line: 2, vars: { x, a, b }, stage: 2, say: '47 % 10 = 7 — то, что осталось' },
        { line: 3, vars: { x, a, b }, stage: 3, out: String(a + b), say: '4 + 7 = 11' }
      ];
    },
    viz(s, u) {
      let rods = '';
      for (let r = 0; r < 4; r++) rods += `<div class="rod ${s.stage >= 1 ? 'on' : ''}" style="${pop(u, r * .06)}">${'<i></i>'.repeat(10)}</div>`;
      let ones = '';
      for (let k = 0; k < 7; k++) ones += `<i class="one ${s.stage >= 2 ? 'on' : ''}"></i>`;
      return `<div class="tens">${rods}<div class="ones">${ones}</div></div>` +
        cap(s.stage === 0 ? '47 = 4 десятка и 7 единиц' : s.stage === 1 ? 'x // 10 → 4' : s.stage === 2 ? 'x % 10 → 7' : '4 + 7 = 11, а не «47»');
    } });

  L.push({ id: 2, slug: 'comparisons', section: 'Лёгкий уровень', math: true, title: 'Условия и логика', practice: true,
    code: ['x = 15', 'print(x >= 15, x > 15)'],
    q: 'Что выведет программа?', options: ['True True', 'True False', 'False False'], answer: 'True False', wrong: 'True True',
    mistake: 'думает, что > тоже включает равенство', rule: '>= включает само число, > — нет',
    run() {
      const x = 15;
      return [
        { line: 0, vars: { x }, mode: 0, say: 'x = 15' },
        { line: 1, vars: { x, 'x >= 15': (x >= 15 ? 'True' : 'False') }, mode: 1, say: '15 >= 15 → True: равенство входит' },
        { line: 1, vars: { x, 'x > 15': (x > 15 ? 'True' : 'False') }, mode: 2, out: `${x >= 15 ? 'True' : 'False'} ${x > 15 ? 'True' : 'False'}`, say: '15 > 15 → False: нужно строго больше' }
      ];
    },
    viz(s, u) {
      const pts = [13, 14, 15, 16, 17].map(v => {
        let cls = v === 15 ? 'me' : '';
        if (s.mode === 1 && v >= 15) cls += ' ok';
        if (s.mode === 2) cls += v > 15 ? ' ok' : v === 15 ? ' bad' : '';
        return `<div class="np ${cls}"><b>${v}</b></div>`;
      }).join('');
      return `<div class="nline" style="${rise(u)}">${pts}</div>` + cap(s.mode === 0 ? 'x стоит ровно на 15' : s.mode === 1 ? 'x >= 15: 15 входит' : 'x > 15: 15 уже не входит');
    } });

  L.push({ id: 3, slug: 'variables', section: 'Лёгкий уровень', title: 'Переменные', practice: true,
    code: ['a, b = 1, 2', 'a, b = b, a + b', 'print(a, b)'],
    q: 'Чему равны a и b?', options: ['2 4', '2 3', '1 3'], answer: '2 3', wrong: '2 4',
    mistake: 'берёт уже новое значение a', rule: 'Сначала считается вся правая часть',
    run() {
      let a = 1, b = 2;
      const tup = [b, a + b];
      const st = [{ line: 0, vars: { a, b }, stage: 0, say: 'a = 1, b = 2' },
        { line: 1, vars: { a, b }, tup, stage: 1, say: `Сначала правая часть: (b, a + b) = (${tup[0]}, ${tup[1]})` }];
      [a, b] = tup;
      st.push({ line: 1, vars: { a, b }, tup, stage: 2, say: 'Потом оба присваивания сразу' });
      st.push({ line: 2, vars: { a, b }, stage: 3, out: `${a} ${b}`, say: `a = ${a}, b = ${b}` });
      return st;
    },
    viz(s, u) {
      const tup = s.tup ? `<div class="tuple ${s.stage === 2 ? 'dim' : ''}" style="${s.stage === 1 ? pop(u) : ''}">( ${s.tup[0]} , ${s.tup[1]} )</div>` : '';
      return tup + row([vbox('a', s.vars.a, s.stage === 2 ? 'ok' : '', s.stage === 2 ? pop(u) : ''), vbox('b', s.vars.b, s.stage === 2 ? 'ok' : '', s.stage === 2 ? pop(u, .08) : '')]) +
        cap(s.stage === 1 ? 'старое a = 1 ещё не изменилось' : s.stage >= 2 ? 'a + b посчитали со старым a' : 'две переменные');
    } });

  L.push({ id: 4, slug: 'if-else', section: 'Лёгкий уровень', title: 'if / elif / else',
    code: ['score = 90', 'if score > 50:', '    print("C")', 'elif score > 70:', '    print("B")', 'else:', '    print("A")'],
    q: 'Что выведет программа?', options: ['B', 'C', 'A'], answer: 'C', wrong: 'B',
    mistake: 'выбирает лучшую ветку, а не первую верную', rule: 'Срабатывает первая верная ветка',
    run() {
      const score = 90;
      return [
        { line: 0, vars: { score }, stage: 0, say: 'score = 90' },
        { line: 1, vars: { score, 'score > 50': (score > 50 ? 'True' : 'False') }, stage: 1, say: '90 > 50 — верно!' },
        { line: 2, vars: { score }, stage: 2, out: 'C', say: 'Выполняем эту ветку: C' },
        { line: 3, skip: true, vars: { score }, stage: 3, say: 'elif и else уже не проверяются' }
      ];
    },
    viz(s, u) {
      const g = (cond, res, i) => {
        let cls = '';
        if (i === 0 && s.stage >= 1) cls = 'ok';
        if (i > 0 && s.stage >= 3) cls = 'off';
        return `<div class="gate ${cls}" style="${pop(u, i * .05)}"><i>${cond}</i><b>${res}</b></div>`;
      };
      return `<div class="gates">${g('if > 50', 'C', 0)}${g('elif > 70', 'B', 1)}${g('else', 'A', 2)}</div>` +
        cap(s.stage >= 3 ? 'после первой верной ветки — выход' : 'проверяем сверху вниз');
    } });

  L.push({ id: 5, slug: 'loops', section: 'Лёгкий уровень', title: 'Циклы for и while', practice: true,
    code: ['s = 10', 'for i in range(3):', '    s -= i', 'print(s)'],
    q: 'Чему будет равно s?', options: ['4', '7', '10'], answer: '7', wrong: '4',
    mistake: 'думает, что range начинается с 1', rule: 'range(3) — это 0, 1, 2',
    run() {
      let s = 10;
      const st = [{ line: 0, vars: { s }, i: null, say: 's = 10' }];
      for (let i = 0; i < 3; i++) {
        st.push({ line: 1, vars: { s, i }, i, say: `i = ${i}` });
        s -= i;
        st.push({ line: 2, vars: { s, i }, i, say: `s = s - ${i} = ${s}` });
      }
      st.push({ line: 3, vars: { s }, i: 3, out: String(s), say: 'Цикл закончился' });
      return st;
    },
    viz(s, u) {
      return cells([0, 1, 2], i => (s.i === i ? 'on' : s.i !== null && i < s.i ? 'done' : ''), () => 'i') + row([vbox('s', s.vars.s, 'big', pop(u))]) +
        cap('range(3): 0, 1, 2 — начинаем с нуля');
    } });

  L.push({ id: 6, slug: 'arrays', section: 'Лёгкий уровень', title: 'Списки',
    code: ['a = [5, 8, 2, 9]', 'print(a[1] + a[3])'],
    q: 'Что выведет программа?', options: ['7', '13', '17'], answer: '17', wrong: '7',
    mistake: 'считает индексы с единицы', rule: 'Индексы списка начинаются с 0',
    run() {
      const a = [5, 8, 2, 9];
      return [
        { line: 0, a, hl: [], vars: { 'len(a)': a.length }, say: 'Список из 4 элементов, индексы 0–3' },
        { line: 1, a, hl: [1], vars: { 'a[1]': a[1] }, say: `a[1] = ${a[1]} — второй элемент` },
        { line: 1, a, hl: [1, 3], vars: { 'a[1]': a[1], 'a[3]': a[3] }, say: `a[3] = ${a[3]} — последний` },
        { line: 1, a, hl: [1, 3], vars: { 'a[1] + a[3]': a[1] + a[3] }, out: String(a[1] + a[3]), say: `${a[1]} + ${a[3]} = ${a[1] + a[3]}` }
      ];
    },
    viz(s, u) { return cells(s.a, i => (s.hl.includes(i) ? 'on' : ''), i => '[' + i + ']') + cap('индекс 0 — первый элемент'); } });

  L.push({ id: 7, slug: 'strings', section: 'Средний уровень', title: 'Строки и срезы',
    code: ['s = "school"', 'print(s[1:4])'],
    q: 'Что выведет программа?', options: ['choo', 'cho', 'sch'], answer: 'cho', wrong: 'choo',
    mistake: 'думает, что срез включает правую границу', rule: 's[a:b] — от a до b, не включая b',
    run() {
      const s = 'school';
      const st = [{ line: 0, s, k: -1, vars: { 'len(s)': s.length }, say: 'Строка из 6 букв, индексы 0–5' }];
      for (let k = 1; k < 4; k++) st.push({ line: 1, s, k, vars: { 's[1:4]': s.slice(1, k + 1) }, say: `берём s[${k}] = "${s[k]}"` });
      st.push({ line: 1, s, k: 4, stop: true, vars: { 's[1:4]': s.slice(1, 4) }, out: s.slice(1, 4), say: 'индекс 4 — граница, не входит' });
      return st;
    },
    viz(s) {
      return cells(s.s.split(''), i => (i >= 1 && i <= Math.min(s.k, 3) ? 'on' : s.stop && i === 4 ? 'bad' : ''), i => i) +
        cap(s.stop ? 's[1:4] → "cho"' : 'срез s[1:4]');
    } });

  L.push({ id: 8, slug: 'functions', section: 'Средний уровень', title: 'Функции',
    code: ['x = 3', 'def add(x):', '    x = x + 5', 'add(x)', 'print(x)'],
    q: 'Чему равен x снаружи?', options: ['8', '3', '5'], answer: '3', wrong: '8',
    mistake: 'думает, что функция меняет внешнюю переменную', rule: 'У функции свои переменные',
    run() {
      const x = 3;
      return [
        { line: 0, vars: { x }, g: x, loc: null, say: 'Снаружи x = 3' },
        { line: 3, vars: { x }, g: x, loc: x, say: 'Вызов add(x): внутри своя копия x = 3' },
        { line: 2, vars: { x, 'x внутри': x + 5 }, g: x, loc: x + 5, say: 'Меняется только x внутри функции' },
        { line: 3, vars: { x }, g: x, loc: null, gone: true, say: 'Функция закончилась — её x исчез' },
        { line: 4, vars: { x }, g: x, loc: null, out: String(x), say: 'Снаружи x всё ещё 3' }
      ];
    },
    viz(s, u) {
      const frame = s.loc !== null ? `<div class="frame" style="${pop(u)}"><i>внутри add()</i>${vbox('x', s.loc, s.loc === 8 ? 'ok' : '')}</div>` : s.gone ? `<div class="frame gone"><i>add() закончилась</i></div>` : '';
      return `<div class="frames"><div class="frame main"><i>снаружи</i>${vbox('x', s.g)}</div>${frame}</div>`;
    } });

  L.push({ id: 9, slug: 'nested-loops', section: 'Средний уровень', title: 'Цикл в цикле',
    code: ['k = 0', 'for i in range(4):', '    for j in range(i):', '        k += 1', 'print(k)'],
    q: 'Чему будет равно k?', options: ['16', '6', '10'], answer: '6', wrong: '16',
    mistake: 'думает, что i не меняется', rule: 'Внутренний цикл зависит от i',
    run() {
      let k = 0;
      const st = [{ line: 0, vars: { k }, i: -1, k, say: 'k = 0' }];
      for (let i = 0; i < 4; i++) {
        st.push({ line: 1, vars: { i, k }, i, k, say: `i = ${i}: внутренний цикл ${i} ${i >= 2 && i <= 4 ? 'раза' : 'раз'}` });
        for (let j = 0; j < i; j++) { k++; st.push({ line: 3, vars: { i, j, k }, i, k, say: `i = ${i}, j = ${j}: k = ${k}` }); }
      }
      st.push({ line: 4, vars: { k }, i: 4, k, out: String(k), say: '0 + 1 + 2 + 3 = 6' });
      return st;
    },
    viz(s) {
      let h = '', n = 0;
      for (let i = 0; i < 4; i++) {
        let c = '';
        for (let j = 0; j < i; j++) { n++; c += `<i class="${n <= s.k ? 'on' : ''}"></i>`; }
        h += `<div class="tri ${s.i === i ? 'cur' : ''}"><small>i = ${i}</small>${c || '<em>0 раз</em>'}</div>`;
      }
      return `<div class="tris">${h}</div>`;
    } });

  L.push({ id: 10, slug: 'maximum', section: 'Средний уровень', title: 'Поиск максимума',
    code: ['a = [3, 8, 5, 9]', 'm, n = a[0], 0', 'for v in a:', '    if v > m:', '        m, n = v, n + 1', 'print(n)'],
    q: 'Сколько раз изменится максимум?', options: ['3', '2', '4'], answer: '2', wrong: '3',
    mistake: 'считает все сравнения, а не обновления', rule: 'Считаем только обновления max',
    run() {
      const a = [3, 8, 5, 9];
      let m = a[0], n = 0;
      const st = [{ line: 0, a, p: -1, m, n, vars: {}, say: 'Список из 4 чисел' }, { line: 1, a, p: -1, m, n, vars: { m, n }, say: 'Начинаем с m = 3' }];
      a.forEach((v, p) => {
        st.push({ line: 3, a, p, m, n, vars: { v, m, n }, say: `${v} > ${m}?` });
        if (v > m) { m = v; n++; st.push({ line: 4, a, p, m, n, up: true, vars: { v, m, n }, say: `Да! m = ${m}, обновлений: ${n}` }); }
      });
      st.push({ line: 5, a, p: 4, m, n, vars: { m, n }, out: String(n), say: `max обновлялся ${n} раза` });
      return st;
    },
    viz(s) {
      const bars = s.a.map((v, i) => `<div class="bar ${i === s.p ? (s.up ? 'ok' : 'on') : i < s.p ? 'dim' : ''} ${v === s.m && i <= s.p ? 'max' : ''}" style="height:${v * 26}px"><b>${v}</b></div>`).join('');
      return `<div class="bars">${bars}</div>` + row([vbox('max', s.m, 'ok'), vbox('обновлений', s.n)]);
    } });

  L.push({ id: 11, slug: 'dictionaries', section: 'Средний уровень', title: 'Словари',
    code: ['d = {"a": 1}', 'd["a"] = 2', 'd["b"] = 5', 'print(len(d))'],
    q: 'Чему равно len(d)?', options: ['3', '2', '1'], answer: '2', wrong: '3',
    mistake: 'думает, что замена добавляет новый ключ', rule: 'Тот же ключ — замена, новый — добавление',
    run() {
      const d = new Map([['a', 1]]);
      const snap = (extra) => ({ d: [...d.entries()], vars: { 'len(d)': d.size }, ...extra });
      const st = [{ line: 0, ...snap({ hl: 'a' }), say: 'Словарь с одним ключом' }];
      d.set('a', 2); st.push({ line: 1, ...snap({ hl: 'a', repl: true }), say: 'Ключ "a" уже есть — значение заменяется' });
      d.set('b', 5); st.push({ line: 2, ...snap({ hl: 'b', add: true }), say: 'Ключа "b" не было — добавляется' });
      st.push({ line: 3, ...snap({}), out: String(d.size), say: `Ключей ${d.size}: "a" и "b"` });
      return st;
    },
    viz(s, u) {
      const cards = s.d.map(([k, v]) => `<div class="kv ${s.hl === k ? (s.add ? 'ok' : 'on') : ''}" style="${s.hl === k ? pop(u) : ''}"><i>"${k}"</i><b>${v}</b></div>`).join('');
      return `<div class="kvs">${cards}</div>` + cap(s.repl ? 'замена: ключей всё ещё 1' : s.add ? 'добавление: ключей стало 2' : 'ключ → значение');
    } });

  L.push({ id: 12, slug: 'bubble-sort', section: 'Средний уровень', title: 'Сортировка пузырьком',
    code: ['a = [4, 2, 3, 1]', 'for i in range(len(a) - 1):', '    if a[i] > a[i + 1]:', '        a[i], a[i+1] = a[i+1], a[i]', 'print(a)'],
    q: 'Каким станет список после прохода?', options: ['[1, 2, 3, 4]', '[2, 3, 1, 4]', '[2, 4, 3, 1]'], answer: '[2, 3, 1, 4]', wrong: '[1, 2, 3, 4]',
    mistake: 'думает, что хватит одного прохода', rule: 'Один проход ставит на место только максимум',
    run() {
      const a = [4, 2, 3, 1];
      const st = [{ line: 0, a: [...a], pair: [], vars: {}, say: 'Один проход пузырька' }];
      for (let i = 0; i < a.length - 1; i++) {
        st.push({ line: 2, a: [...a], pair: [i, i + 1], vars: { i }, say: `${a[i]} > ${a[i + 1]}?` });
        if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; st.push({ line: 3, a: [...a], pair: [i, i + 1], swap: true, vars: { i }, say: 'Да — меняем местами' }); }
      }
      st.push({ line: 4, a: [...a], pair: [], done: true, vars: {}, out: '[' + a.join(', ') + ']', say: '4 доехал до конца, остальное ещё не по порядку' });
      return st;
    },
    viz(s) {
      const bars = s.a.map((v, i) => `<div class="bar ${s.pair.includes(i) ? (s.swap ? 'ok' : 'on') : ''} ${s.done && i === 3 ? 'max' : ''}" style="height:${v * 52}px"><b>${v}</b></div>`).join('');
      return `<div class="bars">${bars}</div>` + cap(s.done ? 'после одного прохода: [2, 3, 1, 4]' : 'сравниваем соседей');
    } });

  L.push({ id: 13, slug: 'complexity', section: 'Сложный уровень', math: true, title: 'Скорость алгоритма',
    code: ['def steps(n):', '    return n * n', 'print(steps(30) // steps(10))'],
    q: 'n выросло с 10 до 30. Во сколько раз больше шагов?', options: ['3', '9', '6'], answer: '9', wrong: '3',
    mistake: 'забывает про второй множитель', rule: 'n × n: n в 3 раза больше — шагов в 9',
    run() {
      const f = n => n * n;
      return [
        { line: 2, n: 10, vars: { 'steps(10)': f(10) }, say: 'n = 10: 10 × 10 = 100 шагов' },
        { line: 2, n: 30, vars: { 'steps(10)': f(10), 'steps(30)': f(30) }, say: 'n = 30: 30 × 30 = 900 шагов' },
        { line: 2, n: 30, vars: { '900 // 100': f(30) / f(10) }, out: String(f(30) / f(10)), say: '900 : 100 = 9' }
      ];
    },
    viz(s, u) {
      const sq = (n, on) => `<div class="sqgrid ${on ? 'on' : ''}" style="--n:${n};width:${n * 9}px;height:${n * 9}px"></div>`;
      return `<div class="sqs">${sq(10, true)}${s.n === 30 ? `<div style="${pop(u)}">${sq(30, true)}</div>` : ''}</div>` + cap(s.n === 10 ? '10 × 10 = 100' : '30 × 30 = 900 — в 9 раз больше');
    } });

  L.push({ id: 14, slug: 'recursion', section: 'Сложный уровень', title: 'Рекурсия',
    code: ['def f(n):', '    if n == 0:', '        return 0', '    return n + f(n - 1)', 'print(f(4))'],
    q: 'Чему равно f(4)?', options: ['7', '10', '4'], answer: '10', wrong: '7',
    mistake: 'останавливается после первого вызова', rule: 'Вызовы копятся, а потом сворачиваются',
    run() {
      const st = [];
      const stack = [];
      for (let n = 4; n >= 0; n--) { stack.push({ n, r: null }); st.push({ line: n === 0 ? 2 : 3, stack: stack.map(x => ({ ...x })), vars: { n }, say: n === 0 ? 'f(0) = 0 — дно рекурсии' : `f(${n}) ждёт f(${n - 1})` }); }
      let r = 0;
      stack[stack.length - 1].r = 0;
      for (let k = stack.length - 2; k >= 0; k--) {
        r = stack[k].n + r; stack[k].r = r; stack.pop();
        st.push({ line: 3, stack: stack.map(x => ({ ...x })), vars: { ['f(' + stack[k].n + ')']: r }, say: `f(${stack[k].n}) = ${stack[k].n} + ${r - stack[k].n} = ${r}` });
      }
      st.push({ line: 4, stack: [], vars: { 'f(4)': r }, out: String(r), say: '4 + 3 + 2 + 1 + 0 = 10' });
      return st;
    },
    viz(s) {
      const fr = s.stack.map((x, i) => `<div class="call ${x.r !== null ? 'ok' : ''} ${i === s.stack.length - 1 ? 'top' : ''}">f(${x.n})${x.r !== null ? ' = ' + x.r : ''}</div>`).reverse().join('');
      return `<div class="calls">${fr || '<div class="call ok">f(4) = 10</div>'}</div>`;
    } });

  L.push({ id: 15, slug: 'stack', section: 'Сложный уровень', title: 'Стек и очередь',
    code: ['st = []', 'st.append(1); st.append(2); st.append(3)', 'st.pop()', 'st.append(4)', 'st.pop()', 'print(st[-1])'],
    q: 'Что окажется сверху стека?', options: ['3', '2', '1'], answer: '2', wrong: '3',
    mistake: 'снимает с начала, как в очереди', rule: 'Стек: последним пришёл — первым ушёл',
    run() {
      const s = [];
      const st = [{ line: 0, s: [], vars: {}, say: 'Пустой стек' }];
      s.push(1, 2, 3); st.push({ line: 1, s: [...s], vars: { верх: 3 }, say: 'Кладём 1, 2, 3' });
      let p = s.pop(); st.push({ line: 2, s: [...s], gone: p, vars: { снято: p }, say: `Снимаем верхний — ${p}` });
      s.push(4); st.push({ line: 3, s: [...s], vars: { верх: 4 }, say: 'Кладём 4' });
      p = s.pop(); st.push({ line: 4, s: [...s], gone: p, vars: { снято: p }, say: `Снимаем верхний — ${p}` });
      st.push({ line: 5, s: [...s], vars: { 'st[-1]': s[s.length - 1] }, out: String(s[s.length - 1]), say: `Сверху ${s[s.length - 1]}` });
      return st;
    },
    viz(s, u) {
      const plates = s.s.map((v, i) => `<div class="plate ${i === s.s.length - 1 ? 'top' : ''}">${v}</div>`).reverse().join('');
      const gone = s.gone ? `<div class="plate gone" style="opacity:${(1 - u).toFixed(2)};transform:translate(${(u * 120).toFixed(0)}px,${(-u * 40).toFixed(0)}px)">${s.gone}</div>` : '';
      return `<div class="stack">${gone}${plates}<div class="stack-base"></div></div>`;
    } });

  L.push({ id: 16, slug: 'two-pointers', section: 'Сложный уровень', title: 'Два указателя',
    code: ['a = [1, 3, 4, 6, 9]', 'l, r = 0, len(a) - 1', 'while a[l] + a[r] != 9:', '    if a[l] + a[r] > 9: r -= 1', '    else: l += 1', 'print(a[l], a[r])'],
    q: '1 + 9 = 10 — это много. Что сдвинуть?', options: ['Левый вправо', 'Правый влево'], answer: 'Правый влево', wrong: 'Левый вправо',
    mistake: 'сдвигает левый — сумма только вырастет', rule: 'Много — правый влево, мало — левый вправо',
    check: '3 6',
    run() {
      const a = [1, 3, 4, 6, 9];
      let l = 0, r = a.length - 1;
      const st = [{ line: 1, a, l, r, vars: { l, r, сумма: a[l] + a[r] }, say: 'Указатели на краях' }];
      while (a[l] + a[r] !== 9) {
        const sum = a[l] + a[r];
        if (sum > 9) { r--; st.push({ line: 3, a, l, r, moved: 'r', vars: { l, r, сумма: a[l] + a[r] }, say: `${sum} > 9 — правый влево` }); }
        else { l++; st.push({ line: 4, a, l, r, moved: 'l', vars: { l, r, сумма: a[l] + a[r] }, say: `${sum} < 9 — левый вправо` }); }
      }
      st.push({ line: 5, a, l, r, found: true, vars: { сумма: a[l] + a[r] }, out: `${a[l]} ${a[r]}`, say: `${a[l]} + ${a[r]} = 9 — нашли` });
      return st;
    },
    viz(s) {
      return cells(s.a, i => (i === s.l || i === s.r ? (s.found ? 'ok' : 'on') : i < s.l || i > s.r ? 'dim' : ''), i => (i === s.l && i === s.r ? 'L R' : i === s.l ? 'L' : i === s.r ? 'R' : '')) +
        cap(`${s.a[s.l]} + ${s.a[s.r]} = ${s.a[s.l] + s.a[s.r]}`);
    } });

  L.push({ id: 17, slug: 'prefix-sums', section: 'Сложный уровень', title: 'Префиксные суммы',
    code: ['a = [2, 3, 4]', 'p = [0]', 'for v in a:', '    p.append(p[-1] + v)', 'print(p[3] - p[1])'],
    q: 'Как найти a[1] + a[2]?', options: ['p[3] − p[2] = 4', 'p[3] − p[1] = 7', 'p[2] − p[0] = 5'], answer: 'p[3] − p[1] = 7', wrong: 'p[3] − p[2] = 4',
    mistake: 'ошибка на единицу в индексах', rule: 'Сумма a[i..j] = p[j + 1] − p[i]',
    check: '7',
    run() {
      const a = [2, 3, 4], p = [0];
      const st = [{ line: 1, a, p: [...p], hl: [], vars: { p: '[0]' }, say: 'p[0] = 0' }];
      a.forEach(v => { p.push(p[p.length - 1] + v); st.push({ line: 3, a, p: [...p], hl: [p.length - 1], vars: { v, ['p[' + (p.length - 1) + ']']: p[p.length - 1] }, say: `p[${p.length - 1}] = ${p[p.length - 2]} + ${v} = ${p[p.length - 1]}` }); });
      st.push({ line: 4, a, p: [...p], hl: [1, 3], vars: { 'p[3] − p[1]': p[3] - p[1] }, out: String(p[3] - p[1]), say: `${p[3]} − ${p[1]} = ${p[3] - p[1]} = 3 + 4` });
      return st;
    },
    viz(s) {
      return `<div class="lbl">a</div>` + cells(s.a, i => (s.out && i >= 1 ? 'ok' : ''), i => '[' + i + ']') +
        `<div class="lbl">p</div>` + cells(s.p, i => (s.hl.includes(i) ? 'on' : ''), i => '[' + i + ']');
    } });

  // бинарный поиск: число, для которого нужны все 10 проверок
  const bsearch = x => { let lo = 1, hi = 1000, n = 0, log = []; while (lo <= hi) { const mid = Math.floor((lo + hi) / 2); n++; log.push({ lo, hi, mid, n }); if (mid === x) break; if (mid < x) lo = mid + 1; else hi = mid - 1; } return log; };
  let worst = 1; for (let x = 1; x <= 1000; x++) { const d = bsearch(x).length - bsearch(worst).length; if (d > 0 || (d === 0 && Math.abs(x - 699) < Math.abs(worst - 699))) worst = x; }

  L.push({ id: 18, slug: 'binary-search', section: 'Сложный уровень', title: 'Бинарный поиск',
    code: ['lo, hi, n = 1, 1000, 0', 'x = ' + worst, 'while lo <= hi:', '    mid = (lo + hi) // 2', '    n += 1', '    if mid == x: break', '    if mid < x: lo = mid + 1', '    else: hi = mid - 1', 'print(n)'],
    q: 'Список из 1000 чисел. Сколько проверок хватит?', options: ['500', '10', '100'], answer: '10', wrong: '500',
    mistake: 'делит пополам только один раз', rule: 'Каждая проверка отбрасывает половину',
    run() {
      const log = bsearch(worst);
      const st = [{ line: 0, lo: 1, hi: 1000, mid: null, vars: { диапазон: 1000, n: 0 }, say: '1000 чисел, ищем x = ' + worst }];
      log.forEach(e => st.push({ line: e.mid === worst ? 5 : 3, ...e, vars: { диапазон: e.hi - e.lo + 1, n: e.n, mid: e.mid }, say: e.mid === worst ? `mid = ${e.mid} — нашли!` : `mid = ${e.mid}, ${e.mid < worst ? 'идём вправо' : 'идём влево'}` }));
      const last = log[log.length - 1];
      st.push({ line: 8, ...last, found: true, vars: { n: last.n }, out: String(last.n), say: '1000 → 500 → … → 1 за 10 шагов' });
      return st;
    },
    viz(s) {
      const pct = v => ((v - 1) / 999 * 100).toFixed(2) + '%';
      const dimL = `<i class="dimz" style="left:0;width:${pct(s.lo)}"></i>`;
      const dimR = `<i class="dimz" style="left:${pct(s.hi + 1)};right:0"></i>`;
      const mid = s.mid ? `<b class="midm ${s.mid === worst ? 'ok' : ''}" style="left:${pct(s.mid)}"><em>${s.mid}</em></b>` : '';
      return `<div class="rangebar">${dimL}${dimR}${mid}</div>` + `<div class="rangeinfo"><span>${s.lo}</span><span>осталось ${s.hi - s.lo + 1}</span><span>${s.hi}</span></div>` +
        `<div class="halves">${Array.from({ length: 10 }, (_, k) => `<i class="${k < (s.n || 0) ? 'on' : ''}"></i>`).join('')}</div>`;
    } });

  // ---------- кадр ----------
  function phaseOf(t) {
    for (const k of Object.keys(PHASE)) if (t < PHASE[k][1]) return k;
    return 'answer';
  }

  const cache = new WeakMap();
  function stepsOf(lesson) {
    if (!cache.has(lesson)) cache.set(lesson, lesson.run());
    return cache.get(lesson);
  }
  L.forEach(lesson => Object.defineProperty(lesson, 'steps', { enumerable: true, get: () => stepsOf(lesson) }));

  function stepAt(lesson, t) {
    const steps = stepsOf(lesson);
    const [a, b] = PHASE.run;
    if (t < a) return { i: -1, u: 0 };
    if (t >= b) return { i: steps.length - 1, u: 1 };
    const d = (b - a) / steps.length;
    const i = Math.min(steps.length - 1, Math.floor((t - a) / d));
    return { i, u: clamp((t - a - i * d) / d) };
  }

  function confetti(t) {
    const t0 = PHASE.answer[0] + 0.2;
    if (t < t0 || t > t0 + 3.2) return '';
    const k = t - t0;
    let seed = 7, h = '';
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const colors = ['#FFC466', '#FF8A1F', '#5fe3a1', '#8be9fd', '#ff79c6', '#FFEFD6'];
    for (let n = 0; n < 46; n++) {
      const x = 360 + (rnd() - 0.5) * 140, vx = (rnd() - 0.5) * 520, vy = -(380 + rnd() * 420), rot = rnd() * 720;
      const px = x + vx * k, py = 520 + vy * k + 520 * k * k;
      h += `<i class="cf" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px;background:${colors[n % colors.length]};transform:rotate(${(rot * k).toFixed(0)}deg);opacity:${(1 - seg(k, 2.4, 3.2)).toFixed(2)}"></i>`;
    }
    return h;
  }

  function render(stage, lesson, t, opts) {
    const o = opts || {};
    const img = m => (o.assets || 'assets/') + 'nox-' + m + '.webp';
    t = clamp(t, 0, DURATION);
    const ph = phaseOf(t);
    const steps = stepsOf(lesson);
    const at = stepAt(lesson, t);
    const s = steps[Math.max(0, at.i)];
    const running = ph === 'run' || ph === 'answer';

    // заставка
    const introIn = seg(t, 0, 0.7), introOut = seg(t, 2.6, 3.2);
    const intro = t < 3.2 ? `<div class="intro" style="opacity:${(1 - introOut).toFixed(3)}">
        <div class="i-pix" style="${rise(introIn)}">${esc(lesson.title)}</div>
        <div class="i-py" style="${rise(introIn, .12)}">Python · урок ${lesson.id} из 18</div>
        <div class="i-nox" style="${pop(introIn, .2)}"><img src="${img('happy')}" alt=""></div>
        <div class="i-lvl" style="${rise(introIn, .35)}">${lesson.section} · 30 секунд</div>
      </div>` : '';

    // заголовок и счётчики
    const head = seg(t, 2.8, 3.6);
    const title = `<div class="ttl" style="opacity:${out(head).toFixed(3)}"><div class="pix ${lesson.title.length > 13 ? 'sm' : ''}">${esc(lesson.title)}</div><div class="sub">Python · урок ${lesson.id}/18</div></div>`;
    const vars = running ? s.vars : {};
    const chips = Object.entries(vars).slice(0, 3).map(([k, v]) => `<div class="chip"><i>${esc(k)}</i><b>${esc(v)}</b></div>`).join('');
    const chipRow = `<div class="chips" style="opacity:${out(head).toFixed(3)}">${chips || `<div class="chip"><i>строк</i><b>${lesson.code.length}</b></div>`}</div>`;

    // визуализация
    const vIn = seg(t, 3.2, 4.0);
    const viz = `<div class="viz" style="opacity:${out(vIn).toFixed(3)}"><div class="vz">${lesson.viz(running ? s : steps[0], running ? at.u : 1, t)}</div></div>`;

    // Нокс и реплика
    let mood = 'thinking', say = lesson.q;
    if (ph === 'mistake') { mood = 'confused'; say = `Частая ошибка: «${lesson.wrong}» — ${lesson.mistake}.`; }
    if (ph === 'run') { mood = 'thinking'; say = s.say; }
    if (ph === 'answer') { mood = 'excited'; say = `Ответ: ${lesson.answer}. ${lesson.rule}.`; }
    const sayU = ph === 'run' ? clamp(at.u * 6) : seg(t, PHASE[ph][0], PHASE[ph][0] + 0.45);
    const noxRow = `<div class="noxrow" style="opacity:${out(seg(t, 3.0, 3.6)).toFixed(3)}"><div class="nox"><img src="${img(mood)}" alt=""></div><div class="bubble" style="${rise(sayU)}">${esc(say)}</div></div>`;

    // варианты ответа
    const optsHtml = lesson.options.map((op, j) => {
      const appear = seg(t, 4.2 + j * 0.3, 4.7 + j * 0.3);
      let cls = '';
      if (t >= 8.2 && op === lesson.wrong) cls = t >= PHASE.answer[0] ? 'was' : 'wrong';
      if (t >= PHASE.answer[0] && op === lesson.answer) cls = 'right';
      const shake = cls === 'wrong' && t < 8.9 ? Math.sin((t - 8.2) * 40) * 7 * (1 - seg(t, 8.2, 8.9)) : 0;
      return `<div class="opt ${cls}" style="opacity:${(out(appear) * (ph === 'run' ? .55 : 1)).toFixed(3)};transform:translate(${shake.toFixed(1)}px,${((1 - out(appear)) * 16).toFixed(1)}px)">${esc(op)}</div>`;
    }).join('');
    const optLen = Math.max(...lesson.options.map(x => x.length));
    const ofs = Math.min(23, Math.floor((640 / lesson.options.length - 34) / (optLen * 0.6)));
    const optRow = `<div class="opts" style="font-size:${ofs}px">${optsHtml}</div>`;

    // код
    const maxLen = Math.max(...lesson.code.map(l => l.length));
    const fs = Math.min(28, Math.floor(560 / (maxLen * 0.6)), Math.floor(300 / (lesson.code.length * 1.55)));
    const lines = lesson.code.map((ln, k) => {
      const shown = seg(t, 3.4 + k * 0.22, 3.6 + k * 0.22);
      const active = running && ph === 'run' && s.line === k;
      return `<div class="ln ${active ? (s.skip ? 'skip' : 'act') : ''}" style="opacity:${shown.toFixed(2)}"><em>${k + 1}</em><code>${py(ln)}</code></div>`;
    }).join('');
    const outs = running ? steps.slice(0, at.i + 1).filter(x => x.out !== undefined).map(x => x.out) : [];
    const outShown = outs.length ? outs[outs.length - 1] : '';
    const outPop = ph === 'answer' ? pop(seg(t, PHASE.answer[0], PHASE.answer[0] + 0.6)) : '';
    const codePanel = `<div class="codep" style="--fs:${fs}px;opacity:${out(seg(t, 3.2, 3.8)).toFixed(3)}">${lines}<div class="outl"><span>&gt;&gt;&gt;</span><b style="${outPop}">${esc(outShown)}</b></div></div>`;

    // правило в конце
    const endIn = seg(t, 27.4, 28.0);
    const end = t >= 27.4 ? `<div class="endcard" style="opacity:${out(endIn).toFixed(3)};transform:translateY(${((1 - out(endIn)) * 24).toFixed(1)}px)"><div class="e-rule">${esc(lesson.rule)}</div><div class="e-cta">${lesson.id < 18 ? 'Дальше: ' + esc(L[lesson.id].title) : 'Ты прошёл все 18 уроков!'}</div></div>` : '';

    stage.innerHTML = `
      <div class="sky"><i class="aur a1" style="transform:translateX(${(Math.sin(t * .35) * 40).toFixed(1)}px)"></i><i class="aur a2" style="transform:translateX(${(Math.cos(t * .27) * 50).toFixed(1)}px)"></i></div>
      ${title}${chipRow}${viz}${end}${noxRow}${optRow}${codePanel}
      <div class="foot"><span class="star"></span>AlgoQuest</div>
      ${confetti(t)}
      ${intro}`;

    const vz = stage.querySelector('.vz');
    if (vz) {
      const box = vz.parentElement;
      const k = Math.min(1, box.clientHeight / vz.scrollHeight, box.clientWidth / vz.scrollWidth);
      if (k < 1) vz.style.transform = `scale(${k.toFixed(3)})`;
    }
  }

  const api = { LESSONS: L, DURATION, PHASE, render, steps: stepsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lessons = api;
})(this);
