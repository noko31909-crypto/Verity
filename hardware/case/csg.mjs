// Твердотельная геометрия без внешних библиотек: булевы операции на BSP-деревьях
// (алгоритм csg.js Эвана Уоллеса, MIT), примитивы и запись STL.
// Все размеры в миллиметрах. Ось X — вправо, Y — к верхнему краю устройства, Z — к лицевой панели.

const EPS = 1e-5;

export class V {
  constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
  add(a) { return new V(this.x + a.x, this.y + a.y, this.z + a.z); }
  sub(a) { return new V(this.x - a.x, this.y - a.y, this.z - a.z); }
  mul(k) { return new V(this.x * k, this.y * k, this.z * k); }
  dot(a) { return this.x * a.x + this.y * a.y + this.z * a.z; }
  cross(a) { return new V(this.y * a.z - this.z * a.y, this.z * a.x - this.x * a.z, this.x * a.y - this.y * a.x); }
  lerp(a, t) { return new V(this.x + (a.x - this.x) * t, this.y + (a.y - this.y) * t, this.z + (a.z - this.z) * t); }
  len() { return Math.hypot(this.x, this.y, this.z); }
}

class Plane {
  constructor(n, w) { this.n = n; this.w = w; }
  clone() { return new Plane(this.n, this.w); }
  flip() { this.n = this.n.mul(-1); this.w = -this.w; }
  static of(vs) {
    // метод Ньюэлла устойчив к почти вырожденным многоугольникам
    let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i], b = vs[(i + 1) % vs.length];
      nx += (a.y - b.y) * (a.z + b.z);
      ny += (a.z - b.z) * (a.x + b.x);
      nz += (a.x - b.x) * (a.y + b.y);
      cx += a.x; cy += a.y; cz += a.z;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = new V(nx / l, ny / l, nz / l);
    return new Plane(n, n.dot(new V(cx / vs.length, cy / vs.length, cz / vs.length)));
  }
  split(p, cf, cb, f, b) {
    const C = 0, F = 1, B = 2, S = 3;
    const n = p.v.length;
    const types = new Array(n);
    let all = 0;
    for (let i = 0; i < n; i++) {
      const t = this.n.dot(p.v[i]) - this.w;
      const ty = t < -EPS ? B : t > EPS ? F : C;
      all |= ty; types[i] = ty;
    }
    if (all === C) (this.n.dot(p.plane.n) > 0 ? cf : cb).push(p);
    else if (all === F) f.push(p);
    else if (all === B) b.push(p);
    else {
      const fv = [], bv = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ti = types[i], tj = types[j], vi = p.v[i], vj = p.v[j];
        if (ti !== B) fv.push(vi);
        if (ti !== F) bv.push(vi);
        if ((ti | tj) === S) {
          const t = (this.w - this.n.dot(vi)) / this.n.dot(vj.sub(vi));
          const v = vi.lerp(vj, t);
          fv.push(v); bv.push(v);
        }
      }
      if (fv.length >= 3) f.push(new Poly(fv, p.plane.clone()));
      if (bv.length >= 3) b.push(new Poly(bv, p.plane.clone()));
    }
  }
}

class Poly {
  constructor(v, plane) { this.v = v; this.plane = plane || Plane.of(v); }
  clone() { return new Poly(this.v.slice(), this.plane.clone()); }
  flip() { this.v.reverse(); this.plane.flip(); }
}

// Узлы обходятся явным стеком: у выпуклых тел дерево вырождается в длинную цепочку.
class Node {
  constructor(polys) { this.plane = null; this.front = null; this.back = null; this.polys = []; if (polys) this.build(polys); }
  nodes() {
    const out = [], st = [this];
    while (st.length) { const n = st.pop(); out.push(n); if (n.front) st.push(n.front); if (n.back) st.push(n.back); }
    return out;
  }
  invert() {
    for (const n of this.nodes()) {
      for (const p of n.polys) p.flip();
      if (n.plane) n.plane.flip();
      const t = n.front; n.front = n.back; n.back = t;
    }
  }
  clipPolygons(polys) {
    if (!this.plane) return polys.slice();
    const out = [], st = [[this, polys]];
    while (st.length) {
      const [n, ps] = st.pop();
      const f = [], b = [];
      for (const p of ps) n.plane.split(p, f, b, f, b);
      if (n.front) st.push([n.front, f]); else for (const p of f) out.push(p);
      if (n.back) st.push([n.back, b]);
    }
    return out;
  }
  clipTo(bsp) { for (const n of this.nodes()) n.polys = bsp.clipPolygons(n.polys); }
  all() { const out = []; for (const n of this.nodes()) for (const p of n.polys) out.push(p); return out; }
  build(polys) {
    const st = [[this, polys]];
    while (st.length) {
      const [n, ps] = st.pop();
      if (!ps.length) continue;
      if (!n.plane) n.plane = pickPlane(ps);
      const f = [], b = [];
      for (const p of ps) n.plane.split(p, n.polys, n.polys, f, b);
      if (f.length) { if (!n.front) n.front = new Node(); st.push([n.front, f]); }
      if (b.length) { if (!n.back) n.back = new Node(); st.push([n.back, b]); }
    }
  }
}

