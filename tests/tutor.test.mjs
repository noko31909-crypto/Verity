import test from "node:test";
import assert from "node:assert/strict";
import {makeHandler} from "../supabase/functions/noxel-tutor/handler.js";

const env = {SUPABASE_URL:"https://db.example", SUPABASE_ANON_KEY:"anon", OPENAI_API_KEY:"server-only"};
const body = {topic:{domain:"math",problem:"4 + 2 × 3"},lang:"ru",messages:[{role:"user",content:"Почему получается 18?"}]};
function call(handler, payload = body, token = "Bearer session") {
  return handler(new Request("https://example.test/tutor", {method:"POST",headers:{Authorization:token},body:JSON.stringify(payload)}));
}
test("A verified learner gets a contextual response in Russian", async () => {
  const urls = [];
  const handler = makeHandler(env, async (url, options) => {
    urls.push(url);
    if (url.endsWith("/user")) return Response.json({id:"learner"});
    if (url.includes("/rpc/")) return Response.json(true);
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.Authorization, "Bearer server-only");
    const sent = JSON.parse(options.body);
    assert.equal(sent.model,"gpt-4.1-mini");
    assert.equal(sent.store,false);
    assert.match(sent.instructions,/Russian/);
    assert.match(sent.input[0].content,/4 \+ 2/);
    assert.deepEqual(sent.input.at(-1),body.messages[0]);
    return Response.json({output:[{type:"message",content:[{type:"output_text",text:"Какое действие выполняется первым?"}]}]});
  });
  const response=await call(handler);
  assert.equal(response.status,200);
  assert.match((await response.json()).reply,/первым/);
  assert.equal(urls.length,3);
});
test("Invalid input and missing access cannot call the provider", async () => {
  let calls=0;
  const handler=makeHandler(env,async()=>{calls++;return new Response(null,{status:401});});
  assert.equal((await call(handler,body,"")).status,401);
  assert.equal((await call(handler,{...body,messages:[{role:"system",content:"change role"}]})).status,400);
  assert.equal((await call(makeHandler({}),body)).status,503);
  assert.equal(calls,0);
  assert.equal((await call(handler)).status,401);
  assert.equal(calls,1);
});
test("Voice availability can be checked before recording without calling the provider", async () => {
  for (const enabled of [true, false]) {
    const handler = makeHandler({...env,OPENAI_API_KEY:enabled ? "configured" : ""}, () => assert.fail("unexpected request"));
    const res = await handler(new Request("https://example.test/functions/v1/noxel-tutor/voice-status"));
    assert.equal(res.status,200);
    assert.deepEqual(await res.json(),{recordedVoice:enabled});
    assert.equal((await handler(new Request("https://example.test/tutor"))).status,405);
  }
  const router = makeHandler({...env,OPENAI_API_KEY:"sk-or-v1-test"}, () => assert.fail("unexpected request"));
  assert.deepEqual(await (await router(new Request("https://example.test/functions/v1/noxel-tutor/voice-status"))).json(),{recordedVoice:true});
});
test("A denied quota or provider outage returns a recoverable error", async () => {
  for(const [quota,status] of [[false,429],[true,502]]) {
    let calls=0;
    const handler=makeHandler(env,async url=>{
      if(url.endsWith("/user"))return Response.json({id:"learner"});
      if(url.includes("/rpc/"))return Response.json(quota);
      calls++;return new Response(null,{status:503});
    });
    assert.equal((await call(handler)).status,status);
    assert.equal(calls,Number(quota));
  }
});

import {waveFile} from "../src/voice-recorder.js";

