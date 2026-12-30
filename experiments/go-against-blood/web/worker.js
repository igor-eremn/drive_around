// Runs the mixed city away from the page, so that drawing stays smooth.
import "./wasm_exec.js";
import { bloodBrain, goBrain, MixedCity } from "./mixed.js";

const STEP = 1000 / 60; // one step of 0.1 s per picture: six times normal speed
const SHARE = 300_000;

onmessage = async ({ data: { width, budget } }) => {
  try {
    const [go, blood] = await Promise.all(["go", "blood"].map(async (name) => {
      const answer = await fetch(`${name}.wasm`);
      if (!answer.ok) throw new Error(`${name}.wasm is missing, run build.sh first`);
      return answer.arrayBuffer();
    }));
    const lanes = width * width * 4;
    const city = await MixedCity.create(blood, [await goBrain(go, SHARE * 2, lanes), await bloodBrain(blood, SHARE * 2, lanes)], SHARE, width);
    let next = performance.now();
    const loop = () => {
      city.step();
      city.grow(budget);
      const teams = city.teams.map((team) => ({ name: team.brain.name, count: team.count, ms: team.ms, dots: city.dots(team) }));
      postMessage({ teams }, teams.map((team) => team.dots.buffer));
      next = Math.max(next + STEP, performance.now());
      setTimeout(loop, next - performance.now());
    };
    loop();
  } catch (error) {
    postMessage({ error: error.message });
  }
};
