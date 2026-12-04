import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const TAU = Math.PI * 2,
  palette = new Map();
function material(hex, metal = 0, glow = 0) {
  const key = hex + ":" + metal + ":" + glow;
  if (!palette.has(key))
    palette.set(
      key,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: metal ? 0.32 : 0.65,
        metalness: metal,
        emissive: hex,
        emissiveIntensity: glow,
      }),
    );
  return palette.get(key);
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function path(parent, pts, width, color, metal = 0, glow = 0) {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
  );
  return mesh(
    parent,
    new THREE.TubeGeometry(curve, Math.max(6, pts.length * 4), width, 6, false),
    material(color, metal, glow),
  );
}
export function batch(group) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert(),
    bins = new Map(),
    original = [];
  group.traverse((m) => {
    if (!m.isMesh || Array.isArray(m.material) || m.material.map) return;
    const data = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    for (const key of Object.keys(data.attributes))
      if (!["position", "normal", "color"].includes(key))
        data.deleteAttribute(key);
    if (!data.attributes.normal) data.computeVertexNormals();
    data.applyMatrix4(inverse.clone().multiply(m.matrixWorld));
    const key = m.material.uuid + !!data.attributes.color;
    if (!bins.has(key)) bins.set(key, { mat: m.material, all: [] });
    bins.get(key).all.push(data);
    original.push(m);
  });
  for (const { mat, all } of bins.values()) {
    const geo = mergeGeometries(all);
    if (!geo) continue;
    mesh(group, geo, mat);
    all.forEach((g) => g.dispose());
  }
  original.forEach((m) => m.removeFromParent());
  return group;
}
function shard(group, x, y, z, h, color, tilt = 0) {
  const cluster = new THREE.Group();
  cluster.position.set(x, y, z);
  cluster.rotation.z = tilt;
  group.add(cluster);
  const points = [
    [0, 0],
    [0.17, 0.2],
    [0.18, 0.72],
    [0, 1],
  ].map(([r, k]) => new THREE.Vector2(r * h, k * h));
  const gem = mesh(
    cluster,
    new THREE.LatheGeometry(points, 5),
    material(color, 0.24, 0.11),
  );
  gem.rotation.y = 0.45;
}
function bush(group, x, z, size, rand, tint) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(size);
  group.add(tree);
  path(
    tree,
    [
      [0, 0, 0],
      [0.015, 0.25, 0],
      [-0.025, 0.64, 0],
    ],
    0.052,
    "#8b4a5c",
  );
  path(
    tree,
    [
      [0.008, 0.25, 0],
      [0.15, 0.45, -0.01],
      [0.19, 0.55, 0],
    ],
    0.027,
    "#9f5762",
  );
  for (const [cx, cy, cz, s] of [
    [-0.08, 0.62, 0, 0.25],
    [0.17, 0.56, 0.02, 0.195],
    [0.015, 0.78, -0.03, 0.23],
    [-0.22, 0.56, 0.01, 0.16],
  ]) {
    const leaf = mesh(
      tree,
      new THREE.IcosahedronGeometry(s, 1),
      material(tint[Math.floor(rand() * tint.length)]),
      cx,
      cy,
      cz,
    );
    leaf.rotation.set(rand(), rand(), rand());
    leaf.scale.y = 0.9;
  }
}
const terrainColors = {
  warm: {
    surface: "#ffd6a5",
    rock: ["#f3ca96", "#c194a9", "#997fa7", "#826a9d", "#614f87"],
    foliage: ["#ffb54c", "#ffa14f", "#f38a4a", "#ffc966"],
    crystal: "#ffc468",
    pad: "#ffad43",
    ring: "#fff1a0",
  },
  night: {
    surface: "#426966",
    rock: ["#4a7676", "#445269", "#373953", "#29374b", "#22273e"],
    foliage: ["#246665", "#328885", "#4c9280"],
    crystal: "#e79f69",
    pad: "#63999e",
    ring: "#f0c385",
  },
  ice: {
    surface: "#ebfaff",
    rock: ["#c1e6f2", "#8acbdd", "#64a7c6", "#607eb2", "#4e6397"],
    foliage: ["#a9dfed", "#7dc9df", "#d3ecff"],
    crystal: "#97efea",
    pad: "#639fe1",
    ring: "#bafff4",
  },
};
function conifer(group, x, z, size) {
  for (const [y, r, h, color] of [
    [0.14, 0.06, 0.3, "#574557"],
    [0.32, 0.29, 0.42, "#204e55"],
    [0.55, 0.23, 0.43, "#286769"],
    [0.78, 0.15, 0.36, "#438c81"],
  ]) {
    mesh(
      group,
      new THREE.ConeGeometry(r * size, h * size, 7),
      material(color),
      x,
      y * size,
      z,
    );
  }
}
function rockBody(g, rx, rz, depth, style, rand) {
  const count = 13,
    phase = rand() * 0.5,
    rad = Array.from({ length: count }, () => 0.93 + rand() * 0.15),
    jag = Array.from({ length: count }, () => 0.7 + rand() * 0.55);
  const bands = [
    [1, 0],
    [1.04, -0.12],
    [0.98, -0.25],
    [0.76, -0.57],
    [0.43, -0.9],
    [0.1, -1.13],
  ];
  const rows = bands.map(([r, h], k) =>
    rad.map((f, i) => {
      const a = (i / count) * TAU + phase + (k > 2 ? 0.08 : 0);
      return [
        Math.cos(a) * rx * f * r + (k > 2 ? 0.07 * rx * (k - 2) : 0),
        h * depth * (k > 1 ? jag[i] : 1),
        Math.sin(a) * rz * f * r,
      ];
    }),
  );
  const pos = [],
    color = [];
  const add = (a, b, c, hex, v) => {
    const col = new THREE.Color(hex).multiplyScalar(v);
    for (const p of [a, b, c]) {
      pos.push(...p);
      color.push(col.r, col.g, col.b);
    }
  };
  const stone = terrainColors[style].rock;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    add(
      [0, 0.015, 0],
      rows[0][j],
      rows[0][i],
      terrainColors[style].surface,
      0.95 + rand() * 0.05,
    );
    for (let k = 0; k < rows.length - 1; k++) {
      const a = rows[k][i],
        b = rows[k][j],
        c = rows[k + 1][i],
        d = rows[k + 1][j];
      add(a, b, c, stone[k], 0.88 + rand() * 0.15);
      add(c, b, d, stone[k], 0.84 + rand() * 0.15);
    }
    add([0, -depth * 1.15, 0], rows[5][i], rows[5][j], stone[4], 0.9);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geom.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  mesh(g, geom, mat);
  for (let i = 0; i < 5; i++) {
    const a = rand() * TAU;
    const fragment = mesh(
      g,
      new THREE.IcosahedronGeometry(0.11 + rand() * 0.15, 0),
      material(stone[4]),
      Math.cos(a) * rx * 0.72,
      -depth * (0.75 + rand() * 0.53),
      Math.sin(a) * rz * 0.8,
    );
    fragment.scale.set(0.7, 1.1 + rand(), 0.8);
  }
}
export function island({
  rx = 1,
  rz = 0.75,
  depth = 0.85,
  seed = 1,
  style = "warm",
  garden = false,
  river = false,
} = {}) {
  const g = new THREE.Group(),
    rand = random(seed);
  rockBody(g, rx, rz, depth, style, rand);
  const leaves = terrainColors[style].foliage;
  const small = garden ? 8 : 3;
  for (let i = 0; i < small; i++) {
    const a = rand() * TAU,
      x = Math.cos(a) * rx * 0.85,
      z = Math.sin(a) * rz * 0.82;
    if (garden && z < 0.3) {
      const size = 0.4 + rand() * 0.65;
      if (style === "night") conifer(g, x, z, size);
      else if (style === "ice") {
        shard(g, x, 0, z, size, terrainColors.ice.crystal, -0.19);
        shard(g, x + 0.09, 0, z + 0.03, size * 0.68, "#85b9e9", 0.24);
      } else bush(g, x, z, size, rand, leaves);
      continue;
    }
    for (let n = 0; n < 3; n++) {
      const leaf = mesh(
        g,
        new THREE.IcosahedronGeometry(0.1 + rx * 0.014, 0),
        material(leaves[Math.floor(rand() * leaves.length)]),
        x + n * 0.06,
        0.055 + n * 0.023,
        z + 0.015 * n,
      );
      leaf.scale.set(0.6, 1.3, 0.65);
      leaf.rotation.z = n * 0.42 - 0.5;
    }
  }
  for (let i = 0; i < (garden ? 5 : 2); i++) {
    const a = rand() * TAU;
    shard(
      g,
      Math.cos(a) * rx * 0.8,
      0.01,
      Math.sin(a) * rz * 0.81,
      0.11 + rand() * (garden ? 0.42 : 0.18),
      terrainColors[style].crystal,
      rand() * 0.35 - 0.175,
    );
  }
  if (river) {
    const x = rx * 0.47,
      z = rz * 0.78;
    const widths = [0.32, 0.29, 0.26, 0.22, 0.2],
      points = [],
      indices = [];
    for (let i = 0; i < 5; i++) {
      const yy = [0.026, 0, -0.2, -depth * 0.8, -depth * 1.6][i],
        zz = z + [0, 0.22, 0.3, 0.32, 0.3][i];
      points.push(x - widths[i], yy, zz, x + widths[i], yy, zz);
      if (i < 4) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({
      color: "#79d5f4",
      emissive: "#87ccff",
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    mesh(g, geo, m);
    for (let i = 0; i < 4; i++) {
      const xx = x - 0.19 + i * 0.12;
      path(
        g,
        [
          [xx, 0.03, z],
          [xx, 0.01, z + 0.19],
          [xx, -0.2, z + 0.3],
          [xx + 0.015, -depth * (1 + rand() * 0.47), z + 0.32],
        ],
        0.011,
        "#cdfbff",
        0,
        0.42,
      );
    }
  }
  return batch(g);
}
export function pad(kind, theme = "warm") {
  const group = new THREE.Group();
  const { pad: gold, ring: pale } = terrainColors[theme];
  const shape = [
    [0, 0.014],
    [0.76, 0.014],
    [0.88, 0.055],
    [0.91, 0.1],
    [0.91, 0.145],
    [0.87, 0.187],
    [0.79, 0.198],
    [0, 0.198],
  ];
  mesh(
    group,
    new THREE.LatheGeometry(
      shape.map(([r, y]) => new THREE.Vector2(r, y)),
      48,
    ),
    material(pale, 0.18, 0.18),
  );
  const top = [
    [0, 0.18],
    [0.76, 0.18],
    [0.81, 0.22],
    [0.81, 0.27],
    [0.77, 0.32],
    [0.7, 0.334],
    [0, 0.334],
  ];
  mesh(
    group,
    new THREE.LatheGeometry(
      top.map(([r, y]) => new THREE.Vector2(r, y)),
      48,
    ),
    material(gold, 0.2, 0.08),
  );
  const forms =
    kind === "code"
      ? [
          [
            [-0.2, -0.21],
            [-0.44, 0],
            [-0.2, 0.21],
          ],
          [
            [0.1, -0.3],
            [-0.1, 0.3],
          ],
          [
            [0.2, -0.21],
            [0.44, 0],
            [0.2, 0.21],
          ],
        ]
      : kind === "mic"
        ? [
            [
              [-0.08, -0.25],
              [-0.08, 0.04],
              [0.08, 0.04],
              [0.08, -0.25],
              [-0.08, -0.25],
            ],
            [
              [-0.23, 0.02],
              [-0.18, 0.18],
              [0, 0.23],
              [0.18, 0.18],
              [0.23, 0.02],
            ],
            [
              [0, 0.23],
              [0, 0.35],
            ],
          ]
        : kind === "math"
          ? [
              [
                [0.23, -0.23],
                [-0.22, -0.23],
                [0.04, 0],
                [-0.22, 0.24],
                [0.23, 0.24],
              ],
            ]
          : [
              [
                [-0.34, 0],
                [-0.1, 0.21],
                [0.32, -0.23],
              ],
            ];
  for (const line of forms) {
    path(
      group,
      line.map(([x, z]) => [x, 0.354, z]),
      0.058,
      "#fff9d8",
      0.05,
      0.38,
    );
  }
  return batch(group);
}
export function bridge(a, b, i, theme = "warm") {
  const curve = new THREE.CatmullRomCurve3([
    a,
    a
      .clone()
      .lerp(b, 0.3)
      .add(new THREE.Vector3(i % 2 ? 0.3 : -0.28, 0.07, 0)),
    a
      .clone()
      .lerp(b, 0.72)
      .add(new THREE.Vector3(i % 2 ? -0.13 : 0.19, -0.02, 0)),
    b,
  ]);
  const group = new THREE.Group(),
    pos = [],
    ix = [];
  let l = [],
    r = [];
  for (let j = 0; j <= 28; j++) {
    const t = j / 28,
      p = curve.getPoint(t),
      tan = curve.getTangent(t),
      side = new THREE.Vector3(-tan.z, 0, tan.x)
        .normalize()
        .multiplyScalar(0.105 + 0.026 * Math.sin(Math.PI * t));
    const left = p.clone().add(side),
      right = p.clone().sub(side);
    pos.push(...left.toArray(), ...right.toArray());
    l.push(left.toArray());
    r.push(right.toArray());
    if (j < 28) {
      let k = j * 2;
      ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const m = material(
    theme === "night" ? "#66858b" : theme === "ice" ? "#91d4ec" : "#fbcf9b",
    0.1,
  );
  m.side = THREE.DoubleSide;
  mesh(group, geo, m);
  path(group, l, 0.028, terrainColors[theme].ring, 0.2, 0.2);
  path(group, r, 0.028, terrainColors[theme].ring, 0.2, 0.2);
  return batch(group);
}
