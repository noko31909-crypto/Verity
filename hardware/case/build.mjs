// Корпус AlgoQuest-пульта: node hardware/case/build.mjs → out/*.stl и out/manifest.json для просмотрщика.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { P } from './params.mjs';
import { V, box, cyl, cone, prism, loft, rrect, roundedSlab, group, toSTL } from './csg.mjs';

// необязательные аргументы: режим батареи (below | back) и папка вывода
if (process.argv[2]) P.power.battery = process.argv[2];
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
fs.mkdirSync(OUT, { recursive: true });

const S = P.shell, B = P.board, J = P.joy, W = P.power;
const zGlass = Math.max(P.tft.top, P.oled.top);
const zPi = zGlass + S.panelGap;                // внутренняя поверхность панели
const zPo = zPi + S.panel;                      // лицевая поверхность корпуса
const zLow = -B.t - P.back.depth;               // самая низкая точка электроники сзади
const zFi = zLow - 0.6;                         // пол изнутри
const zFo = zFi - S.floor;                      // дно снаружи
const zSplit = -B.t - 0.2;                      // плоскость разъёма: чуть ниже перфоплаты
const rect = (cx, cy, w, h) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 });
const grow = (r, d) => ({ x0: r.x0 - d, x1: r.x1 + d, y0: r.y0 - d, y1: r.y1 + d });
const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// ---------- что лежит внутри ----------
const boardR = rect(0, 0, B.w, B.h);
const joyR = rect(J.cx, J.cy, J.pcb[0], J.pcb[1]);
const holderR = W.battery === 'below'
  ? rect(W.holderAt?.[0] ?? 22, -B.h / 2 - S.margin - W.holder[1] / 2 - 0.5, W.holder[0], W.holder[1])
  : rect(W.holderAt?.[0] ?? 23, W.holderAt?.[1] ?? -B.h / 2 + W.holder[1] / 2 + 4, W.holder[0], W.holder[1]);
const zFloorBack = W.battery === 'back' ? Math.min(zFi, -B.t - 4 - W.holder[2] - 0.4) : zFi;
const zF = { inner: Math.min(zFi, zFloorBack), outer: Math.min(zFi, zFloorBack) - S.floor };

// Внутренний контур: всё содержимое + зазор; потом место под винты.
const content = [boardR, joyR, ...(W.battery === 'below' ? [holderR] : [])];
let inner = content.reduce((a, r) => ({ x0: Math.min(a.x0, r.x0), x1: Math.max(a.x1, r.x1), y0: Math.min(a.y0, r.y0), y1: Math.max(a.y1, r.y1) }), { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 });
inner = grow(inner, S.margin);

// Бобышки винтов: в углах, где нет плат; если места нет — расширяем корпус справа.
const br = S.screw.boss / 2;
const keepOut = [grow(boardR, 0.6), grow(joyR, 0.6), ...(W.battery === 'below' ? [grow(holderR, 0.6)] : [])];
function fits(x, y) {
  const r = rect(x, y, 2 * br, 2 * br);
  if (r.x0 < inner.x0 || r.x1 > inner.x1 || r.y0 < inner.y0 || r.y1 > inner.y1) return false;
  return !keepOut.some(k => hit(k, r));
}
function place(cornerX, cornerY) {
  // ищем ближайшее к углу свободное место по сетке 0,5 мм
  const sx = Math.sign(cornerX - (inner.x0 + inner.x1) / 2), sy = Math.sign(cornerY - (inner.y0 + inner.y1) / 2);
  for (let d = 0; d < 60; d += 0.5) for (let e = 0; e <= d; e += 0.5) {
    for (const [ax, ay] of [[e, d - e], [d - e, e]]) {
      const x = cornerX - sx * (br + ax), y = cornerY - sy * (br + ay);
      if (fits(x, y)) return [x, y];
    }
  }
  return null;
}
let bosses;
for (let extra = 0; extra < 20; extra += 0.5) {
  const cand = [place(inner.x0, inner.y1), place(inner.x1, inner.y1), place(inner.x0, inner.y0), place(inner.x1, inner.y0)];
  if (cand.every(Boolean)) { bosses = cand; break; }
  inner.x1 += 0.5;
}
if (!bosses) throw new Error('Нет места под винты');

