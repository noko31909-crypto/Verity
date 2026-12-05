const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { LESSONS } = require("../js/lessons.js");
const root = path.resolve(__dirname, "../dist");
const memoryKey = "algoquest-player-v1";
let saved;

function visit(route) {
  const file = path.join(root, route.split("?")[0], "index.html");
  const dom = new JSDOM(fs.readFileSync(file, "utf8"), {
    url: "https://example.test/Verity/dist/" + route,
    runScripts: "outside-only",
  });
  const { window } = dom;
  if (saved) window.localStorage.setItem(memoryKey, saved);
  for (const name of ["js/learner-storage", "icons", "voice", "routes", "js/bkt", "learning", "tutor", "math-practice", "app"]) {
    new vm.Script(
      fs.readFileSync(path.join(root, name + ".js"), "utf8"),
    ).runInContext(dom.getInternalVMContext());
  }
  const query = (selector) => window.document.querySelector(selector);
  return {
    window,
    query,
    click: (s) => query(s).click(),
    close() {
      saved = window.localStorage.getItem(memoryKey);
      window.close();
    },
  };
}

let screen = visit("learn/");
const lessons = JSON.parse(screen.window.eval("JSON.stringify(courseLessons)"));
assert.deepEqual(
  lessons.map((l) => l.title),
  LESSONS.map((l) => l.title),
);
assert.equal(
  screen.window.document.querySelectorAll(".path-stop.locked").length,
  lessons.filter((l) => !l.math).length - 1,
);
screen.close();

for (const lesson of lessons) {
  screen = visit("learn/");
  const expected = "learn/" + lesson.slug + "/";
  assert.equal(screen.query("#hero-progress a").getAttribute("href"), expected);
  screen.close();
  if (lesson.number < lessons.length) {
    const next = lessons[lesson.number];
    screen = visit("learn/" + next.slug + "/");
    if (Boolean(next.math) === Boolean(lesson.math))
      assert.equal(screen.query(".course-gate a").getAttribute("href"), expected);
    else assert.equal(screen.query(".course-gate"), null);
    screen.close();
  }
  screen = visit(expected);
  assert.ok(
    fs.existsSync(path.join(root, screen.query("video").getAttribute("src"))),
  );
  screen.click(
    '[data-answer="' + ((lesson.right + 1) % lesson.answers.length) + '"]',
  );
  screen.click("#check-answer");
  assert.equal(
    screen.query("#gem-top").textContent,
    String((lesson.number - 1) * 5),
  );
  screen.click("#check-answer");
  screen.click('[data-answer="' + lesson.right + '"]');
  screen.click("#check-answer");
  assert.equal(screen.query("#gem-top").textContent, String(lesson.number * 5));
  screen.close();
}
screen = visit("learn/");
assert.equal(
  screen.window.document.querySelectorAll(".path-stop.done").length,
  lessons.filter((l) => !l.math).length,
);
screen.close();
screen = visit("mathematics/");
const topics = Array.from(
  screen.window.document.querySelectorAll(".math-topic-links a"),
  (a) => a.getAttribute("href"),
);
assert.equal(topics.length, 6);
screen.close();

for (const topic of topics) {
  for (let i = 0; i < 4; i++) {
    screen = visit(topic);
    const answer = screen.window.eval(
      'mathTopics.find(t=>t.id===new URL(location.href).searchParams.get("topic")).make(' +
        i +
        ")[1]",
    );
    const submit = () =>
      screen
        .query("#math-form")
        .dispatchEvent(new screen.window.Event("submit", { cancelable: true }));
    screen.query("#math-answer").value = "-1000";
    submit();
    assert.match(screen.query("#math-feedback").textContent, /Попробуй/);
    screen.query("#math-answer").value = String(answer);
    submit();
    assert.equal(
      screen.query("#math-feedback").textContent.includes("+50 XP"),
      i === 2,
    );
    submit();
    assert.match(
      screen.query("#math-count").textContent,
      new RegExp("Решено по теме: " + (i + 1)),
    );
    screen.close();
  }
}
screen = visit("quests/");
screen.click('[data-claim="first-math"]');
screen.close();
screen = visit("quests/");
assert.equal(screen.query('[data-claim="first-math"]'), null);
screen.close();
console.log(
  "Проверены последовательность уроков, видео, продолжение курса, математические темы и однократное начисление наград.",
);

saved = null;
screen = visit("practice/math/");
function submitMath(value) {
  if (value !== undefined) screen.query("#math-answer").value = String(value);
  screen.query("#math-form").dispatchEvent(new screen.window.Event("submit", {cancelable:true}));
}
submitMath(18);
assert.match(screen.query("#math-feedback").textContent, /до умножения/);
const afterMistake = screen.window.eval("Learning.mathStats(mathTopics).arithmetic.p");
submitMath(10);
assert.equal(screen.window.eval("Learning.mathStats(mathTopics).arithmetic.p"), afterMistake);
for (let i=1; i<=2; i++) {
  submitMath();
  assert.match(screen.query("#math-count").textContent, /Закрепляем тему/);
  submitMath(screen.window.eval("mathTopics[0].make("+i+")[1]"));
}
submitMath();
assert.match(screen.query("#math-count").textContent, /Остаток от деления/);
assert.equal(screen.query(".tutor-discussion details summary").textContent, "Подсказка к задаче");
assert.equal(screen.query(".tutor-discussion .transcript").textContent, "");
screen.close();
