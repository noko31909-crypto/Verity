// Кладёт лендинг и уроки из корня репозитория в dist/, перед 3D-миром.
// dist/index.html — лендинг, dist/map.html — 3D-мир, dist/lessons.html — уроки за 30 секунд, dist/report.html — отчёт для учителя.
// Запуск: node src/landing-to-dist.mjs (входит в npm run build).
import { readFile, writeFile, mkdir, cp } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const at = (base, p) => new URL(p, base);

async function page(src, dst, replacements) {
  const source = await readFile(at(root, src), "utf8");
  let html = source.replaceAll('href="dist/', 'href="').replaceAll('src="dist/', 'src="');
  for (const [from, to] of replacements) html = html.split(from).join(to);
  await writeFile(at(dist, dst), html);
}

// лендинг: «Начать» ведёт в 3D-мир
await page("index.html", "index.html", [['data-world="dist/map.html"', 'data-world="map.html"']]);

// уроки: тренажёр в dist лежит в trainer/
await page("lessons.html", "lessons.html", [['href="app.html"', 'href="trainer/index.html"'], ["'dist/learn/'", "'learn/'"]]);

// задачи: общий стиль тренажёра кладём под своим именем, в dist/style.css лежит стиль 3D-мира
await page("tasks.html", "tasks.html", [['href="style.css"', 'href="tasks-base.css"'], ['href="app.html"', 'href="trainer/index.html"']]);
// отчёт для учителя
await page("report.html", "report.html", [['href="app.html"', 'href="trainer/index.html"']]);

await cp(at(root, "style.css"), at(dist, "tasks-base.css"));
await cp(at(root, "tasks.css"), at(dist, "tasks.css"));

for (const f of ["landing.css", "lessons.css", "lesson-stage.css"]) await cp(at(root, f), at(dist, f));

await mkdir(at(dist, "js/"), { recursive: true });
for (const f of ["js/learner-storage.js", "js/i18n-dict.js", "js/i18n.js", "js/onboarding.js", "js/onboarding.css", "js/lessons.js", "js/native.js", "js/perf.js", "js/bkt.js", "js/bank.js", "js/tasks-data.js", "js/tasks-ui.js", "js/fx.js"]) await cp(at(root, f), at(dist, f));

await mkdir(at(dist, "assets/fonts/"), { recursive: true });
for (const f of [
  "assets/fonts/Nunito.woff", "assets/fonts/PressStart2P.woff", "assets/fonts/JetBrainsMono.woff", "assets/castle.webp", "assets/nox-hero.webp", "assets/device.webp", "assets/og.png", "assets/apple-touch-icon.png",
  "assets/nox-happy.webp", "assets/nox-thinking.webp", "assets/nox-confused.webp", "assets/nox-sad.webp",
  "assets/nox-excited.webp", "assets/nox-playful.webp", "assets/nox-celebrating.webp"
]) await cp(at(root, f), at(dist, f));

await cp(at(root, "videos/"), at(dist, "videos/"), { recursive: true });

// банк задач для практики «Код на Python» в 3D-мире
const bank = [];
for (const f of ["tasks.json", "tasks-medium.json", "tasks-hard.json"]) bank.push(...JSON.parse(await readFile(at(root, f), "utf8")));
await writeFile(at(dist, "task-bank.js"), "const taskBank = " + JSON.stringify(bank) + ";\n");

console.log("Лендинг и уроки скопированы в dist/");
