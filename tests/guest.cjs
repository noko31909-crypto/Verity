const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const tick = () => new Promise(resolve => setImmediate(resolve));

async function test() {
  let current = null, captcha = 0, signIns = 0, listener, activations = [];
  const auth = {
    getSession: async () => ({data:{session:current}}),
    signInAnonymously: async ({options}) => {
      assert.equal(options.captchaToken,"verified");
      signIns++;
      current = {access_token:"guest-token",user:{id:"guest-id",is_anonymous:true}};
      listener("SIGNED_IN",current);
      return {data:{session:current}};
    },
    onAuthStateChange: fn => {listener=fn;}
  };
  const ctx = {
    window:{NoxelConfig:{supabaseUrl:"https://test.invalid",publishableKey:"publishable"}},
    navigator:{onLine:true}, localStorage:{getItem:()=>null}, document:{getElementById:()=>null},
    NoxelStorage:{activate:id=>activations.push(id),owner:()=>""},
    offerLocalModel:()=>{}, startVoiceCapture:()=>{},
    createClient:()=>({auth}), hasCaptcha:()=>true, getCaptchaToken:async()=>{captcha++;await tick();return "verified";},
    setTimeout, AbortSignal, FormData, Blob, Event, console
  };
  ctx.window.addEventListener=()=>{};
  ctx.window.dispatchEvent=()=>{};
  ctx.fetch=async (url,opts)=>{
    assert.equal(opts.headers.Authorization,"Bearer guest-token");
    return Response.json({reply:"Ask about two."});
  };
  const source=fs.readFileSync("src/cloud.js","utf8").replace(/^import .*;\n/gm,"");
  vm.runInNewContext(source,ctx);
  const cloud=ctx.window.NoxelCloud;
  await Promise.all([cloud.requireLearner(),cloud.requireLearner()]);
  assert.equal(signIns,1);assert.equal(captcha,1);
  assert(!activations.includes("guest-id"),"A guest must not switch the local progress namespace");
  const answer=await cloud.discuss({domain:"math",problem:"2 + 2"},[{role:"user",content:"Why?"}],"en");
  assert.equal(answer,"Ask about two.");
  assert.equal(signIns,1);
  current={access_token:"member-token",user:{id:"member-id",email:"learner@example.test"}};
  listener("SIGNED_IN",current);
  assert(activations.includes("member-id"));
  assert.equal((await cloud.requireLearner()).access_token,"member-token");
}
test().then(()=>console.log("Guest session, concurrency, captcha, progress namespace and member sign-in passed.")).catch(error=>{console.error(error);process.exitCode=1;});
