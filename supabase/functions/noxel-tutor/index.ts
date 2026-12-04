import { makeHandler } from "./handler.js";
Deno.serve(makeHandler(Object.fromEntries(
  ["SUPABASE_URL", "SUPABASE_ANON_KEY", "XAI_API_KEY", "XAI_MODEL"].map(key => [key, Deno.env.get(key)])
)));
