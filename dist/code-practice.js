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

function renderCodePractice(content) {
  const params = new URL(location.href).searchParams;
  const level =
    codeLevels.find((l) => l.id === params.get("level")) || codeLevels[0];
  const step = Math.min(3, Math.max(0, Math.trunc(Number(params.get("step"))) || 0));
  const pool = codeTasksFor(level.id, step);
  const key = level.id + "-" + step;
  const solvedIds = (player.codeSolved && player.codeSolved[key]) || [];
  const seen = player.codeSeen?.[key] || 0;
  const start = seen % Math.max(1, pool.length);
  const ordered = pool.slice(start).concat(pool.slice(0, start));
  const task = ordered.find(t => !solvedIds.includes(t.id)) || ordered[0];
  if (!task) {
    content.innerHTML = "<p>Банк задач не загрузился.</p>";
    return;
  }
  const { question, code } = splitTask(task.q);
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
  content.innerHTML =
    '<section class="math-work code-work"><div class="code-pickers"><div>' +
    select(
      "code-level",
      "Уровень",
      codeLevels.map((l) => [l.id, l.title]),
      level.id,
    ) +
    "</div><div>" +
    select(
      "code-step",
      "Ступень",
      codeSteps.map((s, i) => [i, s]),
      step,
    ) +
    '</div></div><p class="topic-progress" id="code-count"></p><p class="code-smart"><a href="tasks.html">Умный подбор: задачи сами меняют сложность под ученика →</a></p>' +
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

  mountTutor(content,"code",task.q,task.explain);
  const status = content.querySelector("#code-count");
  const updateCount = (n) => {
    status.textContent =
      level.title +
      " · " +
      codeSteps[step] +
      " · решено " +
      n +
      " из " +
      pool.length +
      (n < 3 ? " · Реши три задачи, чтобы получить 50 XP." : "");
  };
  updateCount(solvedIds.length);

  const reload = (name, value) => {
    const url = new URL(location.href);
    url.searchParams.set(name, value);
    history.replaceState(history.state, "", url);
    renderCodePractice(content);
  };
  content.querySelector("#code-level").onchange = (e) =>
    reload("level", e.target.value);
  content.querySelector("#code-step").onchange = (e) =>
    reload("step", e.target.value);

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
    let reward = false;
    if (good) {
      player = readPlayer(player);
      player.codeSolved ||= {};
      const list = player.codeSolved[key] || [];
      if (!list.includes(task.id)) list.push(task.id);
      player.codeSolved[key] = list;
      save();
      updateCount(list.length);
      reward = list.length >= 3 && recordWin("code-" + key, 50);
    }
    const why = good ? null : task.misconceptions[pick];
    Learning.record("code",task.skill,task.id,good,1/task.options.length,why?.code||"");
    const p = document.createElement("p");
    p.className = "note";
    const b = document.createElement("strong");
    b.textContent = good
      ? "Верно!"
      : "Неверно. " + (why ? "Похоже, причина: " + why.title + "." : "");
    p.append(b, " " + (why ? why.hint + " " : "") + task.explain + (reward ? " +50 XP · +5 gems" : ""));
    if (!good) {
      const right = document.createElement("span");
      right.textContent = " Ответ: " + task.answer + ".";
      p.append(right);
    }
    feedback.replaceChildren(p);
    check.textContent = "Следующая задача";
  };
}
