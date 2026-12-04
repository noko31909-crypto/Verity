// Демо-запись продукта для финального ролика: Playwright проходит сценарий в браузере,
// кадры приходят через CDP-скринкаст (страница 1280×720 в масштабе 1,5 = 1920×1080) и сохраняются на диск с метками времени.
// Запуск при открытом сервере в корне репозитория (python3 -m http.server 8765):
//   node promo/demo.cjs <папка-кадров>
// В папке появятся кадры f000001.jpg…, frames.json (время каждого кадра) и events.json (звуки и склейки).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(process.argv[2] || 'demo-frames');
const R = 'http://localhost:8765/';
fs.mkdirSync(DIR, { recursive: true });

(async () => {
  const b = await chromium.launch({ args: ['--force-device-scale-factor=1.5'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  await ctx.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const f = document.createElement('div');
      f.id = '__fade';
      f.style.cssText = 'position:fixed;inset:0;background:#1A0F2E;z-index:2147483645;pointer-events:none;transition:opacity .35s ease';
      document.documentElement.append(f);
      addEventListener('load', () => setTimeout(() => { f.style.opacity = '0'; }, 120));
      const c = document.createElement('div');
      c.id = '__cur';
      c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.6-3.6 6.9z" fill="#fff" stroke="#1A0F2E" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45))';
      document.documentElement.append(c);
      const s = document.createElement('style');
      s.textContent = '@keyframes __rip{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}';
      document.head.append(s);
    });
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));

  const frames = [];
  const events = [];
  let n = 0;
  const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    n++;
    const name = 'f' + String(n).padStart(6, '0') + '.jpg';
    fs.writeFileSync(path.join(DIR, name), Buffer.from(data, 'base64'));
    frames.push([metadata.timestamp, name]);
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });

  const wait = ms => p.waitForTimeout(ms);
  const mark = kind => events.push([Date.now() / 1000, kind]);
  let cx = 1060, cy = 560;

  const placeCursor = () => p.evaluate(([x, y]) => {
    const c = document.getElementById('__cur');
    if (c) { c.style.transition = 'none'; c.style.transform = `translate(${x - 5}px,${y - 2}px)`; }
  }, [cx, cy]);

  const cap = (text, sub) => p.evaluate(([t, s]) => {
    let el = document.getElementById('__cap');
    if (!el) {
      el = document.createElement('div');
      el.id = '__cap';
      el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483646;max-width:1120px;padding:12px 28px;border-radius:18px;background:rgba(20,10,46,.93);color:#FFEFD6;font:800 22px/1.3 Nunito,system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);border:2px solid #FFC466;pointer-events:none;transition:opacity .25s';
      document.documentElement.append(el);
    }
    el.replaceChildren();
    const a = document.createElement('div');
    a.textContent = t;
    el.append(a);
    if (s) {
      const c = document.createElement('div');
      c.textContent = s;
      c.style.cssText = 'font-weight:600;font-size:17px;color:#CBBDF5;margin-top:2px';
      el.append(c);
    }
  }, [text, sub || '']);

  const go = async (url, text, sub) => {
    await p.evaluate(() => { const f = document.getElementById('__fade'); if (f) f.style.opacity = '1'; }).catch(() => {});
    await wait(300);
    mark('cut');
    await p.goto(R + url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await placeCursor();
    if (text) await cap(text, sub);
    await wait(450);
  };

  const moveTo = async (x, y, ms = 520) => {
    await p.evaluate(([x, y, ms]) => {
      const c = document.getElementById('__cur');
      if (!c) return;
      c.style.transition = `transform ${ms}ms cubic-bezier(.22,1,.36,1)`;
      c.style.transform = `translate(${x - 5}px,${y - 2}px)`;
    }, [x, y, ms]);
    cx = x; cy = y;
    await wait(ms + 40);
  };

  const click = async target => {
    const el = typeof target === 'string' ? p.locator(target).first() : target.first();
    await el.scrollIntoViewIfNeeded();
    const bb = await el.boundingBox();
    const x = Math.round(bb.x + bb.width / 2), y = Math.round(bb.y + bb.height / 2);
    await moveTo(x, y);
    await p.evaluate(([x, y]) => {
      const r = document.createElement('div');
      r.style.cssText = `position:fixed;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border-radius:50%;border:3px solid #FFC466;z-index:2147483646;pointer-events:none;animation:__rip .5s ease-out forwards`;
      document.documentElement.append(r);
      setTimeout(() => r.remove(), 600);
    }, [x, y]);
    await el.click();
  };

  const opt = txt => p.locator('button.opt', { hasText: new RegExp('^\\d' + txt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') });

  // 1. лендинг
  await go('index.html', 'AlgoQuest — тренажёр по алгоритмам', 'Находит причину ошибки и тренирует именно её');
  await wait(3200);

  // 2. сценарий кейса в тренажёре
  await go('app.html', 'Сценарий кейса: три карточки по одной', '«Подтвердить» не работает, пока не выбран ответ');
  await wait(1600);
  await click(opt('5'));
  await cap('Карточка 1: x = 3, затем x = x + 2', 'Выбираем «5» и подтверждаем');
  await wait(700);
  await click('#primary'); mark('ok');
  await cap('Верно — Нокс радуется, BKT повышает навык', 'Конфетти и короткий звук на верный ответ');
  await wait(2000);
  await click('#primary');
  await wait(500);
  await cap('Карточка 2: сигнал «повторить 4 раза»', 'Выбираем «3» — типичная ошибка');
  await wait(900);
  await click(opt('3'));
  await wait(350);
  await click('#primary'); mark('bad');
  await cap('Нокс называет причину: ошибка на единицу', 'Пояснение из задания и подсказка под конкретное заблуждение');
  await wait(3600);
  const tr = p.locator('button', { hasText: /по шагам/i });
  if (await tr.count()) {
    await click(tr);
    await wait(400);
    await p.evaluate(() => document.querySelector('.trace').scrollIntoView({ block: 'center', behavior: 'smooth' }));
    await cap('«Покажи по шагам»: повторы 1, 2, 3, 4', 'Визуализатор считает сигналы на каждом шаге');
    await wait(900);
    for (let k = 0; k < 3; k++) {
      const nx = p.locator('.trace button', { hasText: 'Следующий шаг' });
      if (!(await nx.count())) break;
      await click(nx);
      await wait(650);
    }
    await wait(900);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await wait(500);
  }
  await click('#primary');
  await wait(400);
  await cap('Карточка 3: зачёт при балле ≥ 70', 'Выбираем «Зачёт»');
  await wait(700);
  await click(opt('Зачёт'));
  await wait(300);
  await click('#primary'); mark('ok');
  await wait(1200);
  await click('#primary');
  await cap('Результат: 2 из 3', 'История раундов, найденная причина и шкалы навыков BKT');
  await wait(3800);
  await click('#primary');
  await cap('Повтор № 1: только неверная карточка', 'Не все три, а только вопрос о сигналах');
  await wait(1500);
  await click(opt('4'));
  await wait(300);
  await click('#primary'); mark('ok');
  await wait(1100);
  await click('#primary'); mark('win');
  await cap('Все ошибки исправлены — тренировка завершена', 'Основная попытка осталась 2 из 3: проверки T1 и T2');
  await wait(3400);
  const fix = p.locator('#primary', { hasText: /Закрепить/ });
  if (await fix.count()) {
    await click(fix);
    await cap('«Закрепить»: новая задача под слабый навык', 'Задачу собрал генератор, ответ посчитан кодом');
    await wait(3600);
  }

  // 3. банк задач с подбором
  await go('tasks.html', '225 задач: сложность подстраивается под ученика', 'Все ответы проверены запуском в Python');
  await wait(1700);
  await click(opt('47'));
  await wait(300);
  await click('#primary'); mark('bad');
  await cap('Своя подсказка к каждому неверному варианту', '161 заблуждение — 161 подсказка');
  await wait(4000);
  await click('#primary');
  await cap('Следующая задача проверяет ту же ошибку', 'Подбор по заблуждению и самой слабой теме');
  await wait(3000);
  await click(opt('46'));
  await wait(300);
  await click('#primary'); mark('ok');
  await cap('Ошибка исправлена — знание темы растёт', 'Шкалы справа считает BKT');
  await wait(2600);

  // 4. уроки
  await p.evaluate(() => localStorage.setItem('algoquest-lessons', JSON.stringify([1, 2, 3, 4, 5, 6, 7])));
  await go('lessons.html', '18 видеоуроков на Python по 30 секунд', 'Прогресс, «Продолжить» и фильтры по уровням');
  await wait(1700);
  await click('.filters [data-f="Сложный уровень"]');
  await wait(1300);
  await click('.lcard[data-id="18"]');
  await cap('Урок 18: бинарный поиск', 'Подсветка строки, счётчики и вывод совпадают с настоящим Python');
  await wait(5500);
  await p.evaluate(() => { const r = document.getElementById('seek'); r.value = r.max * 0.86; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await wait(2500);

  // 5. 3D-мир
  await go('dist/map.html', '3D-мир: курс из 18 уроков по порядку', 'Практика, математика, профиль и рейтинг');
  await wait(4800);

  // 6. отчёт для учителя
  await go('report.html?demo', 'Отчёт для учителя', 'Знания по 18 темам, частые ошибки и следующий шаг');
  await wait(2800);
  await p.evaluate(() => window.scrollTo({ top: 380, behavior: 'smooth' }));
  await wait(3200);

  // 7. проверки и финал
  await go('test.html', 'Проверки: 33 автотеста в браузере', 'Плюс 225 задач, запущенных в Python, и 29 тестов 3D-тренажёра');
  await wait(3400);
  await go('index.html', 'AlgoQuest · github.com/noko31909-crypto/Verity', 'Сайт, тренажёр, задачи, уроки, отчёт и APK для Android');
  await wait(3300);
  mark('end');

  await cdp.send('Page.stopScreencast');
  await wait(200);
  fs.writeFileSync(path.join(DIR, 'frames.json'), JSON.stringify(frames));
  fs.writeFileSync(path.join(DIR, 'events.json'), JSON.stringify(events));
  console.log('кадров:', frames.length, 'длительность:', (events[events.length - 1][0] - frames[0][0]).toFixed(2), 'с');
  console.log('ошибки страниц:', errs);
  await b.close();
})();
