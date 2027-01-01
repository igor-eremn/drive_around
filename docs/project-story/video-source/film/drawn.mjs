// Two scenes that are drawn for the trailer instead of filmed in the city. Both run in the page, like `prepare` in shots.mjs.

/**
 * How a traffic light thinks, in three steps, each at its second in `data.steps`.
 * First the idea, with three numbers and four cells. Then the real network: 25 numbers go in, 32 cells, 2 answers; what lights up is computed from
 * what a real light saw, `data.seen`. At last every network that was trained, each with its own weights, `data.nets`; the first is the one in the app.
 */
export async function mind(set, data) {
  const THREE = await set.load("/deps/three.js");
  const { soft, mix } = set, [, REAL, ALL, PICK, END] = data.steps;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999";
  document.body.append(canvas);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1.5);
  gl.setSize(innerWidth, innerHeight, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02040c");
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 900);

  const glowing = (uniforms, vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const corners = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]];
  /** Draws networks: nodes { at, kind, lit } with kind 0 in, 1 cell, 2 and 3 the answers, and wires { a, b, layer, weight, carried }. `phase` shifts the light that runs through. */
  const drawn = (nodes, wires, scale = 1) => {
    const uniforms = { uPulse: { value: 0 }, uBlur: { value: 0 }, uWide: { value: 0.018 * scale }, uSize: { value: scale }, uGain: { value: 1 } };
    const make = (attributes) => { const g = new THREE.BufferGeometry(); for (const [name, [array, size]] of Object.entries(attributes)) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(array), size)); return g; };
    const each = (list, f) => list.flatMap((x) => corners.flatMap((c) => f(x, c)));
    const lines = make({ position: [each(wires, (w) => nodes[w.a].at), 3], end: [each(wires, (w) => nodes[w.b].at), 3], corner: [each(wires, (_, c) => c), 2], layer: [each(wires, (w) => [w.layer]), 1], phase: [each(wires, (w) => [w.phase ?? 0]), 1], power: [each(wires, (w) => [w.weight, w.carried ?? 0]), 2] });
    const dots = make({ position: [each(nodes, (n) => n.at), 3], corner: [each(nodes, (_, [x, y]) => [x * 2 - 1, y]), 2], lit: [each(nodes, (n) => [n.lit ?? 0]), 1], kind: [each(nodes, (n) => [n.kind]), 1] });
    const parts = [new THREE.Mesh(lines, glowing(uniforms, `
      attribute vec3 end; attribute vec2 corner, power; attribute float layer, phase; uniform float uWide;
      varying vec2 vAt, vPower; varying float vLayer, vFar, vThin, vPhase;
      void main() {
        vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(end, 1.0), p = mix(a, b, corner.x);
        vec2 way = normalize((b.xy / min(b.z, -0.1) - a.xy / min(a.z, -0.1)) + 1e-5);
        float wish = uWide * (0.5 + 2.2 * abs(power.x) + 1.6 * power.y), wide = max(wish, -p.z * 0.0010);
        p.xy += vec2(-way.y, way.x) * corner.y * wide;
        vAt = corner; vPower = power; vLayer = layer; vFar = -p.z; vPhase = phase;
        vThin = wish / wide; // thinner than a pixel: weaker instead
        gl_Position = projectionMatrix * p;
      }`, `
      uniform float uPulse, uBlur, uGain; varying vec2 vAt, vPower; varying float vLayer, vFar, vThin, vPhase;
      void main() {
        vec3 tint = vPower.x > 0.0 ? vec3(0.16, 0.55, 1.0) : vec3(1.0, 0.42, 0.12);
        float head = mod(uPulse + vPhase, 2.5) - vLayer - vAt.x; // the light runs through the first half, then the second
        float pulse = exp(-abs(head) * (head > 0.0 ? 7.0 : 34.0)) * (1.0 - uBlur) + 0.16 * uBlur;
        vec3 c = tint * (0.05 + 0.30 * min(1.0, abs(vPower.x) * 1.6)) + mix(tint, vec3(1.0), 0.45) * pulse * vPower.y * 2.0;
        gl_FragColor = vec4(c * (1.0 - vAt.y * vAt.y) * smoothstep(0.15, 1.4, vFar) * vThin * uGain, 1.0);
      }`)), new THREE.Mesh(dots, glowing(uniforms, `
      attribute vec2 corner; attribute float lit, kind; uniform float uSize; varying vec2 vAt; varying float vLit, vKind, vFar;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        p.xy += corner * max(uSize * (kind > 1.5 ? 1.5 + 1.6 * smoothstep(30.0, 120.0, -p.z) : 0.62) * (0.6 + 0.9 * min(lit, 1.4)), -p.z * 0.004);
        vAt = corner; vLit = lit; vKind = kind; vFar = -p.z;
        gl_Position = projectionMatrix * p;
      }`, `
      uniform float uGain; varying vec2 vAt; varying float vLit, vKind, vFar;
      void main() {
        float r = length(vAt); if (r > 1.0) discard;
        vec3 tint = vKind < 0.5 ? vec3(0.45, 0.75, 1.0) : vKind < 1.5 ? vec3(0.75, 0.85, 1.0) : vKind < 2.5 ? vec3(0.1, 1.0, 0.55) : vec3(1.0, 0.62, 0.16);
        float core = smoothstep(0.24, 0.17, r), halo = exp(-r * 4.5) * (1.0 - r), ring = smoothstep(0.05, 0.0, abs(r - 0.34)) * 0.5;
        gl_FragColor = vec4(tint * (core * (0.18 + vLit) + halo * vLit * 1.1 + ring * (0.12 + vLit * 0.6)) * smoothstep(0.2, 1.5, vFar) * uGain, 1.0);
      }`))];
    for (const p of parts) p.frustumCulled = false, scene.add(p);
    return {
      uniforms,
      show: (seen) => parts.forEach((p) => (p.visible = seen)),
      light: (i, v) => { for (let c = 0; c < 6; c++) dots.attributes.lit.setX(i * 6 + c, v); dots.attributes.lit.needsUpdate = true; },
      carry: (i, weight, v) => { for (let c = 0; c < 6; c++) lines.attributes.power.setXY(i * 6 + c, weight, v); lines.attributes.power.needsUpdate = true; },
      carried: (i) => lines.attributes.power.getY(i * 6),
    };
  };
  const label = (size, css = "") => {
    const box = document.createElement("div");
    box.style.cssText = `position:fixed;z-index:100000;white-space:nowrap;color:#e9eefb;font:500 ${size}px "Avenir Next";text-shadow:0 0 14px #02040c,0 0 6px #02040c;${css}`;
    document.body.append(box);
    /** side: -1 ends left of the point, 1 begins right of it, 0 stands below it. */
    return (at, words, alpha, side) => {
      const p = new THREE.Vector3(...at).project(camera), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight;
      box.textContent = words;
      box.style.opacity = p.z < 1 ? alpha : 0;
      box.style.left = `${x}px`; box.style.top = `${y}px`;
      box.style.transform = side < 0 ? "translate(calc(-100% - 46px),-50%)" : side > 0 ? "translate(56px,-50%)" : "translate(-50%,0)";
    };
  };

  // 1. The idea. It stands in front of the real one, and the camera flies through it.
  const NEAR = 46;
  const ideaNodes = [...[3.2, 0, -3.2].map((y) => ({ at: [-5, y, NEAR], kind: 0 })), ...[3.9, 1.3, -1.3, -3.9].map((y) => ({ at: [0.4, y, NEAR], kind: 1 })), { at: [5.4, 1.8, NEAR], kind: 2 }, { at: [5.4, -1.8, NEAR], kind: 3 }];
  const first = [[0.9, -0.2, 0.1], [-0.5, 1, 0.2], [0.1, 0.9, 0.6], [0.7, -0.6, -0.3]], second = [[0.9, -0.5, -0.4, 0.8], [-0.6, 1, 0.9, -0.5]];
  const ideaWires = [...first.flatMap((row, j) => row.map((weight, i) => ({ a: i, b: 3 + j, layer: 0, weight }))), ...second.flatMap((row, k) => row.map((weight, j) => ({ a: 3 + j, b: 7 + k, layer: 1, weight })))];
  const idea = drawn(ideaNodes, ideaWires, 1.9);
  const names = [0, 1, 2, 3, 4].map((k) => label(k > 2 ? 44 : 32, k > 2 ? 'font-family:"Avenir Next Condensed";font-weight:800;font-style:italic;' : ""));
  const showIdea = (s) => {
    const alpha = soft(s, 0.1, 0.7) * (1 - soft(s, REAL - 0.7, REAL - 0.1));
    idea.show(s < REAL + 0.6);
    // Two decisions: few cars at red, so it stays; then many, so it switches.
    const turn = s < 2.55 ? 0 : 1, u = s - (turn ? 2.7 : 0.45), pulse = Math.max(0, Math.min(2.4, u * 1.7));
    const green = s < 2.25 ? 5 : Math.max(0, 5 - Math.floor((s - 2.25) / 0.07)), red = Math.min(9, 1 + Math.max(0, Math.floor((s - 2.2) / 0.05)));
    const seen = [green / 5, red / 9, turn ? 0.9 : 0.2];
    const cells = first.map((row) => Math.max(0, row.reduce((sum, w, i) => sum + w * seen[i], 0)));
    const reached = (x) => Math.max(0, Math.min(1, (pulse - x) * 8));
    idea.uniforms.uPulse.value = u < 0 ? 2.45 : pulse;
    idea.uniforms.uGain.value = soft(s, 0, 0.5);
    seen.forEach((v, i) => idea.light(i, 0.25 + 0.8 * v));
    cells.forEach((v, j) => idea.light(3 + j, v * reached(0.95)));
    const best = turn;
    [0, 1].forEach((k) => idea.light(7 + k, k === best ? 1.3 * reached(1.95) : 0.1));
    ideaWires.forEach((w, i) => idea.carry(i, w.weight, Math.min(1, Math.abs(w.weight * (w.layer ? cells[w.a - 3] : seen[w.a])))));
    names[0](ideaNodes[0].at, `cars at green: ${green}`, alpha, -1);
    names[1](ideaNodes[1].at, `cars at red: ${red}`, alpha, -1);
    names[2](ideaNodes[2].at, "time since the last switch", alpha, -1);
    names[3](ideaNodes[7].at, "STAY", alpha * (best === 0 ? 0.35 + 0.65 * reached(1.95) : 0.35), 1);
    names[4](ideaNodes[8].at, "SWITCH", alpha * (best === 1 ? 0.35 + 0.65 * reached(1.95) : 0.35), 1);
  };

  // 2. and 3. The real ones.
  const CELLS = 32, OUTS = 2;
  const network = (ins, [dx, dy]) => {
    const nodes = [];
    for (let i = 0; i < ins; i++) { const a = (i / (ins - 1) - 0.5) * 2.2; nodes.push({ at: [dx - 9.5 + 2.4 * (1 - Math.cos(a)), dy + 5 * Math.sin(a), 0], kind: 0 }); }
    for (let j = 0; j < CELLS; j++) { const a = (j / CELLS) * Math.PI * 2, r = j % 2 ? 3.9 : 2.6; nodes.push({ at: [dx + (j % 2 ? 0.5 : -0.5), dy + r * Math.sin(a), r * Math.cos(a)], kind: 1 }); }
    nodes.push({ at: [dx + 8, dy + 1.5, 0], kind: 2 }, { at: [dx + 8, dy - 1.5, 0], kind: 3 });
    const wires = [];
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < ins; i++) wires.push({ a: i, b: ins + j, w: j * (ins + 1) + i, layer: 0 });
    for (let k = 0; k < OUTS; k++) for (let j = 0; j < CELLS; j++) wires.push({ a: ins + j, b: ins + CELLS + k, w: CELLS * (ins + 1) + k * (CELLS + 1) + j, layer: 1 });
    return { nodes, wires };
  };
  const think = (ins, weights, seen) => {
    const cells = [], costs = [];
    for (let j = 0; j < CELLS; j++) { let sum = weights[j * (ins + 1) + ins]; for (let i = 0; i < ins; i++) sum += weights[j * (ins + 1) + i] * seen[i]; cells.push(Math.max(0, sum)); }
    for (let k = 0; k < OUTS; k++) { const at = CELLS * (ins + 1) + k * (CELLS + 1); let sum = weights[at + CELLS]; for (let j = 0; j < CELLS; j++) sum += weights[at + j] * cells[j]; costs.push(sum); }
    return { cells, costs };
  };
  const INS = data.nets[0].ins, weights = data.nets[0].weights, { nodes, wires } = network(INS, [0, 0]);
  const real = drawn(nodes, wires), shown = new Float32Array(nodes.length);
  // The others on a wall around it, seven by seven, each lit as it answers one and the same moment.
  const side = Math.round(Math.sqrt(data.nets.length)), slots = [];
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) slots.push([(x - (side - 1) / 2) * 27, (y - (side - 1) / 2) * 13]);
  slots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const others = { nodes: [], wires: [] };
  data.nets.slice(1).forEach(({ ins, weights }, n) => {
    const one = network(ins, slots[n + 1]), from = others.nodes.length, { cells, costs } = think(ins, weights, data.seen[(n * 3) % data.seen.length]), top = Math.max(...cells, 0.2), best = costs[0] <= costs[1] ? 0 : 1;
    one.nodes.forEach((node, i) => others.nodes.push({ ...node, lit: i < ins ? 0.35 : i < ins + CELLS ? (0.6 * cells[i - ins]) / top : i - ins - CELLS === best ? 1 : 0.1 }));
    for (const w of one.wires) others.wires.push({ a: w.a + from, b: w.b + from, layer: w.layer, weight: weights[w.w], carried: Math.min(1, Math.abs(weights[w.w] * (w.layer ? cells[w.a - ins] / top : 0.4)) * 2), phase: (n * 0.77) % 2.5 });
  });
  const wall = drawn(others.nodes, others.wires);
  const usual = data.seen[0].map((_, i) => data.seen.reduce((sum, seen) => sum + seen[i], 0) / data.seen.length); // at full speed only the average is seen, or it would flicker
  const numbers = label(38), decision = label(38);

  const [SLOW, FAST] = [0.8, 3.5]; // seconds after REAL: slow motion from the one to the other, then ever faster
  const LAST = 2.6, speed = (r) => Math.exp(Math.min(LAST, (r - FAST) * 1.25));
  const decisions = (r) => (r < SLOW ? Math.max(0, r) * 2.75 : r < FAST ? 2.2 + ((r - SLOW) / (FAST - SLOW)) * 0.98 : 3.18 + (speed(r) - 1) * 1.7 + Math.max(0, r - FAST - LAST / 1.25) * Math.exp(LAST) * 2.1);
  const showReal = (s) => {
    const r = s - REAL, done = decisions(r), n = Math.floor(done), part = done - n, blur = soft(r, FAST - 0.1, FAST + 0.5);
    const seen = data.seen[(n * 3) % data.seen.length].map((v, i) => mix(v, usual[i], blur)), { cells, costs } = think(INS, weights, seen), top = Math.max(...cells, 0.2), pulse = Math.min(2.25, part * 2.5);
    const u = real.uniforms, reached = (x) => Math.max(0, Math.min(1, (pulse - x) * 9)) * Math.exp(-Math.max(0, pulse - x) * 0.55), best = costs[0] <= costs[1] ? 0 : 1;
    u.uPulse.value = pulse;
    u.uBlur.value = blur;
    nodes.forEach((_, i) => {
      const to = i < INS ? mix(seen[i] * (0.35 + 0.65 * Math.exp(-pulse * 1.2)), seen[i] * 0.8, blur) : i < INS + CELLS ? (cells[i - INS] / top) * mix(reached(0.97), 0.7, blur) : (i - INS - CELLS === best ? 1.35 : 0.15) * mix(reached(1.97), 0.75, blur);
      shown[i] += (to - shown[i]) * (blur > 0.3 ? 0.12 : 0.5); // calm at full speed: no flicker
      real.light(i, shown[i]);
    });
    wires.forEach((w, i) => { const weight = weights[w.w], now = Math.min(1, Math.abs(weight * (w.layer ? cells[w.a - INS] / top : seen[w.a])) * 2.2); real.carry(i, weight, mix(real.carried(i), now, blur > 0.3 ? 0.15 : 1)); });
    const picked = soft(s, PICK, PICK + 0.7);
    u.uGain.value = soft(s, REAL - 0.8, REAL + 0.4) * mix(mix(1, 0.45, soft(r, FAST - 0.6, FAST)), 1.5, picked);
    u.uSize.value = 1 + 1.3 * picked;
    wall.show(s > ALL - 0.6);
    wall.uniforms.uGain.value = soft(s, ALL - 0.5, ALL + 1) * mix(1, 0.22, picked);
    wall.uniforms.uPulse.value = (s * 1.6) % 2.5;
    numbers([-8.2, -4.75, 0], "25 numbers", soft(r, 0.3, 0.7) * (1 - soft(r, 1.5, 1.9)), 0);
    decision(nodes[INS + CELLS + best].at, "1 decision", soft(r, 2.5, 2.9) * (1 - soft(r, 4, 4.4)), 1);
  };
  const at = (_, s) => {
    // Through the idea to the real one, along with its light, and then back until every one is in sight.
    const fly = soft(s, REAL - 0.9, REAL + 0.7), along = soft(s, REAL + 1.2, REAL + FAST - 0.2), leave = soft(s, REAL + FAST - 0.4, REAL + FAST + 2.1), back = soft(s, ALL - 0.3, END - 0.6);
    const start = mix(NEAR + 16.5, NEAR + 14.5, Math.min(1, s / REAL));
    const eye = [mix(mix(-1.2 * (1 - fly), 4.6, along), 0, leave), mix(0.4 * along, 0, leave), mix(mix(mix(start, 17, fly), 6.4, along), 16.5, leave)];
    const to = [mix(mix(0, 5.6, along), 0, leave), 0, 0], far = mix(0, 104, back), turn = 0.5 * Math.sin(Math.PI * Math.min(1, back * 1.02)) * (1 - back * 0.4);
    camera.position.set(eye[0] + Math.sin(turn) * (far + eye[2]) * 0.8, eye[1] - far * 0.12 * (1 - back), eye[2] + far);
    camera.fov = 42;
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    showIdea(s);
    showReal(s);
    gl.render(scene, camera);
  };
  at(0, 0);
  return { at, about: `${data.nets.length} networks` };
}