// Из нескольких кандидатов берём плоскость, которая режет меньше всего многоугольников.
function pickPlane(ps) {
  if (ps.length < 24) return ps[0].plane.clone();
  let best = null, bestScore = Infinity;
  const step = Math.max(1, Math.floor(ps.length / 7));
  for (let k = 0; k < ps.length && k < step * 7; k += step) {
    const pl = ps[k].plane;
    let splits = 0, fr = 0, bk = 0;
    const lim = Math.min(ps.length, 400), stride = Math.max(1, Math.floor(ps.length / lim));
    for (let i = 0; i < ps.length; i += stride) {
      let s = 0;
      for (const v of ps[i].v) { const t = pl.n.dot(v) - pl.w; s |= t < -EPS ? 2 : t > EPS ? 1 : 0; }
      if (s === 3) splits++; else if (s === 1) fr++; else if (s === 2) bk++;
    }
    const score = splits * 6 + Math.abs(fr - bk);
    if (score < bestScore) { bestScore = score; best = pl; }
  }
  return best.clone();
}

export class Solid {
  constructor(polys = []) { this.polys = polys; }
  clone() { return new Solid(this.polys.map(p => p.clone())); }
  union(...others) {
    let res = this;
    for (const o of others.flat()) {
      if (!o || !o.polys.length) continue;
      const a = new Node(res.clone().polys), b = new Node(o.clone().polys);
      a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert();
      a.build(b.all());
      res = new Solid(a.all());
    }
    return res;
  }
  subtract(...others) {
    let res = this;
    for (const o of others.flat()) {
      if (!o || !o.polys.length) continue;
      const a = new Node(res.clone().polys), b = new Node(o.clone().polys);
      a.invert(); a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert();
      a.build(b.all()); a.invert();
      res = new Solid(a.all());
    }
    return res;
  }
  intersect(o) {
    const a = new Node(this.clone().polys), b = new Node(o.clone().polys);
    a.invert(); b.clipTo(a); b.invert(); a.clipTo(b); b.clipTo(a);
    a.build(b.all()); a.invert();
    return new Solid(a.all());
  }
  map(fn) { return new Solid(this.polys.map(p => new Poly(p.v.map(fn)))); }
  translate(x, y, z) { return this.map(v => new V(v.x + x, v.y + y, v.z + z)); }
  rotateZ(deg, cx = 0, cy = 0) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return this.map(v => new V(cx + (v.x - cx) * c - (v.y - cy) * s, cy + (v.x - cx) * s + (v.y - cy) * c, v.z));
  }
  mirrorZ(z0 = 0) {
    // зеркало меняет ориентацию граней — разворачиваем обход
    return new Solid(this.polys.map(p => new Poly(p.v.map(v => new V(v.x, v.y, 2 * z0 - v.z)).reverse())));
  }
  bounds() {
    const lo = new V(Infinity, Infinity, Infinity), hi = new V(-Infinity, -Infinity, -Infinity);
    for (const p of this.polys) for (const v of p.v) {
      lo.x = Math.min(lo.x, v.x); lo.y = Math.min(lo.y, v.y); lo.z = Math.min(lo.z, v.z);
      hi.x = Math.max(hi.x, v.x); hi.y = Math.max(hi.y, v.y); hi.z = Math.max(hi.z, v.z);
    }
    return { lo, hi };
  }
  triangles() {
    const out = [];
    for (const p of this.polys) for (let i = 1; i + 1 < p.v.length; i++) out.push([p.v[0], p.v[i], p.v[i + 1]]);
    return out;
  }
  volume() {
    let s = 0;
    for (const [a, b, c] of this.triangles()) s += a.dot(b.cross(c));
    return s / 6;
  }
}

// ---------- примитивы ----------

// Выпуклый многоугольник на плоскости (обход против часовой) → призма от z0 до z1.
export function prism(pts, z0, z1) {
  const n = pts.length, polys = [];
  polys.push(new Poly(pts.map(([x, y]) => new V(x, y, z0)).reverse()));
  polys.push(new Poly(pts.map(([x, y]) => new V(x, y, z1))));
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
    polys.push(new Poly([new V(ax, ay, z0), new V(bx, by, z0), new V(bx, by, z1), new V(ax, ay, z1)]));
  }
  return new Solid(polys);
}

