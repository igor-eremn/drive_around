import fs from "node:fs";
import { domains, mind } from "./drawn.mjs";

// What each shot shows. `prepare` runs in the page in normal time and returns the camera move, which then runs picture by picture.
// Lengths follow the narration, with a little extra at the end for the dissolves in cut.py.

/** Lets the city fill up, at 8 times the speed, then goes back to normal. */
const fill = `const fill = async (seconds) => { set.net.send("speed", 8); await set.until(() => set.stats()?.seconds > seconds, 90); set.net.send("speed", 1); await set.wait(1500); };`;
const prepare = (body) => `async (set) => { ${fill} const { mix, soft, between } = set; ${body} }`;


/** Cars that drive freely, best first by `score`; it gets the car and the others near it, seen from it. */
const CHOOSE = `const choose = (score) => { let best = -1, top = 0; const n = set.count(), all = Array.from({ length: n }, (_, i) => set.car(i));
  for (let i = 0; i < n; i++) { const c = all[i]; if (c.flags & 1) continue; const [fx, fy] = [Math.cos(c.a), Math.sin(c.a)], near = [];
    for (let j = 0; j < n; j++) { const o = all[j], dx = o.x - c.x, dy = o.y - c.y; if (j !== i && !(o.flags & 1) && Math.abs(dx) < 90 && Math.abs(dy) < 90) near.push({ id: j, ahead: dx * fx + dy * fy, right: dy * fx - dx * fy, same: Math.cos(o.a - c.a), flags: o.flags }); }
    const s = score({ id: i, ...c, kind: set.city.kinds[i] }, near); if (s > top) [best, top] = [i, s]; } return best; };
  const waitFor = (score, seconds = 60) => set.until(() => { const i = choose(score); return i >= 0 ? { i } : null; }, seconds).then((r) => r.i);
  const inside = (c) => Math.abs(c.x) < 620 && c.y > -560 && c.y < 220; // not at the dark edge of the city
  const free = (near) => !near.some((o) => o.same > 0.5 && o.ahead > 0 && Math.abs(o.right) < 8 && o.flags & 18);
  const roadEnds = (c) => Math.min(...set.city.junctions.map((j) => { const dx = j.outline[0] - c.x, dy = j.outline[1] - c.y, a = dx * Math.cos(c.a) + dy * Math.sin(c.a); return a > 0 && Math.abs(dy * Math.cos(c.a) - dx * Math.sin(c.a)) < 22 ? a : 1e9; }));`;
const withCars = (body) => prepare(CHOOSE + body);
const only = (...panels) => `.hud > *, .right > *, .bottom > * {display:none!important} ${panels.join(",")} {display:block!important}`;