/**
 * Three programming languages in three slanted strips, told the way an anime tells a triple domain expansion: always all three at the same time.
 * `times`, in seconds: one grey scene with the three fighters in it; TEAR, ink tears it into strips; EYES, colour, and all cut to a headlight, the eye,
 * with the world of that language in it as the iris, and the camera falls in; BODY, the fighters in their worlds; FACE, the fronts, lights blazing; then `said`, when each name is spoken.
 * Go: cars circle a black sun. JavaScript: golden rings that turn in each other, like its event loop. Blood: a red moon over a red lake.
 */
export async function domains(set, { TEAR, EYES, BODY, FACE, said }) {
  const [THREE, { buildCar, carShapes }] = await Promise.all([set.load("/deps/three.js"), set.load("/src/scene/carGeometry.ts")]);
  const { soft, mix } = set;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999";
  document.body.append(canvas);
  const gl = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(innerWidth, innerHeight, false);
  // The fighters. Each picture holds light in red, lamps in green and the shape in blue; the ink comes later.
  const fighters = [
    { name: "Sports car", eye: [1.25, 0.42, 0.62], look: [0.30, 0.72], sun: [0.9, 0.5, 0.1], high: 0.51, front: [3.7, 0.50, 0.55, 0.62], tilt: -0.10 },
    { name: "Taxi", eye: [1.5, 0.62, -0.28], look: [0.22, 0.72], sun: [-0.5, 0.9, 0.3], high: 0.6, front: [3.7, 0.55, -0.35, 0.74], tilt: 0.10 },
    { name: "Truck", eye: [1.36, 0.30, 0.34], look: [0.40, 1.35], sun: [-0.8, 0.5, 0.2], high: 0.75, front: [4.6, 0.45, 0.5, 1.12], tilt: -0.08 },
  ].map(({ name, eye, look, sun, high, front, tilt }, k) => {
    const kind = carShapes.findIndex((c) => c.name === name), { length, width } = carShapes[kind], scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
    const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSun: { value: new THREE.Vector3(...sun).normalize() } },
      vertexShader: "attribute vec3 color; attribute vec2 facade; varying vec3 vN, vC, vP; varying vec2 vF; void main() { vN = normalMatrix * normal; vC = color; vF = facade; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }",
      fragmentShader: `uniform vec3 uSun; varying vec3 vN, vC, vP; varying vec2 vF;
        void main() {
          vec3 n = normalize(vN); if (dot(n, vP) > 0.0) n = -n;
          float own = dot(vC, vec3(0.3, 0.5, 0.2)), sun = max(0.0, dot(n, uSun)), rim = pow(1.0 - abs(dot(n, normalize(vP))), 2.5), shine = pow(max(0.0, dot(reflect(normalize(vP), n), uSun)), 14.0);
          float lamp = vF.x < -1.5 && vF.x > -2.5 && vC.b > 0.3 ? 1.0 : 0.0;
          gl_FragColor = vec4((0.10 + 0.95 * sun) * (0.18 + 0.82 * sqrt(own)) + 0.5 * rim * sun + 0.55 * shine, lamp, dot(n, vec3(0.31, 0.47, 0.22)) * 0.5 + 0.5, 1.0);
        }` });
    scene.add(new THREE.Mesh(buildCar(kind, true), material));
    const target = new THREE.WebGLRenderTarget(1400, 1400, { samples: 4 }), lamps = [new THREE.Vector2(), new THREE.Vector2()], far = Math.max(length, 4.4), side = [1, -1, 1][k] * (width / 2 - 0.3);
    /** shot 0: all of it, 1: close to one headlight, 2: the front. `near` from 0 to 1: the camera creeps in. */
    const draw = (shot, near) => {
      camera.up.set(0, 1, tilt);
      if (shot === 0) {
        camera.position.set(eye[0] * far * (1.14 - 0.10 * near), eye[1] * 2.1, eye[2] * far * (1.14 - 0.10 * near) + 0.25 * near);
        camera.lookAt(length * look[0], look[1], 0);
      } else if (shot === 1) {
        camera.position.set(length / 2 + 1.5 - 0.35 * near, high + 0.10, side * 1.25);
        camera.lookAt(length / 2, high, side);
      } else {
        camera.up.set(0, 1, tilt * 2);
        camera.position.set(length / 2 + front[0] * (1 - 0.13 * near), front[1], front[2] * (1 - 0.4 * near));
        camera.lookAt(length / 2, front[3], 0);
      }
      camera.updateMatrixWorld();
      lamps.forEach((l, i) => { const p = new THREE.Vector3(length / 2, high, (i ? 1 : -1) * (width / 2 - 0.3)).project(camera); l.set(p.x, p.y); });
      gl.setRenderTarget(target);
      gl.setClearColor(0, 0);
      gl.clear();
      gl.render(scene, camera);
      gl.setRenderTarget(null);
    };
    return { target, lamps, draw };
  });
  const value = (v) => ({ value: v });
  const uniforms = { uTime: value(0), uWide: value(innerWidth / innerHeight), uCar0: value(fighters[0].target.texture), uCar1: value(fighters[1].target.texture), uCar2: value(fighters[2].target.texture), uLamps: value(fighters.flatMap((f) => f.lamps)),
    uShot: value(0), uSize: value(1), uDown: value(0), uColour: value(0), uTear: value(0), uWorld: value(0), uRain: value(0), uLens: value(0), uDeep: value(0), uBeam: value(new THREE.Vector3()), uSway: value([0, 1, 2].map(() => new THREE.Vector2())) };
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false,
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
    precision highp float;
    varying vec2 vAt; uniform float uTime, uWide, uSize, uDown, uColour, uTear, uWorld, uRain, uLens, uDeep; uniform int uShot; uniform vec3 uBeam; uniform vec2 uSway[3], uLamps[6]; uniform sampler2D uCar0, uCar1, uCar2;
    #define PI 3.14159265
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
    mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

    // Cars on circular lanes around the middle: a white head, a long tail.
    vec3 orbit(vec2 d, float t, float inner, float outer, vec3 tint) {
      float r = length(d); if (r < inner || r > outer) return vec3(0.0);
      float lane = floor(r * 34.0), across = abs(fract(r * 34.0) - 0.5) * 2.0;
      float speed = 0.55 / (lane / 34.0) * (0.8 + 0.4 * hash(vec2(lane, 3.0)));
      float many = 2.0 + floor(hash(vec2(lane, 9.0)) * 4.0);
      float along = fract((atan(d.y, d.x) / (2.0 * PI)) * many - t * speed + hash(vec2(lane, 1.0)));
      float tail = pow(along, 5.0), head = smoothstep(0.985, 1.0, along);
      float fade = smoothstep(inner, inner + 0.08, r) * smoothstep(outer, outer * 0.6, r);
      return (tint * (0.10 + 1.25 * tail) + vec3(1.0) * head) * smoothstep(1.0, 0.25, across) * fade;
    }

    vec3 goWorld(vec2 p, float t) {
      vec3 c = vec3(0.004, 0.012, 0.045) + vec3(0.02, 0.11, 0.30) * pow(fbm(p * 1.6 + vec2(t * 0.06, 0.0)), 2.2) * 1.7;
      vec2 cell = floor(p * 46.0); float star = hash(cell);
      c += vec3(0.7, 0.85, 1.0) * step(0.985, star) * smoothstep(0.42, 0.0, length(fract(p * 46.0) - 0.5)) * (0.5 + 0.5 * sin(t * 3.0 + star * 90.0));
      vec2 q = turn(-0.16) * p; float r = length(q);
      vec3 disc = orbit(vec2(q.x, q.y * 3.6), t, 0.52, 2.6, vec3(0.10, 0.52, 1.0));
      float hole = smoothstep(0.415, 0.40, r);
      c += disc * (q.y > 0.0 ? 1.0 - hole : 0.0);
      c *= 1.0 - hole * step(0.0, q.y);
      if (q.y <= 0.0) c = mix(c, vec3(0.0), hole);
      c += vec3(0.45, 0.80, 1.0) * (exp(-abs(r - 0.415) * 46.0) * 1.1 + exp(-max(r - 0.415, 0.0) * 5.0) * 0.20 * (1.0 - hole));
      if (q.y <= 0.0) c += disc;
      return c;
    }

    vec3 jsWorld(vec2 p, float t) {
      float r = length(p);
      vec3 c = vec3(0.035, 0.018, 0.002) + vec3(0.55, 0.30, 0.02) * pow(fbm(p / (r + 0.02) * 2.2 + 1.6 / (r + 0.25) + t * 0.8), 2.6) * 1.5;
      float rays = pow(noise(p / (r + 0.001) * 7.0 + t * 0.2), 4.0) + 1.4 * pow(noise(p / (r + 0.001) * 17.0 - t * 0.3), 5.0);
      c += vec3(1.0, 0.72, 0.16) * rays * smoothstep(0.1, 0.9, r) * 0.55;
      for (int i = 0; i < 5; i++) { // rings that turn in each other
        float k = float(i), size = 0.34 + 0.20 * k;
        vec2 q = turn(t * (0.5 - 0.17 * k) + k * 1.3) * p; float flat_ = 0.30 + 0.62 * abs(sin(t * 0.55 + k * 1.1));
        vec2 d = vec2(q.x, q.y / flat_); float off = abs(length(d) - size) * mix(flat_, 1.0, 0.5);
        float along = fract(atan(d.y, d.x) / (2.0 * PI) * (3.0 + k) - t * (0.9 - 0.1 * k));
        c += vec3(1.0, 0.78, 0.18) * (smoothstep(0.011, 0.002, off) * (0.35 + 1.5 * pow(along, 6.0)) + exp(-off * 34.0) * 0.16);
      }
      for (int i = 0; i < 3; i++) { // lightning
        float k = float(i), beat = floor(t * 2.0 + k * 0.33); vec2 q = turn(hash(vec2(beat, k)) * 6.28) * p;
        float bolt = abs(q.y + (fbm(vec2(q.x * 4.0 + beat * 7.0, k)) - 0.5) * 0.55 * smoothstep(0.0, 0.5, q.x)); 
        c += vec3(1.0, 0.92, 0.55) * 0.012 / (bolt + 0.006) * step(0.0, q.x) * smoothstep(1.7, 0.2, q.x) * (1.0 - fract(t * 2.0 + k * 0.33)) * 0.55;
      }
      c += vec3(1.0, 0.85, 0.35) * (smoothstep(0.17, 0.15, r) * 0.9 + exp(-r * 6.5) * 0.5);
      return c;
    }

    vec3 bloodSky(vec2 p, float t) {
      vec3 c = mix(vec3(0.10, 0.004, 0.012), vec3(0.012, 0.0, 0.004), smoothstep(-0.1, 1.0, p.y)) + vec3(0.42, 0.012, 0.03) * pow(fbm(p * vec2(1.3, 2.6) + vec2(t * 0.12, 0.0)), 2.6);
      vec2 m = p - vec2(0.0, 0.34); float r = length(m);
      c += vec3(1.0, 0.07, 0.07) * exp(-max(r - 0.36, 0.0) * 4.2) * 0.45;
      float face = 0.62 + 0.5 * fbm(m * 5.0 + 3.0);
      c = mix(c, vec3(1.0, 0.13, 0.10) * face, smoothstep(0.365, 0.355, r));
      float n = floor(p.x * 9.0), x = fract(p.x * 9.0) - 0.5, tall = pow(hash(vec2(n, 5.0)), 1.7) * 0.62 * smoothstep(0.25, 1.3, abs(p.x)) + 0.015;
      float tower = step(p.y, tall - abs(x) * (0.10 + 0.5 * tall)) * step(abs(x), 0.44);
      c = mix(c, vec3(0.006, 0.0, 0.002), tower);
      c += vec3(1.0, 0.2, 0.1) * tower * step(0.86, hash(floor(p * vec2(54.0, 40.0)))) * 0.5;
      return c;
    }
    vec3 bloodWorld(vec2 p, float t) {
      p.y += 0.22;
      if (p.y > 0.0) return bloodSky(p, t);
      float far = 0.10 / (-p.y + 0.012), wave = fbm(vec2(p.x * far * 6.0, far * 9.0 - t * 1.6)) - 0.5;
      vec3 c = bloodSky(vec2(p.x + wave * 0.16, -p.y * 1.15 + wave * 0.10), t) * vec3(0.72, 0.5, 0.5);
      float rings = length(vec2(p.x, (p.y + 0.34) * 3.4)); // something fell into the lake
      c += vec3(0.9, 0.05, 0.06) * pow(0.5 + 0.5 * sin(rings * 26.0 - t * 9.0), 8.0) * exp(-rings * 1.5) * 0.6;
      float u = p.x / (-p.y + 0.02) * 1.6, lane = floor(u), across = abs(fract(u) - 0.5) * 2.0; // and cars race over it
      float along = fract(0.55 / (-p.y + 0.02) * 0.35 + t * (1.0 + 0.6 * hash(vec2(lane, 2.0))) + hash(vec2(lane, 8.0)));
      c += vec3(1.0, 0.10, 0.06) * smoothstep(0.35, 0.05, across) * pow(along, 9.0) * smoothstep(0.0, 0.10, -p.y) * 1.3;
      return c;
    }

    vec4 car(int k, vec2 uv) {
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
      return k == 0 ? texture2D(uCar0, uv) : k == 1 ? texture2D(uCar1, uv) : texture2D(uCar2, uv);
    }

    vec3 world(int k, vec2 w) { return k == 0 ? goWorld(w, uTime) : k == 1 ? jsWorld(w, uTime) : bloodWorld(w + vec2(0.0, 0.16), uTime); }

    // The fighter as if it were drawn: three tones, hatching and lines. In a: how much of it covers the picture.
    vec4 drawnCar(int k, vec2 q, vec2 mid, vec3 tint, vec3 pale) {
      vec2 uv = (q - mid) / uSize + 0.5; float e = 0.0016;
      vec4 s = car(k, uv), a = car(k, uv + vec2(e, 0.0)), b = car(k, uv - vec2(e, 0.0)), u = car(k, uv + vec2(0.0, e)), v = car(k, uv - vec2(0.0, e));
      float line = smoothstep(0.05, 0.16, abs(a.b - b.b) + abs(u.b - v.b)), rim = 0.0;
      for (int i = 0; i < 8; i++) { float w8 = float(i) * 0.7854; rim = max(rim, car(k, uv + 0.0042 * vec2(cos(w8), sin(w8))).a); }
      // Long brush hatching runs down from the edges of the shadows.
      float hatch = (noise(vec2(q.x * 130.0, q.y * 9.0)) - 0.5) * 0.24 + (noise(vec2(q.x * 40.0 + q.y * 6.0, q.y * 3.0)) - 0.5) * 0.14, lum = s.r + hatch;
      vec3 ink = tint * 0.035;
      ink = mix(ink, tint * 0.42, smoothstep(0.17, 0.20, lum));
      ink = mix(ink, tint * 1.05, smoothstep(0.38, 0.41, lum));
      ink = mix(ink, pale, smoothstep(0.70, 0.74, lum));
      ink = mix(ink, tint * 0.02, line * 0.9);
      ink = mix(ink, vec3(1.0), s.g * (0.25 + 0.75 * uColour));
      return vec4(mix(mix(tint, pale, 0.75), ink, s.a), max(s.a, rim));
    }

    // One strip: q is measured from its middle.
    vec3 strip(int k, vec2 q) {
      float t = uTime, beam = k == 0 ? uBeam.x : k == 1 ? uBeam.y : uBeam.z;
      vec3 tint = k == 0 ? vec3(0.06, 0.52, 1.0) : k == 1 ? vec3(1.0, 0.66, 0.04) : vec3(1.0, 0.05, 0.14);
      vec3 pale = k == 0 ? vec3(0.80, 0.97, 1.0) : k == 1 ? vec3(1.0, 0.98, 0.74) : vec3(1.0, 0.84, 0.80);
      q += uSway[k];
      vec2 mid = vec2(0.0, uDown);
      vec3 c = uWorld > 0.0 ? world(k, (q - vec2(0.0, 0.34)) * 1.02) * uWorld : vec3(0.0);
      // Light rains down in ink strokes, strongest from above.
      float lane = floor(q.x * 74.0), thin = hash(vec2(lane, 3.0 + float(k)));
      float fall = fract(q.y * (0.35 + 0.3 * thin) + t * (1.1 + 1.3 * thin) + thin * 7.0);
      float stroke = step(0.42, hash(vec2(lane, 11.0))) * pow(fall, 2.5) * smoothstep(1.0, 0.1, abs(fract(q.x * 74.0) - 0.5) * 2.0) * uRain;
      c += mix(tint, pale, 0.25) * stroke * smoothstep(-1.1, 1.0, q.y) * 0.85;
      c *= smoothstep(-1.15, -0.55, q.y) * 0.75 + 0.25;
      if (uShot == 0) c += tint * 0.4 * uWorld * exp(-length((q - mid) * vec2(1.0, 1.5)) * 2.2); // it glows
      vec4 s = drawnCar(k, q, mid, tint, pale);
      c = mix(c, s.rgb, s.a);
      if (uShot == 1) {
        // The eye. A lens in the headlight, its world inside, an iris of ink spikes around it, and an angry lid of metal.
        vec2 o = q - vec2(k == 0 ? 0.05 : k == 1 ? 0.0 : -0.05, -0.02); float r = length(o) / uLens, a = atan(o.y, o.x);
        vec3 inside = world(k, k == 2 ? o / uDeep * 0.95 + vec2(0.0, 0.12) : o / uDeep * 1.05);
        float spikes = pow(noise(vec2(cos(a), sin(a)) * 23.0 + float(k) * 9.0), 1.5) * 0.24 + pow(noise(vec2(cos(a), sin(a)) * 7.0), 2.0) * 0.08;
        c = mix(c, pale, smoothstep(1.62, 1.60, r));                                       // the white of the eye
        c = mix(c, tint * 0.55, smoothstep(0.0, 0.02, 1.62 - r) * smoothstep(0.16, 0.10, 1.62 - r));
        c = mix(c, tint * 0.10, smoothstep(0.0, 0.03, 1.02 + spikes - r));                  // the spikes
        c = mix(c, tint * 1.05, smoothstep(0.03, 0.0, abs(r - 0.99)) * 0.9);
        c = mix(c, inside * 1.35 + tint * 0.10, smoothstep(0.985, 0.955, r));
        float lean = k == 0 ? -0.34 : k == 1 ? 0.16 : 0.38, lid = o.y - lean * o.x - uLens * (k == 1 ? 1.28 : 0.80), rough = (noise(vec2(o.x * 26.0, 2.0)) - 0.5) * 0.035;
        float low = -o.y + lean * 0.35 * o.x - uLens * 1.22;
        vec3 metal = mix(tint * 0.42, tint * 0.95, smoothstep(0.02, 0.05, noise(vec2(o.x * 60.0, o.y * 5.0)) - 0.42 + 0.3 * smoothstep(0.0, 0.6, lid)));
        c = mix(c, metal, smoothstep(0.0, 0.006, max(lid, low) + rough));
        c = mix(c, tint * 0.015, smoothstep(0.050, 0.038, abs(lid + rough - 0.01)));         // the lash line
        c = mix(c, tint * 0.03, smoothstep(0.016, 0.010, abs(low + rough)));
        c += mix(tint, vec3(1.0), 0.5) * exp(-abs(o.y + 0.02) * 46.0) * exp(-abs(o.x) * 1.3) * 0.75 * beam; // a glint across it
        c += mix(tint, pale, 0.5) * stroke * 0.35;
      } else {
        for (int i = 0; i < 2; i++) { // the headlights
          vec2 l = k == 0 ? uLamps[i] : k == 1 ? uLamps[2 + i] : uLamps[4 + i], h = q - (l * uSize * 0.5 + mid);
          float big = uShot == 2 ? 2.2 : 1.0;
          c += beam * (mix(tint, pale, 0.8) * (0.020 * big / (dot(h, h) * 6.0 + 0.016)) + mix(tint, vec3(1.0), 0.4) * exp(-abs(h.y) * 60.0 / big) * exp(-abs(h.x) * 2.6) * 0.85);
        }
      }
      return c;
    }

    void main() {
      vec2 p = vec2(vAt.x * uWide, vAt.y); float t = uTime, cut = uWide / 3.0;
      // The two gaps lean toward each other, so that the one in the middle is widest at the top. Their edges are torn by a brush that comes down from above.
      float torn = (noise(vec2(p.y * 9.0, 1.0)) - 0.5) * 0.022 + (noise(vec2(p.y * 46.0, 5.0)) - 0.5) * 0.010;
      float one = p.x - (-cut - 0.20 * p.y) + torn, two = p.x - (cut + 0.20 * p.y) + torn, edge = min(abs(one), abs(two));
      vec3 c = one < 0.0 ? strip(0, p - vec2(-cut * 2.0, 0.0)) : two < 0.0 ? strip(1, p) : strip(2, p - vec2(cut * 2.0, 0.0));
      float grey = dot(c, vec3(0.3, 0.5, 0.2));
      vec3 tint = one < 0.0 ? vec3(0.3, 0.75, 1.0) : two < 0.0 ? vec3(1.0, 0.8, 0.3) : vec3(1.0, 0.25, 0.3);
      c = mix(vec3(0.80, 0.90, 1.0) * grey * 0.95 + c * 0.14, c, uColour);
      // Before the tear: one grey evening for all three, with pieces of the city in the air.
      if (uWorld <= 0.0 && uShot == 0) {
        vec2 qs = one < 0.0 ? p + vec2(cut * 2.0, 0.0) : two < 0.0 ? p : p - vec2(cut * 2.0, 0.0); int k = one < 0.0 ? 0 : two < 0.0 ? 1 : 2;
        float on = car(k, (qs - vec2(0.0, uDown)) / uSize + 0.5).a, clouds = fbm(p * vec2(1.1, 2.4) + vec2(t * 0.10, 3.0));
        vec3 sky = vec3(0.055, 0.068, 0.085) * (0.35 + 1.9 * clouds * clouds) * (1.0 + 0.5 * smoothstep(0.9, -0.4, p.y));
        float n = floor(p.x * 7.0), tall = -0.42 + 0.42 * hash(vec2(n, 2.0)), house = step(p.y, tall);
        sky = mix(sky, vec3(0.020, 0.025, 0.032) + 0.05 * step(0.72, hash(floor(p * vec2(63.0, 34.0)))) * step(0.3, fract(p.y * 34.0)), house);
        sky *= mix(1.0, 0.25, smoothstep(-0.55, -0.75, p.y));
        for (int i = 0; i < 14; i++) { float f = float(i); vec2 at = vec2((hash(vec2(f, 1.0)) - 0.5) * 2.0 * uWide, mod(hash(vec2(f, 2.0)) * 2.4 + t * (0.05 + 0.10 * hash(vec2(f, 3.0))), 2.4) - 1.1), g = turn(f * 2.0 + t * 0.4) * (p - at); float big = 0.02 + 0.05 * hash(vec2(f, 4.0)); sky *= smoothstep(-0.004, 0.004, max(abs(g.x) - big, abs(g.y) - big * 0.55)) * 0.9 + 0.1; }
        c = mix(sky * (1.0 + 1.1 * smoothstep(0.7, 1.0, uTear)), c, on);
      }
      float come = smoothstep(0.0, 0.10, uTear * 2.9 - (1.0 - p.y) - 0.5 * noise(vec2(p.x * 60.0, 3.0)));
      float brush = 0.032 * smoothstep(0.0, 0.3, uTear) + 0.10 * exp(-pow((uTear - 0.55) * 4.0, 2.0)) * noise(vec2(p.x * 9.0, p.y * 2.0));
      c *= 1.0 - come * (1.0 - smoothstep(brush, brush + 0.006, edge));
      c += tint * exp(-abs(edge - brush - 0.008) * 190.0) * 0.5 * come * uColour;
      c *= 1.0 - 0.16 * dot(vAt, vAt);
      c = c / (1.0 + 0.22 * c); // no harsh white
      gl_FragColor = vec4(pow(c, vec3(0.80)), 1.0);
    }` })));
  const names = ["GO", "JAVASCRIPT", "BLOOD"].map((name, k) => {
    const box = document.createElement("div");
    box.textContent = name;
    box.style.cssText = `position:fixed;z-index:100000;left:${[16.7, 50, 83.3][k]}vw;bottom:22px;color:#fff;font:italic 800 102px "Avenir Next Condensed";line-height:1;white-space:nowrap;text-shadow:-4px 0 0 #18c0ffaa,4px 0 0 #ff264caa,0 0 26px #000,0 0 10px #000`;
    document.body.append(box);
    return box;
  });
  const at = (_, s) => {
    const shot = s < EYES ? 0 : s < BODY ? 1 : s < FACE ? 0 : 2, u = uniforms, split = s >= TEAR;
    u.uTime.value = s;
    u.uShot.value = shot;
    u.uTear.value = s < TEAR - 0.14 ? 0 : Math.min(1, (s - TEAR + 0.14) / 0.3);
    u.uColour.value = soft(s, EYES - 0.34, EYES - 0.18);
    u.uRain.value = s < EYES - 0.34 ? 0 : shot === 1 ? 0.6 : 1.1;
    u.uWorld.value = s < BODY ? 0 : shot === 2 ? 0.55 : 1;
    const near = s < EYES ? s / EYES : s < BODY ? (s - EYES) / (BODY - EYES) : s < FACE ? (s - BODY) / (FACE - BODY) : Math.min(1, (s - FACE) / 6);
    u.uSize.value = s < EYES ? (split ? 1.72 + 0.16 * soft(s, TEAR, EYES + 0.6) : 1.22 + 0.05 * (s / TEAR)) : shot === 1 ? 2.05 : shot === 0 ? 2.05 : 2.02;
    u.uDown.value = s < EYES ? (split ? -0.12 : -0.30) : shot === 0 ? -0.26 : shot === 1 ? 0 : 0.10;
    // Into the eye: slowly at first, then it pulls you in.
    const dive = (s - EYES) / (BODY - EYES);
    u.uDeep.value = 0.36 + 0.14 * dive + 0.14 * Math.max(0, (dive - 0.68) / 0.32) ** 2; // the world behind it grows less, or its streaks of light would flicker
    u.uLens.value = 0.36 + 0.14 * dive + 1.9 * Math.max(0, (dive - 0.68) / 0.32) ** 2.4;
    const flare = (k) => (s < said[k] ? 0.55 : 0.85 + 1.1 * Math.exp(-(s - said[k]) * 3));
    u.uBeam.value.set(...[0, 1, 2].map((k) => (s < EYES - 0.34 ? 0 : shot === 2 ? flare(k) : shot === 1 ? 0.5 + 0.5 * dive : 1)));
    // Drawn by hand, twelve pictures a second: at the end they tremble with rage.
    const beat = Math.floor(s * 12), shake = shot === 2 ? 0.006 : 0;
    u.uSway.value.forEach((v, k) => v.set(shake * Math.sin(beat * 2.3 + k * 2), shake * Math.cos(beat * 3.1 + k)));
    fighters.forEach((f) => f.draw(shot, near));
    names.forEach((n, k) => {
      const since = s - FACE - 0.05 * k, slam = 1 + 0.6 * (1 - Math.min(1, Math.max(0, since / 0.13))) ** 2, spoken = soft(s, said[k] - 0.08, said[k] + 0.05);
      n.style.opacity = Math.min(1, Math.max(0, since / 0.07)) * mix(0.55, 1, spoken);
      n.style.transform = `translateX(-50%) scale(${slam * (1 + 0.14 * spoken * Math.exp(-Math.max(0, s - said[k]) * 4))})`;
    });
    gl.render(scene, camera);
  };
  at(0, FACE + 1);
  const error = gl.getContext().getError();
  at(0, 0);
  return { at, about: error ? `GL error ${error}` : "ok" };
}