const outer = grow(inner, S.wall);
const OW = outer.x1 - outer.x0, OH = outer.y1 - outer.y0, OCX = (outer.x0 + outer.x1) / 2, OCY = (outer.y0 + outer.y1) / 2;
const IW = inner.x1 - inner.x0, IH = inner.y1 - inner.y0;

// ---------- оболочка ----------
const shellOuter = roundedSlab(OCX, OCY, OW, OH, S.corner, zF.outer, zPo, S.filletBottom, S.filletTop, 10, 6);
const cavity = prism(rrect(OCX, OCY, IW, IH, Math.max(0.5, S.corner - S.wall), 10), zF.inner, zPi);
let body = shellOuter.subtract(cavity);

// окна дисплеев
const windows = [];
const chamfer = 0.8;
function windowAt(cx, cy, w, h) {
  const r = 0.6;
  // окно + фаска снаружи (усечённая пирамида); перекрывающиеся резаки объединяем честно
  const ring = (d, z) => rrect(cx, cy, w + 2 * d, h + 2 * d, r + d, 4).map(([x, y]) => [x, y, z]);
  windows.push(prism(rrect(cx, cy, w, h, r, 4), zPi - 1, zPo + 1).union(loft([ring(0, zPo - chamfer), ring(chamfer + 0.01, zPo + 0.01), ring(chamfer + 0.01, zPo + 1)])));
}
const T = P.tft;
windowAt(T.cx + T.aaOff[0], T.cy + T.aaOff[1], T.aa[0] + 2 * T.winMargin, T.aa[1] + 2 * T.winMargin);
for (const o of P.oled.items) windowAt(o.cx + P.oled.aaOff[0], o.cy + P.oled.aaOff[1], P.oled.aa[0] + 2 * P.oled.winMargin, P.oled.aa[1] + 2 * P.oled.winMargin);

// кнопки
const Bt = P.buttons, cap = Bt.cap;
const holeD = Bt.mode === 'caps' ? cap.d + 2 * cap.clear : Bt.body - 2;
const D = Bt.dpad;
const dcx = Bt.items.reduce((a, b) => a + b.cx, 0) / Bt.items.length, dcy = Bt.items.reduce((a, b) => a + b.cy, 0) / Bt.items.length;
// крест: два скруглённых бруска; grow — увеличение контура со всех сторон
const cross = (g, z0, z1) => prism(rrect(dcx, dcy, 2 * D.arm + 2 * g, D.width + 2 * g, 2 + g, 6), z0, z1)
  .union(prism(rrect(dcx, dcy, D.width + 2 * g, 2 * D.arm + 2 * g, 2 + g, 6), z0, z1));