/** A dark studio with every model of car: a row whose headlights come on, then each one by itself. Times for the cut: LINE, then one car every EACH seconds. */
async function showroom(set) {
  const [THREE, { buildCar, carShapes, BEACONS }] = await Promise.all([set.load("/deps/three.js"), set.load("/src/scene/carGeometry.ts")]);
  const [LINE, EACH] = [2, 0.8];
  const paints = ["#1b53d9", "#0a9a8c", "#2fa4e7", "#f26a1b", "#7b3fc4", "#0a9a8c", "#f2400f", "#ffbe0b", "#1b53d9", "#f26a1b", "#f7f6f2", "#f7f6f2"];
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999";
  document.body.append(canvas);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(2);
  gl.setSize(innerWidth, innerHeight, false);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), studio = new THREE.Scene();
  scene.background = new THREE.Color("#020308");
  // Long lamps, seen only as reflections in the paint.
  for (const [x, y, z, w, h, power, color] of [[0, 9, 0, 16, 1.2, 16, "#ffffff"], [0, 5, 10, 18, 0.9, 9, "#bcd4ff"], [-10, 3, 0, 1, 5, 7, "#ffb070"], [10, 3, -4, 1, 5, 9, "#5d8dff"], [0, 4, -10, 18, 0.8, 9, "#ffd9b0"]]) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    studio.add(lamp);
  }
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(studio, 0.01).texture;
  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "#fff"); g.addColorStop(0.12, "#889"); g.addColorStop(0.45, "#181a22"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const cars = carShapes.map(({ length, width }, kind) => {
    const body = buildCar(kind, true), color = body.getAttribute("color"), own = new THREE.Color(paints[kind]);
    for (let i = 0; i < color.count; i++) if (Math.min(color.getX(i), color.getY(i), color.getZ(i)) > 0.999) color.setXYZ(i, own.r, own.g, own.b);
    const on = { value: 0 };
    const paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 });
    paint.onBeforeCompile = (s) => {
      s.uniforms.uOn = on;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 facade; varying vec2 vShine;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvShine = facade;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uOn; varying vec2 vShine;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (vShine.x < -1.5 && vShine.x > -2.5) totalEmissiveRadiance += vColor.rgb * vShine.y * uOn * 1.6;");
    };
    const car = new THREE.Group(), mesh = new THREE.Mesh(body, paint), twin = new THREE.Mesh(body, paint);
    twin.scale.y = -1; // its reflection in the floor
    car.add(mesh, twin);
    const halo = (x, y, z, size, tint) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: tint, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })); s.position.set(x, y, z); s.scale.setScalar(size); car.add(s); return s; };
    const lamps = (kind === 8 ? [0] : [-1, 1]).map((v) => halo(length / 2 - (kind === 8 ? 0.42 : 0.02), { 3: 0.75, 9: 0.8, 8: 0.85, 6: 0.51, 0: 0.6, 7: 0.6, 11: 0.6, 4: 0.62 }[kind] ?? 0.72, v * (width / 2 - 0.3), 1.1, "#a8906a"));
    const beacon = BEACONS[kind];
    const blue = beacon ? [-1, 1].map((v) => halo(beacon.x, beacon.height + 0.04, v * beacon.apart, 2.2, "#2f62ff")) : [];
    scene.add(car);
    return { car, lamps, blue, length, width, light: (k, s) => { on.value = k; for (const l of lamps) l.visible = k > 0.02, l.material.opacity = k * 0.8; blue.forEach((b, i) => (b.visible = k > 0.5 && Math.floor(s * 7) % 2 === i)); } };
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#020308", transparent: true, opacity: 0.84 }));
  scene.add(floor);
  // A glowing wall in a colour of its own behind every car, and its light on the floor.
  const walls = ["#ff3a4f", "#ff8a1e", "#3b5bff", "#ff2e88", "#ff7a1e", "#8b3dff", "#ff3a4f", "#1e8cff", "#12b5a6", "#ff3a4f", "#2f5bff", "#ffb01e"];
  const wall = new THREE.Group(), sheen = [1, -1].map((v) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.y = v * 0.2; wall.add(s); return s; });
  const bars = Array.from({ length: 9 }, (_, i) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 9), new THREE.MeshBasicMaterial({ color: "#fff", transparent: true })); b.position.set((i - 4) * 3.1, 0, 0.1); b.rotation.z = -0.35; wall.add(b); return b; });
  scene.add(wall);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 200);
  const order = [4, 0, 7, 1, 2, 5, 8, 9, 3, 10, 11, 6];
  // Eye from and to, and what it looks at, in car lengths ahead, metres up and car lengths to the side.
  const views = [[[1.5, 0.9, 1.1], [1.15, 0.7, 1.0]], [[-0.3, 0.8, 1.7], [0.35, 0.8, 1.55]], [[1.5, 2.1, -0.9], [1.2, 1.7, -0.85]], [[1.35, 0.35, 0.5], [1.2, 0.5, 0.75]], [[0.9, 1.3, 1.5], [1.2, 1.2, 1.15]], [[-1.4, 1.4, 1.0], [-1.1, 1.2, 1.1]],
    [[1.5, 0.7, 1.9], [1.1, 0.7, 2.1]], [[1.25, 1.1, 0.55], [1.05, 1.3, 0.75]], [[1.4, 0.5, 0.75], [1.15, 0.8, 0.9]], [[1.3, 1.3, -0.95], [1.05, 1.5, -1.0]], [[1.5, 0.45, 0.7], [1.25, 0.6, 0.85]], [[-1.2, 0.6, 1.25], [1.25, 0.42, 0.95]]];
  const ease = (x) => 1 - (1 - x) ** 3;
  const at = (_, s) => {
    if (s < LINE) {
      cars.forEach((c, k) => {
        const place = 11 - order.indexOf(k); // the fastest one stands in front
        c.car.visible = true;
        c.car.position.set(-c.length / 2, 0, (place - 5.5) * 3);
        const since = s - 0.15 - (11 - place) * 0.13; // from the far end to the near one
        c.light(since < 0 ? 0 : since < 0.07 ? 1 : since < 0.12 ? 0.25 : 1, s);
      });
      wall.visible = false;
      const k = s / LINE;
      scene.environmentRotation.set(0, 0.6 * k, 0);
      scene.environmentIntensity = 0.2 + 0.5 * k;
      camera.fov = 34;
      camera.position.set(8.2 - 1.2 * ease(k), 1.15 + 0.35 * k, -22 + 2 * ease(k));
      camera.lookAt(-2.4, 0.95, -11.5);
    } else {
      const n = Math.min(11, Math.floor((s - LINE) / EACH + 1e-6)), u = s - LINE - n * EACH, k = Math.min(1, u / (n === 11 ? 1.3 : 0.8));
      cars.forEach((c, i) => (c.car.visible = i === order[n]));
      const c = cars[order[n]], [from, to] = views[n], e = ease(k), long = Math.max(c.length, 3.2);
      const [a, h, side] = from.map((v, i) => v + (to[i] - v) * e);
      c.car.position.set(0, 0, 0);
      c.light(1, s);
      scene.environmentIntensity = 1.15;
      scene.environmentRotation.set(0, n * 1.3 + 1.1 * k, 0); // the lamps glide over the paint
      camera.fov = 30 + 12 * (1 - e);
      const close = { 8: 0.8, 9: 0.72, 3: 0.84, 10: 0.84 }[order[n]] ?? 0.74; // it fills the picture
      camera.position.set(a * long * close, h * Math.max(1, c.width / 2), side * long * close);
      camera.lookAt(0, c.width * 0.4, 0);
      wall.visible = true;
      const far = Math.hypot(a, side), depth = long * 0.9 + 3;
      wall.position.set((-a / far) * depth, 1.2, (-side / far) * depth);
      wall.rotation.y = Math.atan2(a, side);
      for (const s of sheen) s.scale.set(30, 11, 1), s.material.color.set(walls[n]).multiplyScalar(0.75);
      bars.forEach((b, i) => { b.material.color.set(walls[n]).lerp(new THREE.Color("#fff"), 0.35); b.material.opacity = 0.55; b.position.x = (i - 4) * 3.1 + 2.5 * (1 - e); });
    }
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  };
  at(0, 2.1);
  return { at, about: JSON.stringify(order.map((k) => carShapes[k].name)) };
}

