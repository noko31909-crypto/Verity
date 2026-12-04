// Nox is sculpted in local coordinates, with +Z facing the visitor.
export function createNox(THREE) {
  const root = new THREE.Group();
  root.name = "Nox";
  const rig = new THREE.Group();
  root.add(rig);
  const pi = Math.PI;
  const tau = pi * 2;
  const materials = new Map();
  const geometries = new Map();

  function lacquer(color, roughness = 0.46, metalness = 0.02, glow = 0) {
    const key = [color, roughness, metalness, glow].join("/");
    if (!materials.has(key)) {
      materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          metalness,
          roughness,
          emissive: glow ? color : 0x000000,
          emissiveIntensity: glow,
        }),
      );
    }
    return materials.get(key);
  }
  const coat = lacquer("#ff972c");
  const hat = lacquer("#ff9432", 0.42);
  const underHat = lacquer("#773444");
  const lining = lacquer("#a74428");
  const piping = lacquer("#ffbd50", 0.43);
  const dusk = lacquer("#30132f", 0.39);
  const hood = lacquer("#341831", 0.43);
  const shadow = lacquer("#251024", 0.5);
  const violet = lacquer("#72356b", 0.36);
  const violetEdge = lacquer("#9c4d84", 0.38);
  const brass = lacquer("#fbb454", 0.3, 0.46);
  const gold = lacquer("#ffd473", 0.26, 0.47);
  const eyeLight = lacquer("#fff1b3", 0.26, 0.04, 0.68);
  const blush = lacquer("#f09461", 0.47, 0, 0.1);

  function mesh(parent, name, geometry, material) {
    const obj = new THREE.Mesh(geometry, material);
    obj.name = name;
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function sphere(parent, name, material, x, y, z, sx, sy, sz) {
    if (!geometries.has("sphere"))
      geometries.set("sphere", new THREE.SphereGeometry(1, 28, 18));
    const obj = mesh(parent, name, geometries.get("sphere"), material);
    obj.scale.set(sx, sy, sz);
    obj.position.set(x, y, z);
    return obj;
  }
  function cord(parent, name, material, points, width, closed = false) {
    const path = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
    );
    return mesh(
      parent,
      name,
      new THREE.TubeGeometry(
        path,
        Math.max(12, points.length * 3),
        width,
        6,
        closed,
      ),
      material,
    );
  }

  // A ring surface can be closed (hat crown) or open at the front (swing coat).
  function ringSurface(rings, segments, pointAt, closed = true) {
    const positions = [],
      indices = [];
    const columns = closed ? segments : segments + 1;
    for (let j = 0; j < rings.length; ++j) {
      for (let i = 0; i < columns; ++i) {
        positions.push(...pointAt(rings[j], i / segments, j));
        if (j && i < segments) {
          const a = (j - 1) * columns + i;
          const b = (j - 1) * columns + ((i + 1) % columns);
          indices.push(a, b, b + columns, a, b + columns, a + columns);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  function double(material) {
    const key = material.uuid + "-reverse";
    if (!materials.has(key)) {
      const result = material.clone();
      result.side = THREE.DoubleSide;
      materials.set(key, result);
    }
    return materials.get(key);
  }

  // Soft boots and the shadow visible between the coat tails.
  const bootL = sphere(
    rig,
    "Left boot",
    shadow,
    -0.25,
    0.12,
    0.065,
    0.24,
    0.12,
    0.31,
  );
  bootL.rotation.y = -0.24;
  const bootR = sphere(
    rig,
    "Right boot",
    shadow,
    0.24,
    0.126,
    0.085,
    0.23,
    0.126,
    0.315,
  );
  bootR.rotation.y = 0.2;
  sphere(rig, "Shadow body", dusk, 0, 0.7, -0.015, 0.46, 0.6, 0.33);
  // Progressive opening and tiny relaxed fabric waves give the coat its bell silhouette.
  const coatRows = [
    [0.228, 0.567, 0.385, 0.287],
    [0.25, 0.59, 0.397, 0.28],
    [0.31, 0.583, 0.396, 0.27],
    [0.54, 0.53, 0.365, 0.21],
    [0.79, 0.46, 0.337, 0.15],
    [1.0, 0.396, 0.297, 0.07],
    [1.17, 0.4, 0.283, 0.036],
    [1.26, 0.348, 0.249, 0.026],
    [1.29, 0.3, 0.213, 0.025],
  ];
  function coatPoint([y, rx, rz, gap], u) {
    const a = gap + (tau - 2 * gap) * u;
    const drape = (1.34 - y) * 0.024 * Math.cos(7 * a + 0.4);
    return [
      (rx + drape) * Math.sin(a),
      y + (1.33 - y) * 0.025 * Math.sin(3 * a + 0.6),
      (rz + drape * 0.8) * Math.cos(a),
    ];
  }
  mesh(
    rig,
    "Open saffron swing coat",
    ringSurface(coatRows, 56, coatPoint, false),
    double(coat),
  );
  for (const top of [0, 1]) {
    cord(
      rig,
      "Rolled placket",
      piping,
      coatRows.map((r) => coatPoint(r, top)),
      0.011,
    );
  }
  cord(
    rig,
    "Turned hem",
    lacquer("#df712b"),
    Array.from({ length: 34 }, (_, i) => coatPoint(coatRows[0], i / 33)),
    0.018,
  );
  // Visible cuffs, a forward palm, and a raised hand are individually movable.
  function arm(side, waving) {
    const armRoot = new THREE.Group();
    rig.add(armRoot);
    armRoot.name = waving ? "Waving arm" : "Left arm";
    armRoot.position.set(side * 0.341, 1.085, 0.015);
    armRoot.rotation.z = side * (waving ? -1.0 : -2.06);
    armRoot.rotation.x = waving ? 0.33 : 0.27;
    const sleeveRows = [
      [-0.08, 0.12],
      [0, 0.19],
      [0.15, 0.155],
      [0.29, 0.19],
      [0.35, 0.194],
    ];
    const sleevePoint = ([y, r], u) => [
      r * Math.sin(tau * u),
      y,
      r * Math.cos(tau * u),
    ];
    mesh(
      armRoot,
      "Bell sleeve",
      ringSurface(sleeveRows, 28, sleevePoint),
      double(coat),
    );
    const cuffs = new THREE.TorusGeometry(0.19, 0.018, 8, 34);
    const cuff = mesh(armRoot, "Sleeve piping", cuffs, piping);
    cuff.position.y = 0.35;
    cuff.rotation.x = pi / 2;
    sphere(armRoot, "Cuff lining", lining, 0, 0.34, 0, 0.181, 0.023, 0.181);
    sphere(armRoot, "Mitten palm", hood, 0, 0.455, 0.018, 0.133, 0.18, 0.12);
    const thumb = sphere(
      armRoot,
      "Mitten thumb",
      hood,
      -side * 0.108,
      0.476,
      0.082,
      0.07,
      0.094,
      0.069,
    );
    thumb.rotation.z = side * 0.45;
    if (waving) {
      const finger = sphere(
        armRoot,
        "Raised fingertip",
        hood,
        -0.055,
        0.569,
        0.028,
        0.073,
        0.097,
        0.083,
      );
      finger.rotation.z = 0.18;
    }
    return armRoot;
  }
  arm(-1, false);
  const wave = arm(1, true);

  // The face is a single toy-like head, with raised crescent eyes that follow its curve.
  const head = new THREE.Group();
  rig.add(head);
  head.position.set(0, 1.76, -0.016);
  head.name = "Head";
  sphere(head, "Velvet shadow face", hood, 0, 0.035, 0, 0.643, 0.566, 0.52);
  sphere(
    head,
    "Left hood fold",
    dusk,
    -0.54,
    -0.144,
    -0.073,
    0.123,
    0.191,
    0.165,
  ).rotation.z = -0.22;
  sphere(
    head,
    "Right hood fold",
    dusk,
    0.551,
    -0.111,
    -0.058,
    0.11,
    0.179,
    0.168,
  ).rotation.z = 0.21;
  function faceZ(x, y) {
    return (
      0.521 *
      Math.sqrt(
        Math.max(0.03, 1 - (x / 0.649) ** 2 - ((y - 0.035) / 0.566) ** 2),
      )
    );
  }
  const eyes = [];
  function crescent(side) {
    const s = new THREE.Shape();
    s.moveTo(-0.128, -0.07);
    s.bezierCurveTo(-0.135, 0.013, -0.091, 0.132, -0.01, 0.143);
    s.bezierCurveTo(0.059, 0.15, 0.119, 0.051, 0.126, -0.044);
    s.bezierCurveTo(0.122, -0.071, 0.113, -0.064, 0.094, -0.042);
    s.bezierCurveTo(0.022, 0.034, -0.042, 0.026, -0.105, -0.063);
    s.quadraticCurveTo(-0.122, -0.083, -0.128, -0.07);
    const geom = new THREE.ExtrudeGeometry(s, {
      depth: 0.013,
      curveSegments: 12,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.01,
      bevelSegments: 3,
    });
    const eye = mesh(head, "Luminous crescent eye", geom, eyeLight);
    const x = side * 0.255,
      y = 0.102 + side * 0.01;
    eye.position.set(x, y, faceZ(x, y) + 0.008);
    eye.rotation.y = side * 0.35;
    eye.rotation.z = side * 0.055;
    eyes.push(eye);
    const curve = [
      [-0.106, 0.045],
      [-0.04, 0.072],
      [0.026, 0.073],
      [0.092, 0.047],
    ].map(([dx, dy]) => {
      const xx = x + dx,
        yy = 0.267 + dy + side * 0.013;
      return [xx, yy, faceZ(xx, yy) + 0.013];
    });
    cord(head, "Amber eyebrow", brass, curve, 0.013);
    const cx = side * 0.393,
      cy = -0.074;
    const blushDot = sphere(
      head,
      "Apricot cheek",
      blush,
      cx,
      cy,
      faceZ(cx, cy) + 0.005,
      0.076,
      0.026,
      0.012,
    );
    blushDot.rotation.y = side * 0.46;
    blushDot.rotation.z = side * 0.13;
  }
  crescent(-1);
  crescent(1);
  const smile = new THREE.Shape();
  smile.moveTo(-0.068, 0);
  smile.quadraticCurveTo(0.004, -0.025, 0.071, 0.005);
  smile.quadraticCurveTo(0.043, -0.104, -0.006, -0.091);
  smile.quadraticCurveTo(-0.052, -0.085, -0.068, 0);
  const mouth = mesh(
    head,
    "Happy smile",
    new THREE.ExtrudeGeometry(smile, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 10,
    }),
    lacquer("#20101f"),
  );
  mouth.position.set(0, -0.114, faceZ(0, -0.114) + 0.012);
  sphere(
    head,
    "Smile glint",
    lacquer("#bf6571"),
    0.005,
    -0.178,
    faceZ(0, -0.114) + 0.023,
    0.032,
    0.013,
    0.007,
  );

  // Two cushioned folded lapels tuck under a metal badge.
  function lapel(side) {
    const geo = new THREE.Shape();
    geo.moveTo(0.015, 1.12);
    geo.quadraticCurveTo(0.13, 1.26, 0.31, 1.32);
    geo.quadraticCurveTo(0.46, 1.37, 0.58, 1.29);
    geo.quadraticCurveTo(0.44, 1.265, 0.409, 1.13);
    geo.quadraticCurveTo(0.364, 1.02, 0.404, 0.966);
    geo.quadraticCurveTo(0.244, 1.048, 0.015, 1.12);
    const geometry = new THREE.ExtrudeGeometry(geo, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.021,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 10,
    });
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setXYZ(i, x * side, pos.getY(i), 0.351 - 0.74 * x * x + pos.getZ(i));
    }
    geometry.computeVertexNormals();
    mesh(rig, "Folded collar", geometry, double(piping));
  }
  lapel(-1);
  lapel(1);
  const badgeZ = 0.432;
  sphere(rig, "Clasp setting", brass, 0, 1.157, badgeZ, 0.151, 0.151, 0.067);
  sphere(
    rig,
    "Plum enamel",
    violet,
    0,
    1.157,
    badgeZ + 0.046,
    0.121,
    0.121,
    0.038,
  );
  const edge = mesh(
    rig,
    "Clasp rim",
    new THREE.TorusGeometry(0.131, 0.013, 8, 38),
    gold,
  );
  edge.position.set(0, 1.157, badgeZ + 0.057);
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = pi / 2 - (i * pi) / 4,
      rad = i % 2 ? 0.043 : 0.104;
    const px = rad * Math.cos(a),
      py = rad * Math.sin(a);
    if (!i) star.moveTo(px, py);
    else star.lineTo(px, py);
  }
  star.closePath();
  const charm = mesh(
    rig,
    "Compass star",
    new THREE.ExtrudeGeometry(star, {
      depth: 0.018,
      bevelThickness: 0.008,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
    gold,
  );
  charm.position.set(0, 1.157, badgeZ + 0.085);
  for (const y of [0.845, 0.595]) {
    for (const side of [-1, 1]) {
      const x = side * (y > 0.8 ? 0.172 : 0.202),
        z = y > 0.8 ? 0.311 : 0.334;
      sphere(rig, "Brass button welt", brass, x, y, z, 0.056, 0.055, 0.026);
      sphere(
        rig,
        "Polished coat button",
        dusk,
        x,
        y,
        z + 0.016,
        0.049,
        0.049,
        0.031,
      );
      sphere(
        rig,
        "Button glint",
        violetEdge,
        x - 0.013,
        y + 0.015,
        z + 0.042,
        0.012,
        0.007,
        0.005,
      );
    }
  }

  const hatRig = new THREE.Group();
  head.add(hatRig);
  hatRig.name = "Crooked wizard hat";
  // A warped elliptical annulus, plump at its lip, with a warm shadowed underside.
  const brimRows = [
    [0.045, -0.057],
    [0.42, -0.053],
    [0.7, -0.046],
    [0.95, -0.025],
    [1, -0.004],
    [1.012, 0.02],
    [1, 0.044],
    [0.96, 0.055],
    [0.76, 0.049],
    [0.56, 0.06],
    [0.21, 0.08],
    [0.045, 0.09],
  ];
  function brimPoint([r, h], u) {
    const a = tau * u,
      x = Math.sin(a),
      z = Math.cos(a);
    const asym = 1 + 0.065 * Math.sin(a + 0.6) + 0.035 * Math.sin(3 * a);
    const xx = 1.057 * r * x * asym;
    return [
      xx,
      0.494 +
        h +
        0.193 * xx -
        0.07 * r * z +
        0.102 * r * r * Math.sin(2 * a + 0.36) +
        0.054 * r * r * Math.cos(3 * a - 0.75),
      0.81 * r * z * asym,
    ];
  }
  const brimG = ringSurface(brimRows, 72, brimPoint);
  // Material changes follow the lip rather than a straight world-space plane.
  const per = 72 * 6;
  brimG.addGroup(0, per * 4, 0);
  brimG.addGroup(per * 4, per * 2, 1);
  brimG.addGroup(per * 6, per * (brimRows.length - 7), 2);
  mesh(hatRig, "Wide swept brim", brimG, [
    double(underHat),
    double(piping),
    double(hat),
  ]);
  const crownPath = [
    [0, 0.48, -0.035, 0.643, 0.516],
    [-0.014, 0.555, -0.045, 0.629, 0.494],
    [-0.031, 0.67, -0.053, 0.562, 0.45],
    [-0.048, 0.812, -0.073, 0.471, 0.373],
    [-0.097, 0.952, -0.082, 0.376, 0.304],
    [-0.162, 1.092, -0.071, 0.302, 0.245],
    [-0.267, 1.19, -0.047, 0.237, 0.197],
    [-0.397, 1.245, -0.025, 0.181, 0.154],
    [-0.534, 1.235, -0.001, 0.14, 0.123],
    [-0.65, 1.168, 0.031, 0.108, 0.095],
    [-0.727, 1.061, 0.071, 0.081, 0.071],
    [-0.748, 0.954, 0.107, 0.065, 0.061],
    [-0.776, 0.891, 0.137, 0.05, 0.045],
    [-0.837, 0.886, 0.158, 0.035, 0.029],
    [-0.889, 0.938, 0.166, 0.007, 0.009],
  ];
  const crownPoint = (row, u, j) => {
    const [cx, cy, cz, rx, rz] = row,
      a = tau * u;
    const prev = crownPath[Math.max(0, j - 1)],
      next = crownPath[Math.min(crownPath.length - 1, j + 1)];
    const dx = next[0] - prev[0],
      dy = next[1] - prev[1],
      len = Math.hypot(dx, dy) || 1;
    const wave =
      1 +
      0.032 * Math.sin(5 * a + j * 0.35) +
      0.016 * Math.cos(3 * a - j * 0.5);
    return [
      cx + (dy / len) * rx * Math.sin(a) * wave,
      cy - (dx / len) * rx * Math.sin(a) * wave,
      cz + rz * Math.cos(a) * wave,
    ];
  };
  mesh(
    hatRig,
    "Bent crown",
    ringSurface(crownPath, 56, crownPoint),
    double(hat),
  );
  function bandPoint([v, r], u) {
    const a = tau * u,
      rx = (0.647 - v * 0.5) * r,
      rz = (0.52 - v * 0.4) * r;
    return [
      -0.015 - v * 0.21 + rx * Math.sin(a),
      0.552 + v + 0.108 * Math.sin(a) + 0.018 * Math.cos(2 * a - 0.3),
      -0.042 - v * 0.14 + rz * Math.cos(a),
    ];
  }
  const bandRows = [
    [0, 1.006],
    [0.01, 1.017],
    [0.12, 1.014],
    [0.137, 1.006],
  ];
  mesh(
    hatRig,
    "Plum satin hatband",
    ringSurface(bandRows, 64, bandPoint),
    double(violet),
  );
  for (const row of [bandRows[0], bandRows[3]]) {
    cord(
      hatRig,
      "Hatband edging",
      violetEdge,
      Array.from({ length: 32 }, (_, i) => bandPoint(row, i / 32)),
      0.009,
      true,
    );
  }
  // A tiny squash on the eyes keeps the blink readable even when Nox is far away.
  root.userData.animate = function animate(time, reduced = false) {
    if (reduced) {
      rig.position.y = 0;
      rig.rotation.z = 0;
      wave.rotation.z = -1;
      head.rotation.z = 0.025;
      eyes.forEach((eye) => (eye.scale.y = 1));
      return;
    }
    rig.position.y = 0.013 * (1 - Math.cos(time * 2.05));
    rig.rotation.z = 0.008 * Math.sin(time * 1.45);
    head.rotation.z = 0.025 + 0.018 * Math.sin(time * 1.5 + 0.3);
    wave.rotation.z =
      -1 + 0.09 * Math.sin(time * 3.6) + 0.035 * Math.sin(time * 5.4);
    const phase = (time + 1.8) % 5.6;
    const blink = phase < 0.19 ? 1 - 0.87 * Math.sin((pi * phase) / 0.19) : 1;
    eyes.forEach((eye) => (eye.scale.y = blink));
  };
  root.userData.animate(0, true);
  return root;
}
