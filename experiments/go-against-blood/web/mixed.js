// One city whose cars are driven by different languages. The city moves the cars; each
// language only decides how hard its own cars brake or accelerate. Every language works on
// its own copy of the city, and only its thinking is timed, not the copying.
export const CAR = 48, LANE = 8, ACC = 8; // bytes

/** A brain is one language: where its copy of the city is, and its think function. */
export async function goBrain(bytes, cars, lanes) {
  const go = new globalThis.Go(); // from wasm_exec.js
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
  go.run(instance);
  const e = instance.exports;
  e.prepare(cars, lanes);
  return { name: "Go", memory: e.mem, cars: e.cars_at() >>> 0, lanes: e.lanes_at() >>> 0, acc: e.acc_at() >>> 0, think: e.think };
}

async function bloodCity(bytes, cars, lanes) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors();
  const room = (size) => {
    const at = e.blood_alloc(size, 16) >>> 0;
    if (!at) throw new Error("out of memory");
    return at;
  };
  return { e, memory: e.memory, cars: room(cars * CAR), lanes: room(lanes * LANE), acc: room(cars * ACC), room };
}

export async function bloodBrain(bytes, cars, lanes) {
  const b = await bloodCity(bytes, cars, lanes);
  return { name: "Blood", ...b, think: (from, count, step) => b.e.think(b.cars, cars, b.lanes, lanes, b.acc, cars, from, count, step) };
}

export class MixedCity {
  /** share: how many cars each language can have at most. */
  static async create(bloodBytes, brains, share, width) {
    const city = new MixedCity();
    const lanes = width * width * 4, cars = share * brains.length;
    const home = await bloodCity(bloodBytes, cars, lanes);
    home.dots = home.room(share * 8);
    home.e.city_clear(home.lanes, lanes);
    // Each language owns one part of the numbering: 0 to share, share to 2 × share, and so on.
    const teams = brains.map((brain, i) => ({ brain, from: i * share, count: 0, ms: 0 }));
    return Object.assign(city, { home, teams, share, width, lanes, cars, time: 0, tried: 0, copyMs: 0 });
  }

  /** Adds cars for a team, spread over the city. Returns how many found room. */
  add(team, wanted) {
    const { home, lanes, cars } = this;
    let added = 0;
    for (let i = 0; i < wanted * 2 && added < wanted && team.count < this.share; i++) {
      const lane = (this.tried++ * 7919) % lanes; // prime, so it visits every lane
      if (home.e.city_add(home.cars, cars, home.lanes, lanes, team.from + team.count, lane, this.width)) {
        team.count++;
        added++;
      }
    }
    return added;
  }

  step() {
    const { home, teams, lanes, cars } = this;
    const all = new Uint8Array(home.memory.buffer);
    let copied = -performance.now();
    for (const { brain } of teams) {
      const own = new Uint8Array(brain.memory.buffer);
      own.set(all.subarray(home.lanes, home.lanes + lanes * LANE), brain.lanes);
      for (const { from, count } of teams)
        own.set(all.subarray(home.cars + from * CAR, home.cars + (from + count) * CAR), brain.cars + from * CAR);
    }
    copied += performance.now();
    // Take turns at going first.
    for (let i = 0; i < teams.length; i++) {
      const team = teams[(i + this.time) % teams.length];
      const start = performance.now();
      team.brain.think(team.from, team.count, this.time);
      team.ms += (performance.now() - start - team.ms) * 0.05;
    }
    for (const { brain, from, count } of teams) {
      all.set(new Uint8Array(brain.memory.buffer, brain.acc + from * ACC, count * ACC), home.acc + from * ACC);
      home.e.city_drive(home.cars + from * CAR, count, home.acc + from * ACC, count);
    }
    home.e.city_cross(home.cars, cars, home.lanes, lanes, this.width);
    this.copyMs += (copied - this.copyMs) * 0.05;
    this.time++;
  }

  /** Every team adds cars until its thinking takes the whole budget, slower as it gets close: traffic needs a while to settle. */
  grow(budget) {
    for (const team of this.teams) {
      const left = 1 - team.ms / budget;
      if (left > 0.01) this.add(team, Math.ceil((200 + team.count * 0.02) * left * left));
    }
  }

  /** Positions in metres, x and y after each other. */
  dots(team) {
    const { home } = this;
    home.e.city_dots(home.cars + team.from * CAR, team.count, this.width, home.dots, team.count * 2);
    return new Float32Array(home.memory.buffer, home.dots, team.count * 2).slice();
  }
}
