import { readFile, writeFile, mkdir } from "node:fs/promises";

import lessonSource from "../js/lessons.js";

const dist = new URL("../dist/", import.meta.url);
const savedIds = {
  variables: "past-1",
  loops: "past-2",
  "binary-search": "search",
};
const curriculum = lessonSource.LESSONS.map((l) => {
  const slug = l.slug,
    right = l.options.indexOf(l.answer);
  if (!slug || right < 0) throw new Error("Incomplete course entry: " + l.id);
  return {
    number: l.id,
    id: savedIds[slug] || slug,
    slug,
    section: l.section,
    title: l.title,
    q: l.q,
    answers: l.options,
    right,
    why: l.rule,
    commonWrong:l.wrong, mistake:l.mistake,
    steps: l.steps.map((step) => step.say),
    code: l.code.join("\n"),
    math: Boolean(l.math),
  };
});
const sections = {
  mathematics: {
    name: "Математика",
    title: "Математика",
    subtitle: "Три урока основ и шесть тем для самостоятельной практики.",
    realm: "The Arcane Isles",
    relic: "compass",
    biome: "warm",
  },
  learn: {
    name: "Learn",
    title: "Математика и алгоритмы",
    subtitle: "18 уроков на Python по порядку: от деления с остатком до бинарного поиска.",
    realm: "The Arcane Isles",
    relic: "book",
    biome: "warm",
  },
  practice: {
    name: "Practice",
    title: "Practice Grounds",
    subtitle: "Choose a skill to practise with Nox.",
    realm: "The Practice Grove",
    relic: "compass",
    biome: "night",
  },
  quests: {
    name: "Quests",
    title: "Your Quests",
    subtitle: "Complete challenges and collect your gem rewards.",
    realm: "Quest log",
    relic: "chest",
    biome: "warm",
  },
  voice: {
    name: "Voice Arena",
    title: "Voice Arena",
    subtitle: "Talk through a Codeforces problem with Nox.",
    realm: "The Echo Spire",
    relic: "mic",
    biome: "ice",
  },
  leaderboard: {
    name: "Personal records",
    title: "Personal records",
    subtitle: "Your completed challenges, ranked by XP earned on this device.",
    realm: "Personal records",
    relic: "trophy",
    biome: "warm",
  },
  profile: {
    name: "Profile",
    title: "Adventurer Profile",
    subtitle: "",
    realm: "The Arcane Isles",
    relic: "nox",
    biome: "warm",
  },
};
const subjects = {
  ...Object.fromEntries(
    curriculum.map((l) => [l.id, [l.title, "learn", l.slug]]),
  ),
  sorting: ["Sorting", "learn", "sorting"],
  code: ["Код на Python", "practice", "code"],
  logic: ["Logic Practice", "practice", "logic"],
  math: ["Математическая практика", "practice", "math"],
};
const pages = Object.fromEntries(
  Object.keys(sections).map((id) => [
    id,
    { parent: id, path: id + "/", title: sections[id].title },
  ]),
);
for (const [id, [title, parent, slug]] of Object.entries(subjects))
  pages[id] = { parent, title, path: parent + "/" + slug + "/" };
await writeFile(
  new URL("routes.js", dist),
  "const courseLessons = " +
    JSON.stringify(curriculum, null, 2) +
    ";\nconst pageRoutes = " +
    JSON.stringify(
      Object.fromEntries(Object.entries(pages).map(([id, p]) => [id, p.path])),
      null,
      2,
    ) +
    ";\n",
);
const home = await readFile(new URL("map.html", dist), "utf8");
const head = home.slice(0, home.indexOf("</head>"));
const nav = home.slice(
  home.indexOf('<header class="top">'),
  home.indexOf('<main class="map"'),
);
const utilities = home.slice(
  home.indexOf('<dialog id="panel">'),
  home.indexOf("</body>"),
);

for (const [id, { parent, title, path }] of Object.entries(pages)) {
  const lesson = curriculum.find((l) => l.id === id);
  const section = lesson
      ? {
          ...sections[parent],
          realm:
            "Урок " +
            lesson.number +
            " из " +
            curriculum.length +
            " · " +
            lesson.section,
        }
      : sections[parent],
    detail = id !== parent;
  const navHtml = nav.replace(/(<a\s+class="nav-item[^"]*"[^>]*>)/g, (tag) => {
    const clean = tag.replace(/ selected| aria-current="page"/g, "");
    return clean.includes('href="' + parent + '/"')
      ? clean.replace(
          'class="nav-item',
          'aria-current="page" class="selected nav-item',
        )
      : clean;
  });
  const crumb = detail
    ? '<a href="' +
      parent +
      '/">' +
      section.name +
      '</a><span>/</span><span aria-current="page">' +
      title +
      "</span>"
    : '<span aria-current="page">' + section.name + "</span>";
  const documentHead = head
    .replace(
      "<head>",
      '<head>\n<base href="' +
        "../".repeat(path.split("/").filter(Boolean).length) +
        '">',
    )
    .replace(/<title>.*?<\/title>/, "<title>" + title + " · Noxel</title>")
    .replace(
      /<link\s+rel="preload"\s+href="assets\/arcane-sky.webp"\s+as="image"\s*\/>/,
      "",
    );
  const intro = detail ? "" : section.subtitle;
  const html =
    documentHead +
    '<link rel="stylesheet" href="sections.css"></head><body class="section-page" data-page="' +
    id +
    '">' +
    '<div class="world section-world" id="world" data-biome="' +
    section.biome +
    '" data-mood="' +
    { warm: "joy", night: "thoughtful", ice: "excited" }[section.biome] +
    '">' +
    navHtml +
    '<main class="section-main" id="main-content"><nav class="section-crumbs" aria-label="Breadcrumb"><a href="map.html">World map</a><span>/</span>' +
    crumb +
    "</nav>" +
    '<header class="section-hero" data-relic="' +
    section.relic +
    '"><div class="hero-copy"><div class="realm-name"><span aria-hidden="true">✦</span> ' +
    section.realm +
    "</div><h1>" +
    title +
    "</h1>" +
    (intro ? "<p>" + intro + "</p>" : "") +
    '<div id="hero-progress"></div></div><div class="station-figure hero-figure" data-relic="' +
    section.relic +
    '" data-mood="' +
    { warm: "joy", night: "thoughtful", ice: "excited" }[section.biome] +
    '" aria-hidden="true"><img class="relic-poster" alt="" src="assets/relics/' +
    section.relic +
    '.webp"><div class="station-canvas"></div></div></header>' +
    '<div id="page-content" class="section-content"></div></main></div>' +
    utilities +
    "</body></html>\n";
  const folder = new URL(path, dist);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("index.html", folder), html.replace(/[ \t]+$/gm, ""));
}
