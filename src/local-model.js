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

export async function generate(system, problem, messages) {
  if (!engine || generating) throw new Error("local_busy");
  generating = true;
  try {
    const turns = messages.slice(-7);
    const context = {role:"system",content:system + "\n\nExercise:\n" + problem};
    // Drop whole earlier exchanges before sacrificing the current question.
    while (true) {
      const prompt = await engine.formatChat([context,...turns],true);
      if ((await engine.tokenize(prompt)).length <= 3900) {
        const reply = await engine.createCompletion(prompt,{
          nPredict:160, sampling:{temp:0.55,top_k:30},abortSignal:AbortSignal.timeout(180000)
        });
        if (!reply.trim()) throw new Error("empty");
        return reply.trim();
      }
      if (turns.length < 3) throw new Error("question_too_long");
      turns.splice(0,2);
    }
  } finally { generating = false; }
}
