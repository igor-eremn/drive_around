# Material for posts

Drafts and checked facts. Nothing here has been posted. Change the wording so it sounds like you.

## 1. Is Blood really that fast?

> Everyone says the new language Blood is insanely fast. So I built a city to test it.
>
> Go, Blood and JavaScript drive cars in the same streets, with exactly the same rules. I keep adding cars until a language needs more than a millisecond to decide for all of them.
>
> Go: about 17,000 cars. Blood: about 70,000.
> Plain JavaScript: about 75,000.
>
> So Blood is fast. But the real story is that Go gets much slower inside a browser. Outside of it, Go and Blood are almost equal.
>
> What I take from it: always add one more competitor before you believe a benchmark.

**Pictures:** [the result with its graph](../images/language-city.jpg), [street level](../images/language-street.jpg), and [Go reacting too late](../images/language-late.jpg).
A screen recording of the test, with the graph growing, would work best. **Source:** [experiments/go-against-blood](../../experiments/go-against-blood/).

**Expect these questions:** Why not Rust or C? (Not tested yet.) Is it the real simulation? (No, a simplified one, and only the drivers' decisions are timed.) Did you try TinyGo? (No.)

## 2. Traffic lights that learned

**Idea:** a small network learned to run the traffic lights of a simulated city. What it does better, and where a simple timer still wins.
**Source:** the final tests in the [story](README.md). Take the numbers from there, including the worst wait.
**Video:** [how the lights learned](../how-the-lights-learned.mp4).

## 3. What went wrong

**Idea:** longer training made the lights worse, and a plain rule fixed what training couldn't. **Source:** the [story](README.md) and [what went wrong](../training-progress.mp4).

## Before posting

- Check every number against its source again.
- Say that it is a simulation, and what was left out.
