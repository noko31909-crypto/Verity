import {createClient} from "@supabase/supabase-js";

import {getCaptchaToken, hasCaptcha} from "./captcha.js";

const config = window.NoxelConfig || {};
const {supabaseUrl, publishableKey} = config;
const captchaEnabled = Boolean(supabaseUrl && publishableKey) && hasCaptcha(config);
const client = supabaseUrl && publishableKey ? createClient(supabaseUrl,publishableKey,{
  auth:{detectSessionInUrl:false, persistSession:true, autoRefreshToken:true},
}) : null;
let signingIn, syncing;
let status = client ? "Ожидание синхронизации" : "История хранится на этом устройстве";
function setStatus(message) {
  status=message;
  const el=document.getElementById("cloud-status");
  if(el) el.textContent=message;
}
async function session(interactive = false) {
  if(!client) throw new Error("not_configured");
  const startedHere = !signingIn;
  if(startedHere) signingIn=(async()=>{
    const current=await client.auth.getSession();
    if(current.error) throw current.error;
    if(current.data.session) return current.data.session;
    if(captchaEnabled && !interactive) throw new Error("captcha_required");
    const captchaToken = captchaEnabled ? await getCaptchaToken(config) : undefined;
    const result=await client.auth.signInAnonymously({options:{captchaToken}});
    if(result.error?.code === "captcha_failed") throw new Error("captcha_required");
    if(result.error || !result.data.session) throw new Error("auth_unavailable");
    return result.data.session;
  })().finally(()=>{signingIn=null;});
  try { return await signingIn; }
  catch (error) {
    if (interactive && captchaEnabled && !startedHere && error.message === "captcha_required") return session(true);
    throw error;
  }
}
let requested=false;
function sync() {
  if(!client || navigator.onLine === false) return;
  requested=true;
  if(syncing) return syncing;
  syncing=(async()=>{
    try {
      const {user}=await session();
      const ack="noxel-sent:"+user.id+":";
      while(requested){
        requested=false;
        const pending=Learning.entries().filter(e=>!localStorage.getItem(ack+e.event_id));
        for(let i=0;i<pending.length;i+=100){
          const batch=pending.slice(i,i+100);
          const {error}=await client.from("noxel_attempts").upsert(batch.map(e=>({...e,user_id:user.id})),
            {onConflict:"user_id,event_id",ignoreDuplicates:true});
          if(error) throw error;
          for(const e of batch) localStorage.setItem(ack+e.event_id,"1");
        }
      }
      const {count,error}=await client.from("noxel_attempts").select("event_id",{count:"exact",head:true}).eq("user_id",user.id);
      if(error)throw error;
      setStatus("Попыток в Supabase: "+count);
    } catch (error) {
      if (error.message === "captcha_required" && captchaEnabled) setStatus("Для синхронизации нажми «Войти в облако».");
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
async function connect(){
  try { await session(true); await sync(); }
  catch { setStatus("Вход не завершён. Прогресс сохранён на этом устройстве."); }
}
window.NoxelCloud={configured:Boolean(client),captchaEnabled,connect,sync,discuss,get status(){return status;}};
window.addEventListener("noxel-attempt",sync);
window.addEventListener("online",sync);
window.addEventListener("pageshow",()=>{if(client && (Learning.entries().length || document.body.dataset.page==="profile"))sync();});
