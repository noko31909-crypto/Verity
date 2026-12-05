const dayKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const currentPage = document.body.dataset.page;
const defaultPlayer = {
  name: "Noxel",
  baseDate: dayKey(),
  streak: 0,
  progressVersion: 2,
  lastDay: "",
  date: dayKey(),
  daily: 0,
  wins: {},
  claimed: [],
  read: false,
};
function readPlayer(previous = defaultPlayer) {
  try {
    const old = JSON.parse(localStorage.getItem(NoxelStorage.key("algoquest-player-v1")) || "{}");
    const state = { ...defaultPlayer, ...old };
    if (old.progressVersion !== 2) {
      const dates = [
        ...new Set(
          Object.values(state.wins)
            .map((w) => w.date)
            .filter(Boolean),
        ),
      ]
        .sort()
        .reverse();
      state.lastDay = dates[0] || "";
      state.streak = dates.length ? 1 : 0;
      for (
        let i = 1;
        i < dates.length && dayDiff(dates[i - 1], dates[i]) === 1;
        i++
      )
        state.streak++;
      state.date = dayKey();
      state.daily = courseLessons.filter(
        (l) => state.wins[l.id]?.date === state.date,
      ).length;
      state.progressVersion = 2;
    }
    return state;
  } catch {
    return previous;
  }
}
const avatars = {
  happy: "Радость", thinking: "Раздумье", excited: "Восторг",
  playful: "Игра", celebrating: "Победа", confused: "Удивление"
};
const avatarOf = value => Object.hasOwn(avatars, value) ? value : "happy";
const avatarPath = value => "assets/nox-" + avatarOf(value) + ".webp";
let player = readPlayer();
function save() {
  try {
    localStorage.setItem(NoxelStorage.key("algoquest-player-v1"), JSON.stringify(player));
  } catch {}
}
function dayDiff(a, b) {
  return Math.round(
    (Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 86400000,
  );
}
function refreshDay() {
  const today = dayKey();
  if (player.date !== today) {
    player.date = today;
    player.daily = 0;
  }
  if (dayDiff(today, player.lastDay) > 1) player.streak = 0;
}
const $ = (s) => document.querySelector(s),
  panel = $("#panel"),
  modalContent = $("#panel-content"),
  pageContent = $("#page-content");
const asText = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const challenges = [
  {
    id: "sorting",
    title: "Sorting",
    concept:
      "Selection sort finds the smallest remaining value and puts it at the front of the unsorted part.",
    code: "stones = [8, 3, 5, 1]",
    q: "Which stone moves to index 0 on the first pass?",
    answers: ["8", "3", "1"],
    right: 2,
    why: "The smallest value is 1, so it swaps with 8 at the first position.",
  },
  {
    id: "code",
    title: "Code Practice",
    concept:
      "An assignment uses the current value on its right-hand side before storing the new value.",
    code: "energy = 4\nenergy = energy * 2 + 1",
    q: "How much energy does Nox have?",
    answers: ["9", "10", "12"],
    right: 0,
    why: "Multiply first: 4 × 2 = 8. Adding 1 gives 9.",
  },
  {
    id: "logic",
    title: "Logic Practice",
    concept:
      "Both sides of an AND condition must be true for the whole condition to be true.",
    code: "has_key = true\ngems = 2\nopen_gate = has_key AND gems >= 3",
    q: "Will the gate open?",
    answers: ["Yes", "No"],
    right: 1,
    why: "Nox has a key, but 2 is below the required 3 gems. The second condition is false.",
  },
];
const lessons = [...courseLessons, ...challenges];
const totalLessons = () => courseLessons.filter((l) => hasWin(l.id)).length;
const courseComplete = () => totalLessons() === courseLessons.length;
// Мини-тест уровня (js/onboarding.js) открывает курс до рекомендованного урока включительно.
function placementStart() {
  try {
    const key = window.NoxelStorage ? NoxelStorage.key("noxel-placement") : "noxel-placement";
    const p = JSON.parse(localStorage.getItem(key) || "null");
    return Math.max(1, Math.min(courseLessons.length, Number(p && p.start) || 1));
  } catch {
    return 1;
  }
}
// Математика и программирование — две отдельные линии курса: урок открывается после предыдущего урока своей линии.
const sameTrack = (a, b) => Boolean(a.math) === Boolean(b.math);
// Уроки до рекомендованного мини-тестом засчитаны как пройденные предпосылки:
// следующий урок открывается, когда пройдены все уроки его линии начиная с рекомендованного.
function isUnlocked(l) {
  const start = placementStart();
  return (
    hasWin(l.id) ||
    l.number <= start ||
    courseLessons.slice(start - 1, l.number - 1).every((x) => !sameTrack(x, l) || hasWin(x.id))
  );
}
function hasWin(id) {
  return Object.hasOwn(player.wins, id);
}
const nextLesson = () =>
  courseLessons.find((x) => !hasWin(x.id) && x.number >= placementStart()) ||
  courseLessons.find((x) => !hasWin(x.id)) ||
  courseLessons[0];
function totalXp() {
  return Object.values(player.wins).reduce((sum, x) => sum + x.xp, 0);
}
function gemBalance() {
  return Object.keys(player.wins).length * 5 + player.claimed.length * 15;
}
function recordWin(id, xp) {
  player = readPlayer(player);
  refreshDay();
  const first = !hasWin(id),
    isLesson = courseLessons.some((l) => l.id === id);
  const lastPractice = player.wins[id]?.practised || player.wins[id]?.date;
  if (!first && (!isLesson || lastPractice === dayKey())) return false;
  if (first) player.wins[id] = { xp, date: dayKey() };
  if (isLesson) {
    player.daily++;
    player.wins[id].practised = dayKey();
  }
  if (player.lastDay !== dayKey()) {
    player.streak =
      dayDiff(dayKey(), player.lastDay) === 1 ? player.streak + 1 : 1;
    player.lastDay = dayKey();
  }
  save();
  updateHome();
  return first;
}
function updateHome() {
  refreshDay();
  document
    .querySelectorAll("[data-name]")
    .forEach((el) => (el.textContent = player.name));
  const portrait = document.querySelector(".player .avatar img");
  if (portrait) portrait.setAttribute("src", avatarPath(player.avatar));
  const xp = totalXp();
  $("#level").textContent = "Level " + (1 + Math.floor(xp / 5000));
  $("#xp").textContent = (xp % 5000).toLocaleString("en-US") + " / 5,000 XP";
  $("#xp-bar").style.width = (xp % 5000) / 50 + "%";
  $("#gem-top").textContent = gemBalance();
  $("#streak-top").textContent = player.streak;
  $("#unread").hidden = player.read;
  if (currentPage) {
    updatePageProgress();
    return;
  }
  $("#streak-big").textContent = player.streak;
  $("#daily-count").textContent = Math.min(3, player.daily) + " / 3";
  $("#daily-fill").style.width = (Math.min(3, player.daily) / 3) * 100 + "%";
  const n = totalLessons(),
    pct = Math.round((n / courseLessons.length) * 100);
  $("#completed").textContent = n + " / 18 lessons";
  $("#pct").textContent = pct + "%";
  $(".ring").style.setProperty("--percent", pct + "%");
  const day = (new Date().getDay() + 6) % 7;
  $("#week").innerHTML = ((window.NoxelI18n && { ru: ["П", "В", "С", "Ч", "П", "С", "В"], kk: ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"] }[NoxelI18n.lang]) || ["M", "T", "W", "T", "F", "S", "S"])
    .map((x, i) => {
      const active =
        player.streak > 0 &&
        (i < day || (i === day && player.lastDay === dayKey())) &&
        i >= day - player.streak + (player.lastDay === dayKey() ? 1 : 0);
      return (
        '<div class="day ' +
        (!active ? "off " : "") +
        (i === day ? "today" : "") +
        '"><span>' +
        (active ? icon("check") : "") +
        "</span><small>" +
        x +
        "</small></div>"
      );
    })
    .join("");
  $("#unread").hidden = player.read;
}
function pageHref(key) {
  return pageRoutes[
    key === "lesson" ? (courseComplete() ? "learn" : nextLesson().id) : key
  ];
}
function updatePageProgress() {
  const host = $("#hero-progress");
  if (currentPage === "learn") {
    host.innerHTML =
      '<a class="primary" href="' +
      pageHref(courseComplete() ? courseLessons[0].id : "lesson") +
      '">' +
      icon("play") +
      (courseComplete() ? " Повторить курс" : " Продолжить") +
      '</a><span class="hero-count">' +
      totalLessons() +
      " / 18 lessons</span>";
  } else if (currentPage === "quests") {
    host.innerHTML =
      '<span class="hero-count">' +
      art.gem +
      " " +
      gemBalance() +
      " gems</span>";
  } else if (currentPage === "profile") {
    $(".section-hero h1").setAttribute("translate","no");
    host.setAttribute("translate","no");
    $(".section-hero h1").textContent = player.name;
    host.textContent = player.bio || "";
  }
}
const modalHeading = (cap, title, intro = "") =>
  '<div class="smallcap">' +
  cap +
  '</div><h2 id="dialog-title">' +
  title +
  "</h2>" +
  (intro ? '<p class="intro">' + intro + "</p>" : "");
const row = (dest, ic, title, sub, tail = "") =>
  '<a class="row" href="' +
  pageHref(dest) +
  '">' +
  iconWrap(ic) +
  "<span><strong>" +
  title +
  "</strong><small>" +
  sub +
  "</small></span><b>" +
  tail +
  "</b></a>";
const iconWrap = (key) => '<i data-icon="' + key + '">' + icon(key) + "</i>";
const btn = (dest, label) =>
  '<a class="primary" href="' + pageHref(dest) + '">' + label + "</a>";
function setExpanded(button, expanded, target) {
  const label = (expanded ? "Collapse " : "Expand ") + target;
  button.setAttribute("aria-expanded", String(expanded));
  button.setAttribute("aria-label", label);
  button.title = label;
}
$(".nav-edge").addEventListener("click", (event) => {
  const folded = $("#world").classList.toggle("nav-folded");
  setExpanded(event.currentTarget, !folded, "navigation");
});
$(".stats-edge")?.addEventListener("click", (event) => {
  const stats = $("#adventure-stats");
  stats.hidden = !stats.hidden;
  setExpanded(event.currentTarget, !stats.hidden, "adventure stats");
});
function closeMenu() {
  $(".sidebar").classList.remove("open");
  setExpanded($("[data-menu]"), false, "navigation");
}
const themes = {
  learn: "book",
  practice: "compass",
  quests: "chest",
  leaderboard: "trophy",
  profile: "nox",
  voice: "mic",
  streak: "trophy",
  gems: "chest",
  notifications: "book",
  nox: "nox",
  code: "compass",
  logic: "compass",
  math: "compass",
};
function dressStation(key) {
  const kind = themes[key] || "book";
  panel.dataset.view = key;
  panel.dataset.theme = kind;
  const figure = panel.querySelector(".station-figure");
  const mood = $("#world").dataset.mood || "joy";
  figure.dataset.relic = kind;
  figure.dataset.mood = mood;
  const region = $("#world").dataset.biome;
  figure.querySelector(".relic-poster").src =
    kind === "nox" && (region === "night" || region === "ice")
      ? "assets/map-pieces/familiar-" + region + ".webp"
      : "assets/relics/" + kind + ".webp";
}
function openPage(key) {
  closeMenu();
  stopVoice();
  if (key === "home") {
    if (currentPage)
      location.assign(new URL("map.html", document.baseURI).href);
    else if (panel.open) panel.close();
    return;
  }
  const href = pageHref(key);
  if (href) {
    location.assign(new URL(href, document.baseURI).href);
    return;
  }
  dressStation(key);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel.setAttribute(
    "aria-label",
    key === "voice" ? "Codeforces Voice Arena" : "Noxel " + key,
  );
  renderView(key, modalContent);
}
function renderView(key, content) {
  const h = modalHeading;
  if (key === "voice") {
    runVoice();
    return;
  }
  if (key === "code" && typeof renderCodePractice === "function") {
    renderCodePractice(content);
    return;
  }
  const specific = lessons.find((x) => x.id === key);
  if (key === "lesson" || specific) {
    showLesson(specific || nextLesson(), content);
    return;
  }
  const xp = totalXp();
  let view = "";
  if (key === "math") {
    renderMathPractice(content);
    return;
  }
  if (key === "learn" || key === "mathematics") {
    const catalog =
      courseLessons.filter((l) => Boolean(l.math) === (key === "mathematics"));
    view =
      '<section class="lesson-path"><h2>' +
      (key === "mathematics" ? "Математика для алгоритмов" : "Программирование на Python") +
      '</h2><p class="path-note">' +
      (key === "mathematics"
        ? "Здесь только математика. Уроки по коду — в разделе «Учёба»."
        : "Здесь только код на Python. Уроки по математике — в разделе «Математика».") +
      "</p><ol>" +
      catalog
        .map((l) => {
          const done = hasWin(l.id),
            available = isUnlocked(l);
          return (
            '<li><a href="' +
            pageHref(l.id) +
            '" class="path-stop ' +
            (done ? "done" : available ? "current" : "locked") +
            '"><span class="path-medal">' +
            icon(done ? "check" : available ? "book" : "lock") +
            '</span><span class="stop-title"><small>УРОК ' +
            l.number +
            " · " +
            l.section +
            "</small><strong>" +
            l.title +
            '</strong></span><span class="stop-status">' +
            (done ? "Повторить" : available ? "Начать" : "Закрыт") +
            "</span></a></li>"
          );
        })
        .join("") +
      "</ol></section>";
    if (key === "learn")
      view += '<div class="action-row"><a class="primary" href="lessons.html">Видеотека уроков</a></div>';
    if (key === "mathematics")
      view = btn("math","Подобрать математическую задачу") + view +
        '<section class="math-topics"><h2>Практика по темам</h2>' +
        mathTopicLinks() +
        "</section>";
  } else if (key === "practice") {
    view =
      '<h2>Choose a challenge</h2><div class="stack practice-grid">' +
      row(
        "math",
        "sigma",
        "Математика",
        "Автоподбор и разбор ошибок: от порядка действий до уравнений",
      ) +
      row("code", "code", "Код на Python", "225 задач: три уровня, по четыре ступени") +
      row("logic", "logic", "Логика", "Проверь условие") +
      row(
        "voice",
        "mic",
        "Codeforces Voice Arena",
        "Discuss your solution aloud",
      ) +
      '<a class="row trainer-link" href="trainer/index.html">' +
      iconWrap("book") +
      "<span><strong>Тренажёр с Ноксом</strong><small>3 карточки · диагностика и повтор ошибок</small></span></a></div>";
  } else if (key === "quests") {
    const quests = [
      {
        id: "daily-" + dayKey(),
        title: "Daily explorer",
        desc: "Complete three lessons today.",
        count: Math.min(player.daily, 3),
        goal: 3,
        icon: "book",
        page: "lesson",
        action: "Open lesson",
      },
      {
        id: "first-math",
        title: "Математик",
        desc: "Реши три примера по одной математической теме.",
        count: Object.keys(player.wins).some((id) => id.startsWith("math-"))
          ? 1
          : 0,
        goal: 1,
        icon: "sigma",
        page: "math",
        action: "Открыть тренажёр",
      },
      {
        id: "first-voice",
        title: "Voice challenger",
        desc: "Finish all three test cases for one Codeforces problem.",
        count: Object.keys(player.wins).some((id) => id.startsWith("cf-"))
          ? 1
          : 0,
        goal: 1,
        icon: "mic",
        page: "voice",
        action: "Enter Voice Arena",
      },
    ];
    view =
      '<h2>Quest log</h2><div class="quest-grid">' +
      quests
        .map((q) => {
          const claimed = player.claimed.includes(q.id);
          const action = claimed
            ? '<span class="claimed">' + icon("check") + " Claimed</span>"
            : q.count === q.goal
              ? '<button class="primary" data-claim="' +
                q.id +
                '">Claim reward</button>'
              : btn(q.page, q.action);
          return (
            '<article class="quest-card"><div class="quest-top">' +
            iconWrap(q.icon) +
            '<span class="reward">' +
            art.gem +
            " 15 gems</span></div><h3>" +
            q.title +
            "</h3><p>" +
            q.desc +
            '</p><div class="quest-meter"><progress aria-label="' +
            q.title +
            '" value="' +
            q.count +
            '" max="' +
            q.goal +
            '"></progress><b>' +
            q.count +
            " / " +
            q.goal +
            "</b></div>" +
            action +
            "</article>"
          );
        })
        .join("") +
      "</div>";
  } else if (key === "leaderboard") {
    const entries = Object.entries(player.wins).sort(
      (a, b) => b[1].xp - a[1].xp,
    );
    view =
      "<h2>Personal records</h2>" +
      (entries.length
        ? '<div class="stack">' +
          entries
            .map(
              ([id, w], i) =>
                '<div class="row"><span>#' +
                (i + 1) +
                "</span><strong>" +
                asText(
                  lessons.find((x) => x.id === id)?.title ||
                    mathTopics.find((x) => "math-" + x.id === id)?.title ||
                    cfProblems.find((x) => "cf-" + x.id === id)?.title ||
                    "Nox challenge",
                ) +
                "</strong><b>" +
                w.xp +
                " XP</b></div>",
            )
            .join("") +
          "</div>"
        : '<p class="note">Complete your first challenge to add a score.</p>' +
          btn("lesson", "Start a lesson"));
  } else if (key === "profile") {
    view =
      '<h2>Adventurer stats</h2><div class="profile-stats"><div><b>' +
      xp.toLocaleString("en-US") +
      "</b><small>Experience</small></div><div><b>" +
      gemBalance() +
      "</b><small>Gems</small></div><div><b>" +
      totalLessons() +
      ' / 18</b><small>Lessons</small></div></div><div data-onboarding-card></div>' +
      '<form id="profile-form"><h2>Мой профиль</h2><label for="profile-name">Имя в игре</label>' +
      '<input id="profile-name" autocomplete="nickname" required maxlength="26"><fieldset class="avatar-picker"><legend>Аватар Нокса</legend><div>' +
      Object.entries(avatars).map(([id,label]) => '<label><input type="radio" name="avatar" value="' + id + '"' +
        (id === avatarOf(player.avatar) ? ' checked' : '') + '><span><img src="' + avatarPath(id) + '" alt=""><small>' + label + '</small></span></label>').join("") +
      '</div></fieldset><label for="profile-bio">О себе</label><textarea id="profile-bio" rows="2" maxlength="140"></textarea>' +
      '<div class="action-row"><button class="primary">Сохранить профиль</button><span id="profile-save-status" role="status"></span></div></form>' +
      '<p id="cloud-status" role="status"></p><div class="action-row"><a class="primary" href="report.html">Отчёт для учителя</a></div>';
  } else if (key === "streak") {
    view =
      h("ADVENTURE ACTIVITY", "Daily Streak") +
      '<p class="note">Your current streak is <strong>' +
      player.streak +
      " days</strong>. Finish a new lesson or a Voice Arena challenge each day to keep it going.</p>" +
      btn("lesson", "Continue Learning");
  } else if (key === "gems") {
    view =
      h("INVENTORY", "Your Gems") +
      "<p>You have <strong>" +
      gemBalance() +
      " gems</strong>. Earn 5 gems for a new challenge and collect 15 more for completing a quest.</p>" +
      btn("quests", "View quests");
  } else if (key === "notifications") {
    player.read = true;
    save();
    updateHome();
    view =
      h("ADVENTURE LOG", "Notifications") +
      '<div class="stack">' +
      row(
        "voice",
        "mic",
        "Voice Arena is open",
        "Explore Codeforces problems with Nox.",
      ) +
      row(
        "lesson",
        "book",
        courseComplete() ? "Курс пройден" : "Твой следующий урок",
        courseComplete()
          ? "Все 18 уроков пройдены"
          : "Урок " + nextLesson().number + " · " + nextLesson().title,
      ) +
      "</div>";
  } else if (key === "nox") {
    const mood = $("#world").dataset.mood;
    const greetings = {
      joy: [
        "«Я Нокс. Начнём с порядка действий или попробуем примеры на дроби?»",
        "mathematics",
        "К математике",
      ],
      thoughtful: [
        "“I’m counting the stars again. A loop would make the job easier! Want to trace one with me?”",
        "past-2",
        "Trace a loop",
      ],
      excited: [
        "“Hear that echo? Tell me how you’d solve a problem. I’m ready to listen!”",
        "voice",
        "Enter Voice Arena",
      ],
    };
    const [greeting, page, action] = greetings[mood] || greetings.joy;
    view = h("YOUR FAMILIAR", "Meet Nox", greeting) + btn(page, action);
  }
  content.innerHTML = view;
  if (key === "profile") {
    const card = content.querySelector("[data-onboarding-card]");
    window.NoxelOnboarding?.card(card);
    content.querySelector("#cloud-status").textContent = window.NoxelCloud?.status || "";
  }
  if (!view) {
    panel.close();
    return;
  }
  const form = $("#profile-form");
  if (form) {
    form.elements["profile-name"].value = player.name;
    form.elements["profile-bio"].value = player.bio || "";
    form.onsubmit = async e => {
      e.preventDefault();
      const nameField = form.elements["profile-name"];
      const name = nameField.value.trim();
      if (!name) {
        nameField.setCustomValidity("Введи имя");
        nameField.reportValidity();
        nameField.oninput = () => nameField.setCustomValidity("");
        return;
      }
      const avatar = avatarOf(form.elements.avatar.value);
      const bio = form.elements["profile-bio"].value.trim();
      const status = form.querySelector("#profile-save-status");
      const submit = form.querySelector("button");
      if (submit.disabled) return;
      const owner = NoxelStorage.owner();
      const account = window.NoxelOnboarding?.account();
      submit.disabled = true;
      try {
        if (account?.id) {
          const {error} = await NoxelAuth.updateUser({data:{name,noxel_avatar:avatar,noxel_bio:bio}});
          if (error) throw error;
        }
        if (owner !== NoxelStorage.owner()) return;
        player = {...readPlayer(), name, avatar, bio};
        save();
        updateHome();
        window.NoxelOnboarding?.changed();
        status.textContent = account?.id ? "Профиль сохранён в аккаунте." : "Профиль сохранён на устройстве.";
      } catch {
        status.textContent = "Не удалось сохранить профиль. Попробуй ещё раз.";
      } finally { submit.disabled = false; }
    };
  }
}
function showLesson(l, content) {
  let selected = -1,
    checked = false;
  const course = Boolean(l.number);
  if (course && !isUnlocked(l)) {
    const next = courseLessons.find((x) => sameTrack(x, l) && !hasWin(x.id) && isUnlocked(x)) || nextLesson();
    content.innerHTML =
      '<div class="course-gate">' +
      iconWrap("lock") +
      "<h2>Этот остров ещё закрыт</h2><p>Пройди предыдущие уроки по порядку. Сейчас доступен урок " +
      next.number +
      " — «" +
      next.title +
      "».</p>" +
      btn(next.id, "Перейти к уроку " + next.number) +
      "</div>";
    return;
  }
  content.innerHTML =
    (course
      ? l.code
        ? '<pre class="lesson-code">' + asText(l.code) + "</pre>"
        : ""
      : '<p class="lesson-intro">' +
        l.concept +
        '</p><pre class="lesson-code">' +
        asText(l.code) +
        "</pre>") +
    "<h2>" +
    asText(l.q) +
    '</h2><div class="stack" id="answers">' +
    l.answers
      .map(
        (a, i) =>
          '<button class="option" aria-pressed="false" data-answer="' +
          i +
          '">' +
          asText(a) +
          "</button>",
      )
      .join("") +
    '</div><div id="feedback" aria-live="polite"></div><div class="action-row"><button class="primary" id="check-answer" disabled>Проверить ответ</button></div>' +
    (course && window.Capacitor?.isNativePlatform?.()
      ? '<p><a href="lessons.html?lesson='+l.number+'">Посмотреть разбор · 30 секунд</a></p>'
      : course
      ? '<section class="lesson-video lesson-video-open"><h3>Видеоразбор · 30 секунд</h3><video controls playsinline preload="none" poster="videos/lesson-' +
        String(l.number).padStart(2, "0") +
        '.jpg" aria-label="Видеоразбор урока ' +
        l.number +
        '" src="videos/lesson-' +
        String(l.number).padStart(2, "0") +
        '.mp4"></video></section>'
      : "");
  mountTutor(content,course?"course":"code",[l.title,l.code,l.q].filter(Boolean).join("\n"),l.why);
  const check = $("#check-answer"),
    answers = Array.from(content.querySelectorAll("[data-answer]"));
  answers.forEach(
    (el, i) =>
      (el.onclick = () => {
        if (checked) return;
        selected = i;
        answers.forEach((b, k) => {
          b.classList.toggle("active", k === i);
          b.setAttribute("aria-pressed", k === i);
        });
        check.disabled = false;
      }),
  );
  check.onclick = () => {
    if (checked) {
      if (selected === l.right) {
        openPage(course ? courseLessons[l.number]?.id || "learn" : "practice");
      } else {
        showLesson(l, content);
      }
      return;
    }
    checked = true;
    const good = selected === l.right,
      won = good && recordWin(l.id, 50);
    const cause=!good && l.answers[selected]===l.commonWrong ? l.mistake : "";
    Learning.record(course?"course":"code",l.id,l.id,good,1/l.answers.length,cause);
    answers.forEach((b) => (b.disabled = true));
    $("#feedback").innerHTML =
      '<p class="note"><strong>' +
      (good ? "Верно!" : "Разберём решение.") +
      "</strong> " +
      (cause?asText("Возможная причина: "+cause)+". ":"")+asText(l.why) +
      (won ? " <b>+50 XP · +5 gems</b>" : "") +
      "</p>" +
      (l.steps
        ? '<ol class="worked-steps">' +
          l.steps.map((x) => "<li>" + asText(x) + "</li>").join("") +
          "</ol>"
        : "");
    check.textContent = good
      ? course
        ? l.number === courseLessons.length
          ? "К итогам курса"
          : "Дальше: " + courseLessons[l.number].title
        : "К практике"
      : "Попробовать ещё раз";
  };
}
document.addEventListener("click", (e) => {
  const dest = e.target.closest("[data-open]");
  if (dest) {
    openPage(dest.dataset.open);
    return;
  }
  const claim = e.target.closest("[data-claim]");
  if (claim) {
    player = readPlayer(player);
    if (!player.claimed.includes(claim.dataset.claim)) {
      player.claimed.push(claim.dataset.claim);
      save();
    }
    updateHome();
    renderView("quests", pageContent);
    return;
  }
  if (e.target.closest("[data-menu]")) {
    const opened = $(".sidebar").classList.toggle("open");
    setExpanded($("[data-menu]"), opened, "navigation");
  } else if (!e.target.closest(".sidebar")) closeMenu();
});
$("#close-panel").onclick = () => panel.close();
panel.addEventListener("click", (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      panel.close();
  }
});
panel.addEventListener("close", stopVoice);
window.addEventListener("pagehide", stopVoice);
window.addEventListener("pageshow", (event) => {
  player = readPlayer(player);
  try {
    if (localStorage.getItem(NoxelStorage.key("algoquest-trainer-cleared")) === "1")
      recordWin("trainer", 75);
  } catch {}
  updateHome();
  if (event.persisted && currentPage && currentPage !== "voice")
    renderView(currentPage, pageContent);
});
window.addEventListener("noxel-learner", () => {
  player = readPlayer();
  if (currentPage) renderView(currentPage, pageContent);
  updateHome();
});
window.addEventListener("noxel-auth-updated", () => {
  const account = window.NoxelOnboarding?.account();
  if (!account?.id || account.id !== NoxelStorage.owner()) return;
  const meta = account.meta;
  player = readPlayer();
  const name = typeof meta.name === "string" && meta.name.trim() ? meta.name.trim().slice(0,26) : player.name;
  const avatar = avatarOf(meta.noxel_avatar ?? player.avatar);
  const bio = typeof meta.noxel_bio === "string" ? meta.noxel_bio.slice(0,140) : player.bio || "";
  if (player.name === name && player.avatar === avatar && player.bio === bio) return;
  player = {...player,name,avatar,bio};
  save();
  updateHome();
  const form = $("#profile-form");
  if (form && !form.contains(document.activeElement)) {
    form.elements["profile-name"].value = name;
    form.elements["profile-bio"].value = bio;
    form.elements.avatar.value = avatar;
  }
});
refreshDay();
if (currentPage) renderView(currentPage, pageContent);
paintIcons();
updateHome();
save();
