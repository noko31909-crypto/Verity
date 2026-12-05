import { makeHandler } from "./handler.js";
const env = Object.fromEntries(
  ["SUPABASE_URL", "SUPABASE_ANON_KEY", "OPENAI_API_KEY", "OPENAI_MODEL", "OPENAI_VOICE_MODEL"].map(key => [key, Deno.env.get(key)])
);
// Ключ OpenAI в проекте сохранён как секрет NOXEL.
env.OPENAI_API_KEY ||= Deno.env.get("NOXEL");
Deno.serve(makeHandler(env));
