// Fills in the measured numbers, speaks every sentence and writes the timeline.
import { execFileSync as run } from "node:child_process"; import fs from "node:fs";
const N = JSON.parse(fs.readFileSync("numbers.json"));
const scenes = [
 ["intro", ["Here is where we are with the learning lights.", "What went well, what went wrong, and what I do next."]],
 ["well", ["First, the good news. After only eighty-five seconds of training, the lights beat both opponents.", "The timer, two hundred and twenty-eight seconds of waiting per trip. Max pressure, one hundred and ninety-four. The learned lights, one hundred and eighty-two."]],
 ["wrong", ["Then I trained twelve times longer. I expected it to get better.", "It got worse. The best network came early, and then the waiting went up again.", "I tried a second run, with smaller corrections towards the end. The same thing happened."]],
 ["suspect", ["So I looked for the cause. My first suspicion was the goal.", "A light only pays for cars within eighty metres. A longer queue costs nothing extra.", "So I counted the whole queue instead. It didn't help. That was not the cause."]],
 ["ahead", ["The real clue was how far the network looks ahead.", "At first, a car standing thirty-four seconds from now still counted half.", "I shortened that to fourteen seconds, and then to seven."]],
 ["clue", ["With the long look ahead, waiting goes up again.", "With fourteen seconds, it is better.", "With seven seconds, it stays almost flat. The learning is much steadier."]],
 ["why", ["Why would that help? This is my best explanation.", "The network can't see the future. It builds each guess on its next guess. A small mistake grows along the chain.", "With a shorter chain, there is less room for mistakes."]],
 ["random", ["I had one more suspicion. Too few random choices while practising.", "Keeping half of them random didn't help either. So I drop that idea."]],
 ["next", ["So the short look ahead goes into the real program. Then I train again.", "One warning. I tried each version only once, so I will repeat it with other starting weights.", "The final test is still locked. It is used once, at the very end."]],
];
let t = 0.5, n = 0; const out = [];
for (const [name, lines] of scenes) {
  const scene = { name, start: t, lines: [] }; t += 0.45;
  for (const text of lines) {
    const file = `audio/${n++}.wav`;
    run("say", ["-v", "Daniel", "-r", "178", "--file-format=WAVE", "--data-format=LEI16@44100", "-o", file, text.replace(/\. This is how/, ". [[slnc 250]] This is how")]);
    const seconds = Number(run("afinfo", [file]).toString().match(/estimated duration: ([\d.]+)/)[1]);
    scene.lines.push({ text, file, start: t, end: t + seconds }); t += seconds + 0.32;
  }
  t += 0.5; scene.end = t; out.push(scene);
}
fs.writeFileSync("timeline.json", JSON.stringify({ seconds: t + 1, scenes: out, numbers: N }));
console.log("seconds", t + 1, "lines", n);
