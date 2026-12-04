// Минутный ролик Noxel: кадры собираются в hype.html по плану plan.json и снимаются кадр за кадром.
// Материалы лежат вне репозитория (рабочая папка): gen/ — клипы, музыка и голос из Higgsfield, ../ex и ../final — эксплейнер и запись демо,
// ../hw — просмотрщик корпуса со сборкой STL. Порядок: python3 extract.py → python3 sfx.py → node render.cjs out/video.mp4 → python3 mix.py → mux.
//   node render.cjs <out.mp4> [--stills t1,t2,...] [--from c --to c]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const out = process.argv[2];
const si = process.argv.indexOf('--stills');
const stills = si > 0 ? process.argv[si + 1].split(',').map(Number) : null;
const URL = 'http://localhost:8770/hype/hype.html';
const FPS = 30;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('pageerror', e.message));
  await p.goto(URL, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => window.ready);
  await p.waitForTimeout(300);
  if (stills) {
    fs.mkdirSync(out, { recursive: true });
    for (const t of stills) {
      const t0 = Date.now();
      await p.evaluate(t => window.renderAt(t), t);
      await p.screenshot({ path: path.join(out, `s${t}.jpg`), type: 'jpeg', quality: 92 });
      console.log('t', t, Date.now() - t0, 'ms');
    }
    await b.close();
    return;
  }
  const dur = await p.evaluate(() => window.DURATION);
  const fi = process.argv.indexOf('--from'), ti = process.argv.indexOf('--to');
  const f0 = fi > 0 ? Math.round(+process.argv[fi + 1] * FPS) : 0;
  const n = ti > 0 ? Math.round(+process.argv[ti + 1] * FPS) : Math.round(dur * FPS);
  const tmp = out.replace(/\.mp4$/, '.part.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(FPS), '-pix_fmt', 'yuv420p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = f0; i < n; i++) {
    await p.evaluate(t => window.renderAt(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`кадр ${i}/${n}, ${((Date.now() - t0) / 1000).toFixed(0)} с`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  await b.close();
  if (code === 0) { fs.renameSync(tmp, out); console.log('готово', out, n, 'кадров'); } else { console.error('ffmpeg exit', code); process.exit(1); }
})();