let crossIdx = -1;
if (Bt.mode === 'dpad') { crossIdx = windows.length; windows.push(cross(D.clear, zPi - 1, zPo + 1)); }
else for (const b of Bt.items) {
  windows.push(cyl(b.cx, b.cy, holeD / 2, zPi - 1, zPo + 1, 48, true).union(cone(b.cx, b.cy, holeD / 2, holeD / 2 + 0.6, zPo - 0.6, zPo + 0.01, 48)));
}
// джойстик
const jx = J.cx + J.stickOff[0], jy = J.cy + J.stickOff[1];
windows.push(cyl(jx, jy, J.hole / 2, zPi - 1, zPo + 1, 64, true).union(cone(jx, jy, J.hole / 2, J.hole / 2 + 1.2, zPo - 1.2, zPo + 0.01, 64)));
// карман под фланец колпачка, если толкатель почти упирается в панель
const flangeRoom = zPi - Bt.top;
const capPocket = Bt.mode === 'caps' ? Math.min(S.panel - 0.8, Math.max(0, cap.flangeT + 0.25 - flangeRoom)) : 0;
if (capPocket > 0) for (const b of Bt.items) windows.push(cyl(b.cx, b.cy, cap.flange / 2 + 0.4, zPi - 1, zPi + capPocket, 48, true));
// под крестовину: карман под фланец с запасом на наклон
const dpadPocket = Bt.mode === 'dpad' ? Math.min(S.panel - 0.8, Math.max(0, D.flangeT + 0.8 - flangeRoom)) : 0;
let dpadCut = null;
if (Bt.mode === 'dpad') { dpadCut = windows[crossIdx].union(cross(D.clear + D.flange + 0.4, zPi - 1, zPi + dpadPocket)); windows[crossIdx] = dpadCut; }
// тонкая канавка вокруг экранов (1 мм × 0,6 мм): печатается лицом вниз без поддержек
{
  const xs = [T.cx - T.pcb[0] / 2, ...P.oled.items.map(o => o.cx + P.oled.pcb[0] / 2)];
  const ys = [T.cy - T.pcb[1] / 2 + 2, T.cy + T.pcb[1] / 2 - 2, ...P.oled.items.flatMap(o => [o.cy - P.oled.pcb[1] / 2, o.cy + P.oled.pcb[1] / 2])];
  const bx0 = Math.min(...xs) - 1.5, bx1 = Math.max(...xs) + 1.5, by0 = Math.min(...ys) - 1.0, by1 = Math.max(...ys) + 1.0;
  const gcx = (bx0 + bx1) / 2, gcy = (by0 + by1) / 2;
  windows.push(prism(rrect(gcx, gcy, bx1 - bx0 + 1, by1 - by0 + 1, 4.5, 8), zPo - 0.6, zPo + 1)
    .subtract(prism(rrect(gcx, gcy, bx1 - bx0 - 1, by1 - by0 - 1, 3.5, 8), zPo - 1, zPo + 2)));
}
// канавка обходит окна: её вычитаем отдельно, остальные резаки между собой не пересекаются
const bezel = windows.pop();
body = body.subtract(group(windows)).subtract(bezel);

// ---------- внутренние детали верхней половины ----------
const topParts = [];
// бортики вокруг окон: упираются в стекло, держат модули и не пускают свет
function baffle(cx, cy, w, h, zGlassTop) {
  const len = zPi - zGlassTop - 0.15;
  if (len < 0.4) return null;
  const outerR = prism(rrect(cx, cy, w + 2.4, h + 2.4, 1.2, 4), zGlassTop + 0.15, zPi + 0.01);
  return outerR.subtract(prism(rrect(cx, cy, w, h, 0.6, 4), zGlassTop, zPi + 0.5));
}
topParts.push(baffle(T.cx + T.aaOff[0], T.cy + T.aaOff[1], T.aa[0] + 2 * T.winMargin, T.aa[1] + 2 * T.winMargin, T.top));
for (const o of P.oled.items) topParts.push(baffle(o.cx + P.oled.aaOff[0], o.cy + P.oled.aaOff[1], P.oled.aa[0] + 2 * P.oled.winMargin, P.oled.aa[1] + 2 * P.oled.winMargin, P.oled.top));
// направляющие колпачков кнопок (если хватает места под панелью)
if (Bt.mode === 'caps' && capPocket === 0) for (const b of Bt.items) {
  const gTop = zPi + 0.01, gBot = Math.max(Bt.top + cap.flangeT + 0.6, zPi - 3);
  if (gTop - gBot > 0.6) topParts.push(cyl(b.cx, b.cy, holeD / 2 + 1.2, gBot, gTop, 48).subtract(cyl(b.cx, b.cy, holeD / 2, gBot - 1, gTop + 1, 48, true)));
}
// стойки платы джойстика: от панели до его платы, винты M3 снизу
const jzTop = J.z;
const joyPosts = [];
for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const x = J.cx + sx * J.holes.dx / 2, y = J.cy + sy * J.holes.dy / 2;
  const post = cyl(x, y, 3.0, jzTop, zPi + 0.01, 32).subtract(cyl(x, y, S.screw.d / 2, jzTop - 1, jzTop + 7, 24, true));
  // не залезаем в отверстие панели
  if (Math.hypot(x - jx, y - jy) > J.hole / 2 + 3.2) joyPosts.push(post);
}
topParts.push(...joyPosts);
// прижимы перфоплаты сверху: по краям, где нет модулей
const pressPts = P.press ?? [[-B.w / 2 + 3, B.h / 2 - 3], [-B.w / 2 + 3, -B.h / 2 + 3], [B.w / 2 - 3, B.h / 2 - 3], [B.w / 2 - 3, -B.h / 2 + 3]];
for (const [x, y] of pressPts) topParts.push(cyl(x, y, 1.8, 0.05, zPi + 0.01, 24));
// бобышки верхней половины
for (const [x, y] of bosses) topParts.push(cyl(x, y, br, zSplit, zPi + 0.01, 40).subtract(cyl(x, y, S.screw.d / 2, zSplit - 1, zPi - 1.5, 24, true)));

