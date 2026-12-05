// Запуск: node tests/bank.js
const fs = require('fs');
const path = require('path');
const Bank = require('../js/bank.js');
const TASKS = require('../js/tasks-data.js');

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg || '') + ' ожидали ' + JSON.stringify(b) + ', получили ' + JSON.stringify(a)); }
function ok(c, msg) { if (!c) throw new Error(msg); }

// Виртуальный ученик: choose(task) возвращает выбранный вариант.
function play(level, n, choose) {
  const answers = [], steps = [];
  for (let i = 0; i < n; i++) {
    const r = Bank.next(TASKS, level, answers);
    if (!r.task) break;
    steps.push(r.task.step);
    answers.push({ id: r.task.id, selected: choose(r.task, i) });
  }
  return { answers, steps, last: Bank.next(TASKS, level, answers) };
}
const right = t => t.answer;
const wrong = t => t.options.find(o => o !== t.answer);

console.log('\nБанк задач');
test('tasks-data.js совпадает с tasks*.json', () => {
  const json = ['tasks.json', 'tasks-medium.json', 'tasks-hard.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
  ok(JSON.stringify(json) === JSON.stringify(TASKS), 'запустите: node src/tasks-to-js.mjs');
});
test('У каждой задачи: верный ответ среди вариантов, причина у каждого неверного, известная тема', () => {
  eq(new Set(TASKS.map(t => t.id)).size, TASKS.length);
  for (const t of TASKS) {
    ok(t.options.includes(t.answer) && new Set(t.options).size === 3, t.id);
    for (const o of t.options) if (o !== t.answer) ok(t.misconceptions[o].title, t.id);
    ok(Bank.LEVELS[t.level].skills[t.skill], t.id + ' ' + t.skill);
  }
});
test('Отвечает верно → сложность растёт: 0, 0, 1, 1, 2, 2, 3', () => eq(play('easy', 7, right).steps, [0, 0, 1, 1, 2, 2, 3]));
test('Две ошибки подряд → ступень ниже', () => {
  eq(Bank.stepAfter([1, 1, 1, 1, 0, 0].map(x => ({ correct: !!x }))), 1);
  eq(Bank.stepAfter([0, 0, 0, 0].map(x => ({ correct: !!x }))), 0, 'ниже первой ступени не падает:');
});
test('После ошибки следующая задача проверяет ту же причину', () => {
  const r = play('easy', 1, wrong);
  const t = TASKS.find(x => x.id === r.answers[0].id);
  const code = t.misconceptions[r.answers[0].selected].code;
  ok(Object.values(r.last.task.misconceptions).some(m => m.code === code), r.last.reason);
});
for (const level of Object.keys(Bank.LEVELS)) test(`${Bank.LEVELS[level].name}: уровень пройден, только когда каждая задача решена верно`, () => {
  const total = TASKS.filter(t => t.level === level).length;
  const sure = play(level, 999, right);
  eq(new Set(sure.answers.map(a => a.id)).size, total, 'без ошибок задачи не повторяются:');
  eq([sure.answers.length, sure.last.task, sure.last.solved], [total, null, total]);
  const lost = play(level, total + 10, wrong);
  eq(new Set(lost.answers.slice(0, total).map(a => a.id)).size, total, 'сначала все новые задачи:');
  ok(lost.last.task && lost.last.retry === total && lost.last.solved === 0, 'после одних ошибок уровень не пройден, задачи возвращаются');
  ok(lost.answers[total].id !== lost.answers[total - 1].id, 'та же задача не идёт дважды подряд');
  const mixed = play(level, 999, (t, i) => (i % 3 ? right(t) : wrong(t)));
  eq([mixed.last.task, mixed.last.solved], [null, total], 'ошибки исправлены на повторе:');
  ok(mixed.answers.length > total, 'повторы были');
});
test('Причина ошибки снимается после двух верных задач с тем же подвохом, а не после одной', () => {
  const near = TASKS.filter(t => t.level === 'easy' && t.step <= 1);
  const codesOf = t => Object.values(t.misconceptions).map(m => m.code);
  // Задача и неверный вариант, для причины которого рядом есть ещё хотя бы две задачи.
  let first, bad;
  for (const t of near) for (const o of t.options) {
    if (first || o === t.answer) continue;
    const code = t.misconceptions[o].code;
    if (near.filter(x => x.id !== t.id && codesOf(x).includes(code)).length >= 2) { first = t; bad = o; }
  }
  ok(first, 'в банке нет причины с тремя задачами на первых ступенях');
  const code = first.misconceptions[bad].code;
  const answers = [{ id: first.id, selected: bad }];
  let checks = 0;
  for (let i = 0; i < 4; i++) {
    const r = Bank.next(TASKS, 'easy', answers);
    if (!/Проверим ту же ошибку/.test(r.reason) || !codesOf(r.task).includes(code)) break;
    checks++;
    answers.push({ id: r.task.id, selected: r.task.answer });
  }
  eq(checks, 2, 'проверок той же причины:');
});
test('Верный ответ на повторе поднимает оценку слабее, чем на новой задаче', () => {
  const t = TASKS.find(x => x.level === 'easy');
  const pct = answers => Bank.next(TASKS, 'easy', answers).knowledge.find(k => k.skill === t.skill).percent;
  const other = TASKS.find(x => x.level === 'easy' && x.skill === t.skill && x.id !== t.id);
  const repeat = pct([{ id: t.id, selected: wrong(t) }, { id: t.id, selected: t.answer }]);
  const fresh = pct([{ id: t.id, selected: wrong(t) }, { id: other.id, selected: other.answer }]);
  ok(repeat < fresh, `повтор ${repeat}% должен быть ниже новой задачи ${fresh}%`);
});
test('Знания растут у того, кто отвечает верно, и ниже у того, кто ошибается', () => {
  const avg = r => r.last.knowledge.reduce((s, k) => s + k.percent, 0) / 6;
  ok(avg(play('medium', 30, right)) > 60 && avg(play('medium', 30, wrong)) < 30, 'BKT');
});
test('Мини-тест задаёт старт: первая задача — на тему, где была ошибка', () => {
  const start = Bank.prior({ topics: [{ id: 'variables', ok: true, done: true }, { id: 'loops', ok: false, done: true }, { id: 'arrays', ok: false, done: false }] }, []);
  ok(start.loop < 0.3 && start.assign > 0.3 && !('list' in start), 'оценки из мини-теста: ' + JSON.stringify(start));
  const r = Bank.next(TASKS, 'easy', [], start);
  eq(r.task.skill, 'loop', 'тема первой задачи:');
  ok(/мини-тесте/.test(r.reason), r.reason);
  const k = Object.fromEntries(r.knowledge.map(x => [x.skill, x.state]));
  eq([k.loop, k.assign, k.list], ['weak', 'growing', 'unknown'], 'состояния тем:');
});
test('Пройденный урок курса поднимает стартовую оценку темы, но слабее самостоятельного ответа', () => {
  const lesson = Bank.prior(null, ['loops']).loop, test = Bank.prior({ topics: [{ id: 'loops', ok: true, done: true }] }, []).loop;
  ok(lesson > 0.3 && lesson < test, `урок ${lesson}, мини-тест ${test}`);
});
test('Ответ после подсказки Нокса: оценка растёт слабее и причина ошибки не снимается', () => {
  const codesOf = t => Object.values(t.misconceptions).map(m => m.code);
  const t = TASKS.find(x => x.level === 'easy');
  const other = TASKS.find(x => x.level === 'easy' && x.skill === t.skill && x.id !== t.id);
  const pct = a => Bank.next(TASKS, 'easy', a).knowledge.find(k => k.skill === t.skill).percent;
  ok(pct([{ id: other.id, selected: other.answer, assisted: true }]) < pct([{ id: other.id, selected: other.answer }]), 'вес ответа с подсказкой');
  const bad = wrong(t), code = t.misconceptions[bad].code;
  const answers = [{ id: t.id, selected: bad }];
  for (let i = 0; i < 2; i++) {
    const r = Bank.next(TASKS, 'easy', answers);
    if (!codesOf(r.task).includes(code)) return; // в банке нет второй задачи на эту причину — проверять нечего
    answers.push({ id: r.task.id, selected: r.task.answer, assisted: true });
  }
  const r = Bank.next(TASKS, 'easy', answers);
  ok(r.assisted === 2 && r.solved === 2, 'решено с подсказкой: ' + r.assisted);
  ok(!codesOf(r.task).includes(code) || /Проверим ту же ошибку/.test(r.reason), 'причина не должна считаться снятой: ' + r.reason);
});
test('«Показано» — только после двух самостоятельных верных ответов на новые задачи', () => {
  const skill = 'loop', tasks = TASKS.filter(x => x.level === 'easy' && x.skill === skill).slice(0, 4);
  const state = a => Bank.next(TASKS, 'easy', a).knowledge.find(k => k.skill === skill).state;
  eq(state([]), 'unknown');
  eq(state(tasks.map(x => ({ id: x.id, selected: x.answer, assisted: true }))) === 'shown', false, 'с подсказкой — не «показано»:');
  eq(state(tasks.map(x => ({ id: x.id, selected: x.answer }))), 'shown');
});

console.log(failed ? `\n${failed} провалено\n` : '\nВсё пройдено\n');
process.exit(failed ? 1 : 0);
