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

export const shots = {
  /** Low over the river, toward the tall buildings. */
  river: { seconds: 5.8, prepare: prepare(`await fill(150);
    return { at: (t) => set.look(between([640, 95, 335], [455, 66, 300], t), between([150, 0, 130], [70, 0, 90], t), 32) };`) },
  /** Streaks on the raised expressway. */
  streaks: { seconds: 4.4, prepare: prepare(`await fill(150);
    return { at: (t) => set.look(between([455, 105, 75], [405, 92, 45], t), between([180, 6, -45], [150, 6, -50], t), 34) };`) },
  /** From above the roofs down to one car, with its route on the road. */
  dive: { seconds: 6.5, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => [0, 4, 6].includes(c.kind) && !(c.flags & 30) && inside(c) && free(near) && roadEnds(c) > 95 ? 1 + near.filter((o) => Math.abs(o.ahead) < 50).length : 0);
    set.net.selectCar(i); set.app.setState({ camera: "free" }); await set.wait(600); const spot = set.beside(i);
    return { at: (t) => { const k = soft(t, 0.02, 0.72); set.ring(k < 0.5); set.look(spot(mix(-150, -10.5, k), mix(-36, -2.2, k), mix(175, 3.4, k)), spot(mix(30, 7, k), 0, mix(0, 1.1, k)), mix(40, 46, k)); } };`) },
  /** Driving just ahead of a car, looking back at it and the ones behind. */
  ahead: { seconds: 3.8, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => [0, 1, 4, 6, 7].includes(c.kind) && !(c.flags & 30) && inside(c) && free(near) && roadEnds(c) > 85 && near.every((o) => o.same < 0.9 || o.ahead < 3 || o.ahead > 22 || Math.abs(o.right) > 2) ? near.filter((o) => o.same > 0.95 && o.ahead < -6 && o.ahead > -32 && o.right > -5 && o.right < 2).length : 0);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(11, 9, t), mix(0.9, -1.9, t), mix(1.5, 2, t)), spot(-6, -1, 0.9), 42) };`) },
  /** Along the raised expressway. */
  along: { seconds: 3.9, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => !(c.flags & 30) && c.h > 7.5 && Math.abs(c.x) < 450 && free(near) ? near.filter((o) => o.same > 0.9 && o.ahead > -8 && o.ahead < 45 && Math.abs(o.right) > 2 && Math.abs(o.right) < 9).length : 0);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(-20, -15, t), mix(3, 1.5, t), mix(8.5, 7, t)), spot(12, 0, 0.5), 44) };`) },
  /** A queue at a red light, from the crossing. */
  queue: { seconds: 4.8, prepare: withCars(`await fill(150);
    const i = await waitFor((c, near) => c.flags & 16 && roadEnds(c) < 30 && !near.some((o) => o.same > 0.9 && o.ahead > 2 && Math.abs(o.right) < 2) ? near.filter((o) => o.same > 0.9 && o.flags & 16 && o.ahead < 0).length : 0);
    const spot = set.beside(i); const from = [spot(23, 5, 2.6), spot(17, 3.5, 2)], to = spot(-14, 0, 2.2);
    return { at: (t) => set.look(between(from[0], from[1], t), to, 40) };`) },
  /** A junction, with what its light sees and decides. */
  think: { seconds: 7.7, view: 1240, css: only(".right", ".sign") + ".right{top:22px!important;right:22px!important}", prepare: withCars(`await fill(150); set.net.send("lights", 1);
    const at = (j) => { let x = 0, y = 0; for (let k = 0; k < j.outline.length; k += 3) { x += j.outline[k]; y += j.outline[k + 1]; } const n = j.outline.length / 3; return [x / n, y / n]; };
    const busy = (j) => { const [x, y] = at(j); let n = 0; for (let i = 0; i < set.count(); i++) { const c = set.car(i); if (!(c.flags & 1) && Math.hypot(c.x - x, c.y - y) < 60) n++; } return n; };
    const j = set.city.junctions.filter((j) => j.signal).sort((a, b) => busy(b) - busy(a))[2]; const [x, y] = at(j);
    set.net.selectLight(j.id); await set.until(() => set.app.getState().junctions[0]); await set.wait(500);
    return { at: (t) => { const a = mix(0.5, 0.95, t), r = mix(62, 50, t); set.look([x + Math.sin(a) * r + 9, mix(66, 52, t), y + Math.cos(a) * r], [x + 9 * Math.cos(a), 0, y - 9 * Math.sin(a)], 38); } };`) },
  /** Two cities from the same moment, a while later. */
  compare: { seconds: 13.6, view: 1440, css: only(".sides", ".bottom", ".score") + ".sides{display:grid!important} .score .keep, .score .disclosure{display:none!important}", prepare: prepare(`await fill(240); set.net.send("lights", 0); await set.wait(300);
    set.look([80, 420, 700], [0, 0, 20]); set.net.send("splitLights", 1); set.net.send("speed", 8); await set.until(() => set.app.getState().server?.split); const from = set.stats().seconds;
    await set.until(() => set.stats().seconds > from + 330, 70);
    return { at: (t) => set.look(between([60, 330, 640], [-20, 300, 560], t), between([-10, 0, 20], [-20, 0, 0], t), 34), about: document.querySelector(".score")?.textContent };`) },
  /** A fresh wreck. */
  crash: { seconds: 3.9, prepare: withCars(`await fill(150); set.net.send("crashes", 0);
    const i = await waitFor((c, near) => [0, 1, 4, 5].includes(c.kind) && !(c.flags & 30) && inside(c) && roadEnds(c) > 40 && roadEnds(c) < 90 && !near.some((o) => o.same > 0.5 && o.right < -1.5 && o.right > -6 && Math.abs(o.ahead) < 30) ? 1 + near.filter((o) => o.same > 0.9 && o.ahead < -5).length : 0);
    set.net.send("crash", i); await set.until(() => set.car(i).flags & 64); await set.wait(5000); const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(11, 8, t), mix(-1, -4.5, t), mix(4, 2.8, t)), spot(-4, -0.8, 0.5), 46) };`) },
  /** A siren on its way through the queue. */
  rescue: { seconds: 6.2, prepare: withCars(`await fill(150); set.net.send("crashes", 60); let n = 0;
    const helpers = () => (set.stats()?.crashes ?? []).filter((c) => c.helper >= 0 && !c.arrived).map((c) => c.helper);
    const i = await waitFor((c, near) => { if (c.id === 0 && ++n % 8 === 0) for (let k = 0; k < 5; k++) set.net.send("crash", Math.floor(Math.random() * 2000));
      return helpers().includes(c.id) && roadEnds(c) > 62 && !(c.flags & 16) && near.filter((o) => o.same > 0.95 && o.ahead > 4 && o.ahead < 50 && Math.abs(o.right) < 5).length >= 5 ? 1 : 0; }, 100);
    const spot = set.beside(i);
    return { at: (t) => set.look(spot(mix(-17, -12, t), mix(-1, 0.5, t), mix(7.5, 5.5, t)), spot(12, 0, 0.5), 44), about: "helper " + i + " kind " + set.city.kinds[i] };`) },
  /** From the driver's seat. */
  seat: { seconds: 3.5, prepare: withCars(`await fill(150);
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
  /** The last look back, behind the title. */
  end: { seconds: 8.6, prepare: prepare(`await fill(150);
    return { at: (t) => { const k = soft(t, -0.3, 1.15); set.look(between([-330, 90, 330], [-560, 330, 620], k), between([40, 30, -20], [30, 0, -40], k), 34); } };`) },
};
