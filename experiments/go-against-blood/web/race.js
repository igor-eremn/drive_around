// Loads both versions and races them. Used by index.html and by node.mjs.
export const SIZES = [2_000, 10_000, 50_000, 100_000];
const SETTLE = 100, MOVES = 10_000_000; // steps that don't count, cars moved in those that do

export async function load(name, bytes) {
  if (name === "blood") {
    const { instance } = await WebAssembly.instantiate(bytes, {});
    instance.exports.__wasm_call_ctors?.();
    return instance.exports.simulate;
  }
  const go = new globalThis.Go(); // from wasm_exec.js
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
  go.run(instance);
  return instance.exports.simulate;
}

function time(simulate, cars, steps) {
  const start = performance.now();
  const sum = simulate(cars, steps);
  return [performance.now() - start, sum];
}

/** Milliseconds per step of both, the median of some runs that take turns. */
export async function race(versions, cars, runs = 5) {
  const steps = MOVES / cars, took = { go: [], blood: [] }, sums = new Set();
  for (let i = 0; i < runs; i++) {
    for (const name of i % 2 ? ["blood", "go"] : ["go", "blood"]) {
      const [settling] = time(versions[name], cars, SETTLE);
      const [all, sum] = time(versions[name], cars, SETTLE + steps);
      took[name].push((all - settling) / steps);
      sums.add(BigInt.asUintN(64, sum));
      await new Promise((done) => setTimeout(done));
    }
  }
  if (sums.size !== 1) throw new Error("the traffic differs");
  const median = (list) => list.sort((a, b) => a - b)[runs >> 1];
  return { go: median(took.go), blood: median(took.blood) };
}