// ---------- нижняя половина: дно, отсеки, вырезы ----------
const botParts = [];
const cut = [];
// бобышки нижней половины: сквозное отверстие и потай под головку
for (const [x, y] of bosses) {
  botParts.push(cyl(x, y, br, zF.inner - 0.01, zSplit - 0.15, 40));
  cut.push(cyl(x, y, S.screw.clear / 2, zF.outer - 1, zSplit + 1, 24, true).union(cyl(x, y, S.screw.head / 2, zF.outer - 1, zF.outer + S.screw.headH, 32, true)));
}
// опоры перфоплаты снизу (под края платы)
for (const [x, y] of pressPts) botParts.push(cyl(x, y, 1.8, zF.inner - 0.01, -B.t - 0.05, 24));
// держатель 18650: рамка-ловитель
{
  const r = holderR, h = 1.8, t = 1.2;
  const z0 = zF.inner - 0.01, z1 = zF.inner + h;
  const frame = box(r.x0 - t - 0.3, r.y0 - t - 0.3, z0, r.x1 + t + 0.3, r.y1 + t + 0.3, z1).subtract(box(r.x0 - 0.3, r.y0 - 0.3, z0 - 1, r.x1 + 0.3, r.y1 + 0.3, z1 + 1));
  botParts.push(frame);
}
// вырезы в нижней стенке: micro-USB ESP32
const yBottomWall = inner.y0;
const U = P.back.esp32Usb;
const usbBelow = W.battery === 'below' && U.x > holderR.x0 - 6 && U.x < holderR.x1 + 6;
cut.push(box(U.x - U.w / 2, outer.y0 - 1, U.z - U.h / 2, U.x + U.w / 2, (usbBelow ? -B.h / 2 : yBottomWall) + S.wall + 0.5, U.z + U.h / 2));
// TP4056: Type-C в нижней стенке
const tp = P.power.tp4056;
const tpAt = W.tpAt ?? [inner.x0 + 1 + tp[1] / 2, yBottomWall + tp[0] / 2];
botParts.push((() => {
  const r = rect(tpAt[0], tpAt[1], tp[1], tp[0]);
  const z0 = zF.inner - 0.01, z1 = zF.inner + 2.0;
  return box(r.x0 - 1.5, r.y0 + 0.01, z0, r.x1 + 1.5, r.y1 + 1.5, z1).subtract(box(r.x0 - 0.2, r.y0 - 1, z0 - 1, r.x1 + 0.2, r.y1 + 0.2, z1 + 1));
})());
const tcZ = zF.inner + 1.1 + 1.65;
cut.push(box(tpAt[0] - 4.8, outer.y0 - 1, tcZ - 1.9, tpAt[0] + 4.8, yBottomWall + 0.5, tcZ + 1.9).union(box(tpAt[0] - 6.5, outer.y0 - 1, tcZ - 3.4, tpAt[0] + 6.5, outer.y0 + 1.0, tcZ + 3.4)));
// выключатель SS12D00 в нижней стенке рядом с Type-C
const swAt = W.swAt ?? [tpAt[0] + tp[1] / 2 + 8, yBottomWall];
const sw = W.sw;
{
  const z0 = zF.inner - 0.01, zc = zF.inner + sw.body[2] / 2 + 0.2;
  const cradle = box(swAt[0] - sw.body[0] / 2 - 1.2, swAt[1] + 0.01, z0, swAt[0] + sw.body[0] / 2 + 1.2, swAt[1] + sw.body[1] + 1.2, zc + sw.body[2] / 2)
    .subtract(box(swAt[0] - sw.body[0] / 2 - 0.15, swAt[1] - 1, z0 - 1, swAt[0] + sw.body[0] / 2 + 0.15, swAt[1] + sw.body[1] + 0.15, zc + sw.body[2]));
  botParts.push(cradle);
  cut.push(box(swAt[0] - (sw.lever[0] + sw.travel) / 2 - 0.3, outer.y0 - 1, zc - sw.lever[2] / 2 - 0.4, swAt[0] + (sw.lever[0] + sw.travel) / 2 + 0.3, yBottomWall + 0.5, zc + sw.lever[2] / 2 + 0.4));
}
// логотип на дне: звезда AlgoQuest
{
  const s = 9, pts = [];
  for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? s * 0.32 : s; pts.push([OCX + r * Math.cos(a), OCY + r * Math.sin(a)]); }
  let star = null;
  for (let i = 0; i < 8; i++) {
    const tri = prism([[OCX, OCY], pts[i], pts[(i + 1) % 8]], zF.outer - 1, zF.outer + 0.6);
    star = star ? star.union(tri) : tri;
  }
  cut.push(star);
}

