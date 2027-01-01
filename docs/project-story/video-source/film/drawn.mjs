// Two scenes that are drawn for the trailer instead of filmed in the city. Both run in the page, like `prepare` in shots.mjs.

/**
 * Inside the network that decides for a traffic light: 25 numbers go in on the left, 32 cells, 2 answers on the right.
 * What lights up is computed from what a real light saw, `data.seen`, first untrained and at the end trained. In between the weights are blended.
 * One decision in slow motion, then faster and faster, until you see that every one of the 133 lights has one.
 */
export async function mind(set, data) {
  const THREE = await set.load("/deps/three.js");
  const [INS, CELLS, OUTS] = [25, 32, 2];
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999";
  document.body.append(canvas);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1.5);
  gl.setSize(innerWidth, innerHeight, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02040c");
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 900);

  // Where the nodes are: a fan of inputs, a ring of cells, two answers.
  const place = [];
  for (let i = 0; i < INS; i++) { const a = (i / (INS - 1) - 0.5) * 2.2; place.push([-9.5 + 2.4 * (1 - Math.cos(a)), 5 * Math.sin(a), 0]); }
  for (let j = 0; j < CELLS; j++) { const a = (j / CELLS) * Math.PI * 2, r = j % 2 ? 3.9 : 2.6; place.push([j % 2 ? 0.5 : -0.5, r * Math.sin(a), r * Math.cos(a)]); }
  place.push([8, 1.5, 0], [8, -1.5, 0]);
  const wires = [];
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < INS; i++) wires.push({ a: i, b: INS + j, w: j * (INS + 1) + i, layer: 0 });
  for (let k = 0; k < OUTS; k++) for (let j = 0; j < CELLS; j++) wires.push({ a: INS + j, b: INS + CELLS + k, w: CELLS * (INS + 1) + k * (CELLS + 1) + j, layer: 1 });

  // The same network stands over every traffic light of the city. The first one is the one we visit.
  const middle = (j) => { let x = 0, y = 0; for (let k = 0; k < j.outline.length; k += 3) { x += j.outline[k]; y += j.outline[k + 1]; } return [(3 * x) / j.outline.length, (3 * y) / j.outline.length]; };
  const lights = set.city.junctions.filter((j) => j.signal).map(middle).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const spread = 0.235, home = lights[0];
  const homes = lights.map(([x, y]) => [(x - home[0]) * spread, 0, (y - home[1]) * spread]);
  const instanced = (geometry, per) => { const g = new THREE.InstancedBufferGeometry(); for (const [name, [array, size]] of Object.entries(geometry)) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(array), size)); g.setAttribute("home", new THREE.InstancedBufferAttribute(new Float32Array(homes.flat()), 3)); g.instanceCount = homes.length; g.userData.per = per; return g; };
  const uniforms = { uPulse: { value: 0 }, uBlur: { value: 0 }, uWide: { value: 0.012 }, uOthers: { value: 0 }, uTime: { value: 0 } };
  const glowing = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

  const corners = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]], flat = (f) => wires.flatMap((w) => corners.flatMap((c) => f(w, c)));
  const wireGeometry = instanced({ position: [flat((w) => place[w.a]), 3], end: [flat((w) => place[w.b]), 3], corner: [flat((_, c) => c), 2], layer: [flat((w) => [w.layer]), 1], power: [flat(() => [0, 0]), 2] }, 6);
  scene.add(new THREE.Mesh(wireGeometry, glowing(`
    attribute vec3 end, home; attribute vec2 corner, power; attribute float layer; uniform float uWide, uOthers;
    varying vec2 vAt, vPower; varying float vLayer, vFar, vSeen, vThin;
    void main() {
      vec4 a = modelViewMatrix * vec4(position + home, 1.0), b = modelViewMatrix * vec4(end + home, 1.0);
      vec4 p = mix(a, b, corner.x);
      vec2 way = normalize((b.xy / min(b.z, -0.1) - a.xy / min(a.z, -0.1)) + 1e-5);
      float wish = uWide * (0.5 + 2.2 * abs(power.x) + 1.6 * power.y), wide = max(wish, -p.z * 0.0010);
      vThin = wish / wide; // thinner than a pixel: weaker instead
      p.xy += vec2(-way.y, way.x) * corner.y * wide;
      vAt = vec2(corner.x, corner.y); vPower = power; vLayer = layer; vFar = -p.z;
      vSeen = length(home) < 0.1 ? 1.0 : uOthers * 0.55;
      gl_Position = projectionMatrix * p;
    }`, `
    uniform float uPulse, uBlur; varying vec2 vAt, vPower; varying float vLayer, vFar, vSeen, vThin;
    void main() {
      float soft = 1.0 - vAt.y * vAt.y;
      vec3 tint = vPower.x > 0.0 ? vec3(0.16, 0.55, 1.0) : vec3(1.0, 0.42, 0.12);
      float head = uPulse - vLayer - vAt.x; // the light runs through the first half, then the second
      float pulse = exp(-abs(head) * (head > 0.0 ? 7.0 : 34.0)) * (1.0 - uBlur) + 0.5 * uBlur;
      float near = smoothstep(0.15, 1.4, vFar);
      vec3 c = tint * (0.05 + 0.30 * min(1.0, abs(vPower.x) * 1.6)) + mix(tint, vec3(1.0), 0.45) * pulse * vPower.y * 2.0;
      gl_FragColor = vec4(c * soft * near * vSeen * vThin * mix(1.0, 0.16, smoothstep(14.0, 60.0, vFar)), 1.0);
    }`)));
  const nodeGeometry = instanced({ position: [place.flatMap((p) => corners.flatMap(() => p)), 3], corner: [place.flatMap(() => corners.flatMap(([x, y]) => [x * 2 - 1, y])), 2], lit: [place.flatMap(() => corners.flatMap(() => [0])), 1], kind: [place.flatMap((_, n) => corners.flatMap(() => [n < INS ? 0 : n < INS + CELLS ? 1 : n - INS - CELLS + 2])), 1] }, 6);
  scene.add(new THREE.Mesh(nodeGeometry, glowing(`
    attribute vec3 home; attribute vec2 corner; attribute float lit, kind; uniform float uOthers;
    varying vec2 vAt; varying float vLit, vKind, vSeen, vFar;
    void main() {
      vec4 p = modelViewMatrix * vec4(position + home, 1.0);
      float size = (kind > 1.5 ? 1.5 + 2.6 * smoothstep(30.0, 120.0, -p.z) : 0.62) * (0.6 + 0.9 * min(lit, 1.4));
      p.xy += corner * max(size, -p.z * 0.004);
      vAt = corner; vLit = lit; vKind = kind; vFar = -p.z; vSeen = length(home) < 0.1 ? 1.0 : uOthers * 0.8;
      gl_Position = projectionMatrix * p;
    }`, `
    varying vec2 vAt; varying float vLit, vKind, vSeen, vFar;
    void main() {
      float r = length(vAt); if (r > 1.0) discard;
      vec3 tint = vKind < 0.5 ? vec3(0.45, 0.75, 1.0) : vKind < 1.5 ? vec3(0.75, 0.85, 1.0) : vKind < 2.5 ? vec3(0.1, 1.0, 0.55) : vec3(1.0, 0.16, 0.25);
      float core = smoothstep(0.24, 0.17, r), halo = exp(-r * 4.5) * (1.0 - r);
      float ring = smoothstep(0.05, 0.0, abs(r - 0.34)) * 0.5;
      gl_FragColor = vec4(tint * (core * (0.18 + vLit) + halo * vLit * 1.1 + ring * (0.12 + vLit * 0.6)) * vSeen * smoothstep(0.2, 1.5, vFar), 1.0);
    }`)));
  // The real streets below them.
  const streets = new THREE.BufferGeometry(), lanes = [];
  for (const { path } of set.city.roads) for (let k = 3; k < path.length; k += 3) lanes.push((path[k - 3] - home[0]) * spread, -6.5, (path[k - 2] - home[1]) * spread, (path[k] - home[0]) * spread, -6.5, (path[k + 1] - home[1]) * spread);
  streets.setAttribute("position", new THREE.BufferAttribute(new Float32Array(lanes), 3));
  const asphalt = new THREE.LineBasicMaterial({ color: "#3b6fd6", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.LineSegments(streets, asphalt));
  // Dust, so that you feel the speed.
  const dust = new THREE.BufferGeometry(), rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  dust.setAttribute("position", new THREE.BufferAttribute(new Float32Array(Array.from({ length: 2400 }, () => [(rnd() - 0.5) * 46, (rnd() - 0.5) * 22, (rnd() - 0.5) * 34]).flat()), 3));
  const specks = new THREE.PointsMaterial({ color: "#3f6fd0", size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(dust, specks));

  const think = (weights, seen) => {
    const cells = [], costs = [];
    for (let j = 0; j < CELLS; j++) { let sum = weights[j * (INS + 1) + INS]; for (let i = 0; i < INS; i++) sum += weights[j * (INS + 1) + i] * seen[i]; cells.push(Math.max(0, sum)); }
    for (let k = 0; k < OUTS; k++) { const at = CELLS * (INS + 1) + k * (CELLS + 1); let sum = weights[at + CELLS]; for (let j = 0; j < CELLS; j++) sum += weights[at + j] * cells[j]; costs.push(sum); }
    return { cells, costs };
  };
  const [SLOW, FAST, ALL] = [1.0, 3.9, 8]; // slow motion from SLOW to FAST, then ever faster
  const decisions = (s) => (s < SLOW ? s * 2.2 : s < FAST ? 2.2 + ((s - SLOW) / (FAST - SLOW)) * 0.98 : 3.18 + (Math.exp((s - FAST) * 1.25) - 1) * 1.7);
  const shown = new Float32Array(place.length), { soft, mix } = set;
  const at = (_, s) => {
    const done = decisions(s), n = Math.floor(done), part = done - n, rate = s < FAST ? 1 : Math.exp((s - FAST) * 1.25) * 2.1;
    const blur = Math.min(1, Math.max(0, (rate - 4) / 9)), learned = soft(s, FAST, ALL - 1.6);
    const weights = data.before.map((w, i) => mix(w, data.after[i], learned));
    const seen = data.seen[(n * 3) % data.seen.length], next = data.seen[(n * 3 + 3) % data.seen.length];
    const { cells, costs } = think(weights, seen), top = Math.max(...cells, 0.2);
    const pulse = Math.min(2.25, part * 2.5); // 0 to 1 is the first half of the way, 1 to 2 the second
    uniforms.uPulse.value = pulse;
    uniforms.uBlur.value = blur;
    uniforms.uTime.value = s;
    const after = (x) => Math.max(0, Math.min(1, (pulse - x) * 9)) * Math.exp(-Math.max(0, pulse - x) * 0.55);
    const best = costs[0] <= costs[1] ? 0 : 1;
    place.forEach((_, i) => {
      const to = i < INS ? mix(mix(seen[i], next[i], blur * part) * (0.35 + 0.65 * Math.exp(-pulse * 1.2)), seen[i] * 0.8, blur) : i < INS + CELLS ? (cells[i - INS] / top) * mix(after(0.97), 0.7, blur) : (i - INS - CELLS === best ? 1.35 : 0.15) * mix(after(1.97), 0.75, blur);
      shown[i] += (to - shown[i]) * (blur > 0.3 ? 0.12 : 0.5); // calm at full speed: no flicker
    });
    const lit = nodeGeometry.getAttribute("lit"), power = wireGeometry.getAttribute("power");
    for (let i = 0; i < place.length; i++) for (let c = 0; c < 6; c++) lit.setX(i * 6 + c, shown[i]);
    wires.forEach((w, i) => {
      const weight = weights[w.w], carried = Math.min(1, Math.abs(weight * (w.layer ? cells[w.a - INS] / top : seen[w.a])) * 2.2);
      for (let c = 0; c < 6; c++) power.setXY(i * 6 + c, weight, mix(power.getY(i * 6 + c), carried, blur > 0.3 ? 0.15 : 1));
    });
    lit.needsUpdate = power.needsUpdate = true;
    // In with a rush, along with the light, then back and up, until the whole city of them is in sight.
    const rush = 1 - (1 - Math.min(1, s / SLOW)) ** 4, along = soft(s, SLOW * 0.7, FAST - 0.1), away = Math.max(0, (s - FAST) / (ALL - FAST)), back = away ** 2.1, leave = soft(s, FAST - 0.1, FAST + 1.1);
    const inside = [mix(mix(-40, -5.5, rush), 5.2, along), mix(mix(6, 1.2, rush), 0.5, along), mix(mix(44, 14, rush), 5.6, along)], turn = 0.25 - 1.15 * away ** 1.6, far = mix(15, 150, back);
    const eye = [Math.sin(turn) * far, 1 + far * mix(0.06, 0.60, away), Math.cos(turn) * far].map((v, i) => mix(inside[i], v, leave));
    const to = [mix(mix(-3.5, 6.2, along), 0, leave), mix(0, -4, back), 0];
    uniforms.uOthers.value = soft(s, FAST + 0.9, FAST + 2.2);
    uniforms.uWide.value = 0.018;
    asphalt.opacity = 0.55 * soft(s, FAST + 0.9, FAST + 2.4);
    specks.opacity = 0.55 * (1 - back);
    camera.fov = mix(mix(70, 42, rush), 46, back);
    camera.position.set(...eye);
    camera.up.set(Math.sin(0.1 * Math.sin(s)), 1, 0);
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  };
  at(0, 0);
  return { at };
}

/**
 * Three programming languages each open a world of their own, which swallows the screen, and then the three collide.
 * Go: cars circle a black sun. JavaScript: golden rings that turn in each other, like its event loop. Blood: a red moon over a red lake.
 * In the collision each world holds as much ground as the language drives cars in the browser, so Go's shrinks.
 */
export async function domains(set, times) {
  const THREE = await set.load("/deps/three.js");
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999";
  document.body.append(canvas);
  const gl = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(innerWidth, innerHeight, false);
  const uniforms = { uTime: { value: 0 }, uAt: { value: new THREE.Vector4(...times) }, uWide: { value: innerWidth / innerHeight } };
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false,
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
    precision highp float;
    varying vec2 vAt; uniform float uTime, uWide; uniform vec4 uAt;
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

    // How far a world has opened: it holds its breath, then swallows everything.
    float opened(float since) { return since < 0.0 ? -1.0 : 0.06 * smoothstep(0.0, 0.12, since) + 3.4 * pow(smoothstep(0.10, 1.15, since), 1.7); }
    vec3 enter(vec3 was, vec3 now, vec2 p, float since, vec3 tint) {
      float size = opened(since); if (size < 0.0) return was;
      float edge = length(p) * (1.0 + 0.10 * (fbm(p / (length(p) + 0.001) * 2.6 + uTime * 2.0) - 0.5)) - size;
      vec3 c = mix(now, was * smoothstep(0.0, 0.5, edge + 0.1), smoothstep(-0.004, 0.004, edge));
      float crack = pow(noise(p / (length(p) + 0.001) * 11.0 + edge * 2.0 - uTime * 3.0), 4.0);
      c += (mix(tint, vec3(1.0), 0.5) * exp(-abs(edge) * 30.0) * 0.9 + tint * exp(-max(edge, 0.0) * 5.0) * crack * step(0.0, edge) * 1.2) * smoothstep(3.2, 1.6, size);
      return c;
    }

    void main() {
      vec2 p = vec2(vAt.x * uWide, vAt.y); float t = uTime;
      const vec3 BLUE = vec3(0.16, 0.60, 1.0), GOLD = vec3(1.0, 0.76, 0.12), RED = vec3(1.0, 0.08, 0.12);
      float r = length(p), a = atan(p.y, p.x), wait = clamp(t / uAt.x, 0.0, 1.0);
      // Before the first: light is pulled into one point.
      float pull = fract(r * 1.2 + t * 1.3 + hash(vec2(floor(a * 34.0), 1.0)));
      vec3 c = (mix(BLUE, vec3(1.0), 0.4) * pow(pull, 14.0) * step(0.72, hash(vec2(floor(a * 34.0), 4.0))) * smoothstep(0.02, 0.5, r) * smoothstep(1.0, 0.3, abs(fract(a * 34.0) - 0.5) * 2.0) * 0.9 + BLUE * exp(-r * 26.0)) * wait * wait;
      // Whoever speaks also zooms a little.
      vec2 q = p;
      if (t < uAt.w) {
        if (t >= uAt.x) c = enter(c, goWorld(q * (1.12 - 0.10 * (t - uAt.x)), t), p, t - uAt.x, BLUE);
        if (t >= uAt.y) c = enter(c, jsWorld(q * (1.12 - 0.10 * (t - uAt.y)), t), p, t - uAt.y, GOLD);
        if (t >= uAt.z) c = enter(c, bloodWorld(q * (1.12 - 0.10 * (t - uAt.z)), t), p, t - uAt.z, RED);
      } else {
        float u = t - uAt.w, shrink = smoothstep(0.9, 3.2, u), slam = 1.0 - exp(-u * 9.0);
        vec2 ga = vec2(-1.45, 0.05), ja = vec2(1.35, 0.55), ba = vec2(0.25, -0.75);
        float shiver = 0.030 * sin(t * 23.0) * exp(-u * 1.2);
        float jag = (fbm(p * 5.0 + vec2(0.0, t * 2.2)) - 0.5) * 0.34;
        float g = length(p - ga) + mix(0.0, 0.62, shrink) + shiver + jag, j = length(p - ja) + 0.04 - 0.10 * shrink, b = length(p - ba) + 0.30 - 0.24 * shrink - jag * 0.6;
        float low = min(g, min(j, b)), high = max(g, max(j, b)), mid = g + j + b - low - high, gap = mid - low;
        c = low == g ? goWorld((p - ga * 0.62) * 1.15, t) : low == j ? jsWorld((p - ja * 0.72) * 1.05, t) : bloodWorld((p - vec2(0.3, -0.34)) * 1.05, t);
        vec3 tint = low == g ? BLUE : low == j ? GOLD : RED;
        float spark = pow(noise(p * 18.0 + t * 11.0), 3.0);
        c *= slam * smoothstep(0.0, 0.10, gap) * 0.75 + 0.25;
        c += mix(tint, vec3(1.0), 0.72) * exp(-gap * 42.0) * (0.75 + 0.5 * spark) + tint * exp(-gap * 9.0) * (0.25 + spark);
      }
      c *= 1.0 - 0.22 * dot(vAt, vAt);
      c = c / (1.0 + 0.32 * c); // no harsh white
      gl_FragColor = vec4(pow(c, vec3(0.80)), 1.0);
    }` })));
  const at = (_, s) => { uniforms.uTime.value = s; gl.render(scene, camera); };
  at(0, 0);
  const error = gl.getContext().getError();
  return { at, about: error ? `GL error ${error}` : "ok" };
}