/** Three methods race, then the fourth is left alone with the whole picture: slow at first, then faster and faster. */
async function hunt(set) {
  const { flatten, drawCity, drawSearch } = await set.load("/src/search/map.ts");
  const go = async (...trip) => { const before = set.app.getState().search; set.net.send("search", trip[0], { goal: trip[1] }); await set.until(() => set.app.getState().search !== before, 20); return set.app.getState().search; };
  const ends = set.city.links.map((l) => [l.path[0], l.path[1]]);
  let race;
  // A usual trip: BFS ends up on a slower way than A* and Dijkstra, and DFS gets lost.
  for (let n = 0; n < 4000; n++) {
    const [a, b] = [0, 0].map(() => Math.floor(Math.random() * ends.length)), away = Math.hypot(ends[a][0] - ends[b][0], ends[a][1] - ends[b][1]);
    if (away < 750 || away > 1200) continue;
    const found = await go(a, b), [astar, dijkstra, bfs, dfs] = found.runs, blocks = (r) => r.visits.length / 2;
    if (blocks(astar) < 90 && blocks(dijkstra) > blocks(astar) * 1.5 && blocks(bfs) > blocks(dijkstra) * 1.15 && bfs.seconds > astar.seconds * 1.4 && dfs.seconds > 3600 && blocks(dfs) > 250) { race = found; break; }
  }
  if (!race) throw new Error("no such trip");
  const flat = flatten(set.city), blocks = race.runs.map((r) => r.visits.length / 2);
  const stage = document.createElement("div");
  stage.style.cssText = "position:fixed;inset:0;z-index:99999;background:radial-gradient(#0c1430,#04060f 75%);overflow:hidden;perspective:1500px";
  document.body.append(stage);
  const sheet = (w, h, sharp, css) => {
    const box = document.createElement("div");
    box.style.cssText = `position:absolute;${css}`;
    const [base, top] = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = w * sharp; c.height = h * sharp; c.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; box.append(c); return c; });
    top.style.filter = "drop-shadow(0 0 7px #3d7bffcc)";
    drawCity(base.getContext("2d"), flat, w, h);
    stage.append(box);
    return { box, show: (run, step) => drawSearch(top.getContext("2d"), flat, w, h, race.start, race.goal, run, step) };
  };
  const tall = flat.box.h / flat.box.w;
  const small = [0, 1, 2].map((k) => sheet(440, 440 * tall, 2.8, `left:${20 + k * 635}px;top:${160}px;width:610px;height:${610 * tall}px`));
  const large = sheet(800, 800 * tall, 3.6, `left:300px;top:${395 - 660 * tall}px;width:1320px;height:${1320 * tall}px`);
  const FIRST = 7, pace = blocks[2] / 5.2; // the same for all three
  const [SLOW, ALL] = [2.6, 8.2], n = blocks[3], rest = n - 8 * SLOW;
  let bend = 1; // so that it speeds up without a jump
  while ((rest * bend) / (Math.exp(bend) - 1) / (ALL - SLOW) > 8) bend += 0.01;
  const looked = (u) => (u < SLOW ? 8 * u : u < ALL ? 8 * SLOW + (rest * (Math.exp((bend * (u - SLOW)) / (ALL - SLOW)) - 1)) / (Math.exp(bend) - 1) : n + ((u - ALL) / 1.8) * race.runs[3].path.length);
  const ticks = [];
  for (let u = 0, last = 0; u < ALL; u += 0.002) if (Math.floor(looked(u)) > last) ticks.push(+(FIRST + u).toFixed(3)), (last = Math.floor(looked(u)));
  const at = (_, s) => {
    const deep = s >= FIRST, u = s - FIRST;
    small.forEach((m, k) => { m.box.style.display = deep ? "none" : ""; if (!deep) m.show(race.runs[k], s * pace); });
    large.box.style.display = deep ? "" : "none";
    if (!deep) return;
    const k = Math.min(1, u / 12.5), out = set.soft(u, ALL - 0.4, ALL + 1.6);
    large.box.style.transform = `translateZ(${set.mix(150 - 120 * k, -330, out)}px) rotateX(${set.mix(50, 30, out)}deg) rotateZ(${-9 + 14 * k}deg)`;
    large.show(race.runs[3], looked(u));
  };
  at(0, 8);
  at(0, 0);
  return { at, about: JSON.stringify({ runs: race.runs.map((r, k) => ({ method: r.method, blocks: blocks[k], seconds: r.seconds, found: k < 3 ? blocks[k] / pace : FIRST + ALL })), first: FIRST, ticks, drawn: FIRST + ALL + 1.8 }) };
}