// ---------- собираем и режем по разъёму ----------
const whole = body.union(group(topParts.filter(Boolean)), group(botParts)).subtract(group(cut));
const big = 1000;
const top = whole.intersect(box(-big, -big, zSplit, big, big, big));
const bottom = whole.intersect(box(-big, -big, -big, big, big, zSplit));

// колпачки кнопок (печатаются отдельно, лицом вниз)
const capH = zPo + cap.rise - Bt.top;
const capSolid = cyl(0, 0, cap.flange / 2, 0, cap.flangeT, 48)
  .union(cyl(0, 0, cap.d / 2, 0, capH, 48))
  .subtract(box(-2.05, -2.05, -1, 2.05, 2.05, 1.0));
const caps = group(Bt.items.map((b, i) => capSolid.translate(b.cx, b.cy, Bt.top)));
const capsPrint = group([0, 1, 2, 3].map(i => capSolid.translate((i % 2) * 18 - 9, Math.floor(i / 2) * 18 - 9, 0)));

// крестовина: фланец под панелью, центральная опора упирается в плату — наклон нажимает одну кнопку
let dpad = cross(D.flange, Bt.top, Bt.top + D.flangeT).union(cross(0, Bt.top, zPo + D.rise))
  .union(cyl(dcx, dcy, 2.2, 0.2, Bt.top + 0.01, 32));
{
  // стрелки-гравировка 0,6 мм на концах
  const zt = zPo + D.rise, arrows = [];
  for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const tip = D.arm - 3.2, base = tip - 4.5, half = 3;
    const pt = (a, c) => [dcx + ux * a - uy * c, dcy + uy * a + ux * c];
    let tri = [pt(tip, 0), pt(base, half), pt(base, -half)];
    // обход против часовой
    const cr = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]);
    if (cr < 0) tri = [tri[0], tri[2], tri[1]];
    arrows.push(prism(tri, zt - 0.6, zt + 1));
  }
  dpad = dpad.subtract(group(arrows));
}
const dpadPrint = dpad.translate(-dcx, -dcy, -Bt.top).mirrorZ(0).translate(0, 0, zPo + D.rise - Bt.top);

