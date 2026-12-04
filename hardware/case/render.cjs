// Картинки корпуса из viewer.html (нужен сервер в корне репозитория: python3 -m http.server 8765).
//   node hardware/case/render.cjs <папка> [вид:части ...]
const { chromium } = require('playwright');
const path = require('path');

const OUT = path.resolve(process.argv[2] || 'renders');
const shots = process.argv.slice(3).length ? process.argv.slice(3) : [
  'iso:top,bottom,caps',
  'front:top,bottom,caps,m_joy',
  'back:top,bottom',
  'exploded:top,bottom,caps,m_board,m_tft,m_screen,m_oled,m_buttons,m_joy,m_esp32,m_battery,m_power',
  'inside:bottom,m_board,m_esp32,m_battery,m_power',
];
const VIEWS = { inside: 'yaw=-20&pitch=55' };

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const s of shots) {
    const [view, parts] = s.split(':');
    const hash = (VIEWS[view] ? VIEWS[view] : 'view=' + view) + '&parts=' + parts + '&render=1';
    await p.goto((process.env.BASE || 'http://localhost:8765/hardware/case/') + 'viewer.html?' + Date.now() + '#' + hash);
    await p.waitForFunction(() => window.renderReady === true, null, { timeout: 30000 });
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, view + '.png') });
  }
  console.log('готово', OUT, errs.length ? errs : '');
  await b.close();
})();
