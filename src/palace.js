/**
 * A miniature palace for the Arcane Isles. Its front entrance faces +Z.
 * All of the architecture is static, so the finished meshes are batched by paint.
 */
export function createPalace(THREE) {
  const palace = new THREE.Group();
  palace.name = "Palace of the Arcane Isles";

  const paint = (color, roughness = 0.5, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const ivory = paint(0xffddb1);
  const biscuit = paint(0xf0ae83);
  const stucco = paint(0xffeacd);
  const sandstone = paint(0xd78870);
  const gold = paint(0xffc458, 0.3, 0.27);
  const gilt = paint(0xffe7a4, 0.28, 0.18);
  const roof = paint(0x6742a3, 0.32);
  const roofEdge = paint(0x48306f);
  const plum = paint(0x513560);
  const bannerPaint = paint(0x7543a8);
  const light = new THREE.MeshStandardMaterial({
    color: 0xffdc91,
    emissive: 0xffaa38,
    emissiveIntensity: 0.67,
    roughness: 0.47,
  });
  const roomLight = new THREE.MeshStandardMaterial({
    color: 0xffecae,
    emissive: 0xffb947,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  const batches = new Map();
  const transform = new THREE.Object3D();

  // Bake local transforms now so the complete palace needs only one draw per paint.
  function piece(geometry, material, x, y, z, yaw = 0, tilt = 0) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, yaw, tilt, "YXZ");
    transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    const list = batches.get(material) ?? [];
    list.push(geometry);
    batches.set(material, list);
  }
  function turned(profile, segments = 32) {
    return new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      segments,
    );
  }
  function ringTier(x, z, y, radius, height, material) {
    const edge = Math.min(height * 0.22, 0.017);
    piece(
      turned([
        [0, 0],
        [radius - edge, 0],
        [radius, edge],
        [radius, height - edge],
        [radius - edge, height],
        [0, height],
      ]),
      material,
      x,
      y,
      z,
    );
  }
  function panel(shape, depth, bevel = 0.012) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
      steps: 1,
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }
  function block(x, y, z, width, height, depth, material, round = 0.03) {
    const r = Math.min(round, width / 3, height / 3);
    const l = -width / 2,
      b = 0,
      t = height,
      h = width / 2;
    const s = new THREE.Shape();
    s.moveTo(l + r, b);
    s.lineTo(h - r, b);
    s.quadraticCurveTo(h, b, h, b + r);
    s.lineTo(h, t - r);
    s.quadraticCurveTo(h, t, h - r, t);
    s.lineTo(l + r, t);
    s.quadraticCurveTo(l, t, l, t - r);
    s.lineTo(l, b + r);
    s.quadraticCurveTo(l, b, l + r, b);
    piece(panel(s, depth, Math.min(0.012, height / 5)), material, x, y, z);
  }
  function archShape(w, h) {
    const s = new THREE.Shape();
    const r = w / 2,
      shoulder = h - w * 0.64;
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, shoulder);
    s.bezierCurveTo(r, shoulder + 0.3 * w, 0.23 * w, h - 0.17 * w, 0, h);
    s.bezierCurveTo(
      -0.23 * w,
      h - 0.17 * w,
      -r,
      shoulder + 0.3 * w,
      -r,
      shoulder,
    );
    s.closePath();
    return s;
  }
  function arch(x, y, z, yaw, w, h, doorway = false) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const front = (shape, mat, distance, rise, depth, bevel) =>
      piece(
        panel(shape, depth, bevel),
        mat,
        x + dx * distance,
        y + rise,
        z + dz * distance,
        yaw,
      );
    front(archShape(w, h), doorway ? gilt : gold, 0, 0, 0.044, 0.009);
    front(archShape(w * 0.8, h * 0.9), plum, 0.025, 0.014, 0.023, 0.004);
    front(
      archShape(w * 0.62, h * 0.82),
      doorway ? roomLight : light,
      0.039,
      0.024,
      0.013,
      0.003,
    );
    if (w > 0.32) {
      piece(
        new THREE.BoxGeometry(w * 0.035, h * 0.64, 0.018),
        gold,
        x + dx * 0.052,
        y + h * 0.35,
        z + dz * 0.052,
        yaw,
      );
    }
  }
  function star(radius, innerRatio = 0.28) {
    const s = new THREE.Shape();
    for (let k = 0; k < 8; k++) {
      const angle = Math.PI / 2 + (Math.PI * k) / 4;
      const r = k % 2 ? radius * innerRatio : radius;
      const x = Math.cos(angle) * r * 0.83,
        y = Math.sin(angle) * r;
      if (!k) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }
  function standard(x, z, y, width, height) {
    const s = new THREE.Shape();
    s.moveTo(-width / 2, 0);
    s.lineTo(width / 2, 0);
    s.lineTo(width / 2, -height * 0.78);
    s.lineTo(0, -height);
    s.lineTo(-width / 2, -height * 0.78);
    s.closePath();
    piece(panel(s, 0.025, 0.006), gold, x, y, z);
    const cloth = panel(s, 0.018, 0.005);
    cloth.scale(0.89, 0.94, 1);
    piece(cloth, bannerPaint, x, y - 0.008, z + 0.025);
    piece(
      panel(star(width * 0.33), 0.015, 0.002),
      gold,
      x,
      y - height * 0.46,
      z + 0.05,
    );
    block(x, y + 0.008, z + 0.024, width + 0.08, 0.034, 0.05, gilt, 0.012);
  }
  function dome(x, z, base, r, h, central) {
    ringTier(x, z, base - 0.045, r * 1.06, 0.078, roofEdge);
    ringTier(x, z, base + 0.014, r * 1.09, 0.032, gold);
    const profile = [
      [0, 0],
      [0.91, 0],
      [0.98, 0.065],
      [1, 0.18],
      [0.97, 0.31],
      [0.9, 0.46],
      [0.76, 0.62],
      [0.57, 0.75],
      [0.38, 0.84],
      [0.2, 0.92],
      [0.07, 0.98],
      [0, 1],
    ];
    piece(
      turned(
        profile.map(([a, b]) => [a * r, b * h]),
        40,
      ),
      roof,
      x,
      base + 0.035,
      z,
    );
    const tip = base + h + 0.035;
    ringTier(x, z, tip - 0.04, r * 0.085, 0.045, gilt);
    piece(
      turned(
        [
          [0, 0],
          [0.046, 0],
          [0.031, 0.06],
          [0.015, 0.15],
          [0, 0.23],
        ],
        12,
      ),
      gold,
      x,
      tip - 0.012,
      z,
    );
    if (central) {
      piece(panel(star(0.117), 0.035, 0.009), gilt, x, tip + 0.2, z, -0.12);
      const orbit = new THREE.TorusGeometry(r * 1.34, 0.018, 8, 80);
      orbit.rotateX(Math.PI * 0.39);
      orbit.rotateZ(Math.PI * 0.115);
      piece(orbit, gold, x, base + h * 0.58, z);
    }
  }
  function tower(x, z, r, height, domeHeight, central = false) {
    const bottom = 0.14;
    piece(
      turned([
        [0, 0],
        [r * 1.1, 0],
        [r * 1.1, 0.13],
        [r, 0.22],
        [r * 0.94, height - 0.22],
        [r * 1.02, height - 0.18],
        [r * 1.02, height - 0.09],
        [r, height],
        [0, height],
      ]),
      central ? stucco : ivory,
      x,
      bottom,
      z,
    );
    ringTier(x, z, bottom + 0.11, r * 1.1, 0.05, biscuit);
    ringTier(x, z, bottom + height - 0.18, r * 1.08, 0.055, biscuit);
    ringTier(x, z, bottom + height - 0.11, r * 1.12, 0.08, stucco);
    const winH = central ? 0.52 : Math.min(height * 0.37, r * 1.6);
    const winW = central ? 0.23 : r * 0.58;
    for (const a of [-1.02, 0, 1.02]) {
      const distance = r * 0.935;
      arch(
        x + Math.sin(a) * distance,
        bottom + height - 0.22 - winH,
        z + Math.cos(a) * distance,
        a,
        winW,
        winH,
      );
    }
    dome(x, z, bottom + height, r * 1.15, domeHeight, central);
  }

  // Foundation and the stepped outer court. The front of the platform is at +Z.
  block(0, 0.014, -0.04, 3.92, 0.1, 1.39, sandstone, 0.09);
  block(0, 0.115, -0.04, 3.92, 0.065, 1.39, biscuit, 0.065);
  block(0, 0.173, -0.04, 3.8, 0.045, 1.33, ivory, 0.045);
  for (let step = 0; step < 4; step++) {
    block(
      0,
      0.015 + step * 0.049,
      1.0 - step * 0.115,
      0.88 - step * 0.045,
      0.046,
      0.18,
      step % 2 ? ivory : biscuit,
      0.015,
    );
  }

  // Rear palace hall and higher wall parapets beneath the central dome.
  block(0.01, 0.19, -0.31, 2.65, 0.84, 0.76, ivory, 0.055);
  block(0.01, 0.95, -0.31, 2.7, 0.09, 0.8, biscuit);
  block(0.01, 1.035, -0.31, 2.74, 0.055, 0.82, stucco);
  tower(0, -0.22, 0.47, 2.19, 0.6, true);
  tower(-1.54, -0.3, 0.27, 1.5, 0.42);
  tower(1.51, -0.4, 0.29, 1.75, 0.45);
  tower(-0.91, -0.48, 0.23, 1.38, 0.34);

  // Distinct front gatehouse and two closer pavilions give a layered skyline.
  block(0, 0.21, 0.28, 1.47, 1.16, 0.53, stucco, 0.04);
  block(0, 1.3, 0.28, 1.5, 0.086, 0.58, biscuit);
  block(0, 1.38, 0.28, 1.55, 0.073, 0.6, ivory);
  const door = archShape(0.61, 0.93);
  piece(panel(door, 0.08, 0.024), sandstone, 0, 0.192, 0.574);
  arch(0, 0.205, 0.635, 0, 0.53, 0.83, true);
  standard(-0.525, 0.59, 1.32, 0.2, 0.58);
  standard(0.525, 0.59, 1.32, 0.2, 0.58);
  standard(0, 0.567, 1.78, 0.28, 0.43);
  tower(-0.89, 0.3, 0.29, 1.12, 0.41);
  tower(0.91, 0.29, 0.31, 1.31, 0.42);

  // Side galleries: golden inset windows, crenels, and corner piers.
  for (const hand of [-1, 1]) {
    const x = hand * 1.46;
    block(x, 0.19, 0.1, 0.92, 0.56, 0.43, ivory);
    block(x, 0.7, 0.1, 1.0, 0.09, 0.5, biscuit);
    block(x, 0.78, 0.1, 1.04, 0.052, 0.52, stucco);
    for (const u of [-0.25, 0.02, 0.28]) {
      arch(x + hand * u, 0.32, 0.33, 0, 0.15, 0.3);
      block(x + hand * u, 0.835, 0.24, 0.09, 0.1, 0.12, ivory, 0.014);
    }
    block(hand * 1.93, 0.19, 0.08, 0.15, 0.78, 0.5, stucco);
    block(hand * 1.93, 0.96, 0.08, 0.19, 0.06, 0.54, gold, 0.016);
  }

  // Merge each group into indexed buffers, retaining the curved surface normals.
  for (const [material, geometries] of batches) {
    const positions = [],
      normals = [],
      indices = [];
    let offset = 0;
    for (const geometry of geometries) {
      const p = geometry.getAttribute("position"),
        n = geometry.getAttribute("normal");
      for (let k = 0; k < p.count; k++) {
        positions.push(p.getX(k), p.getY(k), p.getZ(k));
        normals.push(n.getX(k), n.getY(k), n.getZ(k));
      }
      if (geometry.index) {
        for (const idx of geometry.index.array) indices.push(idx + offset);
      } else {
        for (let k = 0; k < p.count; k++) indices.push(offset + k);
      }
      offset += p.count;
      geometry.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    palace.add(mesh);
  }
  const bounds = new THREE.Box3().setFromObject(palace);
  const span = bounds.getSize(new THREE.Vector3());
  const midpoint = bounds.getCenter(new THREE.Vector3());
  for (const mesh of palace.children) {
    mesh.geometry.translate(-midpoint.x, -bounds.min.y, -midpoint.z);
    mesh.geometry.scale(4.2 / span.x, 3.45 / span.y, 2.1 / span.z);
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  return palace;
}
