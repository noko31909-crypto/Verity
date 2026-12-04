const dayKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const currentPage = document.body.dataset.page;
const defaultPlayer = {
  name: "Zhantore",
  baseDate: dayKey(),
  streak: 17,
  lastDay: dayKey(),
  date: dayKey(),
  daily: 2,
  wins: {},
  claimed: [],
  read: false,
};
function readPlayer(previous = defaultPlayer) {
  try {
    return {
      ...defaultPlayer,
      ...JSON.parse(localStorage.getItem("algoquest-player-v1") || "{}"),
    };
  } catch {
    return previous;
  }
}
let player = readPlayer();
function save() {
  try {
    localStorage.setItem("algoquest-player-v1", JSON.stringify(player));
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
const lessons = [
  {
    id: "arrays",
    title: "Arrays",
    concept:
      "An array stores values in order. With zero-based indexing, the first element is at index 0.",
    code: "gems = [4, 9, 2, 7]\ngems[2]",
    q: "Which value is at index 2?",
    answers: ["9", "2", "7"],
    right: 1,
    why: "Counting from zero gives indices 0, 1, 2, 3. Index 2 holds the third value, 2.",
  },
  {
    id: "search",
    title: "Binary Search",
    concept:
      "In a sorted array, compare the target with the middle value to discard half of the remaining values.",
    code: "runes = [2, 4, 6, 8, 10]\ntarget = 8",
    q: "The middle value is 6. Where do you search next?",
    answers: ["To the left", "To the right", "Start over"],
    right: 1,
    why: "The sequence is sorted and 8 is greater than 6. Only the values to the right can contain 8.",
  },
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
  {
    id: "math",
    title: "Math Practice",
    concept:
      "The remainder tells you how many items are left after forming equal groups.",
    code: "crystals = 17\nper_group = 5",
    q: "How many crystals are left over?",
    answers: ["2", "3", "5"],
    right: 0,
    why: "Three groups use 15 crystals, leaving 17 − 15 = 2.",
  },
  {
    id: "past-1",
    title: "Variables",
    concept: "A variable holds a value that you can update.",
    code: "stars = 3\nstars = stars + 2",
    q: "What is the new value of stars?",
    answers: ["3", "5", "6"],
    right: 1,
    why: "Adding 2 to the previous value of 3 gives 5.",
  },
  {
    id: "past-2",
    title: "Loops",
    concept: "A loop repeats its body the specified number of times.",
    code: "repeat 4 times:\n    ring_bell()",
    q: "How many times does the bell ring?",
    answers: ["3", "4", "5"],
    right: 1,
    why: "Each of the four repetitions rings the bell once.",
  },
];
const mainLessons = lessons.slice(0, 3),
  totalLessons = () =>
    12 + lessons.slice(0, 6).filter((x) => hasWin(x.id)).length;
function hasWin(id) {
  return Object.hasOwn(player.wins, id);
}
const nextLesson = () =>
  mainLessons.find((x) => !hasWin(x.id)) || mainLessons[2];
function totalXp() {
  return 4250 + Object.values(player.wins).reduce((sum, x) => sum + x.xp, 0);
}
function gemBalance() {
  return 260 + Object.keys(player.wins).length * 5 + player.claimed.length * 15;
}
function recordWin(id, xp) {
  player = readPlayer(player);
  refreshDay();
  if (hasWin(id)) return false;
  player.wins[id] = { xp, date: dayKey() };
  player.daily++;
  if (player.lastDay !== dayKey()) {
    player.streak =
      dayDiff(dayKey(), player.lastDay) === 1 ? player.streak + 1 : 1;
    player.lastDay = dayKey();
  }
  save();
  updateHome();
  return true;
}
function updateHome() {
  refreshDay();
  document
    .querySelectorAll("[data-name]")
    .forEach((el) => (el.textContent = player.name));
  const xp = totalXp();
  $("#level").textContent = "Level " + (12 + Math.floor(xp / 5000));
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
    pct = Math.round((n / 18) * 100);
  $("#completed").textContent = n + " / 18 lessons";
  $("#pct").textContent = pct + "%";
  $(".ring").style.setProperty("--percent", pct + "%");
  const lesson = nextLesson();
  $("#map-title").textContent = lesson.title;
  $("#map-sub").textContent =
    "Lesson " + (4 + mainLessons.indexOf(lesson)) + " of 6";
  const day = (new Date().getDay() + 6) % 7;
  $("#week").innerHTML = ["M", "T", "W", "T", "F", "S", "S"]
    .map((x, i) => {
      const active =
        player.streak > 0 &&
        (i < day || (i === day && player.lastDay === dayKey())) &&
        i >= day - player.streak;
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
  return pageRoutes[key === "lesson" ? nextLesson().id : key];
}
function updatePageProgress() {
  const host = $("#hero-progress");
  if (currentPage === "learn") {
    host.innerHTML =
      '<a class="primary" href="' +
      pageHref("lesson") +
      '">' +
      icon("play") +
      ' Continue learning</a><span class="hero-count">' +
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
    $(".section-hero h1").textContent = player.name;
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
    if (currentPage) location.assign(new URL("map.html", document.baseURI).href);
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
    key === "voice" ? "Codeforces Voice Arena" : "AlgoQuest " + key,
  );
  renderView(key, modalContent);
}
function renderView(key, content) {
  const h = modalHeading;
  if (key === "voice") {
    runVoice();
    return;
  }
  const specific = lessons.find((x) => x.id === key);
  if (key === "lesson" || specific) {
    showLesson(specific || nextLesson(), content);
    return;
  }
  const xp = totalXp();
  let view = "";
  if (key === "learn") {
    const path = [lessons[6], lessons[7], ...mainLessons];
    view =
      '<section class="lesson-path"><h2>Lesson path</h2><ol>' +
      path
        .map((l, i) => {
          const completed = i < 2 || hasWin(l.id),
            current = !completed && l === nextLesson();
          return (
            '<li><a href="' +
            pageHref(l.id) +
            '" class="path-stop ' +
            (completed ? "done" : current ? "current" : "") +
            '"><span class="path-medal">' +
            (completed ? icon("check") : icon("book")) +
            '</span><span class="stop-title"><small>' +
            (i < 2
              ? "FOUNDATIONS"
              : "LESSON " + String(i + 2).padStart(2, "0")) +
            "</small><strong>" +
            l.title +
            '</strong></span><span class="stop-status">' +
            (completed ? "Review" : current ? "Continue" : "Start lesson") +
            "</span></a></li>"
          );
        })
        .join("") +
      "</ol></section>";
  } else if (key === "practice") {
    view =
      '<h2>Choose a challenge</h2><div class="stack practice-grid">' +
      row("code", "code", "Code", "Trace values and assignments") +
      row("logic", "logic", "Logic", "Evaluate a condition") +
      row("math", "sigma", "Math", "Work with integers and remainders") +
      row(
        "voice",
        "mic",
        "Codeforces Voice Arena",
        "Discuss your solution aloud",
      ) +
      '<a class="row trainer-link" href="trainer/">' +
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
      "<h2>Challenge scores</h2>" +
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
      ' / 18</b><small>Lessons</small></div></div><form id="profile-form"><label for="profile-name">Adventurer name</label><input id="profile-name" required maxlength="26" value="' +
      asText(player.name) +
      '"><div class="action-row"><button class="primary">Save profile</button><span id="profile-save-status" role="status"></span></div></form>';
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
        "Your next lesson is ready",
        nextLesson().title + " · Algorithms Fundamentals",
      ) +
      "</div>";
  } else if (key === "nox") {
    const mood = $("#world").dataset.mood;
    const greetings = {
      joy: [
        "“I’m Nox. Bring me a tricky idea and we’ll trace it together. Shall we try a Codeforces problem?”",
        "voice",
        "Talk with Nox",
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
  if (!view) {
    panel.close();
    return;
  }
  const form = $("#profile-form");
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = $("#profile-name").value.trim();
      if (!name) {
        $("#profile-name").setCustomValidity("Enter a name");
        $("#profile-name").reportValidity();
        $("#profile-name").oninput = (e) => e.target.setCustomValidity("");
        return;
      }
      player = readPlayer(player);
      player.name = name;
      save();
      updateHome();
      $("#profile-save-status").textContent = "Profile saved.";
    };
}
function showLesson(l, content) {
  let selected = -1,
    checked = false;
  const review = l.id.startsWith("past-") || hasWin(l.id);
  content.innerHTML =
    '<p class="lesson-intro">' +
    l.concept +
    "</p>" +
    '<pre class="lesson-code">' +
    asText(l.code) +
    "</pre><h3>" +
    l.q +
    '</h3><div class="stack" id="answers">' +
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
    '</div><div id="feedback" aria-live="polite"></div><div class="action-row"><button class="primary" id="check-answer" disabled>Check answer</button></div>';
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
        openPage(
          ["code", "logic", "math"].includes(l.id) ? "practice" : "learn",
        );
      } else {
        showLesson(l, content);
      }
      return;
    }
    checked = true;
    const good = selected === l.right,
      won = good && !review && recordWin(l.id, 50);
    answers.forEach((b) => (b.disabled = true));
    $("#feedback").innerHTML =
      '<p class="note"><strong>' +
      (good ? "Correct!" : "Let’s trace it.") +
      "</strong> " +
      l.why +
      (won ? " <b>+50 XP · +5 gems</b>" : "") +
      "</p>";
    check.textContent = good
      ? ["code", "logic", "math"].includes(l.id)
        ? "Back to practice"
        : "Back to lessons"
      : "Try again";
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
    if (localStorage.getItem("algoquest-trainer-cleared") === "1")
      recordWin("trainer", 75);
  } catch {}
  updateHome();
  if (
    event.persisted &&
    ["learn", "quests", "leaderboard", "profile"].includes(currentPage)
  )
    renderView(currentPage, pageContent);
});
if (currentPage) renderView(currentPage, pageContent);
paintIcons();
updateHome();
save();
