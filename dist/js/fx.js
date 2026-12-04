// Звук и конфетти для тренажёра и страницы задач.
// Звук синтезируется Web Audio (без файлов), выключается кнопкой и запоминается в браузере.
// Конфетти не показываем, если в системе включено «уменьшить движение».
(function (root) {
  'use strict';
  const KEY = 'algoquest-sound';
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* приватный режим */ }

  const reduce = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // [частота, сдвиг от начала, длительность] — короткие мелодии на 2–4 ноты
  const TUNES = {
    ok: [[784, 0, 0.14], [1175, 0.09, 0.24]],
    bad: [[330, 0, 0.16], [247, 0.11, 0.28]],
    win: [[523, 0, 0.16], [659, 0.1, 0.16], [784, 0.2, 0.16], [1047, 0.3, 0.45]],
    tick: [[880, 0, 0.12]]
  };

  function tone(freq, start, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(ctx.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  function sound(kind) {
    if (muted) return;
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return;
      ctx = ctx || new Ctx();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.01;
      const type = kind === 'bad' ? 'square' : 'triangle';
      const vol = kind === 'bad' ? 0.04 : 0.12;
      (TUNES[kind] || TUNES.tick).forEach(([f, at, d]) => tone(f, t + at, d, type, vol));
    } catch (e) { /* звук необязателен */ }
  }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* приватный режим */ }
  }

  // big = true — залп с двух сторон в конце тренировки, иначе небольшой взрыв в центре
  function confetti(big) {
    if (reduce() || !document.body) return;
    const c = document.createElement('canvas');
    c.className = 'fx-confetti';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.append(c);
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const W = (c.width = Math.round(root.innerWidth * dpr));
    const H = (c.height = Math.round(root.innerHeight * dpr));
    const g = c.getContext('2d');
    if (!g) { c.remove(); return; }
    const colors = ['#FF8A1F', '#FFC466', '#5fe3a1', '#6E4AE2', '#FFEFD6', '#ff6b81'];
    const lite = document.documentElement.classList.contains('lite');
    const n = Math.round((big ? 160 : 70) * (lite ? 0.5 : 1));
    const parts = [];
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      parts.push({
        x: big ? (left ? 0 : W) : W / 2,
        y: big ? H * 0.8 : H * 0.55,
        vx: (big ? (left ? 1 : -1) * (5 + Math.random() * 11) : (Math.random() - 0.5) * 18) * dpr,
        vy: -(10 + Math.random() * (big ? 15 : 9)) * dpr,
        w: (6 + Math.random() * 6) * dpr,
        h: (8 + Math.random() * 9) * dpr,
        a: Math.random() * 6.28,
        va: (Math.random() - 0.5) * 0.32,
        color: colors[i % colors.length]
      });
    }
    const t0 = performance.now(), life = big ? 2600 : 1500;
    function frame(now) {
      const k = (now - t0) / life;
      g.clearRect(0, 0, W, H);
      if (k >= 1) { c.remove(); return; }
      g.globalAlpha = Math.min(1, (1 - k) * 2.5);
      for (const p of parts) {
        p.vy += 0.45 * dpr; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy; p.a += p.va;
        g.setTransform(Math.cos(p.a), Math.sin(p.a), -Math.sin(p.a), Math.cos(p.a), p.x, p.y);
        g.fillStyle = p.color;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.a * 1.7)));
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      root.requestAnimationFrame(frame);
    }
    root.requestAnimationFrame(frame);
  }

  root.FX = { sound, confetti, setMuted, get muted() { return muted; } };
})(this);
