import {createClient} from "@supabase/supabase-js";

const {supabaseUrl, publishableKey} = window.NoxelConfig || {};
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
async function session() {
  if(!client) throw new Error("not_configured");
  if(!signingIn) signingIn=(async()=>{
    const current=await client.auth.getSession();
    if(current.error) throw current.error;
    if(current.data.session) return current.data.session;
    const result=await client.auth.signInAnonymously();
    if(result.error || !result.data.session) throw new Error("auth_unavailable");
    return result.data.session;
  })().finally(()=>{signingIn=null;});
  return signingIn;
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
    } catch {
      setStatus("Облако недоступно. Попытки останутся на устройстве до следующей синхронизации.");
      requested=false;
    }
  })().finally(()=>{syncing=null;if(requested)sync();});
  return syncing;
}
async function discuss(topic,messages,lang,signal) {
  const {access_token}=await session();
  const r=await fetch(supabaseUrl.replace(/\/$/,"")+"/functions/v1/noxel-tutor",{
    method:"POST",signal,headers:{"Content-Type":"application/json",apikey:publishableKey,Authorization:"Bearer "+access_token},
    body:JSON.stringify({topic,messages:messages.slice(-8),lang})
  });
  if(!r.ok) throw new Error(r.status===429?"quota":"unavailable");
  const {reply}=await r.json();
  if(typeof reply!=="string" || !reply.trim()) throw new Error("empty");
  return reply;
}
window.NoxelCloud={configured:Boolean(client),sync,discuss,get status(){return status;}};
window.addEventListener("noxel-attempt",sync);
window.addEventListener("online",sync);
window.addEventListener("pageshow",()=>{if(client && (Learning.entries().length || document.body.dataset.page==="profile"))sync();});
