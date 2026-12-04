const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {JSDOM} = require("jsdom");
const source = fs.readFileSync(require.resolve("../dist/voice.js"), "utf8");
const tick = () => new Promise(resolve => setImmediate(resolve));

async function arena(selected, dictation = false, respond = async () => { throw Error("unavailable"); }) {
  const dom = new JSDOM('<main id="page-content"></main>', {runScripts:"outside-only"});
  const w = dom.window;
  w.icon = () => "";
  w.AudioContext = w.AudioWorkletNode = class {};
  Object.defineProperty(w.navigator, "mediaDevices", {value:{getUserMedia(){}}});
  let recognition, recordings = 0;
  if (dictation) w.SpeechRecognition = class {
    start() { recognition = this; }
    abort() {}
  };
  w.NoxelCloud = {
    configured:true, discussionModel:async () => selected, discussWithModel:respond, requireLearner:async () => {},
    startVoiceCapture:async () => { recordings++; throw new Error("recording_service_unavailable"); }
  };
  w.eval(source + "\nrunVoice();");
  await tick();
  const el = selector => w.document.querySelector(selector);
  return {dom, el, recordings:() => recordings,
    async dictate(text) {
      el("#dictate").click(); recognition.onresult({resultIndex:0,results:[[{transcript:text}]]}); await tick();
    },
    async submit(text) {
      el("#idea").value = text;
      el("#voice-form").dispatchEvent(new w.Event("submit",{cancelable:true}));
      await tick();
    }
  };
}

test("Without any model, dictation preserves the idea and produces no tutor reply", async () => {
  const page = await arena(null,true);
  try {
    await page.dictate("What about two?");
    assert.equal(page.recordings(),0);
    assert.equal(page.el("#thread").textContent,"");
    assert.equal(page.el("#idea").value,"What about two?");
    assert.match(page.el("#voice-status").textContent,/No AI reply/);
  } finally { page.dom.window.close(); }
});

for (const model of ["openai","device","qwen"]) {
  test(model + " receives the current question, exercise and earlier conversation", async () => {
    const calls = [];
    const page = await arena(model,false,async (selected,topic,messages) => {
      assert.equal(selected,model);calls.push({topic,messages});
      return "Response to " + messages.at(-1).content;
    });
    try {
      await page.submit("Could both pieces be even?");
      await page.submit("What about two?");
      assert.match(calls[0].topic.problem,/Watermelon/);
      assert.match(calls[0].topic.problem,/2 → NO/);
      assert.deepEqual(Array.from(calls[1].messages,m=>m.role),["user","assistant","user"]);
      assert.equal(calls[1].messages[1].content,"Response to Could both pieces be even?");
      assert.match(page.el("#thread").textContent,/Response to What about two/);
      page.el("#problem").value="1";
      page.el("#problem").dispatchEvent(new page.dom.window.Event("change"));
      await page.submit("Is the limit ten letters?");
      assert.equal(calls[2].messages.length,1);
    } finally { page.dom.window.close(); }
  });
}

test("After a recording failure, dictation can still send the transcript to the chat model", async () => {
  const page = await arena("openai",true,async () => "Consider the two even parts.");
  try {
    page.el("#dictate").click();await tick();
    assert.equal(page.recordings(),1);
    await page.dictate("What happens at two?");
    assert.match(page.el("#thread").textContent,/Consider the two even parts/);
    assert.equal(page.recordings(),1);
  } finally { page.dom.window.close(); }
});

test("A failed model request leaves typed text available for retry",async () => {
  const page=await arena("openai");
  try {
    await page.submit("My draft");
    assert.equal(page.el("#idea").value,"My draft");
    assert.equal(page.el("#thread").textContent,"");
  } finally { page.dom.window.close(); }
});
