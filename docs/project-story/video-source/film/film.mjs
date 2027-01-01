// Films the running app with its own clock: every picture is drawn in full, however long it takes, so nothing stutters.
// node film.mjs OUT shot [shot…] [--stills]   needs the app on 5173 (or APP=…) and SERVER=path of a server that takes PORT
import { spawn } from "node:child_process";
import fs from "node:fs";
import { shots } from "./shots.mjs";

const args = process.argv.slice(2);
const stills = args.includes("--stills");
const [out, ...names] = args.filter((a) => !a.startsWith("--"));
const APP = process.env.APP ?? "http://localhost:5173/";
const [WIDE, HIGH, FPS] = [1920, 804, 30];
const wait = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : null);

/** Runs in the page before the app. Until `film.start()` the app keeps normal time, after that `film.step()` moves it. */
function rig(port) {
  const real = { now: performance.now.bind(performance), frame: requestAnimationFrame.bind(window), cancel: cancelAnimationFrame.bind(window), Socket: WebSocket };
  let on = false, now = 0, id = 1e9, calls = new Map(), inbox = [];
  performance.now = () => (on ? now : real.now());
  window.requestAnimationFrame = (call) => (on ? (calls.set(++id, call), id) : real.frame(call));
  window.cancelAnimationFrame = (n) => calls.delete(n) || real.cancel(n);
  window.WebSocket = class extends real.Socket {
    constructor(url, ...rest) {
      super(String(url).replace(":8080/", `:${port}/`), ...rest);
      if (!String(url).includes(":8080/")) return;
      let handler = null;
      Object.defineProperty(this, "onmessage", { set: (h) => (handler = h), get: () => handler });
      this.addEventListener("message", (e) => (on ? inbox.push([real.now(), e, handler]) : handler?.(e)));
    }
  };
  // Filming is slow work, and the app would answer with plain graphics.
  const sharp = setInterval(async () => {
    const url = performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.includes("/src/scene/quality.ts"));
    if (!url) return;
    clearInterval(sharp);
    (await import(url)).Quality.prototype.tooSlow = () => 2;
  }, 20);
  window.film = {
    start: () => ([now, on] = [real.now(), true]),
    step: (ms) => {
      now += ms;
      while (inbox[0]?.[0] <= now) { const [, e, handler] = inbox.shift(); handler?.(e); }
      const due = calls;
      calls = new Map();
      for (const call of due.values()) call(now);
    },
  };
}

/** Runs in the page once the city is there: what the shots use to find cars and move the camera. */
async function helpers() {
  const load = (part) => import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.includes(part)));
  const [{ useApp }, net, { playbackOf }, fiber] = await Promise.all([load("/src/store.ts"), load("/src/net/connection.ts"), load("/src/net/playback.ts"), load("react-three_fiber.js")]);
  const { carShapes } = await load("/src/scene/carGeometry.ts");
  const stage = () => fiber._roots.get(document.querySelector("canvas")).store.getState();
  const mix = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.set = {
    app: useApp, net, load, mix, wait, city: useApp.getState().city,
    soft: (t, a = 0, b = 1) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); },
    between: (a, b, t) => a.map((v, i) => mix(v, b[i], t)),
    stats: () => useApp.getState().stats[0],
    until: async (test, seconds = 60) => { for (let i = 0; i < seconds * 10; i++) { const found = test(); if (found) return found; await wait(100); } throw new Error("never happened"); },
    car: (i, future = 0) => { const p = playbackOf(future); const [x, y, h, a] = p.poses.subarray(i * 4, i * 4 + 4); return { x, y, h, a, flags: p.flags[i] }; },
    count: () => playbackOf(0).count,
    /** Eye and target in the app's space: x east, height, z south. */
    look: (eye, at, fov = 38) => {
      const { camera, controls } = stage();
      if (controls) { controls.enableDamping = false; controls.minDistance = 0; controls.maxDistance = 1e5; controls.maxPolarAngle = 3; controls.target.set(...at); }
      camera.position.set(...eye);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(...at);
    },
    /** The car the camera is in, or almost in, or -1. */
    inside: () => {
      const { x, y, z } = stage().camera.position;
      for (let i = 0; i < set.count(); i++) {
        const c = set.car(i), dx = x - c.x, dz = z - c.y, { length, width } = carShapes[set.city.kinds[i]];
        if (c.flags & 1 || Math.abs(y - c.h) > 3.9) continue;
        if (Math.abs(dx * Math.cos(c.a) + dz * Math.sin(c.a)) < length / 2 + 0.8 && Math.abs(dz * Math.cos(c.a) - dx * Math.sin(c.a)) < width / 2 + 0.5) return i;
      }
      return -1;
    },
    /** Shows or hides the ring around the followed car. */
    ring: (shown) => stage().scene.traverse((o) => { if (o.geometry?.type === "RingGeometry") o.visible = shown; }),
    /** A place beside a car: metres ahead, to its right, and up. Its heading turns softly. */
    beside: (i) => {
      let facing = null;
      return (ahead, right, up, turning = 0.05) => {
        const c = set.car(i);
        facing ??= c.a;
        facing += Math.atan2(Math.sin(c.a - facing), Math.cos(c.a - facing)) * turning;
        const [fx, fz] = [Math.cos(facing), Math.sin(facing)];
        return [c.x + fx * ahead - fz * right, c.h + up, c.y + fz * ahead + fx * right];
      };
    },
  };
}

