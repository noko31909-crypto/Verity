const codeLevels = [
  { id: "easy", title: "Лёгкие" },
  { id: "medium", title: "Средние" },
  { id: "hard", title: "Трудные" },
];
const codeSteps = ["Ступень 1", "Ступень 2", "Ступень 3", "Ступень 4"];

function codeTasksFor(level, step) {
  return (typeof taskBank === "undefined" ? [] : taskBank).filter(
    (t) => t.level === level && t.step === step,
  );
}

function splitTask(q) {
  const cut = q.indexOf("\n\n");
  return cut < 0
    ? { question: q, code: "" }
    : { question: q.slice(0, cut), code: q.slice(cut + 2) };
}

// История ответов общая со страницей «Задачи» (tasks.html): одна модель ученика на оба экрана.
// Уровень по умолчанию ставит мини-тест (js/onboarding.js).
function smartAnswers() {
  const empty = { level: "easy", answers: { easy: [], medium: [], hard: [] } };
  try {
    const s = JSON.parse(localStorage.getItem(NoxelStorage.key("algoquest-tasks")));
    if (s && codeLevels.some((l) => l.id === s.level) && codeLevels.every((l) => Array.isArray(s.answers[l.id]))) return s;
  } catch {}
  return empty;
}

function renderCodePractice(content) {
  const params = new URL(location.href).searchParams;
  // Умный подбор — режим по умолчанию: следующую задачу выбирает Bank.next по ошибкам и слабой теме.
  const smart = typeof Bank !== "undefined" && typeof taskBank !== "undefined" && (params.get("step") === null || params.get("step") === "auto");
  const history = smart ? smartAnswers() : null;
  const level =
    codeLevels.find((l) => l.id === params.get("level")) || (smart && codeLevels.find((l) => l.id === history.level)) || codeLevels[0];
  // Старт модели — мини-тест и пройденные уроки курса: практика продолжает ту же оценку, а не начинает с нуля.
  const prior = smart ? Bank.learnerPrior() : null;
  const choice = smart ? Bank.next(taskBank, level.id, history.answers[level.id], prior) : null;
  const step = smart ? (choice.task ? choice.task.step : choice.step) : Math.min(3, Math.max(0, Math.trunc(Number(params.get("step"))) || 0));
  const pool = codeTasksFor(level.id, step);
  const key = level.id + "-" + step;
  const solvedIds = (player.codeSolved && player.codeSolved[key]) || [];
  const seen = player.codeSeen?.[key] || 0;
  const start = seen % Math.max(1, pool.length);
  const ordered = pool.slice(start).concat(pool.slice(0, start));
  const task = smart ? choice.task : ordered.find(t => !solvedIds.includes(t.id)) || ordered[0];
  if (!task && !smart) {
    content.innerHTML = "<p>Банк задач не загрузился.</p>";
    return;
  }
  const { question, code } = splitTask(task ? task.q : "");
  const select = (id, label, items, current) =>
    '<label for="' +
    id +
    '">' +
    label +
    '</label><select id="' +
    id +
    '">' +
    items
      .map(
        ([value, text]) =>
          '<option value="' +
          value +
          '"' +
          (String(value) === String(current) ? " selected" : "") +
          ">" +
          text +
          "</option>",
      )
      .join("") +
    "</select>";
  const pickers =
    '<div class="code-pickers"><div>' +
    select(
      "code-level",
      "Уровень",
      codeLevels.map((l) => [l.id, l.title]),
      level.id,
    ) +
    "</div><div>" +
    select(
      "code-step",
      "Подбор задач",
      [["auto", "Умный подбор"]].concat(codeSteps.map((s, i) => [i, s])),
      smart ? "auto" : step,
    ) +
    "</div></div>";
  const reload = (name, value) => {
    const url = new URL(location.href);
    url.searchParams.set(name, value);
    window.history.replaceState(window.history.state, "", url);
    renderCodePractice(content);
  };
  const bindPickers = () => {
    content.querySelector("#code-level").onchange = (e) =>
      reload("level", e.target.value);
    content.querySelector("#code-step").onchange = (e) =>
      reload("step", e.target.value);
  };
  if (!task) {
    content.innerHTML =
      '<section class="math-work code-work">' + pickers +
      "<h2>Все задачи уровня решены верно</h2><p class=\"topic-progress\"></p></section>";
    content.querySelector(".topic-progress").textContent = "решено " + choice.solved + " из " + choice.total;
    bindPickers();
    return;
  }
  content.innerHTML =
    '<section class="math-work code-work">' + pickers + '<p class="topic-progress" id="code-count"></p><p class="code-smart" id="code-why"></p><p class="code-smart" id="code-model"></p>' +
    (code ? '<pre class="lesson-code">' + asText(code) + "</pre>" : "") +
    "<h2>" +
    asText(question) +
    '</h2><div class="stack" id="code-answers">' +
    task.options
      .map(
        (a, i) =>
          '<button class="option" aria-pressed="false" data-option="' +
          i +
          '">' +
          asText(a) +
          "</button>",
      )
      .join("") +
    '</div><div id="code-feedback" aria-live="polite"></div><div class="action-row"><button class="primary" id="code-check" disabled>Проверить ответ</button></div></section>';

  // Нокс получает модель ученика и не раскрывает ответ, пока ученик не ответил сам.
  let outcome = "Ученик ещё не ответил на эту задачу: не называй ответ и верный вариант, веди подсказками.";
  const skillNow = smart && choice.knowledge.find((k) => k.skill === task.skill);
  const tutor = mountTutor(content,"code",task.q,task.explain, () =>
    "Модель ученика (оценка, не факт): " +
    (skillNow ? "тема «" + skillNow.name + "» — оценка " + skillNow.percent + "%, состояние: " + skillNow.label + ". " : "") +
    (smart && choice.reason ? "Почему выбрана эта задача: " + choice.reason + ". " : "") + outcome);
  const why = content.querySelector("#code-why");
  if (smart) {
    const b = document.createElement("b");
    b.textContent = "Нокс подобрал:";
    const reason = document.createElement("span");
    reason.textContent = choice.reason;
    why.append(b, " ", reason);
  } else {
    const on = document.createElement("button");
    on.className = "soft";
    on.textContent = "Включить умный подбор";
    on.onclick = () => reload("step", "auto");
    why.append(on);
  }
  // Оценка темы — вероятность из модели BKT, а не измеренное знание; после ответа показываем, как она сдвинулась.
  const model = content.querySelector("#code-model");
  const showModel = (k, before) => {
    if (!k) return;
    const b = document.createElement("b");
    b.textContent = "Оценка модели:";
    const text = document.createElement("span");
    text.textContent = "тема «" + k.name + "» — " + (before === undefined || before === k.percent ? "" : before + "% → ") + k.percent + "% · " + k.label;
    model.replaceChildren(b, " ", text);
  };
  showModel(skillNow);
  const status = content.querySelector("#code-count");
  const updateCount = (n) => {
    status.textContent = smart
      ? level.title + " · " + (choice.retry ? "повтор ошибок" : "умный подбор") + " · решено " + n + " из " + choice.total
      : level.title +
        " · " +
        codeSteps[step] +
        " · решено " +
        n +
        " из " +
        pool.length +
        (n < 3 ? " · Реши три задачи, чтобы получить 50 XP." : "");
  };
  updateCount(smart ? choice.solved : solvedIds.length);
  bindPickers();

  const buttons = Array.from(content.querySelectorAll("[data-option]"));
  const check = content.querySelector("#code-check");
  const feedback = content.querySelector("#code-feedback");
  let selected = -1,
    checked = false;
  buttons.forEach((b, i) => {
    b.onclick = () => {
      if (checked) return;
      selected = i;
      buttons.forEach((x, k) => {
        x.classList.toggle("active", k === i);
        x.setAttribute("aria-pressed", k === i);
      });
      check.disabled = false;
    };
  });
  check.onclick = () => {
    if (checked && smart) {
      renderCodePractice(content);
      return;
    }
    if (checked) {
      player = readPlayer(player);
      player.codeSeen ||= {};
      player.codeSeen[key] = (pool.indexOf(task) + 1) % pool.length;
      save();
      renderCodePractice(content);
      return;
    }
    checked = true;
    buttons.forEach((b) => (b.disabled = true));
    const pick = task.options[selected];
    const good = pick === task.answer;
    // Ответ после разговора с Ноксом — не самостоятельный: в модели он весит меньше, XP за него нет.
    const assisted = Boolean(tutor && tutor.used());
    outcome = "Ученик уже ответил: выбрал «" + pick + "», это " + (good ? "верно" : "неверно") + ". Теперь можно объяснять решение полностью.";
    if (smart) {
      const s = smartAnswers();
      s.level = level.id;
      s.answers[level.id].push(assisted ? { id: task.id, selected: pick, assisted: true } : { id: task.id, selected: pick });
      try { localStorage.setItem(NoxelStorage.key("algoquest-tasks"), JSON.stringify(s)); } catch {}
      showModel(Bank.next(taskBank, level.id, s.answers[level.id], prior).knowledge.find((k) => k.skill === task.skill), skillNow && skillNow.percent);
    }
    let reward = false;
    if (good && assisted) {
      updateCount(smart ? choice.solved + (history.answers[level.id].some((a) => a.id === task.id && a.selected === task.answer) ? 0 : 1) : solvedIds.length);
    } else if (good) {
      player = readPlayer(player);
      player.codeSolved ||= {};
      const list = player.codeSolved[key] || [];
      if (!list.includes(task.id)) list.push(task.id);
      player.codeSolved[key] = list;
      save();
      updateCount(smart ? choice.solved + (history.answers[level.id].some((a) => a.id === task.id && a.selected === task.answer) ? 0 : 1) : list.length);
      reward = list.length >= 3 && recordWin("code-" + key, 50);
    }
    const why = good ? null : task.misconceptions[pick];
    Learning.record("code",task.skill,task.id,good,1/task.options.length,why?.code||"");
    const p = document.createElement("p");
    p.className = "note";
    const b = document.createElement("strong");
    b.textContent = good
      ? assisted ? "Верно, с подсказкой Нокса." : "Верно!"
      : "Неверно. " + (why ? "Похоже, причина: " + why.title + "." : "");
    p.append(b, " " + (why ? why.hint + " " : "") + task.explain + (reward ? " +50 XP · +5 gems" : ""));
    if (good && assisted) {
      const note = document.createElement("span");
      note.textContent = " Такой ответ засчитан с меньшим весом: следующую задачу реши без подсказки.";
      p.append(note);
    }
    if (!good) {
      const right = document.createElement("span");
      right.textContent = " Ответ: " + task.answer + ".";
      p.append(right);
    }
    feedback.replaceChildren(p);
    check.textContent = "Следующая задача";
  };
}
