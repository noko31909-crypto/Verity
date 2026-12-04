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
