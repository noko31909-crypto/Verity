// Query the native model without initiating a browser-managed download.
function languageOptions(lang) {
  return {expectedInputs:[{type:"text",languages:[lang]}],expectedOutputs:[{type:"text",languages:[lang]}]};
}

// Встроенная модель Chrome (Prompt API) поддерживает только en, es, ja; про другие языки не спрашиваем, чтобы не было предупреждения.
const DEVICE_LANGS = ["en", "es", "ja"];

export async function hasDeviceModel(lang) {
  if (!DEVICE_LANGS.includes(lang)) return false;
  try {
    return await globalThis.LanguageModel?.availability(languageOptions(lang)) === "available";
  } catch { return false; }
}

function instructions(lang) {
  if (lang === "ru") return "Ты Нокс, репетитор. Отвечай по-русски на последний вопрос ученика. " +
    "Учитывай предыдущие реплики, условие и проверенные примеры. Ответ должен согласоваться с примерами. " +
    "Объясни причину в двух-трёх предложениях. Не повторяй уже данную подсказку.";
  return "You are Nox, a tutor. Answer the learner’s latest question in English. Use the exercise, verified examples and earlier turns. " +
    "Check that your answer agrees with the examples. Explain why in two or three sentences, without repeating an earlier hint.";
}

export async function discussOnDevice(topic, messages, lang) {
  const options = languageOptions(lang);
  const turns = messages.slice(-7);
  const system = instructions(lang);
  const signal = AbortSignal.timeout(60000);
  const session = await globalThis.LanguageModel.create({...options,signal,initialPrompts:[
    {role:"system",content:system},
    ...turns.slice(0,-1)
  ]});
  try {
    const reply = await session.prompt("Exercise:\n" + topic.problem + "\n\nLearner:\n" + turns.at(-1).content,{signal});
    if (typeof reply !== "string" || !reply.trim()) throw new Error("empty");
    return reply.trim().slice(0,3000);
  } finally { session.destroy(); }
}

const moduleUrl = new URL("local-model.js", document.currentScript?.src || document.baseURI).href;
let runtime;
let loading;
let downloadController;
export function downloadedModelReady() { return Boolean(runtime); }

export function offerLocalModel(host,lang,onReady) {
  if (!host || host.children.length || !window.Worker || !window.WebAssembly || !navigator.storage?.getDirectory) return false;
  const ru = lang === "ru";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "soft";
  const label = ru ? "Запустить Qwen на устройстве (первая загрузка 491 МБ)" : "Run Qwen on this device (491 MB first download)";
  button.textContent = label;
  const info = document.createElement("span");
  info.setAttribute("role","status");
  host.append(button,info);
  button.onclick = async () => {
    if (button.dataset.loading) { downloadController?.abort(); return; }
    button.dataset.loading = "1";
    button.textContent = ru ? "Отменить загрузку" : "Cancel download";
    info.textContent = ru ? " Загрузка модели…" : " Loading model…";
    try {
      if (!runtime && !loading) loading = (async () => {
        downloadController = new AbortController();
        const local = await import(moduleUrl);
        await local.load(({loaded,total}) => {
          if (total && info.isConnected) info.textContent = " " + Math.min(100,Math.floor(loaded/total*100)) + "%";
        },downloadController.signal);
        runtime = local;
      })().finally(() => { loading = undefined; });
      await loading;
      if (host.isConnected) { host.replaceChildren(); onReady(); }
    } catch {
      info.textContent = downloadController?.signal.aborted ? "" : ru ? " Модель не запустилась. Проверь свободное место и соединение." : " Could not start the model. Check free storage and your connection.";
      delete button.dataset.loading;
      button.textContent = label;
    }
  };
  return true;
}
export function discussWithQwen(topic,messages,lang) {
  return runtime.generate(instructions(lang),topic,messages,lang);
}
