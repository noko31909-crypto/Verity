export function waveFile(samples) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const tag = (offset, text) => {
    for (let i=0; i<text.length; i++) view.setUint8(offset+i,text.charCodeAt(i));
  };
  tag(0,"RIFF"); view.setUint32(4,buffer.byteLength-8,true); tag(8,"WAVE");
  tag(12,"fmt "); view.setUint32(16,16,true); view.setUint16(20,1,true);
  view.setUint16(22,1,true); view.setUint32(24,16000,true); view.setUint32(28,32000,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true); tag(36,"data");
  view.setUint32(40,samples.byteLength,true);
  for (let i=0;i<samples.length;i++) view.setInt16(44+i*2,samples[i],true);
  return new Blob([buffer],{type:"audio/wav"});
}

export async function startVoiceCapture(signal, onReady) {
  const ctx = new AudioContext();
  let stream, recorder, source, timer, resolveClip, rejectClip;
  const clip = new Promise((resolve,reject) => { resolveClip=resolve; rejectClip=reject; });
  const abort = () => rejectClip(new Error("cancelled"));
  // Permission may resolve after the learner has left this exercise.
  const input = navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}})
    .then(s => {
      stream=s;
      if (signal.aborted || ctx.state === "closed") {
        s.getTracks().forEach(track=>track.stop());
        throw new Error("cancelled");
      }
    });
  signal.addEventListener("abort",abort,{once:true});
  if (signal.aborted) abort();
  try {
    timer=setTimeout(()=>rejectClip(new Error("microphone_timeout")),30000);
    const init = Promise.all([input,ctx.resume(),ctx.audioWorklet.addModule(new URL("voice-processor.js",document.baseURI))]);
    await Promise.race([init,clip]);
    clearTimeout(timer);
    signal.throwIfAborted();
    recorder = new AudioWorkletNode(ctx,"noxel-voice");
    recorder.port.onmessage = e => resolveClip(e.data);
    recorder.onprocessorerror = () => rejectClip(new Error("microphone"));
    source = ctx.createMediaStreamSource(stream);
    // The processor writes silence to its output; connecting it keeps capture active.
    source.connect(recorder).connect(ctx.destination);
    const stop = () => recorder.port.postMessage("stop");
    timer=setTimeout(stop,30000);
    stream.getAudioTracks()[0].onended=stop;
    onReady(stop);
    const samples=await clip;
    if (samples.length < 1600) throw new Error("too_short");
    return waveFile(samples);
  } finally {
    signal.removeEventListener("abort",abort);
    clearTimeout(timer);
    recorder?.port.close();
    recorder?.disconnect(); source?.disconnect();
    stream?.getTracks().forEach(track=>track.stop());
    await ctx.close().catch(()=>{});
  }
}
