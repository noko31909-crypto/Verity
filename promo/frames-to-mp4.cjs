// Собирает кадры скринкаста (promo/demo.cjs) в ровные 30 кадров/с: для каждого момента берётся последний пришедший кадр.
//   node promo/frames-to-mp4.cjs <папка-кадров> <выход.mp4>
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const DIR = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const FPS = 30;
const frames = JSON.parse(fs.readFileSync(path.join(DIR, 'frames.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(path.join(DIR, 'events.json'), 'utf8'));
const t0 = frames[0][0];
const end = events[events.length - 1][0] - t0;
const total = Math.round(end * FPS);
const tmp = OUT.replace(/\.mp4$/, '.part.mp4');

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
  '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
  '-r', String(FPS), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });

(async () => {
  let j = 0;
  for (let k = 0; k < total; k++) {
    const t = k / FPS;
    while (j + 1 < frames.length && frames[j + 1][0] - t0 <= t) j++;
    const buf = fs.readFileSync(path.join(DIR, frames[j][1]));
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  ff.on('close', code => {
    if (code !== 0) { console.error('ffmpeg завершился с кодом', code); process.exit(1); }
    fs.renameSync(tmp, OUT);
    const rel = events.map(([t, kind]) => [+(t - t0).toFixed(3), kind]);
    fs.writeFileSync(OUT.replace(/\.mp4$/, '.events.json'), JSON.stringify(rel));
    console.log('готово:', OUT, (total / FPS).toFixed(2), 'с');
  });
})();
