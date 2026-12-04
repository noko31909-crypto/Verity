// Финальная карточка ролика поверх клипа с Ноксом (прозрачный PNG 1920×1080): node promo/final/card.cjs <card.png>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'card.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.resolve(process.argv[2] || 'card.png'), omitBackground: true });
  await b.close();
})();