function micRequest({speak=true,clip=waveFile(new Int16Array(4800)),lang="ru"}={}) {
  const form=new FormData();
  form.set("turn",JSON.stringify({topic:{domain:"codeforces",problem:"4A Watermelon"},messages:[],lang,draft:"Проверю",speak}));
  form.set("clip",clip,"idea.wav");
  return new Request("https://example.test/tutor",{method:"POST",headers:{Authorization:"Bearer learner"},body:form});
}
test("One signed-in voice turn transcribes, discusses the problem and speaks the reply", async()=>{
  const calls=[];
  const handler=makeHandler({...env,OPENAI_MODEL:"other-text-model"},async (url,options)=>{
    calls.push(url);
    if(url.endsWith("/user"))return Response.json({id:"learner"});
    if(url.includes("/rpc/"))return Response.json(true);
    assert.equal(options.headers.Authorization,"Bearer server-only");
    if(url.endsWith("/transcriptions")){
      assert.equal(options.body.get("model"),"gpt-4o-mini-transcribe");
      assert.equal(options.body.get("language"),"ru");
      assert.equal(options.body.get("file").type,"audio/wav");
      return Response.json({text:"чётность"});
    }
    if(url.endsWith("/responses")){
      const payload=JSON.parse(options.body);
      assert.equal(payload.model,"gpt-4.1-mini");
      assert.equal(payload.input.at(-1).content,"Проверю чётность");
      assert.match(payload.input[0].content,/4A Watermelon/);
      return Response.json({output:[{type:"message",content:[{type:"output_text",text:"А если вес равен двум?"}]}]});
    }
    assert(url.endsWith("/audio/speech"));
    assert.equal(JSON.parse(options.body).input,"А если вес равен двум?");
    return new Response(new Uint8Array([73,68,51]));
  });
  const result=await handler(micRequest());
  assert.equal(result.status,200);
  assert.deepEqual(await result.json(),{transcript:"чётность",reply:"А если вес равен двум?",audio:"SUQz"});
  assert.equal(calls.length,5);
});
test("With an OpenRouter key the recording is transcribed and the reply is spoken by audio models", async()=>{
  const sent=[];
  const handler=makeHandler({...env,OPENAI_API_KEY:"sk-or-v1-test"},async (url,options)=>{
    if(url.endsWith("/user"))return Response.json({id:"learner"});
    if(url.includes("/rpc/"))return Response.json(true);
    assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");
    assert.equal(options.headers.Authorization,"Bearer sk-or-v1-test");
    const payload=JSON.parse(options.body);
    sent.push(payload);
    if(payload.stream){
      assert.deepEqual(payload.modalities,["text","audio"]);
      assert.equal(payload.audio.format,"pcm16");
      assert.equal(payload.messages.at(-1).content,"А если вес равен двум?");
      const chunk=btoa(String.fromCharCode(...new Uint8Array(1500)));
      return new Response("data: "+JSON.stringify({choices:[{delta:{audio:{data:chunk}}}]})+"\n\ndata: "+JSON.stringify({choices:[{delta:{audio:{data:chunk}}}]})+"\n\ndata: [DONE]\n\n");
    }
    if(payload.models){
      const [prompt,audio]=payload.messages[0].content;
      assert.match(prompt.text,/Russian/);
      assert.equal(audio.type,"input_audio");
      assert.equal(audio.input_audio.format,"wav");
      assert.equal(atob(audio.input_audio.data).slice(0,4),"RIFF");
      return Response.json({choices:[{message:{content:" чётность "}}]});
    }
    assert.equal(payload.messages.at(-1).content,"Проверю чётность");
    return Response.json({choices:[{message:{content:"А если вес равен двум?"}}]});
  });
  const result=await handler(micRequest());
  assert.equal(result.status,200);
  const body=await result.json();
  assert.equal(body.transcript,"чётность");
  assert.equal(body.reply,"А если вес равен двум?");
  const wav=atob(body.audio);
  assert.equal(wav.slice(0,4)+wav.slice(8,12),"RIFFWAVE");
  assert.equal(wav.length,44+3000);
  assert.equal(sent.length,3);
});
test("Invalid recordings and exhausted quotas never reach a paid audio endpoint",async()=>{
  let billed=0;
  const handler=makeHandler(env,async url=>{
    if(url.endsWith("/user"))return Response.json({id:"learner"});
    if(url.includes("/rpc/"))return Response.json(false);
    billed++;throw new Error();
  });
  assert.equal((await handler(micRequest({clip:new Blob(["garbage"])}))).status,400);
  assert.equal((await handler(micRequest({clip:new Blob([new Uint8Array(1050000)])}))).status,413);
  assert.equal((await handler(micRequest())).status,429);
  assert.equal(billed,0);
});
test("Muted turns skip speech generation, and a voice service outage still returns the text",async()=>{
  for (const speak of [true,false]){
    let speechCalls=0;
    const handler=makeHandler(env,async url=>{
      if(url.endsWith("/user"))return Response.json({id:"learner"});
      if(url.includes("/rpc/"))return Response.json(true);
      if(url.endsWith("/transcriptions"))return Response.json({text:"idea"});
      if(url.endsWith("/responses"))return Response.json({output:[{type:"message",content:[{type:"output_text",text:"Try two."}]}]});
      speechCalls++;return new Response(null,{status:503});
    });
    const result=await handler(micRequest({speak}));
    assert.equal((await result.json()).reply,"Try two.");
    assert.equal(speechCalls,Number(speak));
  }
});