// пробная пластина: лицевая панель толщиной как в корпусе — проверить окна и отверстия до печати всего корпуса
const fitPlate = top.intersect(box(-1000, -1000, zPi - 0.01 - (capPocket > 0 ? 0 : 0), 1000, 1000, 1000));

// ---------- макет электроники для просмотра ----------
const mock = {};
mock.board = box(boardR.x0, boardR.y0, -B.t, boardR.x1, boardR.y1, 0);
mock.tft = box(T.cx - T.pcb[0] / 2, T.cy - T.pcb[1] / 2, T.top - 4.3, T.cx + T.pcb[0] / 2, T.cy + T.pcb[1] / 2, T.top - 2.6)
  .union(box(T.cx + T.aaOff[0] - T.aa[0] / 2 - 3, T.cy + T.aaOff[1] - T.aa[1] / 2 - 2.5, T.top - 2.6, T.cx + T.aaOff[0] + T.aa[0] / 2 + 3, T.cy + T.aaOff[1] + T.aa[1] / 2 + 8, T.top));
mock.screen = group(
  box(T.cx + T.aaOff[0] - T.aa[0] / 2, T.cy + T.aaOff[1] - T.aa[1] / 2, T.top - 0.2, T.cx + T.aaOff[0] + T.aa[0] / 2, T.cy + T.aaOff[1] + T.aa[1] / 2, T.top + 0.02),
  ...P.oled.items.map(o => box(o.cx + P.oled.aaOff[0] - P.oled.aa[0] / 2, o.cy + P.oled.aaOff[1] - P.oled.aa[1] / 2, P.oled.top - 0.2, o.cx + P.oled.aaOff[0] + P.oled.aa[0] / 2, o.cy + P.oled.aaOff[1] + P.oled.aa[1] / 2, P.oled.top + 0.02)));
mock.oled = group(P.oled.items.map(o => box(o.cx - P.oled.pcb[0] / 2, o.cy - P.oled.pcb[1] / 2, P.oled.top - 2.4, o.cx + P.oled.pcb[0] / 2, o.cy + P.oled.pcb[1] / 2, P.oled.top - 1.3)
  .union(box(o.cx - 13.35, o.cy + P.oled.aaOff[1] - 6.9, P.oled.top - 1.3, o.cx + 13.35, o.cy + P.oled.aaOff[1] + 12.3, P.oled.top))));
mock.buttons = group(Bt.items.map(b => box(b.cx - 6, b.cy - 6, 0, b.cx + 6, b.cy + 6, 3.6).union(cyl(b.cx, b.cy, 3.3, 3.6, Bt.top, 24))));
mock.joy = box(joyR.x0, joyR.y0, J.z - 1.6, joyR.x1, joyR.y1, J.z)
  .union(box(jx - 8, jy - 8, J.z, jx + 8, jy + 8, J.z + J.gimbal))
  .union(cyl(jx, jy, 2.5, J.z + J.gimbal, J.z + J.gimbal + 8, 24))
  .union(cyl(jx, jy, 12.5, J.z + J.gimbal + 6, J.z + J.gimbal + 18, 40));
mock.esp32 = box(U.x - 14.1, -B.h / 2 + 0.5, -B.t - 4.1, U.x + 14.1, -B.h / 2 + 52.3, -B.t - 2.5)
  .union(box(U.x - 9, -B.h / 2 + 20, -B.t - 7.3, U.x + 9, -B.h / 2 + 45, -B.t - 4.1))
  .union(box(U.x - 4, -B.h / 2 + 0.2, U.z - 1.5, U.x + 4, -B.h / 2 + 5.5, U.z + 1.5));
mock.battery = box(holderR.x0, holderR.y0, zF.inner, holderR.x1, holderR.y1, zF.inner + 3)
  .union(cyl(0, 0, 9.25, 0, 65, 40).map(v => ({ x: holderR.x0 + 6 + v.z, y: (holderR.y0 + holderR.y1) / 2 + v.y, z: zF.inner + 1.5 + 9.25 + v.x })).map(v => new V(v.x, v.y, v.z)));
