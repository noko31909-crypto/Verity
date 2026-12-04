import {Wllama} from "@wllama/wllama";

const weights = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf";
let engine;
let generating = false;

export async function load(progressCallback,signal) {
  const wasm = new URL("./wllama.wasm", import.meta.url).href;
  const instance = new Wllama({"single-thread/wllama.wasm":wasm},{allowOffline:true,suppressNativeLog:true});
  try {
    await instance.loadModelFromUrl(weights,{n_ctx:4096,n_threads:1,progressCallback,signal});
    engine = instance;
  } catch (error) {
    await instance.exit().catch(() => {});
    throw error;
  }
}

// For a single explicit watermelon weight, ground the small model in the exact judge result.
function weightResult(topic,question,lang) {
  if (topic.id !== "4/A") return "";
  const quantities = question.match(/[-+]?\d+(?:[.,]\d+)?/g) || [];
  if (quantities.length !== 1 || !/\d\s*(?:кг|килограмм|kg|kilo)/i.test(question)) return "";
  const w = Number(quantities[0]);
  if (!Number.isInteger(w) || w < 1 || w > 100) return "";
  if (w >= 4 && w % 2 === 0) return lang === "ru"
    ? "Да: " + w + " = 2 + " + (w-2) + ". Обе части положительные и чётные."
    : "Yes: " + w + " = 2 + " + (w-2) + ". Both parts are positive and even.";
  if (w < 4) return lang === "ru"
    ? "Нет: " + w + " кг меньше 4 кг. Две положительные чётные части весят минимум 2 + 2 = 4 кг."
    : "No: " + w + " kg is below 4 kg. Two positive even parts weigh at least 2 + 2 = 4 kg.";
  return lang === "ru"
    ? "Нет: " + w + " — нечётное число, а сумма двух чётных чисел всегда чётная."
    : "No: " + w + " is odd, and the sum of two even numbers is even.";
}
export async function generate(system, topic, messages, lang) {
  if (!engine || generating) throw new Error("local_busy");
  generating = true;
  try {
    const turns = messages.slice(-7);
    const checked = weightResult(topic,turns.at(-1).content,lang);
    const context = {role:"system",content:system + "\n\nExercise:\n" + topic.problem};
    // Drop whole earlier exchanges before sacrificing the current question.
    while (true) {
      const formatted = await engine.formatChat([context,...turns],true);
      const prompt = checked ? formatted + checked + " " : formatted;
      if ((await engine.tokenize(prompt)).length <= 3900) {
        const reply = await engine.createCompletion(prompt,{
          nPredict:160, sampling:{temp:0.2,top_k:30},abortSignal:AbortSignal.timeout(180000)
        });
        if (!reply.trim() && !checked) throw new Error("empty");
        return [checked,reply.trim()].filter(Boolean).join(" ");
      }
      if (turns.length < 3) throw new Error("question_too_long");
      turns.splice(0,2);
    }
  } finally { generating = false; }
}
