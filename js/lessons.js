// 30-секундные уроки AlgoQuest. render(stage, lesson, t) рисует кадр урока в момент t (секунды).
// Всё движение вычисляется из t, поэтому один и тот же код играет урок в приложении
// и покадрово снимает его в MP4.
(function (root) {
  'use strict';

  const DURATION = 30;
  const PHASE = { intro: [0, 3.5], question: [3.5, 9], mistake: [9, 14], explain: [14, 26], answer: [26, 30] };

  // ---------- время и плавность ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const out = u => 1 - Math.pow(1 - u, 3);
  const back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const pop = (u, d = 0) => { const v = clamp((u - d) * 4); return `opacity:${v.toFixed(3)};transform:scale(${(0.6 + 0.4 * back(v)).toFixed(3)})`; };
  const rise = (u, d = 0) => { const v = out(clamp((u - d) * 3)); return `opacity:${v.toFixed(3)};transform:translateY(${((1 - v) * 24).toFixed(1)}px)`; };

  // ---------- примитивы визуализаций ----------
  const BELL = '<svg viewBox="0 0 24 24" class="bell"><path fill="currentColor" d="M12 2a1.5 1.5 0 0 1 1.5 1.5v.6a6.5 6.5 0 0 1 5 6.4v3.9l1.8 2.7a1 1 0 0 1-.8 1.6H4.5a1 1 0 0 1-.8-1.6l1.8-2.7v-3.9a6.5 6.5 0 0 1 5-6.4v-.6A1.5 1.5 0 0 1 12 2zm-2.5 17.5h5a2.5 2.5 0 0 1-5 0z"/></svg>';
  const tok = (text, cls = '', style = '') => `<span class="tok ${cls}" style="${style}">${text}</span>`;
  const row = (items, cls = '') => `<div class="vrow ${cls}">${items.join('')}</div>`;
  const cap = text => `<div class="vcap">${text}</div>`;
  const box = (v, i, cls = '', style = '') => `<div class="lbox ${cls}" style="${style}"><b>${v}</b><i>${i}</i></div>`;
  const bells = (n, lit, perRow = 8) => {
    let h = '';
    for (let k = 0; k < n; k++) h += `<span class="bwrap${k < lit ? ' on' : ''}">${BELL}</span>`;
    return `<div class="bells" style="--per:${perRow}">${h}</div>`;
  };

  // ---------- 18 тем ----------
  const LESSONS = [
    { id: 1, slug: 'order-of-operations', section: 'Математика', title: 'Порядок действий',
      q: '2 + 3 × 4 = ?', options: ['20', '14', '24'], answer: '14', wrong: '20',
      mistake: 'считает слева направо', rule: 'Сначала × и :, потом + и −',
      steps: [
        { say: 'Сначала умножение: 3 × 4', viz: u => row([tok('2', '', pop(u)), tok('+', 'op', pop(u, .05)), tok('3 × 4', 'hl', pop(u, .1))]) },
        { say: '3 × 4 = 12', viz: u => row([tok('2'), tok('+', 'op'), tok('12', 'new', pop(u))]) },
        { say: 'Теперь сложение: 2 + 12 = 14', viz: u => row([tok('2 + 12', 'dim'), tok('=', 'op'), tok('14', 'ok big', pop(u, .1))]) }
      ] },
    { id: 2, slug: 'division-remainder', section: 'Математика', title: 'Деление с остатком',
      q: 'Какой остаток у 17 : 5?', options: ['3', '4', '2'], answer: '2', wrong: '3',
      mistake: 'называет частное', rule: 'Остаток — то, что не вошло в полные группы',
      steps: [
        { say: 'Раскладываем 17 кружков по 5', viz: u => dots17(Math.round(u * 17), 0) },
        { say: 'Полных групп 3 — это частное', viz: () => dots17(17, 1) },
        { say: 'Остались 2 — это остаток', viz: () => dots17(17, 2) }
      ] },
    { id: 3, slug: 'comparisons', section: 'Математика', title: 'Сравнения', practice: true,
      q: 'Зачёт при балле ≥ 70. У ученика 70. Что он получит?', options: ['Незачёт', 'Зачёт'], answer: 'Зачёт', wrong: 'Незачёт',
      mistake: 'путает ≥ и >', rule: '≥ включает само число',
      steps: [
        { say: '≥ читается «больше или равно»', viz: u => numline(u, 0) },
        { say: '69 ≥ 70 — неверно', viz: u => numline(u, 1) },
        { say: '70 ≥ 70 — верно, 71 тоже', viz: u => numline(u, 2) }
      ] },
    { id: 4, slug: 'command-order', section: 'Первые алгоритмы', title: 'Порядок команд',
      q: 'Возьми 4, умножь на 2, прибавь 3. Сколько?', options: ['14', '11', '9'], answer: '11', wrong: '14',
      mistake: 'сначала прибавил', rule: 'Команды выполняются строго по порядку',
      steps: [
        { say: 'Команды идут сверху вниз', viz: u => pipe(u, 0) },
        { say: 'Сначала 4 × 2 = 8', viz: u => pipe(u, 1) },
        { say: 'Потом 8 + 3 = 11', viz: u => pipe(u, 2) }
      ] },
    { id: 5, slug: 'variables', section: 'Первые алгоритмы', title: 'Переменные', practice: true,
      q: 'x = 3, затем x = x + 2. Чему равно x?', options: ['3', '5', '6'], answer: '5', wrong: '3',
      mistake: 'думает, что x не меняется', rule: 'x = x + 2 записывает в x новое значение',
      steps: [
        { say: 'x = 3: кладём 3 в коробку x', viz: u => varbox('3', '', pop(u), 'x = 3') },
        { say: 'Справа считаем x + 2 = 3 + 2 = 5', viz: u => varbox('3', 'dim', '', 'x + 2 = ' + (u > .4 ? '5' : '…')) },
        { say: 'Кладём 5 обратно в x. Старое 3 стёрто', viz: u => varbox('5', 'ok', pop(u), 'x = 5') }
      ] },
    { id: 6, slug: 'if-else', section: 'Первые алгоритмы', title: 'Если / иначе',
      q: 'x = 8. Если x > 5, выведи «А», иначе «Б». Что выведет?', options: ['А и Б', 'Б', 'А'], answer: 'А', wrong: 'А и Б',
      mistake: 'выполняет обе ветки', rule: 'Выполняется только одна ветка',
      steps: [
        { say: 'Проверяем условие: 8 > 5?', viz: u => branch(u, 0) },
        { say: 'Верно — идём в ветку «если»: «А»', viz: u => branch(u, 1) },
        { say: 'Ветка «иначе» пропускается', viz: u => branch(u, 2) }
      ] },
    { id: 7, slug: 'boolean-logic', section: 'Первые алгоритмы', title: 'И, ИЛИ, НЕ',
      q: 'x = 12. Верно ли, что x > 3 И x < 10?', options: ['Да', 'Нет'], answer: 'Нет', wrong: 'Да',
      mistake: 'хватило одного условия', rule: 'Для И нужны оба условия, для ИЛИ хватит одного',
      steps: [
        { say: 'x > 3: 12 > 3 — верно', viz: u => logic(u, 1) },
        { say: 'x < 10: 12 < 10 — неверно', viz: u => logic(u, 2) },
        { say: 'И требует оба условия, значит, «Нет»', viz: u => logic(u, 3) }
      ] },
    { id: 8, slug: 'loops', section: 'Циклы', title: 'Повторить N раз', practice: true,
      q: 'Повторить 4 раза: подать сигнал. Сколько сигналов?', options: ['1', '3', '4'], answer: '4', wrong: '3',
      mistake: 'потерял один повтор', rule: 'Повторить N раз — тело выполнится ровно N раз',
      steps: [
        { say: 'Считаем каждый повтор', w: 2, viz: u => { const k = Math.min(4, Math.floor(u * 4.4)); return row([tok('повтор ' + Math.max(1, k) + ' из 4', 'hl')]) + bells(4, k, 4); } },
        { say: '4 повтора — 4 сигнала', viz: () => row([tok('4 × 1 = 4', 'ok big')]) + bells(4, 4, 4) }
      ] },
    { id: 9, slug: 'counted-loops', section: 'Циклы', title: 'Цикл со счётчиком', practice: true,
      q: 'Для i от 2 до 5 включительно: подать сигнал. Сколько сигналов?', options: ['3', '5', '4'], answer: '4', wrong: '3',
      mistake: 'посчитал 5 − 2', rule: 'От a до b включительно: b − a + 1 шагов',
      steps: [
        { say: 'i пробегает 2, 3, 4, 5', w: 2, viz: u => { const k = Math.min(4, Math.floor(u * 4.4)); return `<div class="lrow">${[2, 3, 4, 5].map((v, j) => box(v, 'i', j < k ? 'on' : '')).join('')}</div>` + bells(4, k, 4); } },
        { say: '5 − 2 + 1 = 4 значения', viz: u => row([tok('5 − 2 + 1', '', pop(u)), tok('=', 'op'), tok('4', 'ok big', pop(u, .1))]) }
      ] },
    { id: 10, slug: 'loop-sum', section: 'Циклы', title: 'Сумма в цикле',
      q: 's = 0. Для i от 1 до 4 включительно: s = s + i. Чему равно s?', options: ['4', '10', '6'], answer: '10', wrong: '4',
      mistake: 'взял только последнее i', rule: 's копит сумму всех шагов',
      steps: [
        { say: 'Каждый шаг добавляет i к s', w: 3, viz: u => sumTable(Math.min(4, Math.floor(u * 4.6))) },
        { say: '1 + 2 + 3 + 4 = 10', viz: () => sumTable(4, true) }
      ] },
    { id: 11, slug: 'while-loop', section: 'Циклы', title: 'Цикл «пока»',
      q: 'x = 1. Пока x < 10: x = x × 2. Чему равно x в конце?', options: ['8', '16', '10'], answer: '16', wrong: '8',
      mistake: 'остановился на шаг раньше', rule: 'Цикл проверяет условие перед каждым шагом',
      steps: [
        { say: 'Удваиваем, пока x < 10', w: 3, viz: u => chain(Math.min(5, 1 + Math.floor(u * 5))) },
        { say: '16 < 10? Нет — стоп. x = 16', viz: () => chain(5, true) }
      ] },
    { id: 12, slug: 'arrays', section: 'Списки', title: 'Номера элементов',
      q: 'Список: 7, 4, 9. Счёт идёт с нуля. Какой элемент под номером 1?', options: ['7', '9', '4'], answer: '4', wrong: '7',
      mistake: 'считает с единицы', rule: 'Первый элемент имеет номер 0',
      steps: [
        { say: 'Номера начинаются с нуля', viz: u => `<div class="lrow">${[7, 4, 9].map((v, j) => box(v, j, '', pop(u, j * .08))).join('')}</div>` },
        { say: 'Номер 0 — это 7, номер 1 — это 4', viz: () => `<div class="lrow">${[7, 4, 9].map((v, j) => box(v, j, j === 1 ? 'ok' : 'dim')).join('')}</div>` + cap('элемент [1] = 4') }
      ] },
    { id: 13, slug: 'maximum', section: 'Списки', title: 'Поиск максимума',
      q: 'Список: 3, 8, 5, 9. Начинаем с max = 3. Сколько раз max изменится?', options: ['3', '2', '4'], answer: '2', wrong: '3',
      mistake: 'считает все сравнения', rule: 'Считаем только обновления max',
      steps: [
        { say: '8 > 3 — max = 8 (1 раз)', viz: () => maxScan(1) },
        { say: '5 > 8? Нет — max не меняется', viz: () => maxScan(2) },
        { say: '9 > 8 — max = 9 (2 раза)', viz: () => maxScan(3) }
      ] },
    { id: 14, slug: 'linear-search', section: 'Списки', title: 'Линейный поиск',
      q: 'Список: 6, 2, 9, 4. Ищем 9 по порядку. Сколько элементов проверим?', options: ['4', '3', '2'], answer: '3', wrong: '4',
      mistake: 'проверяет весь список', rule: 'Нашли — сразу останавливаемся',
      steps: [
        { say: 'Проверяем по одному: 6, 2…', w: 2, viz: u => linSearch(Math.min(2, Math.floor(u * 2.4))) },
        { say: '9 найдено на третьей проверке. Стоп', viz: () => linSearch(3) }
      ] },
    { id: 15, slug: 'nested-loops', section: 'Сложные алгоритмы', title: 'Цикл внутри цикла',
      q: 'Повторить 3 раза: (повторить 2 раза: подать сигнал). Сколько сигналов?', options: ['5', '6', '9'], answer: '6', wrong: '5',
      mistake: 'складывает, а не умножает', rule: 'Вложенные циклы умножают число шагов',
      steps: [
        { say: 'Каждый внешний повтор — 2 сигнала', w: 2, viz: u => nested(Math.min(6, Math.floor(u * 6.6))) },
        { say: '3 × 2 = 6, а не 3 + 2', viz: () => nested(6) + row([tok('3 × 2 = 6', 'ok big')]) }
      ] },
    { id: 16, slug: 'bubble-sort', section: 'Сложные алгоритмы', title: 'Сортировка пузырьком',
      q: 'Список: 3, 2, 1. Каким он станет после первого прохода?', options: ['1, 2, 3', '2, 1, 3', '3, 2, 1'], answer: '2, 1, 3', wrong: '1, 2, 3',
      mistake: 'думает, что хватит одного прохода', rule: 'Один проход ставит на место только самый большой',
      steps: [
        { say: 'Сравниваем 3 и 2 — меняем', viz: u => bubble([3, 2, 1], [0, 1], u, [2, 3, 1]) },
        { say: 'Сравниваем 3 и 1 — меняем', viz: u => bubble([2, 3, 1], [1, 2], u, [2, 1, 3]) },
        { say: 'Проход закончен: 2, 1, 3', viz: () => `<div class="lrow">${[2, 1, 3].map((v, j) => box(v, j, j === 2 ? 'ok' : '')).join('')}</div>` + cap('3 на месте, остальное ещё не отсортировано') }
      ] },
    { id: 17, slug: 'complexity', section: 'Сложные алгоритмы', title: 'Скорость алгоритма',
      q: 'Для n чисел нужно n × n шагов. Список стал вдвое длиннее. Во сколько раз больше шагов?', options: ['В 2 раза', 'В 4 раза', 'В 8 раз'], answer: 'В 4 раза', wrong: 'В 2 раза',
      mistake: 'забыл про второй множитель', rule: 'n × n: вдвое больше n — вчетверо больше шагов',
      steps: [
        { say: 'n = 3: 3 × 3 = 9 шагов', viz: u => squares(3, u) },
        { say: 'n = 6: 6 × 6 = 36 шагов', viz: u => squares(6, u) },
        { say: '36 : 9 = 4 — в 4 раза', viz: u => row([tok('9', '', pop(u)), tok('→', 'op'), tok('36', '', pop(u, .05)), tok('× 4', 'ok big', pop(u, .12))]) }
      ] },
    { id: 18, slug: 'binary-search', section: 'Сложные алгоритмы', title: 'Бинарный поиск',
      q: 'В отсортированном списке 7 чисел. Сколько проверок хватит, чтобы найти любое?', options: ['7', '4', '3'], answer: '3', wrong: '7',
      mistake: 'проверяет все подряд', rule: 'Каждая проверка отбрасывает половину',
      steps: [
        { say: 'Ищем 30. Проверка 1: середина — 15', viz: () => bin(1) },
        { say: 'Проверка 2: середина правой части — 27', viz: () => bin(2) },
        { say: 'Проверка 3: остался 30. Найдено', viz: () => bin(3) }
      ] }
  ];

  // ---------- визуализации конкретных тем ----------
  function dots17(shown, mode) {
    let h = '';
    for (let g = 0; g < 4; g++) {
      const n = g < 3 ? 5 : 2;
      let d = '';
      for (let k = 0; k < n; k++) {
        const idx = g * 5 + k;
        const cls = idx < shown ? (mode === 1 && g < 3 ? ' grp' : mode === 2 && g === 3 ? ' rest' : mode === 2 ? ' dimd' : ' on') : '';
        d += `<span class="dot${cls}"></span>`;
      }
      h += `<div class="dgroup${mode === 1 && g < 3 ? ' framed' : ''}${mode === 2 && g === 3 ? ' framed rest' : ''}">${d}</div>`;
    }
    const note = mode === 1 ? cap('3 группы по 5') : mode === 2 ? cap('остаток 2') : cap(shown + ' из 17');
    return `<div class="dots">${h}</div>` + note;
  }

  function numline(u, mode) {
    const pts = [68, 69, 70, 71, 72].map(v => {
      let cls = v === 70 ? 'thr' : '';
      if (mode >= 1 && v === 69) cls += ' bad';
      if (mode >= 2 && v >= 70) cls += ' ok';
      return `<div class="np ${cls}"><b>${v}</b></div>`;
    }).join('');
    const label = mode === 0 ? '≥ 70 — все числа от 70 и больше' : mode === 1 ? '69 < 70 → Незачёт' : '70 и 71 → Зачёт';
    return `<div class="nline" style="${rise(u)}">${pts}</div>` + cap(label);
  }

  function pipe(u, step) {
    const cmds = ['Возьми 4', 'Умножь на 2', 'Прибавь 3'];
    const vals = ['4', '8', '11'];
    const items = cmds.map((c, j) => `<div class="cmd${j <= step ? ' done' : ''}${j === step ? ' cur' : ''}" style="${j === 0 && step === 0 ? rise(u, j * .1) : ''}"><span>${j + 1}</span>${c}</div>`).join('');
    return `<div class="cmds">${items}</div>` + row([tok('результат', 'dim'), tok(vals[step], step === 2 ? 'ok big' : 'new', pop(u))]);
  }

  function varbox(v, cls, style, note) {
    return `<div class="var"><div class="vlabel">x</div><div class="vbox ${cls}" style="${style}">${v}</div></div>` + cap(note);
  }

  function branch(u, step) {
    const cond = `<div class="cond${step >= 1 ? ' ok' : ''}" style="${step === 0 ? pop(u) : ''}">8 > 5 ?</div>`;
    const yes = `<div class="br${step >= 1 ? ' on' : ''}"><small>если</small><b>А</b></div>`;
    const no = `<div class="br${step >= 2 ? ' off' : ''}"><small>иначе</small><b>Б</b></div>`;
    return cond + `<div class="brs">${yes}${no}</div>` + (step >= 1 ? cap(step === 1 ? 'вывод: А' : 'одна ветка — один вывод') : '');
  }

  function logic(u, step) {
    const a = `<div class="chip${step >= 1 ? ' ok' : ''}">x > 3 <em>${step >= 1 ? 'да' : '?'}</em></div>`;
    const b = `<div class="chip${step >= 2 ? ' bad' : ''}">x < 10 <em>${step >= 2 ? 'нет' : '?'}</em></div>`;
    const res = step >= 3 ? row([tok('да И нет', 'dim'), tok('=', 'op'), tok('Нет', 'ok big', pop(u))]) : '';
    return `<div class="chips">${a}<span class="and">И</span>${b}</div>` + res;
  }

  function sumTable(n, done) {
    const rows = [1, 2, 3, 4].map((i, j) => {
      const s = (i * (i + 1)) / 2;
      return `<tr class="${j < n ? 'on' : ''}${done && j === 3 ? ' ok' : ''}"><td>${i}</td><td>${j < n ? (s - i) + ' + ' + i : ''}</td><td>${j < n ? s : ''}</td></tr>`;
    }).join('');
    return `<table class="st"><tr><th>i</th><th>s + i</th><th>s</th></tr>${rows}</table>`;
  }

  function chain(n, done) {
    const vals = [1, 2, 4, 8, 16];
    const h = vals.slice(0, n).map((v, j) => `${j ? '<span class="arr">→</span>' : ''}<span class="tok sm${j === n - 1 ? (done ? ' ok' : ' new') : ''}">${v}</span>`).join('');
    const last = vals[n - 1];
    return `<div class="vrow wrap">${h}</div>` + cap(done ? '16 < 10 — ложь, цикл закончен' : `${last} < 10 — ${last < 10 ? 'да, удваиваем' : 'нет'}`);
  }

  function maxScan(i) {
    const list = [3, 8, 5, 9];
    const maxes = [3, 8, 8, 9];
    const changes = [0, 1, 1, 2];
    const boxes = list.map((v, j) => box(v, j, j === i ? (j === 2 ? 'bad' : 'on') : j < i ? 'dim' : '')).join('');
    return `<div class="lrow">${boxes}</div>` + row([tok('max = ' + maxes[i], 'hl'), tok('изменений: ' + changes[i], changes[i] === 2 && i === 3 ? 'ok' : '')]);
  }

  function linSearch(k) {
    const list = [6, 2, 9, 4];
    const boxes = list.map((v, j) => {
      let cls = '';
      if (j < k) cls = v === 9 ? 'ok' : 'bad';
      if (k === 3 && j === 3) cls = 'dim';
      return box(v, j, cls);
    }).join('');
    return `<div class="lrow">${boxes}</div>` + cap(k === 3 ? 'проверок: 3 · элемент 4 не нужен' : 'проверок: ' + k);
  }

  function nested(lit) {
    let h = '';
    for (let r = 0; r < 3; r++) {
      let b = '';
      for (let c = 0; c < 2; c++) b += `<span class="bwrap${r * 2 + c < lit ? ' on' : ''}">${BELL}</span>`;
      h += `<div class="nrow"><small>повтор ${r + 1}</small>${b}</div>`;
    }
    return `<div class="nest">${h}</div>`;
  }

  function bubble(list, pair, u, after) {
    const swapped = u > 0.5;
    const cur = swapped ? after : list;
    return `<div class="lrow">${cur.map((v, j) => box(v, j, pair.includes(j) ? 'on' : '')).join('')}</div>` + cap(swapped ? 'поменяли местами' : `${list[pair[0]]} > ${list[pair[1]]}?`);
  }

  function squares(n, u) {
    const total = n * n;
    const lit = Math.round(out(clamp(u * 1.4)) * total);
    let h = '';
    for (let k = 0; k < total; k++) h += `<span class="sq${k < lit ? ' on' : ''}"></span>`;
    return `<div class="sqs" style="--n:${n}">${h}</div>` + cap(`${n} × ${n} = ${total}`);
  }

  function bin(step) {
    const list = [3, 8, 12, 15, 21, 27, 30];
    const range = step === 1 ? [0, 6] : step === 2 ? [4, 6] : [6, 6];
    const mid = step === 1 ? 3 : step === 2 ? 5 : 6;
    const boxes = list.map((v, j) => {
      let cls = j < range[0] || j > range[1] ? 'dim' : '';
      if (j === mid) cls = step === 3 ? 'ok' : 'on';
      return box(v, j, cls);
    }).join('');
    return `<div class="lrow seven">${boxes}</div>` + cap(step === 3 ? '7 → 3 → 1: хватило 3 проверок' : `30 > ${list[mid]} → отбрасываем левую половину`);
  }

  // ---------- кадр ----------
  function phaseOf(t) {
    for (const k of Object.keys(PHASE)) if (t < PHASE[k][1]) return k;
    return 'answer';
  }

  function stepAt(lesson, t) {
    const [a, b] = PHASE.explain;
    const weights = lesson.steps.map(s => s.w || 1);
    const total = weights.reduce((x, y) => x + y, 0);
    let start = a;
    for (let i = 0; i < lesson.steps.length; i++) {
      const len = (b - a) * weights[i] / total;
      if (t < start + len || i === lesson.steps.length - 1) return { i, u: clamp((t - start) / len) };
      start += len;
    }
    return { i: 0, u: 0 };
  }

  function render(stage, lesson, t, opts) {
    const o = opts || {};
    const img = m => (o.assets || 'assets/') + 'nox-' + m + '.webp';
    t = clamp(t, 0, DURATION);
    const ph = phaseOf(t);

    // заставка
    const introOut = seg(t, 2.9, 3.6);
    const introIn = seg(t, 0, 0.8);
    const intro = t < 3.6 ? `<div class="intro" style="opacity:${(1 - introOut).toFixed(3)}">
        <div class="i-num" style="${rise(introIn)}">Урок ${lesson.id} из 18 · ${lesson.section}</div>
        <div class="i-title" style="${rise(introIn, .12)}">${lesson.title}</div>
        <div class="i-nox" style="${pop(introIn, .2)}"><img src="${img('happy')}" alt=""></div>
        <div class="i-time" style="${rise(introIn, .35)}">30 секунд</div>
      </div>` : '';

    // Нокс и реплика
    let mood = 'thinking', say = 'Как думаешь, какой ответ верный?';
    if (ph === 'mistake') { mood = 'confused'; say = `Частая ошибка: «${lesson.wrong}» — ${lesson.mistake}.`; }
    if (ph === 'explain') { const s = stepAt(lesson, t); say = lesson.steps[s.i].say; mood = 'thinking'; }
    if (ph === 'answer') { mood = 'excited'; say = `Ответ: ${lesson.answer}. Запомни: ${lesson.rule[0].toLowerCase() + lesson.rule.slice(1)}.`; }
    const sayKey = ph === 'explain' ? 'e' + stepAt(lesson, t).i : ph;
    const sayStart = ph === 'explain' ? PHASE.explain[0] + 0 : PHASE[ph] ? PHASE[ph][0] : 0;
    const sayU = ph === 'explain' ? clamp(stepAt(lesson, t).u * 6) : seg(t, sayStart, sayStart + 0.5);
    const head = seg(t, 3.0, 3.9);

    // вопрос и варианты
    const qIn = seg(t, 3.4, 4.3);
    const opts2 = lesson.options.map((op, j) => {
      const appear = seg(t, 4.4 + j * 0.35, 4.9 + j * 0.35);
      let cls = '';
      if (t >= 9.2 && op === lesson.wrong && t < PHASE.answer[0]) cls = 'wrong';
      if (t >= PHASE.answer[0] && op === lesson.answer) cls = 'right';
      if (t >= PHASE.answer[0] && op === lesson.wrong) cls = 'was';
      const shake = cls === 'wrong' && t < 9.9 ? Math.sin((t - 9.2) * 40) * 8 * (1 - seg(t, 9.2, 9.9)) : 0;
      const dim = ph === 'explain' ? 0.55 : 1;
      return `<div class="opt ${cls}" style="opacity:${(out(appear) * dim).toFixed(3)};transform:translate(${shake.toFixed(1)}px, ${((1 - out(appear)) * 20).toFixed(1)}px)"><span class="k">${j + 1}</span><span class="ot">${op}</span><span class="mk">${cls === 'right' ? '✓' : cls === 'wrong' || cls === 'was' ? '✗' : ''}</span></div>`;
    }).join('');

    // панель объяснения
    let panel = '';
    const pIn = seg(t, PHASE.explain[0] - 0.2, PHASE.explain[0] + 0.5);
    const pOut = seg(t, PHASE.answer[0] + 2.2, PHASE.answer[0] + 2.8);
    if (t >= PHASE.explain[0] - 0.2) {
      const s = stepAt(lesson, Math.min(t, PHASE.explain[1] - 0.001));
      const stepDots = lesson.steps.map((_, k) => `<i class="${k <= s.i ? 'on' : ''}"></i>`).join('');
      panel = `<div class="panel" style="opacity:${(out(pIn) * (1 - pOut)).toFixed(3)};transform:translateY(${((1 - out(pIn)) * 30).toFixed(1)}px)">
        <div class="p-head"><span>Разбор</span><span class="sd">${stepDots}</span></div>
        <div class="p-body"><div class="vz">${lesson.steps[s.i].viz(t >= PHASE.explain[1] ? 1 : s.u)}</div></div>
      </div>`;
    }

    // финальная карточка
    const endIn = seg(t, PHASE.answer[0] + 2.4, PHASE.answer[0] + 3.0);
    const end = t >= PHASE.answer[0] + 2.4 ? `<div class="endcard" style="opacity:${out(endIn).toFixed(3)};transform:translateY(${((1 - out(endIn)) * 30).toFixed(1)}px)">
        <div class="e-rule">${lesson.rule}</div>
        <div class="e-cta">${lesson.practice ? 'Потренируйся в AlgoQuest' : 'Следующий урок — ' + (lesson.id < 18 ? LESSONS[lesson.id].title : 'повторение')}</div>
      </div>` : '';

    const prog = Object.keys(PHASE).map(k => {
      const [a, b] = PHASE[k];
      return `<i><b style="width:${(seg(t, a, b) * 100).toFixed(1)}%"></b></i>`;
    }).join('');

    stage.innerHTML = `
      <div class="bg"></div>
      <div class="top" style="opacity:${out(head).toFixed(3)}">
        <div class="prog">${prog}</div>
        <div class="lbl"><span class="star"></span>Урок ${lesson.id} · ${lesson.title}</div>
      </div>
      <div class="noxrow" style="opacity:${out(head).toFixed(3)}">
        <div class="nox"><img src="${img(mood)}" alt=""></div>
        <div class="bubble" data-k="${sayKey}" style="${rise(sayU)}">${say}</div>
      </div>
      <div class="body">
        <div class="qcard" style="opacity:${out(qIn).toFixed(3)};transform:translateY(${((1 - out(qIn)) * 30).toFixed(1)}px)">
          <div class="qt">${lesson.q}</div>
          <div class="opts">${opts2}</div>
        </div>
        <div class="slot">${panel}${end}</div>
      </div>
      <div class="foot"><span class="star"></span>AlgoQuest</div>
      ${intro}`;

    // разбор не должен вылезать за панель: уменьшаем, если не помещается
    const vz = stage.querySelector('.vz');
    if (vz) {
      const pb = vz.parentElement;
      const k = Math.min(1, pb.clientHeight / vz.scrollHeight, pb.clientWidth / vz.scrollWidth);
      if (k < 1) vz.style.transform = `scale(${k.toFixed(3)})`;
    }
  }

  const api = { LESSONS, DURATION, PHASE, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lessons = api;
})(this);
