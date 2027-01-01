// Starts the whole city: node start.mjs
// Gets what is missing, starts the Go server, then the app, and opens it. Ctrl+C stops both.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync, utimesSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = import.meta.dirname ?? fail("This needs Node 22.18 or newer: https://nodejs.org");
const [backend, frontend] = [join(root, "backend"), join(root, "frontend")];
const windows = process.platform === "win32";
const PORT = 8080;

function fail(why) {
  console.error(`\n${why}\n`);
  process.exit(1);
}

/** Runs one step to its end. npm is a script on Windows, which needs a shell. */
function step(what, command, args, cwd) {
  console.log(what);
  const { status, error } = spawnSync(command, args, { cwd, stdio: "inherit", shell: windows && command === "npm" });
  if (error || status !== 0) fail(`That did not work: ${command} ${args.join(" ")}`);
}

const busy = (host) =>
  new Promise((done) => {
    const socket = connect(PORT, host);
    socket.once("connect", () => (socket.destroy(), done(true)));
    socket.once("error", () => done(false));
  });

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) fail(`This needs Node 22.18 or newer, you have ${process.versions.node}: https://nodejs.org`);
if (spawnSync("go", ["version"]).error) fail("Go is missing. Get it from https://go.dev/dl and try again.");
if ((await busy("127.0.0.1")) || (await busy("::1"))) fail(`Port ${PORT} is taken, probably by a city that is already running. Stop that one first.`);

if (!existsSync(join(backend, "go.mod")) || !existsSync(join(frontend, "package.json"))) {
  step("Getting the server and the app ...", "git", ["submodule", "update", "--init"], root);
}
const [wanted, installed] = ["package-lock.json", "node_modules/.package-lock.json"].map((file) => join(frontend, file));
if (!existsSync(installed) || statSync(wanted).mtimeMs > statSync(installed).mtimeMs) {
  step("Installing what the app needs ...", "npm", ["install", "--no-fund", "--no-audit"], frontend);
  utimesSync(installed, new Date(), new Date()); // npm leaves the old date if nothing changed
}

const folder = mkdtempSync(join(tmpdir(), "drive-around-"));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
const program = join(folder, windows ? "city.exe" : "city");
step("Building the server ...", "go", ["build", "-o", program, "."], backend);

const running = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of running) child.kill();
}
/** Keeps a program running. When one ends, the other has no use. */
function keep(name, command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: "inherit" });
  running.push(child);
  child.on("error", (error) => (console.error(error.message), stop(1)));
  child.on("exit", () => {
    if (!stopping) console.error(`\nThe ${name} stopped, so everything stops.`);
    stop(1);
  });
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => stop(0));

keep("server", program, [], backend);
keep("app", process.execPath, [join(frontend, "node_modules", "vite", "bin", "vite.js"), ...(process.argv.includes("--no-open") ? [] : ["--open"])], frontend);
console.log("The city is starting. Press Ctrl+C to stop it.");
