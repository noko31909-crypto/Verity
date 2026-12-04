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
for (const level of Object.keys(Bank.LEVELS)) test(`${Bank.LEVELS[level].name}: задачи не повторяются и заканчиваются`, () => {
  const total = TASKS.filter(t => t.level === level).length;
  for (const who of [right, wrong, (t, i) => (i % 3 ? right(t) : wrong(t))]) {
    const r = play(level, 999, who);
    eq(new Set(r.answers.map(a => a.id)).size, total);
    eq([r.answers.length, r.last.task], [total, null]);
  }
});
test('Знания растут у того, кто отвечает верно, и ниже у того, кто ошибается', () => {
  const avg = r => r.last.knowledge.reduce((s, k) => s + k.percent, 0) / 6;
  ok(avg(play('medium', 30, right)) > 60 && avg(play('medium', 30, wrong)) < 30, 'BKT');
});

console.log(failed ? `\n${failed} провалено\n` : '\nВсё пройдено\n');
process.exit(failed ? 1 : 0);
