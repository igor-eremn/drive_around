// Fills in the measured numbers, speaks every sentence and writes the timeline.
import { execFileSync as run } from "node:child_process"; import fs from "node:fs";
const N = JSON.parse(fs.readFileSync("numbers.json"));
const scenes = [
 ["intro", ["This is our first real training run. It took eighty-five seconds.", "Here is what happened, step by step."]],
 ["practice", ["Eight cities run at the same time, without graphics. Each has its own traffic.", "In every round, they play one minute.", "At first, the lights choose almost at random. That is on purpose. It has to try things, to find out what works."]],
 ["memory", ["Every choice is written down. What the light saw, what it did, and what that cost.", "The memory keeps the last two hundred thousand of these moments."]],
 ["lesson", ["Then comes the lesson. The network gets sixty-four old moments, picked at random.", "It guesses each cost, compares it with what happened, and corrects its weights a little.", "Five hundred times per round. Then the cities go on, with the improved network."]],
 ["curve", ["Every five rounds there is a check, without random choices. How long do drivers wait?", "Untrained, four hundred and twenty-five seconds.", "After five rounds, one hundred and eighty-one.", "The best one came in round thirty-five, with one hundred and thirty-two.", "At the end it got worse again. That happens. So we keep the best network, not the last one."]],
 ["empty", ["So what did it learn? Nobody gave it a rule.", "Here, the green street is empty, and two cars wait on each side. It expects switching to cost less, so it switches."]],
 ["busy", ["Here, cars are still coming on green. Now it expects keeping to cost less.", "It lets them pass first. It found that out by itself."]],
 ["result", ["Then I compared it on traffic it never practised on, with two thousand cars.", "The timer, two hundred and twenty-eight seconds. Max pressure, one hundred and ninety-four.", "The learned lights, one hundred and eighty-two."]],
 ["next", ["That is a very good start, but not the final proof.", "Next come longer runs. The ten test runs stay locked until the very end, and are used once."]],
];
let t = 0.5, n = 0; const out = [];
for (const [name, lines] of scenes) {
  const scene = { name, start: t, lines: [] }; t += 0.45;
  for (const text of lines) {
    const file = `audio/${n++}.wav`;
    run("say", ["-v", "Samantha", "-r", "172", "--file-format=WAVE", "--data-format=LEI16@44100", "-o", file, text.replace(/\. This is how/, ". [[slnc 250]] This is how")]);
    const seconds = Number(run("afinfo", [file]).toString().match(/estimated duration: ([\d.]+)/)[1]);
    scene.lines.push({ text, file, start: t, end: t + seconds }); t += seconds + 0.32;
  }
  t += 0.5; scene.end = t; out.push(scene);
}
fs.writeFileSync("timeline.json", JSON.stringify({ seconds: t + 1, scenes: out, numbers: N }));
console.log("seconds", t + 1, "lines", n);
