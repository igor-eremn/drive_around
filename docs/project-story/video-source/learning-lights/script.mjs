// Fills in the measured numbers, speaks every sentence and writes the timeline.
import { execFileSync as run } from "node:child_process"; import fs from "node:fs";
const N = JSON.parse(fs.readFileSync("numbers.json"));
const scenes = [
 ["problem", ["This is the problem we are working on.", `With two thousand cars, about ${N.standing} percent of the drivers are standing still.`]],
 ["timer", ["Today, the lights run on a timer.", "Both streets get the same green, even when one is empty and the other has a long queue."]],
 ["question", ["The idea is simple.", "Once a second, every traffic light asks itself one question.", "Keep this green, or switch?"]],
 ["sees", ["To answer, it looks at its own junction.", "For each of up to four streets, it reads five numbers.", "Is there a street?", "How many cars are close?", "How many are standing still?", "How long has the first one waited?", "And how full is the road ahead?", "Add the age of the current green, and that makes twenty-one numbers."]],
 ["network", ["Those numbers go into a small neural network.", "Every line multiplies a number by a weight. A big weight means: this matters.", "In the middle, thirty-two cells combine them.", "Two numbers come out: the expected cost of keeping, and the expected cost of switching.", "The light picks the cheaper one.", "In total, there are only seven hundred and seventy numbers to learn."]],
 ["learning", ["At first, those are random, so the choices are bad. This is how it learns.", "It guesses what a choice will cost.", "Then it watches what really happens. Every second, each standing car costs points.", "It compares the two.", "And it moves every weight a little, so that the next guess is closer.", "Then it starts again, many thousands of times."]],
 ["shared", ["The city has one hundred and thirty-three traffic lights, but only one network.", "They all share it, so each light learns from all the others."]],
 ["where", ["Training is a separate program in the backend. It runs the city without graphics, much faster than real time.", "The result is one small file.", "The server only loads that file. It never trains."]],
 ["safety", ["And it can't cause a crash.", "Yellow, the pause with all lights red, and the shortest and longest green are fixed rules.", "The network can't change them. If it is trained badly, it is slow, but not unsafe."]],
 ["numbers", ["How will we know that it works? We measure it, on traffic it has never seen.", `With a well tuned timer, drivers wait ${N.timer[2]} seconds per trip.`, `Max pressure, a classic formula, gets that down to ${N.pressure[2]}.`, "The learned lights have to beat the timer, and the formula if they can.", "They may lose. Then we say so, and explain why."]],
 ["now", ["So this is where we are.", "The traffic, both opponents and the test are ready.", "The network is designed, but not built and not trained.", "That starts when you say so."]],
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
