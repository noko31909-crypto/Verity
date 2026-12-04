// Собирает tasks*.json в js/tasks-data.js: так задачи открываются и без сервера, и в приложении.
// Запуск после изменения задач: node src/tasks-to-js.mjs
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const all = [];
for (const f of ["tasks.json", "tasks-medium.json", "tasks-hard.json"]) all.push(...JSON.parse(await readFile(new URL(f, root), "utf8")));
const body = all.map((t) => JSON.stringify(t)).join(",\n");
await writeFile(new URL("js/tasks-data.js", root),
  `// Создан автоматически: node src/tasks-to-js.mjs\n(function (root) {\nconst TASKS = [\n${body}\n];\nif (typeof module !== 'undefined' && module.exports) module.exports = TASKS; else root.TASKS = TASKS;\n})(this);\n`);
console.log("Задач:", all.length);
