import { readFile, writeFile, mkdir } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const sections = {
  learn: {
    name: "Learn",
    title: "Algorithms Fundamentals",
    subtitle: "Follow the path from variables to sorting.",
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
    name: "Leaderboard",
    title: "Leaderboard",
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
  arrays: ["Arrays", "learn", "arrays"],
  search: ["Binary Search", "learn", "binary-search"],
  sorting: ["Sorting", "learn", "sorting"],
  "past-1": ["Variables", "learn", "variables"],
  "past-2": ["Loops", "learn", "loops"],
  code: ["Code Practice", "practice", "code"],
  logic: ["Logic Practice", "practice", "logic"],
  math: ["Math Practice", "practice", "math"],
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
  "const pageRoutes = " +
    JSON.stringify(
      Object.fromEntries(Object.entries(pages).map(([id, p]) => [id, p.path])),
      null,
      2,
    ) +
    ";\n",
);
// 3D-главная живёт в map.html, index.html занят лендингом (src/landing-to-dist.mjs)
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
  const section = sections[parent],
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
    .replace(/<title>.*?<\/title>/, "<title>" + title + " · AlgoQuest</title>")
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
