/** Architectural landmarks for the Practice Grove and the Echo Spire. Front is +Z. */
export function createLandmark(THREE, kind) {
  if (kind !== "grove" && kind !== "arena")
    throw new Error("Unknown island landmark: " + kind);
  const group = new THREE.Group();
  group.name = kind === "grove" ? "Midnight Observatory" : "The Echo Spire";
  const parts = new Map();
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const tau = Math.PI * 2;
  const paint = (color, roughness = 0.44, metalness = 0.02, other = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...other });
  const brass = paint(0xf7ba62, 0.29, 0.32);
  const gilt = paint(0xffdf96, 0.26, 0.24);
  const dark = paint(0x273950);
  const amber = paint(0xffda8f, 0.35, 0.03, {
    emissive: 0xffaa49,
    emissiveIntensity: 0.67,
  });
  const transform = new THREE.Object3D();
  function add(geometry, material, x = 0, y = 0, z = 0, rotation = null) {
    transform.position.set(x, y, z);
    if (rotation?.isQuaternion) transform.quaternion.copy(rotation);
    else transform.rotation.set(0, rotation || 0, 0);
    transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    const list = parts.get(material) ?? [];
    list.push(geometry);
    parts.set(material, list);
  }
  function slab(x, y, z, w, h, d, mat, bevel = 0.024) {
    const shape = new THREE.Shape();
    const left = -w / 2,
      right = w / 2,
      radius = Math.min(0.07, h * 0.32, w * 0.1);
    shape.moveTo(left + radius, 0);
    shape.lineTo(right - radius, 0);
    shape.quadraticCurveTo(right, 0, right, radius);
    shape.lineTo(right, h - radius);
    shape.quadraticCurveTo(right, h, right - radius, h);
    shape.lineTo(left + radius, h);
    shape.quadraticCurveTo(left, h, left, h - radius);
    shape.lineTo(left, radius);
    shape.quadraticCurveTo(left, 0, left + radius, 0);
    plaque(shape, mat, x, y, z, d, Math.min(bevel, h * 0.11));
  }
  function plaque(shape, mat, x, y, z, d = 0.03, b = 0.007, yaw = 0) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 4,
    });
    geometry.translate(0, 0, -d / 2);
    add(geometry, mat, x, y, z, yaw);
  }
  function tube(a, b, rA, rB, mat, sides = 18) {
    const delta = b.clone().sub(a),
      length = delta.length(),
      middle = a.clone().lerp(b, 0.5);
    const orient = new THREE.Quaternion().setFromUnitVectors(
      v(0, 1, 0),
      delta.normalize(),
    );
    add(
      new THREE.CylinderGeometry(rB, rA, length, sides),
      mat,
      middle.x,
      middle.y,
      middle.z,
      orient,
    );
  }
  function upright(x, y, z, r1, r2, height, mat, sides = 20) {
    add(
      new THREE.CylinderGeometry(r2, r1, height, sides),
      mat,
      x,
      y + height * 0.5,
      z,
    );
  }
  function ball(x, y, z, r, mat) {
    add(new THREE.SphereGeometry(r, 12, 8), mat, x, y, z);
  }
  function bezel(x, y, z, r, thickness, mat) {
    const torus = new THREE.TorusGeometry(r, thickness, 7, 36);
    torus.rotateX(Math.PI * 0.5);
    add(torus, mat, x, y, z);
  }
  function star(x, y, z, r, mat) {
    const s = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 4,
        size = r * (i % 2 ? 0.28 : 1);
      const px = Math.cos(a) * size * 0.8,
        py = Math.sin(a) * size;
      if (!i) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    plaque(s, mat, x, y, z, 0.018, 0.004);
  }
  function archedShape(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5, 0);
    s.lineTo(w * 0.5, 0);
    s.lineTo(w * 0.5, h - w * 0.49);
    s.quadraticCurveTo(w * 0.5, h - w * 0.16, 0, h);
    s.quadraticCurveTo(-w * 0.5, h - w * 0.16, -w * 0.5, h - w * 0.49);
    s.closePath();
    return s;
  }
  function window(x, y, z, w, h, frame, glass, yaw = 0) {
    plaque(archedShape(w, h), frame, x, y, z, 0.046, 0.009, yaw);
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    plaque(
      archedShape(w * 0.76, h * 0.84),
      glass,
      x + dx * 0.03,
      y + 0.03,
      z + dz * 0.03,
      0.03,
      0.004,
      yaw,
    );
  }
  function stairs(width, startZ, stopZ, total, stone, cap) {
    for (let k = 0; k < 5; k++) {
      const z = startZ + ((stopZ - startZ) * k) / 4;
      slab(
        0,
        0.014 + (k * total) / 5,
        z,
        width - k * 0.045,
        total / 5,
        Math.abs(stopZ - startZ) * 0.32,
        stone,
        0.01,
      );
      slab(
        0,
        0.014 + ((k + 1) * total) / 5 - 0.017,
        z,
        width - k * 0.045,
        0.017,
        Math.abs(stopZ - startZ) * 0.34,
        cap,
        0.005,
      );
    }
  }

  function observatory() {
    const teal = paint(0x2e6068, 0.53);
    const patina = paint(0x47827e, 0.49);
    const trim = paint(0x74a599, 0.42);
    const copper = paint(0xc77e55, 0.29, 0.38);
    const copperHi = paint(0xe9a16a, 0.31, 0.3);
    const hatch = paint(0x5e443f, 0.43, 0.12);
    const lens = paint(0x82e2e3, 0.19, 0.31, {
      emissive: 0x4d9fbb,
      emissiveIntensity: 0.22,
    });
    const plaster = paint(0xcebc9d, 0.55);
    slab(0, 0.025, -0.08, 3.94, 0.12, 1.5, teal);
    slab(0, 0.15, -0.08, 3.9, 0.058, 1.47, brass);
    slab(0, 0.207, -0.08, 3.82, 0.05, 1.43, trim);
    stairs(1.12, 1.15, 0.54, 0.24, teal, trim);

    // An octagonal observatory rotunda on stepped masonry courses.
    const x = -0.12,
      z = -0.2,
      r = 0.82,
      drum = 2.02;
    upright(x, 0.24, z, r * 1.15, r * 1.1, 0.16, teal, 12);
    upright(x, 0.398, z, r * 1.12, r, 0.2, patina, 12);
    upright(x, 0.6, z, r, r * 0.96, 1.34, teal, 12);
    for (const y of [0.64, 1.15, 1.91])
      upright(x, y, z, r * 1.04, r * 1.04, 0.052, trim, 12);
    upright(x, 1.97, z, r * 1.16, r * 1.16, 0.105, copper, 24);
    upright(x, 2.075, z, r * 1.15, r * 1.03, 0.075, brass, 32);
    for (const a of [-1.3, -0.72, 0, 0.7, 1.3]) {
      const dx = Math.sin(a),
        dz = Math.cos(a);
      window(x + 0.79 * dx, 1.34, z + 0.79 * dz, 0.235, 0.44, brass, amber, a);
    }
    window(x, 0.28, z + 0.87, 0.53, 0.81, trim, amber, 0);
    star(x, 0.88, z + 0.928, 0.086, brass);

    // The copper helmet is an actual open dome, including meridian ribs and slit rails.
    const radius = 0.85,
      baseY = drum + 0.14,
      angle = 2.42,
      gap = 0.34;
    const shell = new THREE.SphereGeometry(
      radius,
      40,
      16,
      angle + gap,
      tau - 2 * gap,
      0,
      Math.PI / 2,
    );
    shell.scale(1, 0.89, 1);
    add(shell, copper, x, baseY, z);
    const core = new THREE.SphereGeometry(
      radius * 0.955,
      32,
      14,
      0,
      tau,
      0,
      Math.PI / 2,
    );
    core.scale(1, 0.87, 1);
    add(core, hatch, x, baseY, z);
    bezel(x, baseY, z, radius * 0.994, 0.037, copperHi);
    const meridian = (phi, t) =>
      v(
        x - Math.cos(phi) * Math.sin(t) * radius,
        baseY + Math.cos(t) * radius * 0.89,
        z + Math.sin(phi) * Math.sin(t) * radius,
      );
    for (let m = 0; m <= 10; m++) {
      const phi = angle + gap + ((tau - 2 * gap) * m) / 10,
        rail = m === 0 || m === 10;
      const samples = Array.from({ length: 11 }, (_, k) =>
        meridian(phi, 0.085 + (k * (Math.PI / 2 - 0.085)) / 10),
      );
      const geo = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(samples),
        12,
        rail ? 0.028 : 0.012,
        5,
        false,
      );
      add(geo, rail ? brass : copperHi);
    }
    upright(x, baseY + radius * 0.87 - 0.007, z, 0.09, 0.07, 0.065, brass, 18);

    // Multi-stage telescope barrel and glass objective, visible above the open shutter.
    const axis = v(0.68, 0.59, 0.44).normalize(),
      origin = v(x - 0.07, baseY + 0.29, z - 0.05);
    const at = (t) => origin.clone().addScaledVector(axis, t);
    const section = (from, to, r1, r2, mat) =>
      tube(at(from), at(to), r1, r2, mat, 28);
    section(-0.3, 0.12, 0.12, 0.17, brass);
    section(0.1, 0.84, 0.175, 0.19, teal);
    section(0.17, 0.23, 0.198, 0.198, copperHi);
    section(0.71, 0.82, 0.212, 0.222, brass);
    section(0.8, 1.47, 0.2, 0.255, patina);
    section(1.0, 1.025, 0.229, 0.229, brass);
    section(1.35, 1.5, 0.283, 0.282, copperHi);
    section(1.496, 1.525, 0.268, 0.264, dark);
    section(1.522, 1.535, 0.225, 0.221, lens);
    const eyepiece = at(-0.3);
    ball(eyepiece.x, eyepiece.y, eyepiece.z, 0.125, hatch);

    // Auxiliary instruments and a low exhibition wing define an asymmetric silhouette.
    slab(-1.32, 0.252, -0.07, 0.91, 0.74, 0.91, patina);
    slab(-1.32, 0.93, -0.07, 1.03, 0.125, 0.98, trim);
    slab(-1.32, 1.055, -0.07, 0.94, 0.055, 0.89, copper);
    for (const xx of [-1.56, -1.27, -0.99])
      window(xx, 0.4, 0.405, 0.18, 0.39, brass, amber);
    upright(-1.44, 1.1, -0.17, 0.35, 0.33, 0.51, teal, 16);
    upright(-1.44, 1.57, -0.17, 0.4, 0.39, 0.065, brass, 24);
    const smallDome = new THREE.SphereGeometry(
      0.39,
      24,
      10,
      0,
      tau,
      0,
      Math.PI / 2,
    );
    smallDome.scale(1, 0.82, 1);
    add(smallDome, copperHi, -1.44, 1.64, -0.17);
    upright(-1.44, 1.94, -0.17, 0.041, 0.015, 0.18, brass, 10);
    ball(-1.44, 2.13, -0.17, 0.04, gilt);
    slab(1.31, 0.255, -0.14, 0.96, 0.6, 0.82, patina);
    slab(1.31, 0.84, -0.14, 1.08, 0.09, 0.94, trim);
    slab(1.31, 0.93, -0.14, 1.0, 0.04, 0.88, copperHi);
    // A celestial chart inset on the side wing has a connected, cast-brass constellation.
    slab(1.32, 0.35, 0.285, 0.76, 0.37, 0.048, dark);
    const points = [
      [1.03, 0.47],
      [1.18, 0.62],
      [1.35, 0.55],
      [1.57, 0.66],
    ];
    for (let i = 0; i < points.length; i++) {
      const [px, py] = points[i];
      star(px, py, 0.329, i === 1 ? 0.051 : 0.04, gilt);
      if (i)
        tube(
          v(points[i - 1][0], points[i - 1][1], 0.329),
          v(px, py, 0.329),
          0.008,
          0.008,
          brass,
          6,
        );
    }
    // Balcony rail, supports and its little weather vane.
    for (const xx of [0.87, 1.14, 1.4, 1.66]) {
      upright(xx, 0.97, 0.25, 0.025, 0.025, 0.23, brass, 9);
      ball(xx, 1.2, 0.25, 0.034, gilt);
    }
    tube(v(0.87, 1.16, 0.25), v(1.66, 1.16, 0.25), 0.015, 0.015, brass, 8);
    upright(1.45, 0.97, -0.27, 0.16, 0.11, 0.16, plaster, 12);
    upright(1.45, 1.12, -0.27, 0.026, 0.019, 0.56, brass, 10);
    const compass = new THREE.TorusGeometry(0.2, 0.019, 7, 30);
    compass.rotateY(-0.4);
    add(compass, brass, 1.45, 1.51, -0.27);
    const diagonal = new THREE.TorusGeometry(0.21, 0.014, 7, 30);
    diagonal.rotateX(1.08);
    diagonal.rotateZ(0.4);
    add(diagonal, gilt, 1.45, 1.51, -0.27);
    ball(1.45, 1.51, -0.27, 0.08, lens);
  }

  function echoTemple() {
    const sapphire = paint(0x2e5187, 0.38);
    const blue = paint(0x507aa4, 0.43);
    const ice = paint(0xbcd9e5, 0.37);
    const pearl = paint(0xe5f3ef, 0.38);
    const deep = paint(0x243958);
    const turquoise = paint(0x58d4d5, 0.25, 0.19, {
      emissive: 0x247a91,
      emissiveIntensity: 0.23,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
      flatShading: true,
    });
    const innerCrystal = paint(0x78e9e2, 0.28, 0.11, {
      emissive: 0x3896a1,
      emissiveIntensity: 0.24,
      flatShading: true,
    });
    slab(0, 0.018, -0.07, 4.0, 0.12, 1.5, sapphire);
    slab(0, 0.14, -0.07, 3.96, 0.045, 1.47, brass);
    slab(0, 0.186, -0.07, 3.87, 0.105, 1.44, ice);
    slab(0, 0.29, -0.11, 3.65, 0.07, 1.32, pearl);
    stairs(1.28, 1.1, 0.49, 0.34, blue, ice);

    // Three nested pointed portals create a real opening into the resonance chamber.
    function portal(x, y, z, w, h, rim, mat, depth) {
      const path = new THREE.Shape(),
        half = w / 2,
        shoulder = h * 0.56;
      path.moveTo(-half, 0);
      path.lineTo(-half, shoulder);
      path.bezierCurveTo(-half, h * 0.77, -half * 0.48, h * 0.87, 0, h);
      path.bezierCurveTo(half * 0.48, h * 0.87, half, h * 0.77, half, shoulder);
      path.lineTo(half, 0);
      path.lineTo(half - rim, 0);
      path.lineTo(half - rim, shoulder);
      path.bezierCurveTo(
        half - rim,
        h * 0.73,
        (half - rim) * 0.4,
        h * 0.81,
        0,
        h - rim * 1.25,
      );
      path.bezierCurveTo(
        -(half - rim) * 0.4,
        h * 0.81,
        -half + rim,
        h * 0.73,
        -half + rim,
        shoulder,
      );
      path.lineTo(-half + rim, 0);
      path.closePath();
      plaque(path, mat, x, y, z, depth, 0.018);
    }
    slab(0, 0.35, -0.47, 1.94, 1.6, 0.29, blue);
    plaque(archedShape(1.53, 2.02), deep, 0, 0.36, -0.31, 0.1, 0.024);
    portal(0, 0.35, -0.15, 2.02, 2.35, 0.2, sapphire, 0.7);
    portal(0, 0.35, 0.225, 1.96, 2.3, 0.18, ice, 0.14);
    portal(0, 0.35, 0.32, 1.78, 2.15, 0.069, brass, 0.048);
    star(0, 2.35, 0.405, 0.114, gilt);
    for (const side of [-1, 1]) {
      slab(side * 0.98, 0.35, 0.015, 0.23, 1.13, 0.56, sapphire);
      slab(side * 0.98, 1.45, 0.015, 0.28, 0.082, 0.63, gilt);
      slab(side * 1.0, 0.35, 0.318, 0.09, 1.08, 0.072, ice);
    }
    // Varying resonator lengths and their hanging wires are legible through the open portal.
    tube(v(-0.56, 1.98, 0.015), v(0.56, 1.98, 0.015), 0.034, 0.034, brass, 14);
    for (const [i, length] of [
      0.67, 0.76, 0.88, 0.99, 0.89, 0.75, 0.66,
    ].entries()) {
      const x = (i - 3) * 0.152,
        top = 1.87 + Math.abs(i - 3) * 0.005,
        bottom = top - length;
      upright(x, top, 0.015, 0.009, 0.009, 1.98 - top, ice, 8);
      upright(x, bottom, 0.015, 0.052, 0.052, length, brass, 16);
      upright(x, top - 0.058, 0.015, 0.06, 0.06, 0.038, gilt, 14);
      upright(x, bottom + 0.04, 0.015, 0.058, 0.058, 0.036, gilt, 14);
      ball(x, bottom - 0.011, 0.015, 0.052, gilt);
    }
    function shaft(x, y, z, r, h, lean = 0) {
      const crystal = (factor, material) => {
        const points = [
          [0, 0],
          [r * 0.75, 0.025],
          [r, 0.16 * h],
          [r * 0.88, 0.68 * h],
          [r * 0.55, 0.83 * h],
          [0, h],
        ].map(([a, b]) => new THREE.Vector2(a * factor, b * factor));
        const geometry = new THREE.LatheGeometry(points, 6).toNonIndexed();
        geometry.rotateY(0.23);
        geometry.rotateZ(lean);
        geometry.computeVertexNormals();
        add(geometry, material, x, y, z);
      };
      crystal(0.75, innerCrystal);
      crystal(1, turquoise);
    }
    // A tiered lantern carries the central aurora crystal above the vaulted entrance.
    upright(0, 2.3, -0.32, 0.37, 0.3, 0.21, sapphire, 8);
    upright(0, 2.49, -0.32, 0.29, 0.27, 0.085, gilt, 8);
    shaft(0, 2.53, -0.32, 0.205, 0.97, -0.055);
    shaft(-0.15, 2.55, -0.34, 0.092, 0.43, 0.19);
    shaft(0.17, 2.56, -0.36, 0.095, 0.52, -0.18);

    for (const side of [-1, 1]) {
      const x = side * 1.47;
      slab(x, 0.35, -0.2, 0.72, 0.16, 0.9, blue);
      // Open pavilions on narrow, fluted ivory columns, each with a crystal roof finial.
      for (const dx of [-0.25, 0.25]) {
        for (const zz of [-0.48, 0.11]) {
          upright(x + dx, 0.51, zz, 0.092, 0.085, 0.09, brass, 10);
          upright(x + dx, 0.6, zz, 0.06, 0.048, 0.53, pearl, 10);
          upright(x + dx, 1.13, zz, 0.084, 0.088, 0.095, gilt, 10);
        }
      }
      slab(x, 1.22, -0.18, 0.77, 0.1, 0.78, ice);
      slab(x, 1.32, -0.18, 0.72, 0.075, 0.74, gilt);
      upright(x, 1.39, -0.18, 0.48, 0.31, 0.17, sapphire, 4);
      upright(x, 1.56, -0.18, 0.3, 0.23, 0.11, blue, 6);
      upright(x, 1.67, -0.18, 0.23, 0.22, 0.058, gilt, 6);
      shaft(x, 1.715, -0.18, 0.185, side < 0 ? 0.66 : 0.9, side * 0.055);
      // Side entrance and a fan of vertical mouldings anchor the main portal.
      slab(side * 1.14, 0.37, -0.15, 0.26, 1.27, 0.62, ice);
      for (let k = 0; k < 3; k++) {
        const xx = side * (1.04 + k * 0.096);
        slab(xx, 0.38, 0.194, 0.043, 1.31 - k * 0.14, 0.044, brass, 0.01);
      }
      slab(x, 0.51, -0.45, 0.35, 0.49, 0.16, blue);
      window(x, 0.55, -0.335, 0.22, 0.36, brass, innerCrystal);
    }
    for (const flank of [-1, 1]) {
      const x = flank * 1.9;
      upright(x, 0.27, 0.35, 0.125, 0.108, 0.36, sapphire, 8);
      upright(x, 0.63, 0.35, 0.132, 0.12, 0.06, gilt, 8);
      shaft(x, 0.685, 0.35, 0.07, 0.26);
    }
  }

  if (kind === "grove") observatory();
  else echoTemple();

  // With no moving architectural parts, each paint is submitted in a single indexed draw.
  for (const [material, geometries] of parts) {
    let vertices = 0,
      indices = 0;
    for (const geo of geometries) {
      vertices += geo.attributes.position.count;
      indices += geo.index?.count ?? geo.attributes.position.count;
    }
    const xyz = new Float32Array(vertices * 3),
      normal = new Float32Array(vertices * 3);
    const index = new (vertices > 65535 ? Uint32Array : Uint16Array)(indices);
    let off = 0,
      cursor = 0;
    for (const geo of geometries) {
      const { position, normal: n } = geo.attributes;
      xyz.set(position.array, off * 3);
      normal.set(n.array, off * 3);
      if (geo.index) {
        for (const value of geo.index.array) index[cursor++] = off + value;
      } else {
        for (let i = 0; i < position.count; i++) index[cursor++] = off + i;
      }
      off += position.count;
      geo.dispose();
    }
    const meshGeometry = new THREE.BufferGeometry();
    meshGeometry.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
    meshGeometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    meshGeometry.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(meshGeometry, material);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const bounds = new THREE.Box3().setFromObject(group),
    size = bounds.getSize(v()),
    mid = bounds.getCenter(v());
  for (const mesh of group.children) {
    mesh.geometry.translate(-mid.x, -bounds.min.y, -mid.z);
    mesh.geometry.scale(
      4.14 / size.x,
      (kind === "grove" ? 3.3 : 3.43) / size.y,
      2.15 / size.z,
    );
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  return group;
}
