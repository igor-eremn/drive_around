import fs from "node:fs";
import "./wasm_exec.js";
import { load, race, SIZES } from "./race.js";

const read = (name) => load(name, fs.readFileSync(new URL(`${name}.wasm`, import.meta.url)));
const versions = { go: await read("go"), blood: await read("blood") };
console.log("| Cars | Go | Blood | Blood is |\n|---|---|---|---|");
for (const cars of SIZES) {
  const { go, blood } = await race(versions, cars);
  console.log(`| ${cars.toLocaleString("en")} | ${go.toFixed(3)} ms | ${blood.toFixed(3)} ms | ${(go / blood).toFixed(1)} times as fast |`);
}
process.exit();
