// Готовит mobile/www для Android-приложения из dist/ — тот же сайт, что в браузере.
// Видео не кладём (в приложении уроки играют вживую), ссылки на разделы делаем явными: learn/ → learn/index.html,
// потому что встроенный сервер Capacitor на адрес папки отдаёт главную страницу.
import { cp, readdir, readFile, writeFile, rm, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const www = fileURLToPath(new URL("./www/", import.meta.url));
const skip = [/^videos(\/|$)/, /^trainer\/tests(\/|$)/, /\.md$/, /LEGAL\.txt$/, /(^|\/)\.gitignore$/, /(^|\/)package\.json$/];

await rm(www, { recursive: true, force: true });
await cp(dist, www, {
  recursive: true,
  filter: (src) => {
    const rel = relative(dist, src).split(sep).join("/");
    return rel === "" || !skip.some((re) => re.test(rel));
  },
});

async function* walk(dir) {
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const dirLink = /(href|src)="(?!https?:|#|mailto:|data:)([^"]*\/)"/g;
let pages = 0;
for await (const file of walk(www)) {
  if (file.endsWith(".html")) {
    const html = await readFile(file, "utf8");
    await writeFile(file, html.replace(dirLink, '$1="$2index.html"'));
    pages++;
  } else if (file.endsWith("routes.js")) {
    const js = await readFile(file, "utf8");
    await writeFile(file, js.replace(/"((?:[a-z-]+\/)+)"/g, '"$1index.html"'));
  }
}
console.log(`mobile/www готов: ${pages} страниц`);
