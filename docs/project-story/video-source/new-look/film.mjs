// Films the running app, and takes the pictures for the READMEs.
// node film.mjs OUT scene [scene…]   needs the server on 8080 and the app on 5174 (or APP=…)
import { spawn } from "node:child_process";
import fs from "node:fs";
import { scenes } from "./scenes.mjs";

const [out, ...names] = process.argv.slice(2);
const APP = process.env.APP ?? "http://localhost:5174/";
const [W, H, PORT] = [1600, 900, 9477];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = `${out}/chrome`;
fs.mkdirSync(out, { recursive: true });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await wait(200);
    try { page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((p) => p.type === "page"); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0, film = null;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) return void (pending.get(m.id)(m), pending.delete(m.id));
    if (m.method !== "Page.screencastFrame") return;
    cdp("Page.screencastFrameAck", { sessionId: m.params.sessionId });
    film?.push([m.params.metadata.timestamp, Buffer.from(m.params.data, "base64")]);
  };
  const cdp = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (code) => {
    const { result } = await cdp("Runtime.evaluate", { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const app = {
    wait, js,
    press: async (words) => { if (!(await js(`const b=[...document.querySelectorAll("button")].find(b=>${words}.test(b.textContent)); b?.click(); return Boolean(b)`))) throw new Error("no button " + words); },
    slide: (words, value) => js(`const i=[...document.querySelectorAll("input[type=range]")].find(i=>${words}.test(i.closest("label")?.textContent));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,"${value}");
      for (const n of ["input","change","pointerup"]) i.dispatchEvent(new Event(n,{bubbles:true}))`),
    until: async (test, seconds = 120) => { for (let i = 0; i < seconds * 2; i++) { if (await js(`return Boolean(${test})`)) return; await wait(500); } throw new Error("never happened: " + test); },
    follow: async (car) => {
      await js(`const i=document.querySelector(".find input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,"${car}"); i.dispatchEvent(new Event("input",{bubbles:true}))`);
      await wait(150);
      await app.press(/^\s*Follow/);
    },
    mouse: (type, x, y, more = {}) => cdp("Input.dispatchMouseEvent", { type, x, y, button: "none", ...more }),
    drag: async (x, y, dx, dy, button = "left", steps = 40) => {
      const buttons = button === "left" ? 1 : 2;
      await app.mouse("mousePressed", x, y, { button, buttons, clickCount: 1 });
      for (let i = 1; i <= steps; i++) { await app.mouse("mouseMoved", x + (dx * i) / steps, y + (dy * i) / steps, { button, buttons }); await wait(33); }
      await app.mouse("mouseReleased", x + dx, y + dy, { button, clickCount: 1 });
    },
    zoom: async (delta, steps = 20) => { for (let i = 0; i < steps; i++) { await app.mouse("mouseWheel", W / 2, H / 2, { deltaX: 0, deltaY: delta / steps }); await wait(33); } },
    photo: async (name) => {
      const { result } = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 86 });
      fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(result.data, "base64"));
    },
    /** Films while `act` runs, and saves it as 30 pictures a second. */
    film: async (name, act) => {
      film = [];
      await cdp("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: W, maxHeight: H });
      await act();
      await cdp("Page.stopScreencast");
      const taken = film;
      film = null;
      const dir = `${out}/${name}`;
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const [from, to] = [taken[0][0], taken.at(-1)[0]];
      for (let n = 0, k = 0; from + n / 30 <= to; n++) {
        while (k + 1 < taken.length && taken[k + 1][0] <= from + n / 30) k++;
        fs.writeFileSync(`${dir}/${String(n).padStart(5, "0")}.jpg`, taken[k][1]);
      }
      console.log(name, `${(to - from).toFixed(1)} s, ${taken.length} pictures taken`);
    },
  };
  await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  for (const name of names) {
    await cdp("Page.navigate", { url: APP });
    await wait(800);
    await js(`localStorage.setItem("drive-around-welcome","1")`);
    await cdp("Page.reload");
    await wait(1500);
    await app.until(`/cars standing/.test(document.body.textContent)`, 20);
    await scenes[name](app);
    console.log("done", name);
  }
} finally {
  chrome.kill();
}
process.kill(process.pid, "SIGKILL"); // a normal exit hangs on the closed browser connection