mock.power = box(tpAt[0] - tp[1] / 2, yBottomWall, zF.inner, tpAt[0] + tp[1] / 2, yBottomWall + tp[0], zF.inner + 1.1)
  .union(box(tpAt[0] - 4.5, yBottomWall - 0.4, zF.inner + 1.1, tpAt[0] + 4.5, yBottomWall + 7.3, zF.inner + 1.1 + 3.3));

// ---------- запись ----------
const parts = [
  ['top', top, 'Верх корпуса', [0.98, 0.56, 0.18], [0, 0, 22]],
  ['bottom', bottom, 'Низ корпуса', [0.42, 0.30, 0.86], [0, 0, -22]],
  Bt.mode === 'dpad' ? ['dpad', dpad, 'Крестовина', [1.0, 0.86, 0.55], [0, 0, 34]] : ['caps', caps, 'Колпачки', [1.0, 0.86, 0.55], [0, 0, 34]],
];
const mocks = [
  ['m_board', mock.board, 'Перфоплата', [0.12, 0.45, 0.25]],
  ['m_tft', mock.tft, 'TFT', [0.10, 0.25, 0.55]],
  ['m_screen', mock.screen, 'Экраны', [0.05, 0.05, 0.08]],
  ['m_oled', mock.oled, 'OLED', [0.10, 0.28, 0.6]],
  ['m_buttons', mock.buttons, 'Кнопки', [0.15, 0.15, 0.17]],
  ['m_joy', mock.joy, 'Джойстик', [0.12, 0.12, 0.14]],
  ['m_esp32', mock.esp32, 'ESP32', [0.2, 0.2, 0.22]],
  ['m_battery', mock.battery, '18650', [0.2, 0.55, 0.85]],
  ['m_power', mock.power, 'TP4056', [0.15, 0.35, 0.75]],
];
const manifest = { parts: [], views: {
  front: { label: 'Спереди', yaw: 0, pitch: 0, explode: 0 },
  iso: { label: '3/4', yaw: -28, pitch: 24, explode: 0 },
  back: { label: 'Сзади', yaw: 180, pitch: 18, explode: 0 },
  exploded: { label: 'Разнесённый', yaw: -32, pitch: 30, explode: 1 },
} };
for (const [name, solid, label, color, explode] of parts) {
  fs.writeFileSync(path.join(OUT, name + '.stl'), toSTL(solid, name));
  manifest.parts.push({ name, label, file: 'out/' + name + '.stl', color, explode });
}
if (Bt.mode === 'dpad') fs.writeFileSync(path.join(OUT, 'dpad-print.stl'), toSTL(dpadPrint, 'dpad-print'));
else fs.writeFileSync(path.join(OUT, 'caps-print.stl'), toSTL(capsPrint, 'caps-print'));
fs.writeFileSync(path.join(OUT, 'fit-plate.stl'), toSTL(fitPlate, 'fit-plate'));
for (const [name, solid, label, color] of mocks) {
  fs.writeFileSync(path.join(OUT, name + '.stl'), toSTL(solid, name));
  manifest.parts.push({ name, label, file: 'out/' + name + '.stl', color, explode: [0, 0, 0], mock: true, hideToggle: true });
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));

const bb = top.union(bottom).bounds();
const info = {
  outer: [+(bb.hi.x - bb.lo.x).toFixed(1), +(bb.hi.y - bb.lo.y).toFixed(1), +(bb.hi.z - bb.lo.z).toFixed(1)],
  zFront: +zPo.toFixed(2), zBottom: +zF.outer.toFixed(2), zSplit: +zSplit.toFixed(2),
  bosses: bosses.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]),
  capHeight: +capH.toFixed(2), capPocket: +capPocket.toFixed(2), dpadPocket: +dpadPocket.toFixed(2),
  volumeTop: +(top.volume() / 1000).toFixed(1), volumeBottom: +(bottom.volume() / 1000).toFixed(1),
};
fs.writeFileSync(path.join(OUT, 'info.json'), JSON.stringify(info, null, 1));
console.log(info);
