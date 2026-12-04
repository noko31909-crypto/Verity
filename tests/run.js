// Запуск: node tests/run.js
const Q = require('../js/quiz.js');
const D = require('../js/diagnosis.js');
const B = require('../js/bkt.js');
const G = require('../js/generator.js');
const Tr = require('../js/trace.js');
const ML = require('../js/ml.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg || '') + ' ожидали ' + e + ', получили ' + a);
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'условие ложно'); }

function answer(s, option) { return Q.next(Q.confirm(Q.select(s, option))); }
function answerAll(s, options) { return options.reduce(answer, s); }
const T1 = () => answerAll(Q.newGame(), ['5', '3', 'Зачёт']);

console.log('\nПроверки из задания');
test('T1: «5», «3», «Зачёт» → 2 из 3, в повторе только вопрос о сигналах', () => {
  const s = T1();
  eq(s.phase, 'result');
  eq(s.history, [{ round: 0, correct: 2, total: 3 }]);
  const r = Q.startRetry(s);
  eq(r.queue, [2]);
  eq(Q.currentCard(r).q.includes('сигнал'), true);
});
test('T2: на повторе «4» → 1 из 1, основная остаётся 2 из 3, завершено', () => {
  const s = answer(Q.startRetry(T1()), '4');
  eq(s.history, [{ round: 0, correct: 2, total: 3 }, { round: 1, correct: 1, total: 1 }]);
  eq(Q.isFinished(s), true);
});
test('T3: заново, всё верно → 3 из 3, завершено', () => {
  const s = answerAll(Q.newGame(), ['5', '4', 'Зачёт']);
  eq(s.history, [{ round: 0, correct: 3, total: 3 }]);
  eq(Q.isFinished(s), true);
  eq(Q.startRetry(s), s, 'повтор без ошибок недоступен:');
});
test('T4: 2/3 → «3» → «4» → история 2/3, 0/1, 1/1, завершено', () => {
  let s = answer(Q.startRetry(T1()), '3');
  eq(Q.isFinished(s), false);
  s = answer(Q.startRetry(s), '4');
  eq(s.history, [
    { round: 0, correct: 2, total: 3 },
    { round: 1, correct: 0, total: 1 },
    { round: 2, correct: 1, total: 1 }
  ]);
  eq(Q.isFinished(s), true);
});

console.log('\nДополнительные проверки ядра');
test('T5: «Подтвердить» без выбора ничего не меняет', () => {
  const s = Q.newGame();
  eq(Q.confirm(s), s);
});
test('T6: повторное подтверждение не засчитывает ответ дважды', () => {
  const s1 = Q.confirm(Q.select(Q.newGame(), '5'));
  const s2 = Q.confirm(s1);
  eq(s2.roundCorrect, 1);
  eq(s2.log.length, 1);
  eq(Q.select(s1, '3').selected, '5', 'после подтверждения выбор заблокирован:');
});
test('T7: новая попытка после повторов очищает историю', () => {
  const s = answer(Q.startRetry(T1()), '4');
  ok(s.history.length === 2);
  eq(Q.newGame().history, []);
});
test('«Далее» до подтверждения не переводит вопрос', () => {
  const s = Q.select(Q.newGame(), '5');
  eq(Q.next(s), s);
});
test('Нельзя выбрать вариант, которого нет в карточке', () => {
  eq(Q.select(Q.newGame(), '42').selected, null);
});

console.log('\nДиагностика заблуждений');
test('Каждый неверный вариант трёх карточек имеет заблуждение', () => {
  for (const c of Q.CARDS) for (const o of c.options) {
    if (o === c.answer) eq(D.diagnose(c.id, o), null);
    else ok(D.diagnose(c.id, o), `нет заблуждения для карточки ${c.id}, вариант ${o}`);
  }
});
test('T1 → найдено off-by-one в циклах', () => {
  const sum = D.summarize(T1().log);
  eq(sum.map(m => m.code), ['loop-off-by-one']);
});

