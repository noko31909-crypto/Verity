const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {JSDOM} = require("jsdom");
const source = fs.readFileSync(require.resolve("../dist/voice.js"), "utf8");

async function arena(provider, browserSpeech) {
  const dom = new JSDOM('<main id="page-content"></main>', {runScripts:"outside-only"});
  const w = dom.window;
  w.icon = () => "";
  w.AudioContext = w.AudioWorkletNode = class {};
  Object.defineProperty(w.navigator, "mediaDevices", {value:{getUserMedia(){}}});
  let recognition, recordings = 0;
  if (browserSpeech) w.SpeechRecognition = class {
    start() { recognition = this; }
    abort() {}
  };
  w.NoxelCloud = {
    configured:true, recordedVoiceAvailable:async () => provider, requireLearner:async () => {},
    startVoiceCapture:async () => { recordings++; throw new Error("recording_service_unavailable"); }
  };
  w.eval(source + "\nrunVoice();");
  await new Promise(resolve => setImmediate(resolve));
  return {
    dom, el:selector => w.document.querySelector(selector),
    dictate:text => recognition.onresult({resultIndex:0,results:[[{transcript:text}]]}),
    recordings:() => recordings
  };
}

test("Without the provider a dictated idea receives a labeled problem hint", async () => {
  const page = await arena(false, true);
  try {
    page.el("#dictate").click();
    page.dictate("I should check whether the weight is even");
    assert.equal(page.recordings(), 0);
    assert.match(page.el("#thread").textContent, /weight is even/);
    assert.match(page.el("#thread").textContent, /Local hint/);
  } finally { page.dom.window.close(); }
});

test("Unsupported dictation leaves the typed conversation usable", async () => {
  const page = await arena(false, false);
  try {
    assert.equal(page.el("#dictate").disabled,true);
    page.el("#idea").value = "Consider two";
    page.el("#voice-form").dispatchEvent(new page.dom.window.Event("submit",{cancelable:true}));
    assert.match(page.el("#thread").textContent, /Consider two/);
    assert.match(page.el("#thread").textContent, /Local hint/);
  } finally { page.dom.window.close(); }
});

test("If cloud recording fails the next click can use browser dictation", async () => {
  const page = await arena(true, true);
  try {
    page.el("#dictate").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(page.recordings(),1);
    page.el("#dictate").click();
    page.dictate("What happens at two?");
    assert.match(page.el("#thread").textContent, /What happens at two/);
    assert.equal(page.recordings(),1);
  } finally { page.dom.window.close(); }
});
