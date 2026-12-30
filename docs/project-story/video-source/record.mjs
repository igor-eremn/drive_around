// node record.mjs [t1,t2,...]  without times: every frame, in 4 browsers
import { spawn } from "node:child_process"; import fs from "node:fs"; import http from "node:http";
const FPS = 30, W = 4, only = process.argv[2]?.split(",").map(Number);
const server = http.createServer((q, r) => { const f = "." + q.url; if (!/^\.\/[\w.]+$/.test(f) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": f.endsWith("html") ? "text/html" : f.endsWith("json") ? "application/json" : "image/jpeg" }).end(fs.readFileSync(f)); }).listen(4599, "127.0.0.1");
async function worker(k) {
  const port = 9400 + k, chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${process.cwd()}/chrome-${port}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  try {
    let page; for (let i = 0; i < 60 && !page; i++) { await new Promise(r => setTimeout(r, 200)); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === "page"); } catch {} }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)(m); pend.delete(m.id); } };
    const cdp = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async x => { const r = (await cdp("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
    await cdp("Page.navigate", { url: "http://127.0.0.1:4599/page.html" }); await new Promise(r => setTimeout(r, 1500));
    const seconds = await js("ready"), total = Math.round(seconds * FPS);
    const mine = only ? (k ? [] : only.map(t => [t, `check-${t}.jpg`])) : Array.from({ length: total }, (_, i) => [i / FPS, `frames/${String(i).padStart(5, "0")}.jpg`]).slice(Math.floor(total * k / W), Math.floor(total * (k + 1) / W));
    for (const [t, f] of mine) fs.writeFileSync(f, Buffer.from((await js(`draw(${t});c.toDataURL('image/jpeg',.94)`)).split(",")[1], "base64"));
    return mine.length;
  } finally { chrome.kill(); }
}
try { console.log(await Promise.all((only ? [0] : [0, 1, 2, 3]).map(worker))); } finally { server.close(); }
process.exit(0);
