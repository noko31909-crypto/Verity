import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildPiece, pieceKey, mapLayout, tilt, zones } from "./world-model.js";
import { bridge } from "./terrain.js";
import { createRelic } from "./relics.js";
import { createNox } from "./nox.js";
// js/perf.js включает облегчённый режим на телефонах и в APK
const LITE = typeof window !== "undefined" && window.__AQ_LITE === true;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function lights(scene, renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const hemi = new THREE.HemisphereLight(0xffe8e1, 0xa190c3, 1.64);
  const key = new THREE.DirectionalLight(0xffe0ab, 2.7);
  key.position.set(-5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(LITE ? 512 : 1024, LITE ? 512 : 1024);
  Object.assign(key.shadow.camera, {
    left: -10,
    right: 10,
    top: 9,
    bottom: -9,
    near: 0.1,
    far: 36,
  });
  key.shadow.normalBias = 0.022;
  key.shadow.bias = -0.00025;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key.target);
  scene.userData.keyLight = key;
  const rim = new THREE.DirectionalLight(0xffc6ed, 1.7);
  rim.position.set(4, 6, -5);
  const fill = new THREE.DirectionalLight(0xb4c6ff, 0.74);
  fill.position.set(4, 2, 5);
  scene.add(hemi, key, rim, fill);
  scene.userData.lamps = { hemi, key, rim, fill };
  const env = new RoomEnvironment(),
    pmrem = new THREE.PMREMGenerator(renderer),
    target = pmrem.fromScene(env, 0.055);
  scene.environment = target.texture;
  scene.environmentIntensity = 0.46;
  env.dispose();
  pmrem.dispose();
}
function makeRenderer(mount) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !LITE,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LITE ? 1.25 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.append(renderer.domElement);
  return renderer;
}
const defaultBounds = {
  familiar: { left: -3, right: 2.3, top: 4.7, bottom: -1.6 },
  palace: { left: -3, right: 3, top: 3.32, bottom: -1.7 },
  grove: { left: -3, right: 3, top: 3.1, bottom: -1.7 },
  arena: { left: -3, right: 3, top: 3.1, bottom: -1.7 },
  far: { left: -0.78, right: 0.77, top: 0.88, bottom: -0.85 },
};
function createMap(mount) {
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 90);
  const vector = new THREE.Vector3(),
    templates = new Map(),
    pieces = [],
    roads = [];
  const perView = 3;
  const trail = Array.from({ length: courseLessons.length / perView }, (_, i) =>
    courseLessons.slice(i * perView, (i + 1) * perView),
  );
  const lastView = trail.length - 1;
  const realmOf = (i) => Math.floor(i / 2);
  const remembered = history.state?.courseView;
  const startingRegion =
    Number.isInteger(remembered) && trail[remembered]
      ? remembered
      : Math.floor((nextLesson().number - 1) / perView);
  let bubbleSlot = 4;
  let renderer = null,
    layout,
    width,
    height,
    frame = 0,
    prevTime = 0,
    elapsed = 0,
    needsDraw = true,
    progress = startingRegion,
    goal = startingRegion,
    selected = startingRegion,
    pointer = null,
    hover = null;
  const look = { x: 0, y: 0 },
    cursor = { x: 0, y: 0 };
  const map = document.querySelector(".map"),
    popup = map.querySelector(".lesson-bubble"),
    noxLabel = map.querySelector(".nox-label");
  const markEls = [
    map.querySelector(".first-mark"),
    map.querySelector(".second-mark"),
    map.querySelector(".current-mark"),
  ];
  const controls = document.querySelector(".route-control"),
    details = controls.querySelector(".route-place");
  const routes = trail.map(() => []),
    panel = document.querySelector("#panel");
  let bounds = defaultBounds,
    roadLayer = null,
    popupWidth = 143,
    lastShadow = -1;
  const world = document.querySelector("#world");
  const skyLayers = [...document.querySelectorAll(".region-sky")];
  skyLayers.forEach((layer, index) => {
    const particles = document.createDocumentFragment();
    for (let i = 0; i < (index ? 25 : 16); i++) {
      const speck = document.createElement("i");
      speck.className = "sky-speck";
      speck.style.left = ((i * 37 + 11) % 99) + "%";
      speck.style.top = ((i * 29 + 17) % 95) + "%";
      speck.style.setProperty(
        "--drift-time",
        (index ? 7 + (i % 6) : 4 + (i % 4)) + "s",
      );
      speck.style.animationDelay = -((i % 9) + 0.3 * i) + "s";
      particles.append(speck);
    }
    layer.append(particles);
  });
  // The sky and the key light follow the camera during a swipe, including a reversed swipe.
  const palettes = [
    [0xffe8e1, 0xa190c3, 0xffe0ab, 0xffc6ed, 0xb4c6ff],
    [0xb4ceef, 0x514a79, 0xc8ddff, 0x79b8ff, 0xd89975],
    [0xd7fcff, 0x7c8fc0, 0xddf9ff, 0x6fffe6, 0xb3beff],
  ].map((colors) => colors.map((c) => new THREE.Color(c)));
  let lastAtmosphere = -1;
  function atmosphere(at) {
    if (at === lastAtmosphere) return;
    lastAtmosphere = at;
    skyLayers.forEach((layer, i) => {
      layer.style.opacity = clamp(at - i, 0, 1);
    });
    if (!renderer) return;
    const start = Math.min(Math.floor(at), 1),
      f = at - start;
    const { hemi, key, rim, fill } = scene.userData.lamps;
    [hemi.color, hemi.groundColor, key.color, rim.color, fill.color].forEach(
      (color, i) =>
        color.lerpColors(palettes[start][i], palettes[start + 1][i], f),
    );
    const night = 1 - Math.abs(1 - at);
    key.intensity = 2.7 - night * 0.93;
    hemi.intensity = 1.64 - night * 0.35;
    rim.intensity = 1.7 + night * 0.35;
  }
  function setupGraphics() {
    try {
      renderer = makeRenderer(mount);
      lights(scene, renderer);
      mount.classList.add("has-gl");
      renderer.domElement.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        useSprites();
      });
    } catch {
      useSprites();
    }
  }
  function useSprites() {
    if (renderer?.domElement) renderer.domElement.style.display = "none";
    renderer = null;
    if (!roadLayer) {
      const canvas = document.createElement("canvas");
      canvas.className = "sprite-roads";
      mount.prepend(canvas);
      roadLayer = canvas.getContext("2d");
    }
    mount.classList.remove("has-gl");
    mount.classList.add("as-sprites");
    fetch("assets/map-pieces/bounds.json")
      .then((r) => r.json())
      .then((b) => {
        bounds = b;
        needsDraw = true;
        wake();
      })
      .catch(() => {});
    for (const piece of pieces) addSprite(piece);
  }
  function addSprite(p) {
    if (p.img) return;
    const img = new Image();
    img.src = "assets/map-pieces/" + p.asset + ".webp";
    img.alt = "";
    img.draggable = false;
    img.className = "piece-sprite";
    mount.append(img);
    p.img = img;
  }
  function add(kind, zone, slot, page, phase) {
    const realm = realmOf(zone),
      asset = pieceKey(kind, realm);
    let group;
    if (renderer) {
      if (kind === "familiar") group = buildPiece(kind, realm);
      else {
        if (!templates.has(asset))
          templates.set(asset, buildPiece(kind, realm));
        group = templates.get(asset).clone(true);
      }
    } else group = new THREE.Group();
    group.userData = { ...group.userData, page };
    scene.add(group);
    const p = {
      kind,
      asset,
      zone,
      slot,
      page,
      phase,
      group,
      scale: 1,
      home: new THREE.Vector3(),
      lift: 0,
    };
    pieces.push(p);
    routes[zone][slot] = p;
    if (!renderer) addSprite(p);
    return p;
  }
  setupGraphics();
  trail.forEach((block, i) => {
    const zone = zones[realmOf(i)];
    add("familiar", i, 0, "nox", 0.8 + i);
    add(zone.hero, i, 1, zone.page, 1 + i);
    zone.forms.forEach((s, j) =>
      add(s, i, 2 + j, block[2 - j].id, j * 1.6 + i),
    );
    add("far", i, 5, null, i);
  });
  // Keep the starfield deterministic so the same route has the same constellations.
  const stardata = [],
    colors = [];
  for (let i = 0; i < 135; i++) {
    const wave = (n) => (Math.sin(i * 77.37 + n * 221.13) * 8831.39) % 1;
    stardata.push(wave(1) * 40, wave(2) * 11, -10 + wave(3) * 3);
    colors.push(1, 0.86 + Math.abs(wave(3)) * 0.1, 0.7);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(stardata, 3),
  );
  starGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.023,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  scene.add(stars);
  function project(pos) {
    vector.copy(pos).project(camera);
    return [(vector.x * 0.5 + 0.5) * width, (-vector.y * 0.5 + 0.5) * height];
  }
  function updateRoads() {
    for (const group of roads) {
      scene.remove(group);
      group.traverse((m) => m.geometry?.dispose());
    }
    roads.length = 0;
    if (!renderer) return;
    for (const parts of routes) {
      const nodes = [parts[4], parts[3], parts[2], parts[1]];
      for (let i = 0; i < 3; i++) {
        const a = nodes[i].home.clone(),
          b = nodes[i + 1].home.clone();
        a.y -= 0.045;
        b.y -= 0.025;
        const road = bridge(a, b, i, zones[realmOf(parts[1].zone)].biome);
        scene.add(road);
        road.userData.zone = parts[1].zone;
        roads.push(road);
      }
    }
  }
  function resize() {
    const rect = mount.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    layout = mapLayout(width, height);
    camera.left = -layout.W / 2;
    camera.right = layout.W / 2;
    camera.updateProjectionMatrix();
    renderer?.setSize(width, height, false);
    if (roadLayer) {
      roadLayer.canvas.width = Math.round(width);
      roadLayer.canvas.height = Math.round(height);
    }
    popupWidth = popup.offsetWidth || 143;
    for (const p of pieces) {
      p.home.copy(layout.points[p.slot]);
      p.home.x += p.zone * layout.span;
      p.scale = layout.scales[p.slot];
      p.group.scale.setScalar(p.scale);
    }
    updateRoads();
    needsDraw = true;
    wake();
  }
  function stationText() {
    const realm = realmOf(selected),
      z = zones[realm],
      block = trail[selected];
    details.textContent = z.name;
    world.dataset.biome = z.biome;
    world.dataset.mood = z.mood;
    noxLabel.querySelector("small").textContent = z.moodTitle;
    controls.querySelector(".route-count").textContent =
      realm + 1 + " / 3 · " + block[0].number + "–" + block[2].number;
    controls.querySelector('[data-step="-1"]').disabled = selected === 0;
    controls.querySelector('[data-step="1"]').disabled = selected === lastView;
    map.querySelector(".chapter").innerHTML =
      "<span>✦</span> " +
      z.name.toUpperCase() +
      " <b>·</b> УРОКИ " +
      block[0].number +
      "–" +
      block[2].number;
    map.querySelector("h1").textContent = z.heading;
    map.querySelector(".welcome p").textContent = z.intro;
    const action = map.querySelector(".hero-button");
    action.dataset.open = courseComplete() ? "learn" : nextLesson().id;
    action.lastChild.textContent = courseComplete()
      ? "К пройденным урокам"
      : "Продолжить · урок " + nextLesson().number;
    markEls.forEach((el, j) => {
      const lesson = block[2 - j];
      const state = hasWin(lesson.id)
        ? "Пройден"
        : isUnlocked(lesson)
          ? "Доступен"
          : "Закрыт";
      el.dataset.open = lesson.id;
      el.dataset.state = state;
      el.textContent = lesson.number;
      el.title = "Урок " + lesson.number + " · " + lesson.title + " · " + state;
      el.setAttribute("aria-label", el.title);
    });
    const chosen = block.find((l) => !hasWin(l.id)) || block[0];
    bubbleSlot = 4 - block.indexOf(chosen);
    popup.dataset.open = chosen.id;
    document.querySelector("#map-title").textContent = chosen.title;
    document.querySelector("#map-sub").textContent =
      "Урок " + chosen.number + " из " + courseLessons.length;
    popup.querySelector("small").textContent = hasWin(chosen.id)
      ? "ПОВТОРЕНИЕ"
      : isUnlocked(chosen)
        ? "ТЕКУЩИЙ УРОК"
        : "ВПЕРЕДИ";
  }
  function setGoal(value) {
    goal = clamp(value, 0, lastView);
    selected = Math.round(goal);
    if (history.state?.courseView !== selected) {
      history.replaceState({ ...history.state, courseView: selected }, "");
    }
    stationText();
    needsDraw = true;
    wake();
  }
  let familiarLabelHeight = noxLabel.offsetHeight;
  new ResizeObserver(() => {
    familiarLabelHeight = noxLabel.offsetHeight;
    needsDraw = true;
    wake();
  }).observe(noxLabel);
  function placeButton(el, p, rise, xOffset = 0, yOffset = 0) {
    const v = p.group.position.clone();
    v.y += rise * p.scale;
    const [x, y] = project(v);
    el.style.left =
      (el === popup && width <= 580
        ? Math.min(width - popupWidth - 6, x + xOffset)
        : x + xOffset) + "px";
    const top = y + yOffset;
    el.style.top =
      (el === noxLabel
        ? clamp(top, 12, height - familiarLabelHeight - 14)
        : top) + "px";
    el.style.bottom = "auto";
    el.style.right = "auto";
  }
  function drawSpriteRoads() {
    if (!roadLayer) return;
    roadLayer.clearRect(0, 0, width, height);
    for (const parts of routes) {
      if (Math.abs(progress - parts[1].zone) > 1.1) continue;
      const nodes = [parts[4], parts[3], parts[2], parts[1]].map((p) =>
        project(p.group.position),
      );
      roadLayer.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const [x, y] = nodes[i],
          [xx, yy] = nodes[i + 1],
          mid = (y + yy) * 0.5;
        roadLayer.beginPath();
        roadLayer.moveTo(x, y);
        roadLayer.bezierCurveTo(x + (i % 2 ? 28 : -25), mid, xx, mid, xx, yy);
        roadLayer.strokeStyle = ["#bd8c88", "#526973", "#87c5db"][
          realmOf(parts[1].zone)
        ];
        roadLayer.lineWidth = Math.max(5, height * 0.014);
        roadLayer.stroke();
        roadLayer.strokeStyle = ["#ffe1ae", "#efc98f", "#d5fcff"][
          realmOf(parts[1].zone)
        ];
        roadLayer.lineWidth = Math.max(3, height * 0.009);
        roadLayer.stroke();
      }
    }
  }
  function showSprite(p) {
    if (!p.img) return;
    const b = bounds[p.asset] ||
      defaultBounds[p.kind] || {
        left: -1.4,
        right: 1.4,
        top: 0.65,
        bottom: -1.15,
      };
    const [x, y] = project(p.group.position),
      k = (p.scale * height) / 12;
    p.img.style.width = (b.right - b.left) * k + "px";
    p.img.style.height = (b.top - b.bottom) * k + "px";
    p.img.style.transform =
      "translate3d(" + (x + b.left * k) + "px," + (y - b.top * k) + "px,0)";
    p.img.style.zIndex = String(
      p.slot === 0 ? 12 : p.slot === 5 ? 1 : p.slot + 2,
    );
    p.img.style.display = p.group.visible ? "block" : "none";
  }
  function draw(now) {
    frame = 0;
    if (document.hidden || panel.open || !layout) return;
    if (prevTime && now - prevTime < 32 && !needsDraw) {
      wake();
      return;
    }
    const dt = Math.min((now - (prevTime || now)) / 1000, 0.08);
    prevTime = now;
    elapsed += dt;
    const calm = reduced.matches,
      blend = calm ? 1 : 1 - Math.exp(-dt * 8);
    progress += (goal - progress) * blend;
    if (Math.abs(goal - progress) < 0.0002) progress = goal;
    atmosphere(
      realmOf(Math.floor(progress)) +
        (realmOf(Math.ceil(progress)) - realmOf(Math.floor(progress))) *
          (progress % 1),
    );
    look.x += (cursor.x - look.x) * blend;
    look.y += (cursor.y - look.y) * blend;
    const camX = progress * layout.span + (calm ? 0 : look.x * 0.105),
      camY = calm ? 0 : look.y * 0.05;
    camera.position.set(camX, Math.sin(tilt) * 28 + camY, Math.cos(tilt) * 28);
    camera.lookAt(camX, camY, 0);
    camera.updateMatrixWorld();
    const t = calm ? 0 : elapsed;
    for (const p of pieces) {
      p.group.visible = Math.abs(p.zone - progress) < 1.1;
      if (!p.group.visible) {
        if (p.img) p.img.style.display = "none";
        continue;
      }
      p.lift += ((hover === p ? 0.14 : 0) - p.lift) * blend;
      p.group.position.copy(p.home);
      p.group.position.y += calm
        ? 0
        : Math.sin(t * (p.slot === 1 ? 0.61 : 0.83) + p.phase) *
            (p.slot === 5 ? 0.09 : 0.046) +
          p.lift;
      p.group.rotation.y = calm
        ? 0
        : Math.sin(t * 0.3 + p.phase) * (p.slot === 1 ? 0.013 : 0.021);
      if (p.slot === 0) p.group.userData.animate?.(t, calm);
      showSprite(p);
    }
    for (const r of roads)
      r.visible = Math.abs(progress - r.userData.zone) < 1.1;
    const active = routes[selected];
    markEls.forEach((el, i) => {
      const p = active[i + 2];
      placeButton(el, p, 0.29);
      el.style.setProperty(
        "--hit-width",
        clamp(height * 0.15 * p.scale, 38, 142) + "px",
      );
    });
    placeButton(
      popup,
      active[bubbleSlot],
      0.34,
      Math.min(width * 0.028, 45),
      -Math.max(28, height * 0.042),
    );
    placeButton(noxLabel, active[0], 0, 0, Math.max(21, height * 0.032));
    if (
      renderer &&
      (Math.abs(t - lastShadow) > 0.22 || progress !== goal || needsDraw)
    ) {
      const key = scene.userData.keyLight;
      key.position.x = camX - 5;
      key.target.position.x = camX;
      renderer.shadowMap.needsUpdate = true;
      lastShadow = t;
    }
    stars.rotation.y = Math.sin(t * 0.07) * 0.012;
    if (renderer) renderer.render(scene, camera);
    else drawSpriteRoads();
    needsDraw = false;
    if (!calm || progress !== goal || pointer) wake();
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function movePoint(e) {
    const r = mount.getBoundingClientRect();
    cursor.x = clamp(((e.clientX - r.left) / width) * 2 - 1, -1, 1);
    cursor.y = clamp(((e.clientY - r.top) / height) * 2 - 1, -1, 1);
  }
  const ray = new THREE.Raycaster();
  function pick(e) {
    if (!renderer) {
      const target = e.target.closest(".piece-sprite");
      return pieces.find((p) => p.img === target);
    }
    const r = mount.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / width) * 2 - 1,
        1 - ((e.clientY - r.top) / height) * 2,
      ),
      camera,
    );
    const candidates = pieces.filter(
      (p) => p.page && p.group.visible && p.zone === selected,
    );
    const hit = ray.intersectObjects(
      candidates.map((p) => p.group),
      true,
    )[0];
    if (!hit) return null;
    for (let o = hit.object; o; o = o.parent) {
      const found = candidates.find((p) => p.group === o);
      if (found) return found;
    }
  }
  mount.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: progress,
      moved: false,
      piece: pick(e),
    };
    mount.setPointerCapture(e.pointerId);
  });
  mount.addEventListener("pointermove", (e) => {
    movePoint(e);
    if (pointer?.id === e.pointerId) {
      const dx = e.clientX - pointer.x;
      if (Math.abs(dx) > 7) {
        pointer.moved = true;
        hover = null;
        mount.classList.add("dragging");
        goal = clamp(pointer.from - dx / (width * 0.65), 0, lastView);
        if (reduced.matches) progress = goal;
        needsDraw = true;
        wake();
      }
    } else if (e.pointerType === "mouse") {
      hover = pick(e);
      mount.classList.toggle("targeted", !!hover);
      needsDraw = true;
      wake();
    }
  });
  function release(e, cancel = false) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const state = pointer;
    pointer = null;
    mount.classList.remove("dragging");
    if (mount.hasPointerCapture(e.pointerId))
      mount.releasePointerCapture(e.pointerId);
    if (!cancel && !state.moved && state.piece?.page) {
      openPage(state.piece.page);
      return;
    }
    const delta = e.clientX - state.x,
      step = Math.abs(delta) > width * 0.1 ? Math.sign(-delta) : 0;
    setGoal(
      cancel
        ? selected
        : step
          ? Math.round(state.from) + step
          : Math.round(goal),
    );
  }
  mount.addEventListener("pointerup", (e) => release(e));
  mount.addEventListener("pointercancel", (e) => release(e, true));
  mount.addEventListener("pointerleave", () => {
    hover = null;
    cursor.x = cursor.y = 0;
    mount.classList.remove("targeted");
  });
  let lastWheel = -Infinity,
    wheelSum = 0,
    lastEvent = 0;
  mount.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const x = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!x) return;
      const next = selected + Math.sign(x);
      if (next < 0 || next > lastView) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastEvent > 180) wheelSum = 0;
      lastEvent = now;
      if (now - lastWheel < 540) return;
      wheelSum += x * (e.deltaMode === 1 ? 16 : 1);
      if (Math.abs(wheelSum) > 30) {
        lastWheel = now;
        wheelSum = 0;
        setGoal(next);
      }
    },
    { passive: false },
  );
  controls.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.step) setGoal(selected + Number(b.dataset.step));
  });
  document.addEventListener("keydown", (e) => {
    if (
      panel.open ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !["ArrowLeft", "ArrowRight"].includes(e.key) ||
      e.target.closest?.("input,textarea,select")
    )
      return;
    e.preventDefault();
    setGoal(selected + (e.key === "ArrowLeft" ? -1 : 1));
  });
  function resumeMap() {
    stationText();
    needsDraw = true;
    prevTime = 0;
    wake();
  }
  panel.addEventListener("close", resumeMap);
  window.addEventListener("pageshow", resumeMap);
  reduced.addEventListener("change", () => {
    needsDraw = true;
    wake();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      prevTime = 0;
      wake();
    }
  });
  markEls.forEach((el, i) => {
    el.addEventListener(
      "pointerenter",
      () => (hover = routes[selected][i + 2]),
    );
    el.addEventListener("pointerleave", () => (hover = null));
  });
  new ResizeObserver(resize).observe(mount);
  resize();
  stationText();
  mount.dataset.ready = "true";
}
function stationDisplay(mount) {
  const frameEl = mount.closest(".station-figure"),
    dialog = mount.closest("dialog");
  let renderer,
    scene,
    camera,
    object,
    frame = 0,
    t = 0,
    last = 0,
    angle = 0,
    drag = null,
    attempted = false;
  const models = new Map();
  function ensure() {
    if (attempted) return;
    attempted = true;
    try {
      renderer = makeRenderer(mount);
      scene = new THREE.Scene();
      lights(scene, renderer);
      camera = new THREE.OrthographicCamera(-2, 2, 1.5, -1.5, 0.1, 80);
      camera.position.set(0.16, 2.9, 9);
      camera.lookAt(0, 1.04, 0);
      const base = new THREE.Group();
      for (const [r, h, y, color] of [
        [1.1, 0.16, -0.19, 0x392647],
        [1.02, 0.085, -0.08, 0xe7ac64],
        [1, 0.1, 0, 0x654677],
        [0.94, 0.022, 0.061, 0xf5cb89],
      ]) {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r * 0.98, h, 48),
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.38,
            metalness: 0.25,
          }),
        );
        m.position.y = y;
        m.receiveShadow = true;
        base.add(m);
      }
      scene.add(base);
      mount.classList.add("has-gl");
    } catch {
      renderer = null;
    }
  }
  function refresh() {
    if (dialog && !dialog.open) return;
    const kind = frameEl.dataset.relic || "nox";
    ensure();
    if (!renderer) return;
    const mood = frameEl.dataset.mood || "joy",
      key = kind === "nox" ? "nox-" + mood : kind;
    if (!models.has(key)) {
      const model =
        kind === "nox" ? createNox(THREE, mood) : createRelic(THREE, kind);
      if (kind === "nox") model.scale.setScalar(0.72);
      models.set(key, model);
    }
    if (object !== models.get(key)) {
      if (object) scene.remove(object);
      object = models.get(key);
      object.position.y = 0.09;
      scene.add(object);
      angle = -0.17;
    }
    const rect = mount.getBoundingClientRect();
    if (rect.width && rect.height) {
      renderer.setSize(rect.width, rect.height, false);
      const aspect = rect.width / rect.height,
        halfHeight = Math.max(1.53, 1.35 / aspect);
      Object.assign(camera, {
        left: -halfHeight * aspect,
        right: halfHeight * aspect,
        top: halfHeight,
        bottom: -halfHeight,
      });
      camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
    }
    wake();
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!renderer || !object || document.hidden || (dialog && !dialog.open))
      return;
    if (now - last < 32 && !reduced.matches) {
      wake();
      return;
    }
    t += Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    object.rotation.y =
      angle + (reduced.matches ? 0 : Math.sin(t * 0.62) * 0.18);
    object.position.y =
      0.09 + (reduced.matches ? 0 : 0.025 * Math.sin(t * 1.7));
    object.userData.animate?.(t, reduced.matches);
    renderer.render(scene, camera);
    if (!reduced.matches) wake();
  }
  mount.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, a: angle };
    mount.setPointerCapture(e.pointerId);
  });
  mount.addEventListener("pointermove", (e) => {
    if (drag) {
      angle = drag.a + (e.clientX - drag.x) * 0.013;
      wake();
    }
  });
  mount.addEventListener("pointerup", () => (drag = null));
  mount.addEventListener("pointercancel", () => (drag = null));
  new MutationObserver(refresh).observe(frameEl, {
    attributes: true,
    attributeFilter: ["data-relic", "data-mood"],
  });
  if (dialog)
    new MutationObserver(refresh).observe(dialog, {
      attributes: true,
      attributeFilter: ["open"],
    });
  new ResizeObserver(refresh).observe(mount);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  reduced.addEventListener("change", refresh);
  refresh();
}
const mapMount = document.querySelector("#map-scene");
if (mapMount) createMap(mapMount);
document.querySelectorAll(".station-canvas").forEach(stationDisplay);
