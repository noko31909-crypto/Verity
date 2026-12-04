import { makeHandler } from "./handler.js";
Deno.serve(makeHandler(Object.fromEntries(
  ["SUPABASE_URL", "SUPABASE_ANON_KEY", "OPENAI_API_KEY", "OPENAI_MODEL", "OPENAI_VOICE_MODEL"].map(key => [key, Deno.env.get(key)])
)));