const SAY = (css) => `const style=document.createElement("style"); style.textContent=${JSON.stringify(css)}; document.head.append(style);`;
const BARE = ".hud{display:none!important}";

async function shoot(name, nth) {
  const shot = shots[name];
  const [port, debug] = [8100 + nth, 9500 + nth];
  const view = shot.view ?? WIDE; // a smaller page makes its panels larger
  const server = spawn(process.env.SERVER, [], { stdio: "ignore", env: { ...process.env, PORT: String(port), SEED: String(shot.seed ?? 7), CARS: String(shot.cars ?? 2000) } });
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${out}/chrome-${nth}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  try {
    let page;
    for (let i = 0; i < 60 && !page; i++) {
      await wait(200);
      try { page = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find((p) => p.type === "page"); } catch { /* not up yet */ }
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) (pending.get(m.id)(m), pending.delete(m.id)); };
    const cdp = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (code) => {
      const { result } = await cdp("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(`${name}: ${result.exceptionDetails.exception?.description}`);
      return result.result.value;
    };
    await cdp("Page.enable");
    await cdp("Emulation.setDeviceMetricsOverride", { width: view, height: Math.round((view * HIGH) / WIDE), deviceScaleFactor: 2, mobile: false });
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("drive-around-welcome","1");(${rig})(${port})` });
    await cdp("Page.navigate", { url: APP + (shot.page ?? "") });
    for (let i = 0; i < 100 && !(await js(`/${shot.ready ?? "cars standing"}/.test(document.body?.textContent)`)); i++) await wait(200);
    if (!shot.ready) await js(`(${helpers})()`);
    await js(SAY(shot.css ?? BARE));
    console.log(name, "found", await js(`(async () => { window.move = await (${shot.prepare})(window.set); return window.move.about ?? ""; })()`));
    const dir = `${out}/${name}`;
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/about.json`, JSON.stringify(await js(`move.about ?? null`)));
    await js(`film.start()`);
    let hidden = 0;
    const total = Math.round(shot.seconds * FPS);
    const began = Date.now();
    // 60 steps a second, or the app would think the computer is slow and draw fewer pixels. Most of a second to settle.
    for (let n = -20; n < total; n++) {
      const t = Math.max(0, n) / total, s = Math.max(0, n / FPS);
      await js(`for (let i = 0; i < 2; i++) { move.at(${t} + i / ${total * 2}, ${s} + i / 60); film.step(1000 / 60); }`);
      await wait(began + ((n + 20) / FPS) * 1000 + 300 - Date.now()); // the simulation runs in normal time: never overtake it
      if (n >= 0 && !shot.ready && !shot.within && (await js(`set.inside()`)) >= 0) hidden++;
      if (shot.until && n > 0 && (await js(shot.until))) break;
      if (n < 0 || (stills && ![0, 0.33, 0.66, 1].some((p) => n === Math.round(p * (total - 1))))) continue;
      const { result } = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 93, clip: { x: 0, y: 0, width: view, height: (view * HIGH) / WIDE, scale: WIDE / view / 2 } });
      fs.writeFileSync(`${dir}/${String(n).padStart(5, "0")}.jpg`, Buffer.from(result.data, "base64"));
    }
    console.log(name, `${fs.readdirSync(dir).length - 1} pictures in ${((Date.now() - began) / 1000).toFixed(0)} s${hidden ? `, CAMERA IN A CAR in ${hidden}` : ""}`);
  } finally {
    chrome.kill();
    server.kill();
  }
}

// Three at a time: more would make each of them slower.
const queue = names.length ? names.entries() : Object.keys(shots).entries();
const work = async () => { for (const [nth, name] of queue) await shoot(name, nth).catch((e) => console.log("FAILED", name, e.message)); };
await Promise.all([work(), work(), work()]);
process.exit(0);