// Кольца одинаковой длины (выпуклые, против часовой) по возрастанию z → выпуклое тело.
export function loft(rings) {
  const polys = [], n = rings[0].length;
  polys.push(new Poly(rings[0].map(([x, y, z]) => new V(x, y, z)).reverse()));
  polys.push(new Poly(rings[rings.length - 1].map(([x, y, z]) => new V(x, y, z))));
  for (let k = 0; k + 1 < rings.length; k++) {
    const r0 = rings[k], r1 = rings[k + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const q = [r0[i], r0[j], r1[j], r1[i]].map(([x, y, z]) => new V(x, y, z));
      const d0 = Math.hypot(r0[i][0] - r0[j][0], r0[i][1] - r0[j][1]), d1 = Math.hypot(r1[i][0] - r1[j][0], r1[i][1] - r1[j][1]);
      if (d0 < 1e-6) polys.push(new Poly([q[0], q[2], q[3]]));
      else if (d1 < 1e-6) polys.push(new Poly([q[0], q[1], q[2]]));
      else polys.push(new Poly(q));
    }
  }
  return new Solid(polys);
}

export function box(x0, y0, z0, x1, y1, z1) {
  return prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
}

// Скруглённый прямоугольник с центром (cx, cy) — точки против часовой.
export function rrect(cx, cy, w, h, r, seg = 10) {
  r = Math.max(0, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3));
  const pts = [];
  const corners = [[cx + w / 2 - r, cy - h / 2 + r, -90], [cx + w / 2 - r, cy + h / 2 - r, 0], [cx - w / 2 + r, cy + h / 2 - r, 90], [cx - w / 2 + r, cy - h / 2 + r, 180]];
  for (const [ox, oy, a0] of corners) {
    if (r < 1e-3) { pts.push([ox, oy]); continue; }
    for (let i = 0; i <= seg; i++) {
      const a = (a0 + 90 * i / seg) * Math.PI / 180;
      pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)]);
    }
  }
  return pts;
}

// hole = true — описанный многоугольник: отверстие не меньше заданного диаметра.
export function circle(cx, cy, r, seg = 40, hole = false) {
  const rr = hole ? r / Math.cos(Math.PI / seg) : r, pts = [];
  for (let i = 0; i < seg; i++) { const a = 2 * Math.PI * i / seg; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  return pts;
}

export function cyl(cx, cy, r, z0, z1, seg = 40, hole = false) {
  return prism(circle(cx, cy, r, seg, hole), z0, z1);
}

// Конус/усечённый конус — для фасок отверстий.
export function cone(cx, cy, r0, r1, z0, z1, seg = 40) {
  return loft([circle(cx, cy, r0, seg, true).map(([x, y]) => [x, y, z0]), circle(cx, cy, r1, seg, true).map(([x, y]) => [x, y, z1])]);
}

// Скруглённая плита: контур w×h с радиусом углов r, высота от z0 до z1, скругления кромок rb (низ) и rt (верх).
export function roundedSlab(cx, cy, w, h, r, z0, z1, rb = 0, rt = 0, seg = 10, steps = 6) {
  const rings = [];
  const ring = (inset, z) => rrect(cx, cy, w - 2 * inset, h - 2 * inset, r - inset, seg).map(([x, y]) => [x, y, z]);
  if (rb > 0) for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 * (1 - i / steps); rings.push(ring(rb * (1 - Math.cos(a)), z0 + rb * (1 - Math.sin(a)))); }
  else rings.push(ring(0, z0));
  if (rt > 0) for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 * i / steps; rings.push(ring(rt * (1 - Math.cos(a)), z1 - rt + rt * Math.sin(a))); }
  else rings.push(ring(0, z1));
  return loft(rings);
}

export function sphere(cx, cy, cz, r, seg = 32, rings = 16) {
  const out = [];
  for (let k = 0; k <= rings; k++) {
    const t = -Math.PI / 2 + Math.PI * k / rings, rr = r * Math.cos(t), z = cz + r * Math.sin(t);
    out.push(circle(cx, cy, Math.max(rr, 1e-4), seg).map(([x, y]) => [x, y, z]));
  }
  return loft(out);
}

// Несколько непересекающихся тел — простое объединение списков граней.
export function group(...solids) { return new Solid(solids.flat().filter(Boolean).flatMap(s => s.polys.map(p => p.clone()))); }

// ---------- STL ----------

export function toSTL(solid, name = 'part') {
  const tris = solid.triangles();
  const buf = Buffer.alloc(84 + tris.length * 50);
  buf.write(('AlgoQuest ' + name).slice(0, 79), 0, 'ascii');
  buf.writeUInt32LE(tris.length, 80);
  let o = 84;
  for (const [a, b, c] of tris) {
    let n = b.sub(a).cross(c.sub(a));
    const l = n.len() || 1; n = n.mul(1 / l);
    for (const v of [n, a, b, c]) { buf.writeFloatLE(v.x, o); buf.writeFloatLE(v.y, o + 4); buf.writeFloatLE(v.z, o + 8); o += 12; }
    buf.writeUInt16LE(0, o); o += 2;
  }
  return buf;
}
