// Each relic faces +Z. Materials share a small palette so they read as one set.
export function createRelic(THREE, type) {
  const root = new THREE.Group();
  const object = new THREE.Group();
  root.add(object);

  function material(color, metalness = 0.06, roughness = 0.38, glow = 0) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      emissive: glow ? color : 0,
      emissiveIntensity: glow,
    });
  }
  const gold = material(0xffbc48, 0.38, 0.28);
  const lightGold = material(0xffdf88, 0.32, 0.24);
  const bronze = material(0xa3582b, 0.24, 0.38);
  const plum = material(0x533071);
  const aubergine = material(0x311e4f);
  const lavender = material(0xbc86ed);
  const cream = material(0xffedbc);
  const amber = material(0xeb8a36);
  const rosewood = material(0xbb5f37);
  const indigo = material(0x432f76);
  const ink = material(0x28203f);
  const amethyst = material(0xb574f2, 0.2, 0.22, 0.08);

  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const result = new THREE.Mesh(geo, mat);
    result.position.set(x, y, z);
    result.castShadow = result.receiveShadow = true;
    parent.add(result);
    return result;
  }
  function shapeFrom(points) {
    const outline = new THREE.Shape();
    points.forEach(([x, y], index) =>
      index ? outline.lineTo(x, y) : outline.moveTo(x, y),
    );
    outline.closePath();
    return outline;
  }
  function embossed(parent, shape, depth, bevel, mat, x, y, z) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 12,
    });
    geo.translate(0, 0, -depth / 2);
    return mesh(parent, geo, mat, x, y, z);
  }
  function roundedShape(w, h, r) {
    const s = new THREE.Shape(),
      a = w / 2,
      b = h / 2;
    r = Math.min(r, a, b);
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
    return s;
  }
  function block(parent, w, h, d, mat, x, y, z, r = 0.05) {
    const bevel = Math.min(r * 0.48, d * 0.22, h * 0.12, w * 0.12);
    return embossed(
      parent,
      roundedShape(w - 2 * bevel, h - 2 * bevel, r),
      Math.max(0.004, d - 2 * bevel),
      bevel,
      mat,
      x,
      y,
      z,
    );
  }
  function orb(parent, mat, x, y, z, rx, ry = rx, rz = rx) {
    const shape = mesh(
      parent,
      new THREE.SphereGeometry(1, 20, 14),
      mat,
      x,
      y,
      z,
    );
    shape.scale.set(rx, ry, rz);
    return shape;
  }
  function disk(parent, mat, x, y, z, radius, thick, face = false) {
    const result = mesh(
      parent,
      new THREE.CylinderGeometry(radius, radius, thick, 36),
      mat,
      x,
      y,
      z,
    );
    if (face) result.rotation.x = Math.PI / 2;
    return result;
  }
  function ring(parent, mat, x, y, z, r, thickness, horizontal = false) {
    const result = mesh(
      parent,
      new THREE.TorusGeometry(r, thickness, 10, 44),
      mat,
      x,
      y,
      z,
    );
    if (horizontal) result.rotation.x = Math.PI / 2;
    return result;
  }
  function tube(parent, coords, radius, mat) {
    const curve = new THREE.CatmullRomCurve3(
      coords.map((p) => new THREE.Vector3(...p)),
    );
    return mesh(
      parent,
      new THREE.TubeGeometry(
        curve,
        Math.max(10, coords.length * 5),
        radius,
        8,
        false,
      ),
      mat,
    );
  }
  function gem(parent, mat, x, y, z, size) {
    const result = mesh(parent, new THREE.OctahedronGeometry(1), mat, x, y, z);
    result.scale.set(size * 0.77, size, size * 0.6);
    result.rotation.y = 0.28;
    return result;
  }
  function star(parent, x, y, z, r, mat, points = 4) {
    const outline = Array.from({ length: points * 2 }, (_, i) => {
      const a = Math.PI / 2 + (i * Math.PI) / points,
        len = i % 2 ? r * 0.35 : r;
      return [Math.cos(a) * len, Math.sin(a) * len];
    });
    return embossed(parent, shapeFrom(outline), 0.032, 0.012, mat, x, y, z);
  }
  function lathe(parent, profile, mat, y = 0) {
    return mesh(
      parent,
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        48,
      ),
      mat,
      0,
      y,
      0,
    );
  }

  function book() {
    const tome = new THREE.Group();
    object.add(tome);
    tome.rotation.x = -0.17;
    tome.rotation.y = -0.13;
    const pageZ = (t) => 0.18 * Math.sin(Math.PI * t) - 0.135 * t;
    const pageY = (t) => 0.09 * Math.sin(Math.PI * t) - 0.035 * t;
    // A closed, gently bending sheet for each cover, gilt edge and page block.
    function leaf(sign, w, h, z, thick, mat) {
      const positions = [],
        indices = [];
      const cols = 16;
      for (let i = 0; i <= cols; i++) {
        const t = i / cols,
          x = sign * (0.027 + w * t),
          y = pageY(t);
        const edgeInset = i === cols ? 0.028 : 0;
        positions.push(
          x,
          y - h / 2 + edgeInset,
          z + pageZ(t),
          x,
          y + h / 2 - edgeInset,
          z + pageZ(t),
          x,
          y - h / 2 + edgeInset,
          z + pageZ(t) - thick,
          x,
          y + h / 2 - edgeInset,
          z + pageZ(t) - thick,
        );
      }
      function quad(a, b, c, d) {
        if (sign > 0) indices.push(a, b, c, a, c, d);
        else indices.push(c, b, a, d, c, a);
      }
      for (let i = 0; i < cols; i++) {
        const a = i * 4,
          b = a + 4;
        quad(a, b, b + 1, a + 1);
        quad(a + 3, b + 3, b + 2, a + 2);
        quad(a + 2, b + 2, b, a);
        quad(a + 1, b + 1, b + 3, a + 3);
      }
      quad(2, 0, 1, 3);
      quad(cols * 4, cols * 4 + 2, cols * 4 + 3, cols * 4 + 1);
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3),
      );
      g.setIndex(indices);
      g.computeVertexNormals();
      mesh(tome, g, mat);
    }
    for (const sign of [-1, 1]) {
      leaf(sign, 0.96, 1.56, -0.095, 0.115, plum);
      leaf(sign, 0.925, 1.5, -0.052, 0.048, gold);
      leaf(sign, 0.87, 1.435, 0.047, 0.102, cream);
      for (const side of [-1, 1]) {
        const corner = embossed(
          tome,
          shapeFrom([
            [0, 0],
            [-sign * 0.18, 0],
            [0, -side * 0.18],
          ]),
          0.032,
          0.014,
          lightGold,
          sign * 0.974,
          side * 0.755 - 0.035,
          -0.215,
        );
        corner.position.z += 0.13;
      }
      for (let i = 0; i < 3; i++) {
        const pts = Array.from({ length: 9 }, (_, j) => {
          const t = 0.14 + j * 0.091;
          return [
            sign * (0.027 + 0.87 * t),
            pageY(t) + 0.31 - i * 0.112,
            0.057 + pageZ(t),
          ];
        });
        if (sign < 0) tube(tome, pts, 0.015, i === 0 ? bronze : amber);
      }
      // Gilded ruled lines on the lower page follow its actual curvature.
      for (let j = 0; j < 2; j++) {
        const coords = Array.from({ length: 8 }, (_, k) => {
          const t = 0.18 + k * 0.087;
          return [
            sign * (0.027 + 0.87 * t),
            pageY(t) - 0.38 - j * 0.082,
            0.057 + pageZ(t),
          ];
        });
        tube(tome, coords, 0.011, gold);
      }
    }
    tube(
      tome,
      [
        [0, -0.76, -0.06],
        [0, -0.06, -0.05],
        [0, 0.76, -0.06],
      ],
      0.065,
      plum,
    );
    const sigil = star(tome, 0.46, 0.15, 0.208, 0.212, gold);
    sigil.rotation.y = 0.14;
    star(tome, 0.46, 0.15, 0.232, 0.098, material(0xffe9a8, 0.12, 0.24, 0.22));
    star(tome, 0.71, 0.35, 0.094, 0.052, bronze);
    embossed(
      tome,
      shapeFrom([
        [-0.069, 0.15],
        [0.069, 0.15],
        [0.068, -0.23],
        [0, -0.17],
        [-0.069, -0.23],
      ]),
      0.025,
      0.008,
      lavender,
      -0.22,
      -0.62,
      0.12,
    );
  }

  function chest() {
    const trunk = new THREE.Group();
    object.add(trunk);
    trunk.rotation.y = -0.22;
    block(trunk, 1.76, 0.76, 1.02, rosewood, 0, 0.5, 0, 0.12);
    block(trunk, 1.86, 0.13, 1.1, bronze, 0, 0.18, 0, 0.04);
    block(trunk, 1.86, 0.12, 1.1, gold, 0, 0.865, 0, 0.042);
    block(trunk, 1.65, 0.04, 0.88, aubergine, 0, 0.92, 0, 0.02);
    for (const x of [-0.59, 0.59]) {
      block(trunk, 0.15, 0.67, 1.045, gold, x, 0.53, 0, 0.028);
      orb(trunk, lightGold, x, 0.35, 0.54, 0.035);
      orb(trunk, lightGold, x, 0.72, 0.54, 0.035);
    }
    const keyPlate = block(
      trunk,
      0.46,
      0.38,
      0.12,
      lightGold,
      0,
      0.68,
      0.565,
      0.075,
    );
    keyPlate.rotation.z = -0.025;
    disk(trunk, bronze, 0, 0.71, 0.633, 0.066, 0.014, true);
    embossed(
      trunk,
      shapeFrom([
        [0, 0.055],
        [-0.039, -0.065],
        [0.039, -0.065],
      ]),
      0.018,
      0.004,
      bronze,
      0,
      0.645,
      0.637,
    );
    const lid = new THREE.Group();
    trunk.add(lid);
    lid.position.set(0, 0.903, -0.49);
    lid.rotation.x = -0.72;
    function lidPart(width, x, mat, r = 0.506) {
      const s = new THREE.Shape();
      s.moveTo(-r, 0);
      s.lineTo(r, 0);
      s.absarc(0, 0, r, 0, Math.PI, false);
      s.closePath();
      const part = embossed(lid, s, width, 0.026, mat, x, 0, 0.49);
      part.rotation.y = Math.PI / 2;
      return part;
    }
    lidPart(1.73, 0, rosewood);
    for (const x of [-0.76, -0.53, 0.53, 0.76]) lidPart(0.082, x, gold, 0.516);
    block(lid, 1.78, 0.066, 1.05, bronze, 0, -0.024, 0.49, 0.03);
    block(lid, 1.62, 0.026, 0.9, plum, 0, -0.069, 0.49, 0.012);
    const piles = [
      [-0.59, 0.33, 3],
      [-0.32, 0.22, 4],
      [0.46, 0.27, 3],
      [0.65, 0.02, 2],
      [0.03, 0.26, 2],
    ];
    for (const [x, z, count] of piles) {
      for (let i = 0; i < count; i++) {
        const c = disk(
          trunk,
          i % 2 ? gold : lightGold,
          x + Math.sin(i + x) * 0.025,
          0.94 + i * 0.065,
          z,
          0.159,
          0.059,
        );
        c.rotation.z = 0.07 * Math.sin(i + 1);
      }
    }
    const jewel = gem(trunk, amethyst, 0.14, 1.2, -0.02, 0.39);
    jewel.rotation.z = -0.21;
    gem(trunk, lavender, -0.46, 1.16, -0.15, 0.2);
  }

  function trophy() {
    const award = new THREE.Group();
    object.add(award);
    award.rotation.y = -0.14;
    block(award, 1.1, 0.23, 0.76, aubergine, 0, 0.125, 0, 0.09);
    block(award, 1.02, 0.075, 0.69, gold, 0, 0.277, 0, 0.038);
    block(award, 0.53, 0.09, 0.035, lightGold, 0, 0.13, 0.381, 0.024);
    lathe(
      award,
      [
        [0, 0],
        [0.37, 0.01],
        [0.4, 0.055],
        [0.35, 0.11],
        [0.21, 0.15],
        [0.12, 0.2],
        [0.1, 0.39],
        [0.15, 0.48],
        [0.24, 0.5],
        [0, 0.5],
      ],
      gold,
      0.31,
    );
    const bowl = [
      [0.04, 0.76],
      [0.18, 0.78],
      [0.29, 0.84],
      [0.41, 0.96],
      [0.51, 1.15],
      [0.585, 1.42],
      [0.61, 1.64],
      [0.6, 1.69],
      [0.54, 1.68],
      [0.52, 1.48],
      [0.46, 1.25],
      [0.32, 1.02],
      [0.15, 0.94],
      [0, 0.92],
    ];
    lathe(award, bowl, gold);
    ring(award, lightGold, 0, 1.66, 0, 0.588, 0.052, true);
    for (const s of [-1, 1]) {
      tube(
        award,
        [
          [s * 0.55, 1.54, 0],
          [s * 0.8, 1.6, 0],
          [s * 0.9, 1.45, 0],
          [s * 0.83, 1.23, 0],
          [s * 0.67, 1.08, 0],
          [s * 0.45, 1.03, 0],
        ],
        0.074,
        gold,
      );
      orb(award, lightGold, s * 0.565, 1.54, 0.026, 0.093);
    }
    const crest = disk(award, bronze, 0, 1.32, 0.541, 0.235, 0.055, true);
    crest.rotation.x += 0.2;
    const rim = ring(award, lightGold, 0, 1.32, 0.583, 0.195, 0.018);
    rim.rotation.x = -0.24;
    star(award, 0, 1.32, 0.608, 0.141, lightGold, 5);
  }

  function mic() {
    const stand = new THREE.Group();
    object.add(stand);
    stand.rotation.y = -0.22;
    lathe(
      stand,
      [
        [0, 0],
        [0.43, 0.01],
        [0.5, 0.06],
        [0.51, 0.11],
        [0.48, 0.17],
        [0.36, 0.205],
        [0.14, 0.22],
        [0, 0.22],
      ],
      plum,
    );
    ring(stand, gold, 0, 0.1, 0, 0.492, 0.028, true);
    disk(stand, gold, 0, 0.341, 0, 0.091, 0.28);
    tube(
      stand,
      [
        [-0.55, 1.18, 0],
        [-0.54, 0.77, 0],
        [-0.41, 0.58, 0],
        [-0.19, 0.49, 0],
        [0, 0.48, 0],
        [0.21, 0.49, 0],
        [0.43, 0.58, 0],
        [0.54, 0.77, 0],
        [0.55, 1.18, 0],
      ],
      0.079,
      gold,
    );
    const capsule = new THREE.Group();
    stand.add(capsule);
    capsule.position.y = 1.3;
    capsule.rotation.x = -0.13;
    const shell = lathe(
      capsule,
      [
        [0.01, -0.55],
        [0.19, -0.53],
        [0.3, -0.46],
        [0.366, -0.33],
        [0.382, -0.18],
        [0.382, 0.29],
        [0.357, 0.42],
        [0.281, 0.55],
        [0.15, 0.62],
        [0.015, 0.64],
      ],
      plum,
    );
    shell.scale.z = 0.85;
    const grille = lathe(
      capsule,
      [
        [0.366, 0.01],
        [0.384, 0.06],
        [0.383, 0.27],
        [0.36, 0.41],
        [0.293, 0.54],
        [0.16, 0.625],
        [0.012, 0.64],
      ],
      lightGold,
    );
    grille.scale.z = 0.86;
    // Slots curve around the domed front, following the grille silhouette.
    [
      [0.1, 0.295, 0.381],
      [0.205, 0.304, 0.383],
      [0.31, 0.278, 0.376],
      [0.408, 0.246, 0.358],
      [0.5, 0.183, 0.31],
    ].forEach(([y, span, r]) => {
      const pts = Array.from({ length: 11 }, (_, i) => {
        const x = span * (i / 5 - 1);
        return [x, y, Math.sqrt(r * r - x * x) * 0.86 + 0.004];
      });
      tube(capsule, pts, 0.022, bronze);
    });
    const collar = ring(capsule, gold, 0, 0.013, 0, 0.373, 0.03, true);
    collar.scale.y = 0.86;
    const mark = embossed(
      capsule,
      roundedShape(0.16, 0.17, 0.04),
      0.03,
      0.016,
      gold,
      0,
      -0.23,
      0.316,
    );
    mark.rotation.x = -0.02;
    orb(capsule, amethyst, 0, -0.22, 0.347, 0.041, 0.041, 0.017);
    for (const s of [-1, 1]) {
      const pivot = disk(stand, bronze, s * 0.482, 1.16, 0, 0.111, 0.17);
      pivot.rotation.z = Math.PI / 2;
      const knob = orb(stand, lightGold, s * 0.59, 1.16, 0, 0.04, 0.105, 0.105);
      knob.rotation.y = 0.12;
    }
  }

  function compass() {
    const instrument = new THREE.Group();
    object.add(instrument);
    instrument.rotation.set(-0.16, -0.21, -0.075);
    disk(instrument, bronze, 0, 0.86, 0, 0.824, 0.22, true);
    disk(instrument, gold, 0, 0.86, 0.14, 0.797, 0.12, true);
    disk(instrument, indigo, 0, 0.86, 0.214, 0.716, 0.06, true);
    ring(instrument, lightGold, 0, 0.86, 0.242, 0.736, 0.048);
    ring(instrument, bronze, 0, 0.86, 0.266, 0.611, 0.015);
    ring(instrument, lavender, 0, 0.86, 0.255, 0.465, 0.008);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        major = i % 3 === 0,
        r = major ? 0.555 : 0.579;
      const tick = block(
        instrument,
        major ? 0.037 : 0.017,
        major ? 0.113 : 0.052,
        0.016,
        major ? lightGold : lavender,
        Math.sin(a) * r,
        0.86 + Math.cos(a) * r,
        0.269,
        0.01,
      );
      tick.rotation.z = -a;
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const point = embossed(
        instrument,
        shapeFrom([
          [0, 0.11],
          [-0.04, 0],
          [0, -0.02],
          [0.04, 0],
        ]),
        0.014,
        0.006,
        lightGold,
        Math.sin(a) * 0.47,
        0.86 + Math.cos(a) * 0.47,
        0.282,
      );
      point.rotation.z = -a;
    }
    const needle = new THREE.Group();
    instrument.add(needle);
    needle.position.set(0, 0.86, 0.318);
    needle.rotation.z = -0.52;
    embossed(
      needle,
      shapeFrom([
        [0, 0.56],
        [-0.112, -0.005],
        [0, 0.054],
      ]),
      0.035,
      0.007,
      lightGold,
      0,
      0,
      0,
    );
    embossed(
      needle,
      shapeFrom([
        [0, 0.56],
        [0, 0.054],
        [0.112, -0.005],
      ]),
      0.035,
      0.007,
      amber,
      0,
      0,
      0,
    );
    embossed(
      needle,
      shapeFrom([
        [0, -0.55],
        [-0.112, -0.005],
        [0, 0.054],
      ]),
      0.028,
      0.007,
      lavender,
      0,
      0,
      -0.005,
    );
    embossed(
      needle,
      shapeFrom([
        [0, -0.55],
        [0, 0.054],
        [0.112, -0.005],
      ]),
      0.028,
      0.007,
      amethyst,
      0,
      0,
      -0.005,
    );
    orb(instrument, lightGold, 0, 0.86, 0.37, 0.09, 0.09, 0.048);
    orb(instrument, plum, 0, 0.86, 0.412, 0.044, 0.044, 0.019);
    block(instrument, 0.16, 0.135, 0.16, gold, 0, 1.706, 0, 0.04);
    ring(instrument, gold, 0, 1.885, 0, 0.14, 0.044);
    for (const s of [-1, 1]) orb(instrument, lightGold, s * 0.8, 0.86, 0, 0.06);
  }

  const makers = { book, chest, trophy, mic, compass };
  (makers[type] || compass)();
  root.name = "relic-" + type;
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = Math.min(2 / size.y, 2.3 / size.x);
  const midpoint = bounds.getCenter(new THREE.Vector3());
  object.scale.setScalar(scale);
  object.position.set(
    -midpoint.x * scale,
    -bounds.min.y * scale,
    -midpoint.z * scale,
  );
  return root;
}