console.log('\nBKT');
const P = { ...B.DEFAULTS, G: 1 / 3 };
test('Верный ответ повышает P(знает), неверный понижает', () => {
  ok(B.update(0.3, true, P) > 0.3);
  ok(B.update(0.3, false, P) < 0.3);
});
test('Ручной расчёт одного шага совпадает с кодом', () => {
  // posterior = 0.3·0.9 / (0.3·0.9 + 0.7·(1/3)) = 0.27 / 0.50333 = 0.53642
  // P = 0.53642 + 0.46358·0.15 = 0.60596
  ok(Math.abs(B.update(0.3, true, P) - 0.60596) < 1e-4);
});
test('P(знает) всегда в [0, 1]', () => {
  let p = 0.3;
  for (let i = 0; i < 200; i++) { p = B.update(p, i % 3 === 0, P); ok(p >= 0 && p <= 1); }
});
test('После T1 самый слабый навык — циклы', () => {
  const entries = T1().log.map(e => ({ skill: Q.cardById(e.cardId).skill, correct: e.correct, optionsCount: Q.cardById(e.cardId).options.length }));
  eq(B.weakest(B.mastery(entries, ['assign', 'loop', 'compare'])), 'loop');
});

test('Верный повтор показанной карточки поднимает P(знает) слабее, чем новая задача', () => {
  const first = { skill: 'loop', correct: false, optionsCount: 3 };
  const after = seen => B.mastery([first, { skill: 'loop', correct: true, optionsCount: 3, seen }], ['loop']).loop;
  const start = B.mastery([first], ['loop']).loop;
  ok(after(true) > start && after(true) < after(false), `${start} / ${after(true)} / ${after(false)}`);
});
test('Ошибка на показанной карточке понижает P(знает) так же, как в первый раз', () => {
  const p = B.afterReveal({ ...B.DEFAULTS, G: 1 / 3 });
  ok(Math.abs(B.update(0.5, false, p) - B.update(0.5, false, P)) < 1e-9);
});

console.log('\nГенератор задач');
test('1000 задач на каждый навык: ответ верен, варианты уникальны, у неверных есть заблуждение', () => {
  const r = G.rng(42);
  for (const skill of ['assign', 'loop', 'compare']) for (let i = 0; i < 1000; i++) {
    const t = G.generate(skill, r);
    eq(t.answer, G.solve(t), skill + ':');
    ok(new Set(t.options).size === t.options.length, `повтор вариантов: ${t.options}`);
    ok(t.options.includes(t.answer));
    for (const o of t.options) if (o !== t.answer) ok(t.misconceptions[o], `${skill}: нет заблуждения для ${o}`);
  }
});
test('Генератор воспроизводим по seed', () => {
  eq(G.generate('loop', G.rng(7)), G.generate('loop', G.rng(7)));
});

const FOCUS = {
  'assign-no-change': 'assign', 'assign-wrong-op': 'assign',
  'loop-once': 'loop', 'loop-off-by-one': 'loop',
  'compare-strict': 'compare', 'compare-inclusive': 'compare', 'compare-misread': 'compare'
};
test('Задачи под ошибку: 1000 на каждую, ответ верен и ошибка ловится', () => {
  const r = G.rng(1);
  for (const code in FOCUS) for (let i = 0; i < 1000; i++) {
    const t = G.generate(FOCUS[code], r, code);
    eq(t.answer, G.solve(t), code + ':');
    ok(new Set(t.options).size === t.options.length, `повтор вариантов: ${t.q} ${t.options}`);
    for (const o of t.options) if (o !== t.answer) ok(t.misconceptions[o], `${code}: нет причины для ${o}`);
    ok(Object.values(t.misconceptions).some(m => m.code === code), `${code} не ловится: ${t.q}`);
    const last = Tr.trace(t).slice(-1)[0];
    if (t.type === 'assign') eq(String(last.vars.x), t.answer, 'визуализатор:');
    if (t.type === 'loop') eq(String(last.vars['сигналов']), t.answer, 'визуализатор:');
  }
});

