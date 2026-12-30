# Material for posts

Drafts and checked facts. Nothing here has been posted. Change the wording so it sounds like you.

## 1. Is Blood really that fast?

> Everyone says the new language Blood is insanely fast. So I tested it with a traffic simulation.
>
> Same cars, same formulas, in Go and in Blood. Both end with identical traffic, down to the last bit.
>
> As a normal program: Blood is up to 28% faster, often less than 10%. Nice, but not magic.
> In the browser: Blood is 7 to 9 times as fast, and the download is 13 KB instead of 1.7 MB.
>
> My first Blood version was 1.7 times slower than Go. Two tiny library functions were the reason.
>
> What I take from it: "which language is faster?" depends on where it runs.

**Picture:** the city that both languages share, with [red Blood cars and blue Go cars](../images/language-city-test-close.jpg). In the same thinking time Blood carries 4.3 to 4.7 times as many.
A nicer version is planned. **Source:** [experiments/go-against-blood](../../experiments/go-against-blood/).

**Expect these questions:** Why not Rust or C? (Not tested yet.) Is the browser result just Go being bad at WebAssembly? (Largely, yes: Go gets about 7 times slower there, Blood doesn't.)
Is it the real simulation? (No, a simplified one.)

## 2. Traffic lights that learned

**Idea:** a small network learned to run the traffic lights of a simulated city. What it does better, and where a simple timer still wins.
**Source:** the final tests in the [story](README.md). Take the numbers from there, including the worst wait.
**Video:** [how the lights learned](../how-the-lights-learned.mp4).

## 3. What went wrong

**Idea:** longer training made the lights worse, and a plain rule fixed what training couldn't. **Source:** the [story](README.md) and [what went wrong](../training-progress.mp4).

## Before posting

- Check every number against its source again.
- Say that it is a simulation, and what was left out.
