/** What the camera does. Every scene starts with a fresh page on the running city. */

export const scenes = {
  /** The city from above at night, then by day, then as a map. */
  city: async (app) => {
    await app.press(/^1×/);
    await app.wait(9000);
    await app.photo("night");
    await app.film("night", async () => { await app.wait(2500); await app.drag(800, 450, 260, 30, "right", 150); await app.wait(2500); });
    await app.film("day", async () => { await app.wait(700); await app.press(/^Night/); await app.wait(4500); });
    await app.photo("day");
    await app.press(/^Night/);
    await app.press(/^Flat map/);
    await app.press(/^Show traffic/);
    await app.wait(5000);
    await app.photo("map");
  },
  /** Both kinds of lights, from the split until the numbers speak. */
  compare: async (app) => {
    await app.js(`const b=[...document.querySelectorAll("button")]; b.find(x=>/^Keep the timer|^Stop comparing/.test(x.textContent))?.click()`);
    await app.wait(1000);
    if (await app.js(`return [...document.querySelectorAll("button")].find(b=>/^Smart lights$/.test(b.textContent)).ariaPressed === "true"`)) await app.press(/^Smart lights$/);
    await app.press(/^8×/);
    await app.wait(500);
    await app.film("compare", async () => {
      await app.wait(1500);
      await app.press(/^Compare$/);
      await app.wait(1500);
      await app.press(/Smart lights and the timer/);
      await app.wait(110_000);
    });
    await app.photo("compare");
    await app.press(/Which streets gained/);
    await app.wait(4500);
    await app.zoom(1600);
    await app.wait(3000);
    await app.photo("gains");
    await app.press(/^1×/);
    await app.press(/^Keep smart lights/);
  },
  /** Riding along, then a crash and the police car on its way to it. */
  ride: async (app) => {
    await app.press(/^1×/);
    let car = 40;
    for (; car < 400; car += 7) {
      await app.follow(car);
      await app.wait(1300);
      if (await app.js(`const t=document.querySelector(".sign")?.textContent ?? ""; return /Arrives in [2-9] min/.test(t) && /[34][0-9] km.h/.test(t) && !/Bus|Truck|Motor|Van/.test(t)`)) break;
    }
    await app.press(/^Chase/);
    await app.wait(4000);
    await app.film("ride", async () => { await app.wait(9000); await app.drag(800, 420, 420, 0, "left", 90); await app.wait(1500); await app.drag(800, 420, -420, 0, "left", 60); await app.press(/^Driver/); await app.wait(8000); });
    await app.press(/^Chase/);
    await app.wait(3000);
    await app.photo("ride");
  },
  rescue: async (app) => {
    await app.press(/Traffic settings/);
    await app.wait(300);
    await app.slide(/Crashes/, 60);
    await app.press(/^8×/);
    await app.until(`/help is on its way/.test(document.body.textContent)`, 180);
    await app.press(/^1×/);
    await app.press(/Traffic settings/);
    await app.press(/help is on its way/);
    await app.wait(600);
    await app.press(/^Chase/);
    await app.wait(3500);
    await app.photo("rescue");
    await app.film("rescue", () => app.wait(22_000));
    await app.photo("rescue-2");
    await app.press(/Traffic settings/);
    await app.wait(300);
    await app.slide(/Crashes/, 8);
  },
  /** A picture only: which streets gained. */
  photos: async (app) => {
    await app.press(/^Keep smart lights/).catch(() => {}); // a comparison may still be running
    await app.wait(800);
    await app.press(/^Smart lights$/);
    await app.press(/^8×/);
    await app.press(/^Compare$/);
    await app.wait(300);
    await app.press(/Smart lights and the timer/);
    await app.wait(48_000);
    await app.press(/Which streets gained/);
    await app.wait(4500);
    await app.zoom(1600);
    await app.wait(3000);
    await app.photo("gains");
  },
};
