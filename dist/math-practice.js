const mathTopics = [
  {
    id: "arithmetic",
    title: "Порядок действий",
    make(n) {
      const a = 4 + (n % 19),
        b = 2 + (n % 7),
        c = 3 + (n % 5);
      return [
        a + " + " + b + " × " + c,
        a + b * c,
        "Сначала умножь " + b + " на " + c + ", затем прибавь " + a + ".",
        [(a+b)*c, "Возможно, ты сложил числа до умножения. Какое произведение нужно вычислить первым?"],
      ];
    },
  },
  {
    id: "remainder",
    title: "Остаток от деления",
    make(n) {
      const d = 3 + (n % 6),
        q = 3 + (n % 11),
        r = (n + 1) % d,
        a = d * q + r;
      return [
        "Какой остаток у " + a + " при делении на " + d + "?",
        r,
        "Вычти из " +
          a +
          " ближайшее снизу кратное " +
          d +
          ", то есть " +
          d * q +
          ".",
        [q, "Похоже, записано частное. Сколько единиц останется после выделения всех полных групп?"],
      ];
    },
  },
  {
    id: "comparison",
    title: "Сравнения",
    make(n) {
      const a = 2 + (n % 13),
        b = 3 + (n % 5),
        c = a * b + ((n % 5) - 2);
      return [
        "Найди большее значение: " +
          a +
          " × " +
          b +
          " или " +
          c +
          ". Если они равны, запиши общее значение.",
        Math.max(a * b, c),
        "Произведение равно " +
          a * b +
          ". Сравни его с " +
          c +
          " на числовой прямой.",
        [Math.min(a*b,c), "Похоже, выбрано меньшее число. Какое из значений правее на числовой прямой?"],
      ];
    },
  },
  {
    id: "fractions",
    title: "Дроби",
    make(n) {
      const d = 3 + (n % 6),
        k = 1 + (n % (d - 1)),
        unit = 4 + (n % 13);
      return [
        "Сколько составляют " + k + "/" + d + " от " + d * unit + "?",
        k * unit,
        "Раздели " +
          d * unit +
          " на " +
          d +
          ", чтобы получить одну долю. Возьми " +
          k +
          " таких долей.",
        [unit, "Похоже, найдена только одна доля. Сколько таких долей просит числитель?"],
      ];
    },
  },
  {
    id: "percentages",
    title: "Проценты",
    make(n) {
      const percent = [10, 25, 50, 15, 5, 75][n % 6],
        base = 20 * (3 + (n % 17));
      return [
        percent + "% от " + base,
        (base * percent) / 100,
        "Один процент равен " +
          base +
          " ÷ 100. Умножь эту долю на " +
          percent +
          ".",
        [base*percent, "Похоже, проценты приняты за целое число. На сколько нужно разделить произведение?"],
      ];
    },
  },
  {
    id: "equations",
    title: "Линейные уравнения",
    make(n) {
      const a = 2 + (n % 7),
        b = 2 + (n % 13),
        x = 3 + (n % 19),
        c = a * x + b;
      return [
        "Найди x: " + a + "x + " + b + " = " + c,
        x,
        "Вычти " +
          b +
          " из обеих частей уравнения и раздели результат на " +
          a +
          ".",
        [c-b, "Похоже, найдено значение произведения с x. На какое число нужно разделить обе части?"],
      ];
    },
  },
];
function mathTopicLinks() {
  return (
    '<div class="math-topic-links">' +
    mathTopics
      .map(
        (t) =>
          '<a href="' +
          pageHref("math") +
          "?topic=" +
          t.id +
          '">' +
          t.title +
          "</a>",
      )
      .join("") +
    "</div>"
  );
}
function renderMathPractice(content) {
  const stats=Learning.mathStats(mathTopics);
  const chosen = mathTopics.find(
      (t) => t.id === new URL(location.href).searchParams.get("topic"),
    );
  const topic=chosen || Learning.recommend(mathTopics,stats);
  const count = player.mathCounts?.[topic.id] || 0;
  const [question, answer, hint, misconception] = topic.make(count);
  content.innerHTML =
    '<section class="math-work"><label for="math-topic">Тема</label><select id="math-topic"><option value="auto">Автоподбор по ответам</option>' +
    mathTopics
      .map(
        (t) =>
          '<option value="' +
          t.id +
          '"' +
          (chosen === t ? " selected" : "") +
          ">" +
          t.title +
          "</option>",
      )
      .join("") +
    '</select><p class="topic-progress" id="math-count"></p><form id="math-form"><h2 class="math-expression">' +
    asText(question) +
    '</h2><label for="math-answer">Твой ответ</label><input id="math-answer" inputmode="decimal" autocomplete="off" required><div id="math-feedback" role="status"></div><div class="action-row"><button class="primary" type="submit">Проверить ответ</button></div></form></section>';
  const status = content.querySelector("#math-count");
  function updateCount(value) {
    status.textContent =
      "Решено по теме: " +
      value +
      (value < 3
        ? " · Реши три примера, чтобы получить 50 XP."
        : " · Награда за тему получена.");
  }
  function showEvidence() {
    const current=Learning.mathStats(mathTopics)[topic.id];
    const reason=chosen?"Тема выбрана вручную":current.remaining?"Закрепляем тему после ошибки":"Автоподбор";
    status.textContent+=" · "+reason+" · "+topic.title+(current.tried?" · Оценка освоения: "+Math.round(current.p*100)+"%":" · Первая попытка");
  }
  updateCount(count);showEvidence();
  mountTutor(content,"math",question,hint);
  content.querySelector("#math-topic").onchange = (e) => {
    const url = new URL(location.href);
    if(e.target.value==="auto")url.searchParams.delete("topic");
    else url.searchParams.set("topic", e.target.value);
    history.replaceState(history.state, "", url);
    renderMathPractice(content);
  };
  const form = content.querySelector("#math-form"),
    field = form.querySelector("input"),
    feedback = form.querySelector("#math-feedback");
  let solved = false;
  form.onsubmit = (e) => {
    e.preventDefault();
    if (solved) {
      renderMathPractice(content);
      content.querySelector("#math-answer").focus();
      return;
    }
    const value = field.value.trim().replace(",", ".");
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) {
      feedback.textContent = "Введи число.";
      return;
    }
    const good=Number(value)===answer;
    const specific=!good && Number(value)===misconception[0] ? misconception[1] : "";
    Learning.record("math", topic.id, question, good, 0.02, specific);
    if (!good) {
      updateCount(count);showEvidence();
      feedback.textContent = "Попробуй ещё раз. " + (specific || hint);
      field.select();
      return;
    }
    player = readPlayer(player);
    player.mathCounts ||= {};
    const completed = Math.max(count + 1, player.mathCounts[topic.id] || 0);
    player.mathCounts[topic.id] = completed;
    save();
    const reward = completed >= 3 && recordWin("math-" + topic.id, 50);
    solved = true;
    field.readOnly = true;
    updateCount(completed);showEvidence();
    feedback.textContent =
      "Верно! " + hint + (reward ? " +50 XP · +5 gems" : "");
    form.querySelector("button").textContent = "Следующий пример";
  };
}
