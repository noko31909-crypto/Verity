const maxClipSize = 44 + 30 * 32000;
export async function readBounded(req, limit) {
  if (Number(req.headers.get("content-length")) > limit) throw new RangeError();
  const parts = [];
  const reader = req.body?.getReader();
  if (!reader) throw new Error("input");
  let size=0;
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    size+=value.length;
    if (size>limit) { await reader.cancel(); throw new RangeError(); }
    parts.push(value);
  }
  return new Blob(parts);
}

export async function readVoice(req) {
  const blob=await readBounded(req,maxClipSize+40000);
  const form=await new Response(blob,{headers:{"Content-Type":req.headers.get("content-type")}}).formData();
  const clip=form.get("clip"), turn=form.get("turn");
  if (!(clip instanceof Blob) || typeof turn!=="string" || turn.length>36000 ||
      clip.size<3244 || clip.size>maxClipSize || clip.size%2) throw new Error("clip");
  const header=await clip.slice(0,44).arrayBuffer(), data=new DataView(header);
  const text=String.fromCharCode(...new Uint8Array(header));
  if (text.slice(0,4)!=="RIFF" || text.slice(8,16)!=="WAVEfmt " || text.slice(36,40)!=="data" ||
      data.getUint32(4,true)!==clip.size-8 || data.getUint32(16,true)!==16 ||
      data.getUint16(20,true)!==1 || data.getUint16(22,true)!==1 || data.getUint32(24,true)!==16000 ||
      data.getUint32(28,true)!==32000 || data.getUint16(32,true)!==2 || data.getUint16(34,true)!==16 ||
      data.getUint32(40,true)!==clip.size-44) throw new Error("clip");
  return {payload:JSON.parse(turn),clip};
}

export async function transcribe(request,key,clip,lang) {
  const form=new FormData();
  form.set("model","gpt-4o-mini-transcribe");
  form.set("language",lang);
  form.set("file",clip,"idea.wav");
  const r=await request("https://api.openai.com/v1/audio/transcriptions",{
    method:"POST",headers:{Authorization:"Bearer "+key},body:form,signal:AbortSignal.timeout(25000)
  });
  if (!r.ok) throw new Error("transcription");
  const result=await r.json();
  return typeof result.text==="string" ? result.text.trim().slice(0,3000) : "";
}

// Ключ OpenRouter: запись слушает модель с аудиовходом и возвращает только расшифровку.
export async function transcribeViaRouter(request,key,clip,lang,model) {
  const bytes=new Uint8Array(await clip.arrayBuffer());
  let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const r=await request("https://openrouter.ai/api/v1/chat/completions",{
    method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","X-Title":"Noxel"},signal:AbortSignal.timeout(25000),
    body:JSON.stringify({models:model?[model]:["google/gemini-3.5-flash-lite","google/gemini-3.1-flash-lite"],max_tokens:400,temperature:0,
      messages:[{role:"user",content:[
        {type:"text",text:"Transcribe this recording verbatim in "+(lang==="ru"?"Russian":"English")+
          ". A student explains an idea for a programming problem. Output only the transcript, with no comments or quotes. If there is no speech, output nothing."},
        {type:"input_audio",input_audio:{data:btoa(binary),format:"wav"}}]}]})
  });
  if (!r.ok) throw new Error("transcription");
  const result=await r.json();
  const text=result?.choices?.[0]?.message?.content;
  return typeof text==="string" ? text.trim().slice(0,3000) : "";
}

// Ключ OpenRouter: ответ вслух читает модель с аудиовыходом. Звук приходит потоком кусками PCM16 24 кГц — собираем их в WAV.
export async function spokenReplyViaRouter(request,key,reply,lang,model) {
  const r=await request("https://openrouter.ai/api/v1/chat/completions",{
    method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","X-Title":"Noxel"},signal:AbortSignal.timeout(45000),
    body:JSON.stringify({model:model||"openai/gpt-audio-mini",stream:true,modalities:["text","audio"],audio:{voice:"coral",format:"pcm16"},
      messages:[{role:"system",content:"You are a voice actor. Read the user's text aloud word for word in "+(lang==="ru"?"Russian":"English")+
        ", in a warm, friendly tutor voice at a natural pace. Do not add, skip, translate or change anything, and do not answer it."},
        {role:"user",content:reply}]})
  });
  if (!r.ok) return null;
  const chunks=[];
  let size=0;
  for (const line of (await r.text()).split("\n")) {
    if (!line.startsWith("data:")) continue;
    const raw=line.slice(5).trim();
    if (!raw || raw==="[DONE]") continue;
    let data;
    try { data=JSON.parse(raw).choices?.[0]?.delta?.audio?.data; } catch { continue; }
    if (typeof data!=="string" || !data) continue;
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    size+=bytes.length;
    if (size>2400000) return null;
    chunks.push(bytes);
  }
  if (size<2000) return null;
  size-=size%2;
  const wav=new Uint8Array(44+size), view=new DataView(wav.buffer);
  const tag=(at,text)=>{for(let i=0;i<4;i++)wav[at+i]=text.charCodeAt(i);};
  tag(0,"RIFF"); view.setUint32(4,36+size,true); tag(8,"WAVE"); tag(12,"fmt "); view.setUint32(16,16,true);
  view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,24000,true); view.setUint32(28,48000,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true); tag(36,"data"); view.setUint32(40,size,true);
  let at=44;
  for (const bytes of chunks) { const part=bytes.subarray(0,Math.min(bytes.length,44+size-at)); wav.set(part,at); at+=part.length; }
  let binary="";
  for(let i=0;i<wav.length;i+=8192)binary+=String.fromCharCode(...wav.subarray(i,i+8192));
  return btoa(binary);
}

export async function spokenReply(request,key,reply) {
  const r=await request("https://api.openai.com/v1/audio/speech",{
    method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
    body:JSON.stringify({model:"gpt-4o-mini-tts",voice:"coral",input:reply,response_format:"mp3"}),
    signal:AbortSignal.timeout(15000)
  });
  if (!r.ok) return null;
  const bytes=new Uint8Array(await r.arrayBuffer());
  if (!bytes.length || bytes.length>900000) return null;
  let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
