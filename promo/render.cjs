// Кадр за кадром снимает promo/explainer.html в MP4 (1920×1080, 30 к/с).
// node promo/render.cjs <выход.mp4> [первый кадр] [последний кадр]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const out = process.argv[2] || 'explainer.mp4';
  const tmp = out.replace(/\.mp4$/, '') + '.part.mp4';
  const page = 'file://' + path.resolve(__dirname, 'explainer.html');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(page);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 30000 });
  const total = Math.round(await p.evaluate(() => window.DURATION) * 30);
  const from = +(process.argv[3] || 0), to = Math.min(total - 1, +(process.argv[4] || total - 1));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', tmp]);
  const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  for (let f = from; f <= to; f++) {
    await p.evaluate(t => window.renderAt(t), f / 30);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  fs.renameSync(tmp, out);
  console.log('ok', out, from, to);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
