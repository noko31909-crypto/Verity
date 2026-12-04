import { writeFile } from "node:fs/promises";

const url = process.env.NOXEL_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NOXEL_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (url || key) {
  if (!url || !key) throw new Error("Provide both public Supabase settings.");
  const project = new URL(url);
  if (project.protocol !== "https:" || project.origin !== url.replace(/\/$/, ""))
    throw new Error("Use the HTTPS project origin.");
  const legacyRole = () => {
    try { return JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role; }
    catch { return null; }
  };
  if (!/^sb_publishable_[\w-]+$/.test(key) && legacyRole() !== "anon")
    throw new Error("A publishable or legacy anon key is required.");
  const captchaProvider = process.env.NOXEL_CAPTCHA_PROVIDER;
  const captchaSiteKey = process.env.NOXEL_CAPTCHA_SITE_KEY;
  const config = {supabaseUrl: project.origin, publishableKey: key};
  if (captchaProvider || captchaSiteKey) {
    if (!["turnstile","hcaptcha"].includes(captchaProvider) || !captchaSiteKey)
      throw new Error("Provide the CAPTCHA provider and its public site key.");
    Object.assign(config, {captchaProvider, captchaSiteKey});
  }
  await writeFile(new URL("../dist/cloud-config.js", import.meta.url),
    "window.NoxelConfig = " + JSON.stringify(config) + ";\n");
}
