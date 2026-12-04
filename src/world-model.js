import * as THREE from "three";
import { island, pad, batch } from "./terrain.js";
import { createNox } from "./nox.js";
import { createPalace } from "./palace.js";
import { createLandmark } from "./landmarks.js";
export const tilt = 0.4;
export const zones = [
  {
    name: "The Arcane Isles",
    biome: "warm",
    mood: "joy",
    moodTitle: "Your familiar",
    heading: "Welcome back!",
    intro: "Continue your quest and\nmaster algorithms.",
    action: "Continue Learning",
    page: "lesson",
    hero: "palace",
    nodes: ["past-2", "past-1", "lesson"],
    forms: ["check", "check", "code"],
    lesson: "Arrays",
  },
  {
    name: "The Practice Grove",
    biome: "night",
    mood: "thoughtful",
    moodTitle: "Deep in thought",
    heading: "Observatory",
    intro: "Practise logic, code and maths\nunder the stars.",
    action: "Choose a challenge",
    page: "practice",
    hero: "grove",
    nodes: ["logic", "math", "code"],
    forms: ["check", "math", "code"],
    lesson: "Code Practice",
  },
  {
    name: "The Echo Spire",
    biome: "ice",
    mood: "excited",
    moodTitle: "Full of excitement",
    heading: "Voice Arena",
    intro: "Talk through Codeforces\nproblems with Nox.",
    action: "Enter Voice Arena",
    page: "voice",
    hero: "arena",
    nodes: ["voice", "voice", "voice"],
    forms: ["check", "check", "mic"],
    lesson: "Codeforces",
  },
];
export function pieceKey(kind, region) {
  return region && kind !== zones[region].hero
    ? kind + "-" + zones[region].biome
    : kind;
}
export function buildPiece(
  kind,
  region = kind === "grove" ? 1 : kind === "arena" ? 2 : 0,
) {
  const zone = zones[region],
    style = zone.biome;
  let group = new THREE.Group(),
    anim;
  if (kind === "familiar") {
    const ground = island({
      rx: 2.45,
      rz: 1.23,
      depth: 1.3,
      seed: 38,
      style,
      garden: true,
    });
    ground.position.set(-0.38, -0.03, 0);
    group.add(ground);
    const nox = createNox(THREE, zone.mood);
    nox.scale.setScalar(1.48);
    nox.rotation.y = 0.13;
    group.add(nox);
    anim = nox.userData.animate;
  } else if (["palace", "grove", "arena"].includes(kind)) {
    const ground = island({
      rx: 2.74,
      rz: 1.29,
      depth: 1.21,
      seed: kind === "palace" ? 21 : kind === "grove" ? 4 : 13,
      garden: true,
      river: region === 0,
      style,
    });
    group.add(ground);
    const prop =
      kind === "palace" ? createPalace(THREE) : createLandmark(THREE, kind);
    prop.position.y = 0.022;
    prop.rotation.y = kind === "palace" ? -0.16 : -0.17;
    prop.scale.setScalar(0.98);
    group.add(prop);
    group = batch(group);
  } else if (kind === "far") {
    group.add(
      island({ rx: 0.6, rz: 0.4, depth: 0.67, seed: 22, garden: true, style }),
    );
    const tower = region
      ? createLandmark(THREE, zone.hero)
      : createPalace(THREE);
    tower.scale.setScalar(0.23);
    group.add(tower);
    group = batch(group);
  } else {
    group.add(
      island({
        rx: 1.18,
        rz: 0.86,
        depth: 0.86,
        seed: kind === "check" ? 41 : 26,
        style,
      }),
    );
    const button = pad(kind, style);
    button.scale.set(1, 0.9, 0.91);
    group.add(button);
    group = batch(group);
  }
  group.name = kind;
  group.userData.animate = anim;
  return group;
}
export function mapLayout(width, height) {
  const mobile = width <= 580,
    tablet = !mobile && width <= 900,
    aspect = width / height,
    H = 12,
    W = H * aspect,
    span = W * (mobile ? 1.24 : 0.97);
  const base = mobile
    ? [
        [0.18, 0.9],
        [0.716, 0.458],
        [0.712, 0.526],
        [0.51, 0.635],
        [0.7, 0.778],
        [0.1, 0.46],
      ]
    : tablet
      ? [
          [0.22, 0.898],
          [0.69, 0.425],
          [0.64, 0.49],
          [0.48, 0.596],
          [0.62, 0.764],
          [0.14, 0.46],
        ]
      : [
          [0.24, 0.915],
          [0.605, 0.428],
          [0.574, 0.501],
          [0.452, 0.586],
          [0.54, 0.752],
          [0.405, 0.33],
        ];
  const size = mobile
    ? Math.min(0.6, aspect * 0.86)
    : tablet
      ? Math.min(0.86, aspect * 0.67)
      : Math.min(1.08, aspect * 0.59);
  const scales = [
    mobile ? size * 1.15 : Math.min(1.13, size * 1.14),
    size,
    size * 0.59,
    size * 0.8,
    size * 1.19,
    size * 0.79,
  ];
  const depths = [3.6, -2.8, -1.65, -0.3, 1.7, -6.5];
  const place = (u, v, d) =>
    new THREE.Vector3(
      (u - 0.5) * W,
      (0.5 - v) * H * Math.cos(tilt) + d * Math.sin(tilt),
      -(0.5 - v) * H * Math.sin(tilt) + d * Math.cos(tilt),
    );
  return {
    H,
    W,
    span,
    size,
    scales,
    points: base.map(([u, v], i) => place(u, v, depths[i])),
  };
}