/** Every network that was trained and kept, each once, with the one in the app first. */
function networks() {
  const folder = new URL("../../data/", import.meta.url), found = new Map();
  const read = (name) => { const { inputs, weights } = JSON.parse(fs.readFileSync(new URL(name, folder), "utf8")); if (weights) found.set(weights.join(), { ins: inputs, weights: weights.map((w) => +w.toFixed(3)) }); };
  read("best-network.json");
  for (const name of fs.readdirSync(folder, { recursive: true }).filter((n) => n.endsWith(".json")).sort()) read(name);
  return [...found.values()];
}
const { seen } = JSON.parse(fs.readFileSync(new URL("mind.json", import.meta.url), "utf8"));
/** When the idea, the real network and all the trained ones appear, when the best is picked, and the end: seconds. */
const STEPS = [0, 5.2, 11, 13.4, 17];

export const shots = {
  /** Inside the network. */
  mind: { seconds: 17, within: true, prepare: `(set) => (${mind})(set, ${JSON.stringify({ seen, nets: networks(), steps: STEPS })})` },
  /** Go, JavaScript and Blood in three strips: torn apart, into the eyes, in their worlds, face to face, and when each name is said. */
  domains: { seconds: 11.2, within: true, prepare: `(set) => (${domains})(set, { TEAR: 1, EYES: 2.5, BODY: 4.5, FACE: 5, said: [5.2, 5.95, 7.35] })` },
  /** Every model of car. */
  cars: { seconds: 12.4, within: true, prepare: showroom },
  /** Low over the river, toward the tall buildings. */
  river: { seconds: 5.8, prepare: prepare(`await fill(150);
    return { at: (t) => set.look(between([640, 95, 335], [455, 66, 300], t), between([150, 0, 130], [70, 0, 90], t), 32) };`) },
  /** Streaks on the raised expressway. */
  streaks: { seconds: 4.8, prepare: prepare(`await fill(150);
    return { at: (t) => set.look(between([455, 105, 75], [405, 92, 45], t), between([180, 6, -45], [150, 6, -50], t), 34) };`) },
  /** From above the roofs down to one car, with its route on the road. */
  dive: { seconds: 6.3, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => [0, 4, 6].includes(c.kind) && !(c.flags & 30) && inside(c) && free(near) && roadEnds(c) > 95 ? 1 + near.filter((o) => Math.abs(o.ahead) < 50).length : 0);
    set.net.selectCar(i); set.app.setState({ camera: "free" }); await set.wait(600); const spot = set.beside(i);
    return { at: (t) => { const k = soft(t, 0.02, 0.72); set.ring(k < 0.5); set.look(spot(mix(-150, -10.5, k), mix(-36, -2.2, k), mix(175, 3.4, k)), spot(mix(30, 7, k), 0, mix(0, 1.1, k)), mix(40, 46, k)); } };`) },
  /** Driving just ahead of a car, looking back at it and the ones behind. */
  ahead: { seconds: 8.8, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => [0, 1, 4, 6, 7].includes(c.kind) && !(c.flags & 30) && inside(c) && free(near) && roadEnds(c) > 85 && near.every((o) => o.same < 0.9 || o.ahead < 3 || o.ahead > 22 || Math.abs(o.right) > 2) ? near.filter((o) => o.same > 0.95 && o.ahead < -6 && o.ahead > -32 && o.right > -5 && o.right < 2).length : 0);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(11, 9, t), mix(0.9, -1.9, t), mix(1.5, 2, t)), spot(-6, -1, 0.9), 42) };`) },
  /** A queue at a red light, from the crossing. */
  queue: { seconds: 6.8, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => c.flags & 16 && roadEnds(c) < 30 && !near.some((o) => o.same > 0.9 && o.ahead > 2 && Math.abs(o.right) < 2) ? near.filter((o) => o.same > 0.9 && o.flags & 16 && o.ahead < 0).length : 0);
    const spot = set.beside(i); const from = [spot(25, 6, 7.5), spot(13, 3, 4.6)], to = spot(-12, 0, 1); // above every truck that crosses
    return { at: (t) => set.look(between(from[0], from[1], t), to, 40) };`) },
  /** A junction, with what its light sees and decides. */
  think: { seconds: 6.8, prepare: withCars(`await fill(150); set.net.send("lights", 1);
    const at = (j) => { let x = 0, y = 0; for (let k = 0; k < j.outline.length; k += 3) { x += j.outline[k]; y += j.outline[k + 1]; } const n = j.outline.length / 3; return [x / n, y / n]; };
    const busy = (j) => { const [x, y] = at(j); let n = 0; for (let i = 0; i < set.count(); i++) { const c = set.car(i); if (!(c.flags & 1) && Math.hypot(c.x - x, c.y - y) < 60) n++; } return n; };
    const j = set.city.junctions.filter((j) => j.signal).sort((a, b) => busy(b) - busy(a))[2]; const [x, y] = at(j);
    set.net.selectLight(j.id); await set.until(() => set.app.getState().junctions[0]); await set.wait(500);
    return { at: (t) => { const a = mix(0.5, 0.95, t), r = mix(44, 36, t); set.look([x + Math.sin(a) * r + 9, mix(88, 72, t), y + Math.cos(a) * r], [x + 9 * Math.cos(a), 0, y - 9 * Math.sin(a)], 38); } };`) },
  /** Two cities from the same moment, a while later. */
  compare: { seconds: 9.8, view: 1440, css: only(".sides") + ".sides{display:grid!important} .sides span{display:none!important}", prepare: prepare(`await fill(240); set.net.send("lights", 0); await set.wait(300);
    set.look([80, 420, 700], [0, 0, 20]); set.net.send("splitLights", 1); set.net.send("speed", 8); await set.until(() => set.app.getState().server?.split); const from = set.stats().seconds;
    await set.until(() => set.stats().seconds > from + 330, 70);
    return { at: (t) => set.look(between([60, 330, 640], [-20, 300, 560], t), between([-10, 0, 20], [-20, 0, 0], t), 34), about: document.querySelector(".score")?.textContent };`) },
  /** A fresh wreck. */
  crash: { seconds: 4.8, prepare: withCars(`await fill(150); set.net.send("crashes", 0);
    const i = await waitFor((c, near) => [0, 1, 4, 5, 6, 7].includes(c.kind) && !(c.flags & 18) && inside(c) && c.h < 1 && roadEnds(c) > 40 && roadEnds(c) < 140 && !near.some((o) => o.same > 0.5 && o.right < -1.5 && o.right > -6 && Math.abs(o.ahead) < 30) ? 1 + near.filter((o) => o.same > 0.9 && o.ahead < -5).length : 0);
    set.net.send("crash", i); await set.until(() => set.car(i).flags & 64); await set.wait(5000); const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(11, 8, t), mix(-1, -4.5, t), mix(4, 2.8, t)), spot(-4, -0.8, 0.5), 46) };`) },
  /** A siren on its way through the queue. */
  rescue: { seconds: 5.4, prepare: withCars(`await fill(150); set.net.send("crashes", 60); let n = 0;
    const helpers = () => (set.stats()?.crashes ?? []).filter((c) => c.helper >= 0 && !c.arrived).map((c) => c.helper);
    const i = await waitFor((c, near) => { if (c.id === 0 && ++n % 8 === 0) for (let k = 0; k < 5; k++) set.net.send("crash", Math.floor(Math.random() * 2000));
      return helpers().includes(c.id) && roadEnds(c) > 62 && !(c.flags & 16) && near.filter((o) => o.same > 0.95 && o.ahead > 4 && o.ahead < 50 && Math.abs(o.right) < 5).length >= 5 ? 1 : 0; }, 100);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(-17, -12, t), mix(-1, 0.5, t), mix(7.5, 5.5, t)), spot(12, 0, 0.5), 44), about: "helper " + i + " kind " + set.city.kinds[i] };`) },
  /** Behind a car in the rain. */
  rain: { seconds: 4.2, prepare: withCars(`await fill(150); set.net.send("rain", 1); await set.wait(9000);
    const i = await waitFor((c, near) => [0, 1, 4, 6, 7].includes(c.kind) && !(c.flags & 18) && inside(c) && c.h < 1 && roadEnds(c) > 75 && free(near) ? 1 + near.filter((o) => o.ahead > 5 && o.ahead < 60 && Math.abs(o.right) < 12).length : 0);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(-12, -9, t), mix(-1.2, 1, t), mix(3.6, 2.6, t)), spot(12, 0, 0.8), 46) };`) },
  /** Four methods look for the same way. */
  search: { seconds: 21, within: true, prepare: hunt },
  /** From the driver's seat. */
  seat: { seconds: 3.4, within: true, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => c.kind === 1 && !(c.flags & 30) && inside(c) && c.h < 1 && free(near) && roadEnds(c) > 85 ? near.filter((o) => o.ahead > 8 && o.ahead < 80).length : 0);
    set.net.selectCar(i); set.app.setState({ camera: "driver" }); await set.wait(1500); return { at: () => {} };`) },
  /** A closed street, and how freely the others flow. */
  map: { seconds: 4.1, prepare: prepare(`await fill(120); const near = (l) => Math.hypot(l.path[0] + 31, l.path[1] - 110);
    const link = set.city.links.map((l, i) => [l, i]).filter(([l]) => set.city.roads[l.road].name === "Grand Boulevard").sort((a, b) => near(a[0]) - near(b[0]))[0][1];
    set.net.send("close", link, { whole: true, after: 0, lasting: 0 }); await fill(260); set.app.setState({ paint: "traffic" }); set.look([0, 300, 420], [0, 0, 100]); await set.wait(800);
    return { at: (t) => set.look(between([110, 215, 400], [60, 190, 345], t), between([-20, 0, 105], [-30, 0, 100], t), 38), about: JSON.stringify(set.app.getState().server.closures ?? Object.keys(set.app.getState().server)) };`) },
  /** Night turns to day. */
  day: { seconds: 6.1, prepare: prepare(`await fill(150);
    return { at: (t) => { if (t > 0.36) set.app.setState({ night: false }); const a = mix(-0.55, -0.2, t); set.look([60 + Math.sin(a) * 430, 205, -20 + Math.cos(a) * 430], [60, 20, -30], 34); } };`) },
  /** Three programming languages get more and more cars. It measures itself, so nothing else may run. */
  languages: { seconds: 90, view: 1300, page: "#languages", ready: "Everyone keeps up", until: `/Finished/.test(document.body.textContent)`,
    css: ".languages, .bottom {display:none!important} .sign-over{font-size:0!important;background:none!important} .sign-over > *{font-size:30px!important}", prepare: `async () => ({ at: () => {} })` },
  /** The last look back, behind the title. */
  end: { seconds: 6.8, prepare: prepare(`await fill(150);
    return { at: (t) => { const k = soft(t, -0.3, 1.15); set.look(between([-330, 90, 330], [-560, 330, 620], k), between([40, 30, -20], [30, 0, -40], k), 34); } };`) },
};
