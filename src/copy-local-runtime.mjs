import {copyFile} from "node:fs/promises";
const root = new URL("../",import.meta.url);
for (const [source,target] of [["esm/single-thread/wllama.wasm","wllama.wasm"],["LICENCE","wllama-license.txt"]]) {
  await copyFile(new URL("node_modules/@wllama/wllama/"+source,root), new URL("dist/"+target,root));
}