console.log('\nML.analyze');
// Ученик с заблуждением: выбирает вариант этого заблуждения, если он есть, иначе отвечает верно.
const answerWith = code => t => Object.keys(t.misconceptions).find(o => t.misconceptions[o].code === code) || t.answer;
function practice(answers, n, choose) {
  const log = [...answers];
  for (let i = 0; i < n; i++) {
    const task = ML.analyze(log).nextTask;
    log.push({ task, selected: choose(task) });
  }
  return log;
}
test('Принимает game.log; после T1 причина и следующая задача — off-by-one', () => {
  const r = ML.analyze(T1().log);
  eq(r.weakest, 'loop');
  ok(Object.values(r.nextTask.misconceptions).some(m => m.code === 'loop-off-by-one'));
  eq(ML.analyze(T1().log.slice(0, 2)).cause.code, 'loop-off-by-one');
});
test('Работает без ответов и не меняет входные данные', () => {
  const empty = ML.analyze([]);
  eq([empty.correct, empty.cause, !!empty.nextTask], [null, null, true]);
  const log = T1().log, copy = JSON.stringify(log);
  ML.analyze(log);
  eq(JSON.stringify(log), copy);
});
test('Одинаковые ответы — одинаковый результат (можно вызывать при перерисовке)', () => {
  eq(ML.analyze(T1().log, 5), ML.analyze(T1().log, 5));
});
test('Повтор показанной карточки не снимает ошибку, две новые задачи — снимают', () => {
  const retried = answer(Q.startRetry(T1()), '4').log;
  ok(ML.analyze(retried).reason.includes('off-by-one'));
  ok(!ML.analyze(practice(retried, 2, t => t.answer)).reason.includes('off-by-one'));
});
test('Путает ≥ и >: каждая задача на границе, знаки чередуются', () => {
  const log = practice(answerAll(Q.newGame(), ['5', '4', 'Незачёт']).log, 3, t => t.answer).slice(3);
  eq(log.slice(0, 2).map(a => a.task.params.op), ['>=', '>']);
  ok(log.every(a => a.task.params.score === a.task.params.t));
});
test('Ученик с неисправленной ошибкой продолжает получать задачи на неё', () => {
  for (const [first, code] of [[['3', '4', 'Зачёт'], 'assign-no-change'], [['6', '4', 'Зачёт'], 'assign-wrong-op'],
    [['5', '1', 'Зачёт'], 'loop-once'], [['5', '3', 'Зачёт'], 'loop-off-by-one'], [['5', '4', 'Незачёт'], 'compare-strict']]) {
    const log = practice(answerAll(Q.newGame(), first).log, 10, answerWith(code));
    const caught = log.slice(3).filter(a => a.selected !== a.task.answer).length;
    eq(caught, 10, code + ': поймано');
    eq(new Set(log.map(a => a.task ? a.task.q : a.cardId)).size, log.length, code + ': вопросы повторяются,');
  }
});

console.log('\nВизуализатор');
test('x = x + 2: x меняется 3 → 5', () => {
  const st = Tr.trace(Q.cardById(1));
  eq(st[0].vars.x, 3); eq(st[st.length - 1].vars.x, 5);
});
test('Цикл: 4 шага, всего 4 сигнала', () => {
  const st = Tr.trace(Q.cardById(2));
  eq(st.length, 4); eq(st[3].vars['сигналов'], 4);
});
test('≥ 70: 69 — незачёт, 70 и 71 — зачёт', () => {
  eq(Tr.trace(Q.cardById(3)).map(s => [s.value, s.pass]), [[69, false], [70, true], [71, true]]);
});

console.log('\nУроки за 30 секунд');
const LS = require('../js/lessons.js');
test('18 уроков, у каждого свой slug', () => {
  eq(LS.LESSONS.length, 18);
  eq(new Set(LS.LESSONS.map(l => l.slug)).size, 18);
});
test('Симуляция каждой программы выводит верный ответ', () => {
  for (const l of LS.LESSONS) {
    const outs = l.steps.filter(s => s.out !== undefined).map(s => s.out);
    eq([l.id, outs[outs.length - 1]], [l.id, l.check || l.answer]);
  }
});
test('Верный и частый неверный ответ есть среди вариантов', () => {
  for (const l of LS.LESSONS) eq([l.id, l.options.includes(l.answer), l.options.includes(l.wrong), l.answer !== l.wrong], [l.id, true, true, true]);
});
test('Подсветка шагов указывает на существующие строки кода', () => {
  for (const l of LS.LESSONS) for (const s of l.steps) eq([l.id, s.line >= 0 && s.line < l.code.length], [l.id, true]);
});

console.log(`\n${passed} пройдено, ${failed} провалено\n`);
process.exit(failed ? 1 : 0);
