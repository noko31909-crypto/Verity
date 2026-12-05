import {hasDeviceModel,discussOnDevice,downloadedModelReady,offerLocalModel,discussWithQwen} from "./discussion-model.js";
import {startVoiceCapture} from "./voice-recorder.js";
import {createClient} from "@supabase/supabase-js";
import {getCaptchaToken,hasCaptcha} from "./captcha.js";

const config = window.NoxelConfig || {};
const {supabaseUrl, publishableKey} = config;

const client = supabaseUrl && publishableKey ? createClient(supabaseUrl,publishableKey,{
  auth:{detectSessionInUrl:false, persistSession:true, autoRefreshToken:true},
}) : null;
// Select an existing learner's local namespace before the world reads its player.
if (client) {
  try {
    const authKey = "sb-" + new URL(supabaseUrl).hostname.split(".")[0] + "-auth-token";
    const stored = JSON.parse(localStorage.getItem(authKey) || "null");
    NoxelStorage.activate(stored?.user?.is_anonymous ? "" : stored?.user?.id);
  } catch {}
}
let syncing;
window.NoxelAuth = client?.auth;
let status = client ? "Ожидание синхронизации" : "История хранится на этом устройстве";
function setStatus(message) {
  status=message;
  const el=document.getElementById("cloud-status");
  if(el) el.textContent=message;
}
let guestSignIn;
async function session(interactive = false) {
  if (!client) throw new Error("not_configured");
  const {data,error} = await client.auth.getSession();
  if (error) throw error;
  let current = data.session;
  if (!current && interactive) {
    if (!guestSignIn) guestSignIn = (async () => {
      const captchaToken = hasCaptcha(config) ? await getCaptchaToken(config) : undefined;
      // Recheck after the challenge in case another tab signed in meanwhile.
      const latest = await client.auth.getSession();
      if (latest.error) throw latest.error;
      if (latest.data.session) return latest.data.session;
      const result = await client.auth.signInAnonymously({options:{captchaToken}});
      if (result.error) throw result.error;
      if (!result.data.session) throw new Error("guest_unavailable");
      return result.data.session;
    })().finally(() => { guestSignIn = undefined; });
    current = await guestSignIn;
  }
  if (!current?.user || (!current.user.email && !current.user.is_anonymous)) throw new Error("login_required");
  if (!current.user.is_anonymous) NoxelStorage.activate(current.user.id);
  return current;
}
client?.auth.onAuthStateChange((event, current) => {
  if (!current?.user.is_anonymous) NoxelStorage.activate(current?.user.id);
  // Auth listeners must release the SDK lock before another SDK call.
  setTimeout(() => {
    window.dispatchEvent(new Event("noxel-auth-updated"));
    if (current && !current.user.is_anonymous && event === "SIGNED_IN" && typeof Learning !== "undefined") sync();
    if (!current || current.user.is_anonymous) setStatus("Войди с почтой и паролем для синхронизации.");
  }, 0);
});
let requested=false;
function sync() {
  if(typeof Learning === "undefined") return;
  if(!client || navigator.onLine === false) return;
  requested=true;
  if(syncing) return syncing;
  syncing=(async()=>{
    try {
      const {user}=await session();
      if (user.is_anonymous) { requested=false; setStatus("Гостевой прогресс хранится на этом устройстве."); return; }
      const ack="noxel-sent:"+user.id+":";
      while(requested){
        requested=false;
        const pending=Learning.entries().filter(e=>!localStorage.getItem(ack+e.event_id));
        for(let i=0;i<pending.length;i+=100){
          if (NoxelStorage.owner() !== user.id) return;
          const batch=pending.slice(i,i+100);
          const {error}=await client.from("noxel_attempts").upsert(batch.map(e=>({...e,user_id:user.id})),
            {onConflict:"user_id,event_id",ignoreDuplicates:true});
          if(error) throw error;
          for(const e of batch) localStorage.setItem(ack+e.event_id,"1");
        }
      }
      const {count,error}=await client.from("noxel_attempts").select("event_id",{count:"exact",head:true}).eq("user_id",user.id);
      if(error)throw error;
      if (NoxelStorage.owner() === user.id) setStatus("Попыток в Supabase: "+count);
    } catch (error) {
      if (error.message === "login_required") setStatus("Войди с почтой и паролем для синхронизации.");
      else setStatus("Облако недоступно. Попытки останутся на устройстве до следующей синхронизации.");
      requested=false;
    }
  })().finally(()=>{syncing=null;if(requested)sync();});
  return syncing;
}
async function discuss(topic,messages,lang) {
  const {access_token}=await session(true);
  const r=await fetch(supabaseUrl.replace(/\/$/,"")+"/functions/v1/noxel-tutor",{
    method:"POST",signal:AbortSignal.timeout(55000),headers:{"Content-Type":"application/json",apikey:publishableKey,Authorization:"Bearer "+access_token},
    body:JSON.stringify({topic,messages:messages.slice(-8),lang})
  });
  if(!r.ok) throw new Error(r.status===429?"quota":"unavailable");
  const {reply}=await r.json();
  if(typeof reply!=="string" || !reply.trim()) throw new Error("empty");
  return reply;
}
async function recordedVoiceAvailable() {
  if (!client) return false;
  try {
    const result = await fetch(supabaseUrl.replace(/\/$/,"") + "/functions/v1/noxel-tutor/voice-status", {
      headers:{apikey:publishableKey}, cache:"no-store", signal:AbortSignal.timeout(4500)
    });
    return result.ok && (await result.json()).recordedVoice === true;
  } catch { return false; }
}
async function discussionModel(lang) {
  if (await recordedVoiceAvailable()) return "openai";
  if (downloadedModelReady()) return "qwen";
  return await hasDeviceModel(lang) ? "device" : null;
}
function discussWithModel(model,topic,messages,lang) {
  if (model === "openai") return discuss(topic,messages,lang);
  if (model === "qwen") return discussWithQwen(topic,messages,lang);
  if (model === "device") return discussOnDevice(topic,messages,lang);
  throw new Error("model_unavailable");
}
async function voiceTurn(topic,messages,lang,draft,speak,clip,signal) {
  const {access_token}=await session(true);
  const form=new FormData();
  form.set("turn",JSON.stringify({topic,messages:messages.slice(-7),lang,draft,speak}));
  form.set("clip",clip,"idea.wav");
  const r=await fetch(supabaseUrl.replace(/\/$/,"")+"/functions/v1/noxel-tutor",{
    method:"POST",signal,headers:{apikey:publishableKey,Authorization:"Bearer "+access_token},body:form
  });
  if (!r.ok) {
    const failure = await r.json().catch(() => ({}));
    if (r.status === 401 || r.status === 403) throw new Error("login_required");
    if (r.status === 429) throw new Error("quota");
    if (failure.error === "no_speech") throw new Error("no_speech");
    if (failure.error === "input") throw new Error("invalid_recording");
    throw new Error("recording_service_unavailable");
  }
  const result=await r.json();
  if (!result.transcript || !result.reply) throw new Error("voice_unavailable");
  return result;
}
window.NoxelCloud={configured:Boolean(client),captchaEnabled:hasCaptcha(config),challenge:() => hasCaptcha(config) ? getCaptchaToken(config) : undefined,sync,discuss,discussionModel,discussWithModel,offerLocalModel,recordedVoiceAvailable,voiceTurn,startVoiceCapture,requireLearner:()=>session(true),get status(){return status;}};
window.addEventListener("noxel-attempt",sync);
window.addEventListener("online",sync);
window.addEventListener("pageshow",()=>{if(client && typeof Learning !== "undefined" && (Learning.entries().length || document.body.dataset.page==="profile"))sync();});
