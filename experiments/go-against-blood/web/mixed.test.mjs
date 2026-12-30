// Both languages must decide exactly the same for every car. Then: who carries how many?
import assert from "node:assert";
import fs from "node:fs";
import "./wasm_exec.js";
import { bloodBrain, goBrain, MixedCity } from "./mixed.js";

const read = (name) => fs.readFileSync(new URL(`${name}.wasm`, import.meta.url));
const go = read("go"), blood = read("blood");

{
  const width = 20, share = 4000, lanes = width * width * 4;
  const brains = [await goBrain(go, share * 2, lanes), await bloodBrain(blood, share * 2, lanes)];
  const city = await MixedCity.create(blood, brains, share, width);
  for (const team of city.teams) city.add(team, 3000);
  for (let step = 0; step < 1000; step++) {
    city.step();
    if (step % 50) continue;
    const answers = brains.map((brain) => {
      brain.think(0, city.teams[0].count, city.time); // both decide for Go's cars
      return Buffer.from(brain.memory.buffer, brain.acc, city.teams[0].count * 8);
    });
    assert(answers[0].equals(answers[1]), `they differ at step ${step}`);
  }
  assert(city.teams.every((team) => team.count === 3000));
  const dots = city.dots(city.teams[1]);
  assert(dots.every((x) => x > -130 && x < width * 120 + 130), "a car left the city");
  console.log("Both languages decide exactly the same.");
}

const width = 130, share = 300_000, lanes = width * width * 4, budget = 2;
const city = await MixedCity.create(blood, [await goBrain(go, share * 2, lanes), await bloodBrain(blood, share * 2, lanes)], share, width);
for (let step = 0; step < 3000; step++) {
  city.step();
  city.grow(budget);
  if (step % 500 === 499) console.log(step + 1, city.teams.map((t) => `${t.brain.name} ${t.count} cars ${t.ms.toFixed(2)} ms`).join(" | "), `copying ${city.copyMs.toFixed(2)} ms`);
}
process.exit();
