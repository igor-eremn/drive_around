# Project story

What we decided, why, what it led to, and what turned out to be wrong. It is the source for the final video,
so new decisions are added here **on the day they are made**. How things work is in
[DOCUMENTATION.md](../../DOCUMENTATION.md), and what comes next is in the [plan](../learning-lights.md).

*(Igor)* marks the ideas and decisions that came from Igor directly.

## In one minute

A small city with traffic, begun in February 2026 as cars hopping over tiles. In December it was rebuilt with
real lanes and 2,000 cars, and got the question that drives it now: **can traffic lights that learn beat good
conventional ones, and when do they fail?** The answer has to be measured, open for anyone to try, and
simple enough for Igor to explain every part.

## Timeline

### February to July 2026: the tile city

- **13–14 Feb:** a Go server sends a grid map to a React app, and cars move tile by tile.
- **18 Mar:** two-way roads work.
- **6–8 Jul:** junctions, a ring highway, a river, bridges, ramps, houses and parking. Then a long break.

### 23 December: start again

| Decision | Why | Result |
|---|---|---|
| Train the learned lights in Go (Igor) | One language, no extra tools | Whole network in plain Go |
| Improve the city before any learning (Igor) | It looked dated and cars behaved naively. The network will learn from this city, so the city has to be good first | The learning work waited five days |
| Look: miniature city (Igor), over night city and realistic | Traffic stays readable, and it runs fast | Replaced the next day |
| Rebuild the engine with real lanes, not add lanes to tiles (after Igor asked for real roads and more cars) | Cars on tiles hop and only turn at right angles | Curved streets, lane changes, an expressway, 60 fps |

### 24 December: more life, and a look of its own

| Decision | Why | Result |
|---|---|---|
| Ten kinds of vehicle, buses, pedestrians, boats (Igor) | The city needed detail before the AI work | Built |
| 2,000 cars instead of 1,000 (Igor) | 1,000 showed no significant traffic | Still 60 fps |
| Do what similar city projects don't (Igor) | They all look alike: same light, cars and buildings | Jam tracing and two futures side by side |
| Paper city look | To stand out | **Didn't work:** Igor found the map hard to read |
| Architect's model (Igor) | White buildings, so only traffic has strong colour | Kept |
| Really close streets, on a schedule (Igor) | "What if" alone wasn't enough | Cars leave, others find another way |

### 28 December: a fair test

| Decision | Why | Result |
|---|---|---|
| Build the fair test before the network (started by Igor) | Without strong opponents and equal traffic, a win means nothing | Timer, max-pressure and a benchmark |
| Every trip has its own random numbers | The same cars should want the same things under different lights | About three in four trips keep their destination |
| Keep 10 test runs locked until the very end | Otherwise we would tune for the test without noticing | Training uses other seeds |
| No training on battery (Igor) | It keeps every core busy | Every heavy run checks the charger first |

Found on the way: a car that stopped with its tail in a junction could lock it forever. Fixed.

### 29 December: harder traffic, and the network learns

| Decision | Why | Result |
|---|---|---|
| Make the problem visible (Igor) | "I don't see too many traffic jams" | True: every driver avoided them |
| Only 30% of drivers avoid jams (from measurements) | Real drivers don't all know the traffic | Standing cars went from 43% to 50%, big jams from 9 to 22 |
| Big jams glow red, and are counted | You should see the problem without a menu | Built |
| Stadium event | To send a wave of cars to one place | **Dropped:** it didn't make jams worse |
| The longest-waiting car goes first after 60 s | Steady traffic held cars back for over 7 minutes | Waits over 2 minutes: 332 before, 5 after |
| One small network for all 133 lights | Each learns from all the others, and it stays explainable | 21 numbers in, 32 cells, 2 answers, 770 weights |
| Explain it in the README and in videos (Igor) | To understand what we build | Four videos so far |
| Short run first, then long ones | To see whether it learns at all | It did, in 85 seconds |

**The first run.** The average wait fell from 425 s to 132 s. On training traffic it hadn't practised on:

| Cars | Timer | Max-pressure | Learned |
|---|---|---|---|
| 1,000 | 120 s | 95 s | 80 s |
| 1,500 | 175 s | 144 s | 131 s |
| 2,000 | 228 s | 194 s | 182 s |

**What it found out by itself:** switch when the green street is empty and cars wait at red, but let cars that
are still coming on green pass first.

**Then longer training made it worse.** Both long runs were best early (135 and 134 s) and ended at 156 and
167 s. Five suspects, one try each. Wait after 250 rounds, where 154 s is the unchanged version:

| Suspect | Wait | Verdict |
|---|---|---|
| Corrections too big at the end | 167 s, after 600 rounds | Wrong |
| Only cars within 80 m count | 166 s | Wrong, though it was the favourite |
| The next choice is judged too kindly | 163 s | Wrong |
| Too little randomness | 140 s, against 138 s without | Wrong |
| **It looks too far ahead** | **138 s** with 7 s instead of 34 s | **The cause, we thought** |

Likely reason, not proven: each guess is built on the next guess, so mistakes grow along a long chain.

**Later that day: not confirmed.** Three trainings with the 7 s look ahead still got worse, by 10 to 13 s. It stays, but it
isn't the whole cause.

**Road sensors (Igor's idea).** Why wait until cars stand at a red light? See them coming and turn green in time.
The lights did look 80 m ahead, but at 50 km/h they would need about 135 m: changing takes 4.5 s, and drivers
brake early. So the sensor covers the whole street.

| Decision | Why | Result |
|---|---|---|
| Test the sensor and a cost for slow driving separately, three trainings each | To know which one helps, and to rule out luck | 18 trainings in two rounds |
| Throw out the first comparison | The sensor had been left switched off in it | Measured again before deciding anything |
| A second round with light traffic | The lights had never practised with few cars, where the sensor should help most | The sensor's advantage was gone |
| Keep the slow driving cost | Better at every amount of traffic, by about 2 s, and steadier | In the program |
| Leave the sensor out for now | No reliable gain | Its data and code are kept |

**The best insight of the day** is why: with 2,000 cars someone is nearly always coming from the other side, so seeing further
can't avoid the stop. Only 5% of the time lost at red is lost with nobody near on the other street. With 300 cars it is
51%. The idea is right for quiet streets, and there max-pressure still wins, 15 s against 19 s.

**Copy max-pressure first (Igor's choice of three strategies).** For 40 rounds max-pressure drives and the network
learns to choose the same. Then it goes on alone. Three trainings with copying, three without:

| Cars | Max-pressure | Without copying | Copying first |
|---|---|---|---|
| 300 | **15 s** | 18 s | 18 s |
| 1,000 | 95 s | **79 s** | 81 s |
| 1,500 | 144 s | **133 s** | 133 s |
| 2,000 | 194 s | 188 s | **187 s** |

- **It learns the basics much faster:** max-pressure's level after 25 rounds, 15 to 25 seconds of training.
- **It ends in the same place,** and longer training still gets worse. Not adopted.
- **What it seemed to uncover (wrong, see below):** the copy agreed with max-pressure on 96% of "keep" moments, but only on about two in three "switch"
  moments. The network is told *cars per lane*, so a single car on a three-lane street looks like almost nothing. One
  of the networks lets such a car wait 10 to 20 s with nobody on the other street. Max-pressure counts cars: one against
  zero, so it switches.

**"Is anyone there?" (went ahead with Igor's yes).** Each street got a clear yes or no: is a car near? Three trainings, with the
same starting weights as three without it. At 300 cars they waited 18.0 s with the signal and 17.3 s without; with more cars
it was sometimes a little better and sometimes a little worse. Not adopted. The explanation behind it was
wrong: it came from looking at one slow network, and the others already switch for a lone car almost at once.

**Then measuring instead of guessing.** Max-pressure took over in one kind of situation at a time, with 300 cars and three
networks. Average wait:

| Who decides | Wait |
|---|---|
| Network alone | 17.3 s |
| Max-pressure when nobody is near | 21.9 s |
| Max-pressure when cars are only at red | 16.6 s |
| Max-pressure when cars are only at green | 16.1 s |
| Max-pressure when cars are on both streets | 17.0 s |
| Max-pressure alone | 14.8 s |

The loss is in the *obvious* cases. Now and then a network switches away from the only street that has cars.
A plain rule for both obvious cases (cars on one street only: that street gets green) and the network for all the rest:

| Cars | Max-pressure | Network alone | Network + rule |
|---|---|---|---|
| 300 | **14.8 s** | 17.3 s | 15.8 s |
| 1,000 | 95.3 s | 79.0 s | **78.9 s** |
| 1,500 | 144.3 s | **133.3 s** | 133.4 s |
| 2,000 | 193.8 s | **188.6 s** | 188.7 s |

**The rule goes in (Igor).** The lights no longer discover *everything* themselves, and we say so openly. In return, the
network learns only from the hard choices, when both streets have cars or neither has. Three trainings with the rule built in:

| Cars | Best timer | Max-pressure | Learned, with the rule | Shorter wait than max-pressure |
|---|---|---|---|---|
| 300 | 38 s | 14.8 s | 14.8 s | 8 of 12 runs |
| 1,000 | 120 s | 95 s | **79 s** | 12 of 12 |
| 1,500 | 175 s | 144 s | **132 s** | 12 of 12 |
| 2,000 | 228 s | 194 s | **187 s** | 10 of 12 |

Quiet streets went from the lights' weak spot to a draw with max-pressure, with nothing lost in heavy traffic. The three
networks differ at 300 cars: 13.7, 16.6 and 14.1 s. The first was best on the check that picks the winner.

**The road sensor's second try, inside the rule.** Cars within 80 m still go first. Only when nobody is that close, the street whose
next car arrives within 10 s gets green. That is Igor's original idea, and this time it works on quiet streets. Time
lost per trip with 300 cars, same three networks, no new training:

| Network | First 12 runs | 12 fresh runs |
|---|---|---|
| 1, the one in use | -1.2 s | -0.9 s |
| 2 | -3.3 s | -3.4 s |
| 3 | -1.7 s | -1.9 s |

Looking further *always*, not only when it is quiet, was less reliable. In heavy traffic the networks differ: with 2,000 cars the
average wait of network 1 grew by 2 s (12 fresh runs, longer in 10), network 2 got better and network 3 didn't change
much (4 runs each). So it isn't in the program yet. These networks never trained with it, and training helped the first
rule a lot.

**Trained with the sensor: it goes in.** Three trainings with the sensor in the rule. What it had to do was fixed before the
results: less time lost on quiet streets for all three networks, and no longer wait in heavy traffic. It did both, on 12
traffic runs per network. Mean of the three networks:

| Cars | Best timer | Max-pressure | 80 m rule | **With the road sensor** | Shorter wait than max-pressure |
|---|---|---|---|---|---|
| 300 | 37.9 s | 14.4 s | 14.7 s | **13.8 s** | 28 of 36 runs |
| 1,000 | 117.3 s | 92.6 s | 78.2 s | **76.0 s** | 36 of 36 |
| 1,500 | 175.1 s | 144.8 s | 132.7 s | **130.6 s** | 36 of 36 |
| 2,000 | 227.7 s | 192.5 s | 186.5 s | **184.5 s** | 35 of 36 |

Every network lost less time at every amount of traffic, 3 to 6 s per trip on average, and cars stopped less often. The learned lights are now
ahead of max-pressure on quiet streets too.

**One goal is still missed.** Success also means a worst wait no higher than the timer's. That holds from 300 to 1,500
cars, but with 2,000 the unluckiest driver waits 1,152 s with the network in use, against 1,115 s with the timer.

The lesson: the same sensor gave nothing as one more number for the network, and a clear gain as a simple rule that the
network trains with.

**Trying to fix the worst wait (Igor).** First, where it comes from: the unluckiest drivers aren't forgotten at one light. They
cross a jammed city and stop about 21 times. Only their longest single stop was clearly worse than with the timer, 102 s
against 80 s. So a long wait was made to cost three times as much, with three trainings.

| 2,000 cars, 12 runs | Average wait | Worst wait |
|---|---|---|
| Timer | 227.7 s | **1,115 s** |
| Learned, as it is | **184.5 s** | 1,148 s |
| Learned, long waits cost more | 187.3 s | 1,135 s |

The two conditions, set before the results, were a worst wait no higher than the timer's, and an average no more than
about 1 s longer. It met neither, so it wasn't adopted.

**What the hour showed.** The benchmark measures for 20 minutes, and the unluckiest cars wait for most of that. So the
timer and learned lights both run into the end of the measurement. Over a whole hour (4 runs, 2,000 cars, added after the fact):

| | Average wait | Worst wait |
|---|---|---|
| Timer, 12 s | 270 s | 2,813 s |
| Max-pressure | 211 s | 2,889 s |
| Learned, the network in use | **204 s** | **2,505 s** |

The original goal still counts as missed with 2,000 cars, because it was set for the 20-minute benchmark. The hour is extra
information, not a replacement.

**The final test (Igor gave the go).** Code, network and settings were frozen and pushed first. Then the 10 locked runs, once:

| Cars | | Tuned timer | Max-pressure | Learned |
|---|---|---|---|---|
| 300 | Average wait | 38 s | 14 s | **13 s** |
| | Worst wait | 172 s | 145 s | **120 s** |
| 1,000 | Average wait | 117 s | 90 s | **76 s** |
| | Worst wait | 751 s | 810 s | **615 s** |
| 1,500 | Average wait | 174 s | 146 s | **131 s** |
| | Worst wait | 1,041 s | 1,075 s | **968 s** |
| 2,000 | Average wait | 228 s | 192 s | **188 s** |
| | Worst wait | **1,127 s** | 1,141 s | 1,148 s |

- **Average wait: goal and stretch goal met.** Shorter than the timer in all 40 runs, and on average shorter than
  max-pressure at every amount of traffic. With 2,000 cars that lead is small, 188 s against 192 s.
- **Worst wait: met with 1,000 and 1,500 cars, missed with 2,000,** by 21 s against the timer. Runs differ by about 40 to
  50 s, so that is close to a draw, but the goal said "no higher".
- **Over a whole hour** (an extra, announced beforehand) the worst wait is lower than with both opponents at every amount of
  traffic. With 2,000 cars: 2,651 s, against 2,850 s for the timer and 2,913 s for max-pressure.

So the answer to the question: **yes, lights that learn beat good conventional ones, as long as a simple rule handles the
obvious cases. Their lead over max-pressure shrinks as the city jams up.** All [results](data/final-test/) are kept.

**The learned lights move into the app (Igor gave the go).** *What if… learned lights take over* splits the city: a timer on one side, the
learned lights on the other.

| Decision | Why | Result |
|---|---|---|
| The network is part of the program | Nothing to download or set up | One file of 770 numbers |
| The city's own timer goes from 18 to 12 s | 12 s is the best timer for 2,000 cars. Winning against a weaker one would flatter the learned lights | A fair fight on screen too |
| Show the wait over all trips since the split | The wait over recent trips jumped around: for a moment the learned lights looked worse, 216 s against 190 s | A steady number |
| The final test's averages stand below it | One run on screen is an example, not proof | Shown for the nearest tested number of cars |

In one run with 2,000 cars, after about 3,100 and 3,700 trips: 203 s with the timer, 183 s with the learned lights.

**Asking a light why (Igor chose it from a list of ideas).** The learned lights worked, but nobody could see what they
think. Now a click on a junction shows what the light sees, what it does and why.

| Decision | Why | Result |
|---|---|---|
| The reason comes from the same code that decides | An explanation that can drift from the truth is worse than none | A test compares both, every second, with the timer and the learned lights |
| Explaining only reads | The first version asked the light a second time, and a network in training would have counted that as a choice | An existing test caught it before it was used |
| A percentage instead of two bars for the network's costs | The costs were 320 and 329, so the bars looked the same | "The network expects 3% less waiting if it stays" |

The first look already raised a question. At Grand Boulevard and Quay Street, the network kept green for 6 moving
cars while 25 stood on the boulevard, the longest for 67 s, and it expected only 3% less waiting that way. One possible reason: the
network sees how full a street is per lane, not how many lanes it has, so a queue on a wide street looks smaller.

**Wide streets, checked (Igor's go).** For 1,080 choices with a queue at red, two copies of the city tried both choices for 40 seconds.
The numbers are the gain from changing, in seconds a car stands, sooner counting more. Below 0, staying is better.

| The street waiting at red is | Network expected | Really | Its choice was right |
|---|---|---|---|
| wider than the green one | -14.2 | **+0.7** | 45% |
| as wide | -9.9 | -6.4 | 69% |
| narrower | -14.3 | -19.4 | 78% |

The network expects about the same everywhere, because it only sees how full a street is per lane. In truth a full wide street
holds more cars. Every extra lane at red hides about 5 of these seconds (4.7 to 5.8), with everything the network does see held equal.
On wide streets its choice is no better than a coin toss. (The first run of this check warmed the cities up for hours instead of minutes. It was repeated; the answer stayed.) How much the city would gain from telling it the number of lanes isn't known:
that needs new training. Data: [data/lanes-test](data/lanes-test/).

**Telling the network the number of lanes (Igor's go).** Three networks were trained again, with only that number added. All three were
compared with the three from the round before, in 24 cities, 12 of them new.

| Cars | Average wait before | With lanes | Difference | Worst wait before | With lanes |
|---|---|---|---|---|---|
| 300 | 13.7 s | 14.1 s | +0.4 (±0.2) | 127 s | 118 s |
| 1,000 | 75.7 s | 76.8 s | +1.0 (±0.5) | 570 s | 621 s |
| 1,500 | 130.5 s | 128.2 s | **-2.3** (±1.0) | 964 s | 1,047 s |
| 2,000 | 184.6 s | 175.5 s | **-9.0** (±1.0) | 1,141 s | 1,156 s |

With 2,000 cars it was better in all 24 cities. But the bar, set before the training, was "worse at no amount of traffic", and it missed that by
a little with 300 and 1,000 cars. The unluckiest drivers also wait longer with 1,000 and 1,500 cars. So it wasn't adopted on the
spot, and the final test's new cities weren't touched. Data: [data/lanes-training](data/lanes-training/).

**A second final test (Igor's go).** The longer worst wait was accepted and the rule for passing written down before the test. Then the second of the
three networks drove once in 10 cities that nothing had used. It passed.

| Cars | Timer | Max-pressure | Network in the app | With lanes | Worst wait, app | With lanes |
|---|---|---|---|---|---|---|
| 300 | 38.1 s | 14.0 s | **13.3 s** | 13.8 s | 117 s | 125 s |
| 1,000 | 119.0 s | 92.1 s | 76.3 s | **76.1 s** | 605 s | 619 s |
| 1,500 | 175.9 s | 146.1 s | 132.5 s | **128.5 s** | 999 s | 1,055 s |
| 2,000 | 228.8 s | 190.7 s | 186.7 s | **173.3 s** | 1,156 s | 1,167 s |

The lead over max-pressure with 2,000 cars grew from 4 to 17 seconds. Over a whole hour the new network waited 24 s less than the old one with 2,000 cars.
Its worst wait over the hour was longer with 1,500 cars, 2,193 against 1,844 s, but that varies too much between cities to be sure.
Data and rule: [data/final-test-lanes](data/final-test-lanes/).

**Into the app (Igor's go).** The new network replaced the old one. The program now sees 25 numbers per light and has 898 weights. Eight runs of the
final test, repeated with the program itself, gave exactly the same results.

**"Some places have more traffic" (Igor).** Igor saw it in the app and doubted the whole day's work. Both are worth an answer, so every street was
measured in 10 cities, with the timer and with the learned lights. With 2,000 cars, 13 of 25 streets clearly got better and 10 clearly got worse. In total
926 cars stood with the timer and 808 with the learned lights, and 24% more trips finished. Grand Boulevard alone went from 253 standing cars to 134;
Foundry Street, a side street, from 24 to 52. The lights take green from small streets to free the big one. The app shows that badly.
Data: [data/street-test](data/street-test/).

**A switch instead of a "What if…" (Igor).** Igor found the What if menu confusing: to use the smart lights, the city had to be split and one half kept.

| Decision | Why | Result |
|---|---|---|
| A *Smart lights* button (Igor) | Using them and comparing them are two different wishes | One click, no split |
| What if… became *Compare*, with two choices | "Everyone or nobody avoids jams" was already a slider in the settings | A shorter menu |
| The result in one sentence, the table under Details | Two columns of numbers didn't say who wins | "Smart lights: 26% more trips finished than with the timer." |
| No sentence before five city minutes | At first only short trips have finished, the same ones on both sides | It says "Too early to tell" |

**The map of winners and losers.** Seeing more traffic in some streets with smart lights on made Igor doubt the training (Igor). The street-by-street
measurement had the answer, but only as a table in a file. Now the app shows it: *Which streets gained?* colours the whole city.

| Decision | Why | Result |
|---|---|---|
| Colour whole streets, by cars standing | Single blocks flicker, and standing cars are what people see | Big through roads green, many side streets red |
| Compare totals since the split, not this second | One red light changes the picture for a moment | The colours stay calm |
| Grey under 3 cars or a tenth | In the ten measured cities, smaller differences were mostly chance | In the first check 13 better, 10 worse, 3 the same; ten cities had given 13 and 10 |
| The camera flies out to the whole city | The answer is about the city, not one corner | The pattern is visible at a glance |

**Training for the side streets (Igor's go).** The map showed ten streets losing with 2,000 cars. Making the single longest wait more expensive had
already failed, so two other ideas were tried: pick the best network by the side streets too, and let every car count more the longer it stands.
The rule was written down before the training: a quarter fewer extra cars on those streets, at most 2% more average wait, no longer worst wait.

| 2,000 cars, 12 new cities, three trainings each | Extra cars on the ten streets | Average wait | Worst wait | Passed |
|---|---|---|---|---|
| As it is | 123 | 175.6 s | 1,152 s | |
| Only picked differently | 113 | 176.3 s | 1,154 s | No |
| A car counts double after 60 s | **85** | **175.2 s** | **1,119 s** | **Yes** |
| A car counts double after 20 s | 73 | 180.5 s | 1,102 s | No, 2.8% more average wait |

The lesson: counting only the unluckiest car hardly changes anything, counting the patience of every car does. The waiting doesn't disappear, though. It is
shared more fairly: 37 fewer cars stand on the ten streets, 35 more elsewhere. For the first time the worst wait with 2,000 cars is also below the
timer's (1,133 s) in these cities. It isn't in the app: that needs a final test on new cities. Data: [data/side-streets](data/side-streets/).

**The third final test (Igor's go), 30 December.** The same three conditions, written down and pushed before the test, then ten new cities, once.

| 2,000 cars | Timer | In the app | Patient network | Condition |
|---|---|---|---|---|
| Extra cars on the ten side streets | | 132 | **83** | A quarter fewer: passed, 37% |
| Average wait | 227.3 s | 173.7 s | 175.6 s | At most 2% longer: passed, 1.1% |
| Worst wait | 1,122 s | 1,169 s | **1,133 s** | Not longer: passed |

With 1,000 and 1,500 cars the average wait was even slightly shorter, within chance. The worst wait stays above the timer's by 12 s, so that
old goal is still just missed. Data: [data/final-test-side](data/final-test-side/).

It went into the app the same day (Igor). Measured again in the ten cities of the street check, with 2,000 cars, 14 of 25 streets clearly gain and 8 lose; it was
13 and 10. With 1,000 cars it is 17 and 2, and it was 14 and 5. Foundry Street has 14 extra cars, not 28.

**"Outrageous routes" (Igor), 30 December.** With *Drivers who avoid jams* at 0%, Igor saw drivers circle around a block. That made the whole simulation
doubtful (Igor), so it came first. Measured with 2,000 cars: 4.2% of the trips drove a block twice, the worst one 32 times. Navigation had little to do with it:
drivers missed the lane for their turn, took the exit they stood at, and tried again.

| Tried | Trips that repeat a block, 0% navigation | |
|---|---|---|
| As it was | 4.2% | |
| Take the exit that is best for the goal, and let others in | 3.0% | Kept |
| Also wait 5 seconds to be let in | 1.0% | Kept |
| Also don't plan to come back to the street just given up | **0.3%** | Kept |

One step went wrong first. Drivers in a standing queue also made room, and with that whole lanes stood still for up to eight minutes. An old test caught it.
Now only drivers who still roll make room.

**The shaking car (Igor).** Three causes, each small: the clock of the playback sped up and slowed down by 7% with every message, cars moved in straight pieces on a
4 cm grid, and the camera followed with its own delay. Now the clock is averaged, cars move along curves, positions are exact, and the camera is tied to the car.

**Crashes and rescuers (Igor).** Now and then a driver hits the car in front, and the wreck blocks its lane until an ambulance or a police car has been there.
Every light on its way turns green for it. In a test hour, help came after 82 seconds on average. While two cities are compared there are no random crashes, so
luck can't decide which lights look better.

**New traffic, new measurement.** Better drivers make other traffic, so the old results no longer count. On six training cities with 2,000 cars the network in the
app still beats the timer, 181 to 232 seconds, but its worst wait is longer. It is trained again, in two versions, three trainings each. *Neighbours* also tells
each light how many cars the lights around it are sending its way, and how many they hold back. The rule, written before the runs, on cities 81 to 92: neighbours
only go into the app if the average wait is at least 2% shorter with 1,500 and with 2,000 cars, and the worst wait is not longer.

**Neighbours don't help, and the old network is still the best.** Six trainings, 12 cities at each amount of traffic, average wait per trip:

| Cars | Timer | Network in the app | Trained again (3) | With neighbours (3) | Neighbours against trained again |
|---|---|---|---|---|---|
| 300 | 38.1 s | 14.4 s | 13.8 s | 14.8 s | 7.5% longer |
| 1,000 | 122.5 s | 80.3 s | 81.5 s | 82.1 s | 0.7% longer |
| 1,500 | 182.5 s | 134.1 s | 134.9 s | 136.1 s | 0.9% longer |
| 2,000 | 233.7 s | 180.1 s | 182.4 s | 183.7 s | 0.7% longer |

The rule asked for 2% shorter, so neighbours stay out. Cars that come from the next light are already seen 80 metres away, and a green lasts at most a minute,
so knowing more seems to change little. Training again in the new traffic gave nothing either: the network learned to read queues, and a queue is still a queue.

**The rule for the fourth final test, written before it runs.** The network in the app, on cities 401 to 410 that nothing has seen, against the timer (10 seconds
with 300 cars, 15 seconds with more, the best on training cities) and max-pressure. It stays in the app if its average wait is shorter than the timer's in at least 9 of 10
cities at every amount of traffic. The worst wait is reported either way. The test runs once.

**The fourth final test: passed.** The network has a shorter average wait than the timer in 10 of 10 unseen cities at every amount of traffic.

| Cars | Tuned timer | Max-pressure | Smart lights | Trips against the timer | Worst wait, timer and smart |
|---|---|---|---|---|---|
| 300 | 38 s | 15 s | **14 s** | +23% | 193 s, 123 s |
| 1,000 | 122 s | 95 s | **80 s** | +22% | 804 s, 627 s |
| 1,500 | 183 s | 145 s | **134 s** | +22% | 1,089 s, 1,112 s |
| 2,000 | 234 s | 193 s | **182 s** | +21% | 1,183 s, 1,236 s |

The weak spot stays: with 1,500 cars or more, the unluckiest driver waits a little longer than with the timer. All numbers are in
[data/final-test-traffic](data/final-test-traffic/result.md).

**Why it was hard to see (Igor).** At 8× the improvement looked small. The number on screen was the wrong one: cars standing still. A driver who arrives soon
sets off again, so the streets stay full whichever lights run them; 953 cars stood with smart lights and 971 with the timer in one look. What differs is how
many people arrive. The comparison now draws finished trips, where the gap keeps growing, and adds up the time saved.

**What the training itself is worth (Igor).** Igor wanted to see it. On 12 cities, the same network before and after its lessons:

| Cars | Timer | Before training | After 25 of 250 rounds | In the app |
|---|---|---|---|---|
| 300 | 38 s | 17 s | 14 s | 14 s |
| 1,000 | 123 s | 106 s | 82 s | 80 s |
| 1,500 | 183 s | 182 s | 136 s | 134 s |
| 2,000 | 234 s | 237 s | 185 s | 180 s |

So on quiet streets the plain rule for obvious choices does most of the work. In dense traffic, where the network has to decide, the untrained one is no better than
the timer, and all of the gain comes from training. Most of it is learned in the first tenth. (The two middle columns are one of the new trainings, not the one in the app.)

**No more slider (Igor).** Igor never liked the line that cut the city in two. Now each city has its own half of the screen and both show the same streets. A followed car is
followed in both. There is also a new comparison, before and after training.

**A look of its own (Igor).** Igor had seen other city simulations with the same cars and trees. The city is now a night photograph with the shutter left open.
Moving cars draw streaks and waiting cars burn red, so the look also says something: good lights make long streaks. The white model stays as the day. All of it
is on its own branch, `new-look`, so it can be dropped without losing the better driving on `better-driving`.

**A guided start.** The app now opens with a small card that explains the streaks and leads straight to following a car or comparing two cities.

**Is it smooth enough?** Two cities at once mean drawing 4,000 cars. It holds 60 fps, also at 8× (1600×900 points, headless Chrome).

**The phone panel is dropped (Igor).**

**A video of the changes (Igor).** Igor asked to be walked through everything. [new-look.mp4](../new-look.mp4) mixes recordings of the running app with drawings. The app is filmed
by a script, `video-source/new-look/film.mjs`, so it can be filmed again after the next change.

**Go against Blood (Igor).** Igor read about the new language Blood and wanted to know whether it would speed up the simulation. The app itself doesn't need it: a step with 2,000 cars takes Go
0.4 ms and there are 100 ms for it. So the question became how many cars each can carry. Running many copies of the city at once, Go on one core reaches its limit at 8x speed with about 50,000 cars.
Then the same small simulation was written in both languages. The traffic is identical to the last bit. The first Blood version was 1.7 times slower, because of its library's `min` and `max`; with simple
ones it is 2 to 28% faster than Go. Eight cores instead of one, or one better formula in Go, bring more than the language. Everything is in
[experiments/go-against-blood](../../experiments/go-against-blood/).

**Was it all hype? (Igor)** Igor asked whether something else would show Blood's efficiency better. The answer was the browser: compiled to WebAssembly, Blood is 7 to 9 times as fast as Go, with a file of
13 KB instead of 1.7 MB and the same traffic. Go becomes about 7 times slower in that format, Blood doesn't. This would let the whole city run in a visitor's browser, without a server.

**What is it for? (Igor)** Igor wondered whether a project that will never make money has a purpose, and suggested posts and more languages. The answer so far: it is a portfolio piece and a source of
posts. Facts and drafts are in [posts.md](posts.md). More languages would use the small simulation, not a whole backend each. Not decided yet.

**Languages as drivers (Igor).** Igor expected a language picker inside the app, with every backend as a submodule. That would mean porting 5,100 lines per language and building every later feature
several times. Then Igor had a better idea: one huge city whose cars are driven by different languages. Only the driving formula has to exist in each. Same formula means same driving, so the difference
must show another way: how many cars each language can carry in the same time.

**A new plan (Igor asked for it).** All open ideas went into one plan, in the [roadmap](../../ROADMAP.md). Running the simulation inside the page comes first: it makes a public link possible
without a server.

**Public code, no hosting (Igor).** Igor made the repositories public and decided against hosting. That removes the reason for running the whole 3D city inside the page, so the step is gone. The language
city comes next, and the README and videos are the showcase.

**The first language city.** Go and Blood drive in the same streets, blue and red, each with 2 ms of thinking time per step. Blood carries 4.3 to 4.7 times as many cars, about 100,000 against 20,000. That is less than the
7 to 9 times of the race, where moving the cars counted too. It is clearly visible, so the beautiful version is worth building.

**A faster step.** Multiplying instead of `math.Pow` cuts a step of the real city from about 0.43 to 0.28 ms. In the trial the number of finished trips stayed the same.

**The language city, for real.** It became a second city in the app, in the same night style, and runs without the server. Three things came up while building it:

- **JavaScript is as fast as Blood.** It joined as the third language and carries as many cars, both about four times as many as Go. So "Blood is far faster in the browser" was true, but the honest version is
  "Go is slow in the browser". The race alone would not have shown that.
- **Mixed cars said nothing.** With all colours in every street, the city from above was a plaid pattern. Now each language has a home and spreads from it, so the lit area is the result.
- **Some bumps were nobody's fault.** In the late mode, cars bumped even when every language was in time: two cars turning into one street at once overlap in this simple city. Those no longer count.

In the late mode, Go with 0.25 ms per step decides only every 2 seconds, and its district sparkles with bumps. The page says that this only happens because the time is so short.

**"I don't understand what it shows" (Igor).** The first version was confusing: why do the languages have different numbers of cars, and why do they spread? The number of cars was the result, but nothing said so.
Igor asked for graphs that anyone understands without knowing the project. So it became a plain test: everyone gets equally many cars, more and more, and one by one they reach their limit. The title asks a question,
a sentence gives the answer, a graph shows the time each language needs, and labels sit on the districts.

The graph also showed a mistake. Go sometimes stopped at 9,000 cars and sometimes at 17,000. The browser was still improving the programs, and the processor dozed off while there was little to do. With a warm-up and a
busy processor, the runs agree. Blood's lead went from 6.5 times back to about 4.

**A lane for the ambulance.** Lights turned green for a siren, but it still stood in the same queue as everyone else. Now drivers move left and right, and it drives through the gap. Measured before and after with the
same seeds: help comes after 70 instead of 81 seconds on average, and the slow cases gain most (nine in ten within 110 instead of 149 s). Two surprises on the way:

- **The worst waits were on ramps.** With one lane and no shoulder, nobody can make room, so the ambulance stood behind the queue for minutes. Now the crew walks the last stretch, as in real life.
- **A test found what the eye didn't.** For one step after a junction, the order of the cars could be wrong. The new test checks that order in every step.

**Better cars (Igor).** Igor found the models too simple. They were stacked boxes with nine-sided wheels. Now each body is one curved skin with cut-out wheel arches, and has doors, rims, mirrors, plates and lamps that wrap around the corner.
Only cars near the camera get all of it; the others have a quarter of the triangles and the same outline. The city still runs at 60 fps with 2,000 cars. The models were judged in a "garage", a page that showed all twelve side by side.

**A film for the README (Igor, 31 December).** Visitors should understand the project without reading. So the film shows it in 76 seconds: the city, one driver, the lights that learned,
the comparison, an ambulance, night and day. Decisions along the way:

- **The app films itself with its own clock.** The last video was recorded live, so it could drop pictures. Now each picture waits until it is drawn.
- **No diagrams.** The app shows its own reasons, for example "The network expects 3% less waiting if it stays".
- **Only numbers from the final test.** The split screen is one run; the 22% is the average over 10 runs.
- **The music is made from sine waves**, so nobody else's rights are involved.
- **The close-ups found a flaw:** the hazard lights of a wreck shone through its wheel arches. Fixed in the app.
- **GitHub doesn't play videos that lie in a repository.** So the README shows a moving picture that leads to the film.

**Rain (Igor's go, 31 December).** The next part of the plan: a *Rain* button that changes the driving, not only the picture. Decisions:

- **Real numbers where there are some.** Twice the braking distance comes from the UK Highway Code, 12% less speed lies within what US motorway studies measured. The rest is estimated, and then checked: a green light now lets
  22% fewer cars through, and studies say 10 to 30%.
- **The roads get wet over 30 seconds,** so nobody suddenly follows too closely.
- **The network isn't trained again.** First question: does it cope with weather it has never seen? It does. With 2,000 cars it waits 190 s against the timer's 242 s, and in the rain it still gets more people home (4,291 trips) than the timer on a
  dry day (4,004).
- **Both halves of a comparison get the same weather,** and rain doesn't cause more crashes yet, so nothing else mixes into the numbers.

The rain also found an old mistake. In a sudden downpour, cars drove into each other on the expressway. Drivers who changed lanes didn't look back past the start of the street, and forgot that the car ahead may brake too. On a dry road that
went wrong as well, only more rarely: the overlap test used 300 cars, and it takes 2,000. A second, smaller one: behind an ambulance that passed a long truck, drivers saw only the ambulance. Both are fixed, and 36 full cities with crashes, dry, wet and
changing, had no overlap. The final test was repeated on the fixed traffic. Every average wait stayed within 3 seconds, and so did the time until help arrives.

| Average over 10 cities, 2,000 cars | Dry | Rain |
|---|---|---|
| Timer | 233 s, 4,004 trips | 242 s, 3,512 trips |
| Learned lights | 181 s, 4,847 trips | 190 s, 4,291 trips |

Data: [data/rain-test](data/rain-test/).

**Rush hour (Igor's go, 31 December).** So far everyone drove anywhere at any time. Now a button sends all commuters to work at once, and home again when they are there. Decisions:

- **Garages, because the curb is too short.** Only 385 curb places lie near the centre, for 1,460 commuters. So some places lead into a garage with room for everyone, and the cars go down on a lift.
- **No clock.** The way home starts when 95% have arrived. So better lights show in a number anyone understands: how many minutes until everyone is at work.
- **Both halves of a comparison get it,** and each turns around by itself. So the city with the smart lights is on its way home while the other one still drives to work.
- **The network isn't trained for it.** It copes anyway.

| Minutes until 95% have arrived, 10 cities, 2,000 cars | To work | Home |
|---|---|---|
| Timer | 24.0 | 25.5 |
| Max-pressure | 20.7 | 26.4 |
| Learned lights | 18.8 | 20.8 |

One surprise: on the way home the simple rule is no better than the timer, but the trained lights are. And one false alarm: the overlap test reported an SUV in its parking bay beside a motorbike on the street.
The test was wrong, not the traffic. After the correction, 24 full rush hours, dry and wet, with and without crashes, had no overlap.

Data: [data/rush-hour-test](data/rush-hour-test/rush.md).

**How a route is found (Igor, 31 December).** The plan was A\* against Dijkstra. Igor saw the problem first: a search is over in an instant, so nobody would see anything. Igor's answer: slow it down, show it on a flat map with start and
destination, and add BFS and DFS. Decisions:

- **Record, then replay.** The search takes about 0.05 ms. The planner writes down every step, and the browser plays them back about 200,000 times slower.
- **The real planner, not a copy.** The same code that guides the cars does the searching. A test makes sure that recording it changes nothing.
- **Four maps at once, one step each at a time.** That is a fair race: whoever arrives first has looked at the fewest streets.
- **The traffic counts.** So BFS can lose: it finds the way with the fewest blocks, even through a jam. In the picture for the README its way takes 8 minutes instead of 4.
- **DFS is there for the fun of it.** It finds a way too, but one of almost three hours.

What it also shows honestly: in heavy traffic A\* saves less, because it guesses the rest of the way as if the roads were free. In the test, with small made-up delays, it looks at half as many streets as Dijkstra, in the picture at 277 against 383.

**Light you can see (Igor, 31 December).** Igor found a list of twelve graphics tricks for games on TikTok and asked which would help here. About half were already in the city. Four were worth adding: light cones, a color grade with glow, a night sky, and finer
surfaces. True mirrors would draw the city twice, motion blur would hide the cars, and light scattering under the surface is for skin and wax. The first two are built:

- **Cones in the rain.** Lamps and headlights light up the air, faintly when it is dry and clearly when it rains.
- **Glow as a last step.** It works on a copy of the finished picture, so nothing before it changed.
- **Three corrections after looking at it.** At first the queues were overexposed. Standing under a lamp turned the whole view orange. And headlights shone through the car in front.
- **Only at night.** By day the city stays a white model, and the flat map stays a plan.
- **No night sky (Igor).** Stars and clouds were next on the list. Igor dropped them as not useful.

**A city made of something (Igor, 31 December).** Igor asked for better textures by day and night and more advanced cars, but only where the computer can handle them.

- **From model to city.** By day the buildings had been blank white plaster since the architect's model. Now they are brick, concrete, plaster and glass, with windows, tiled roofs, asphalt, paving and grass.
- **Computed, not downloaded.** Every material is worked out from the position. Nothing to load, and no licences to check in a public repository.
- **Cars that drive.** Wheels had never turned. Now they turn and steer, bodies lean, and there is a driver behind the glass.
- **Measure, don't guess.** A browser only tells the name of the graphics card, if at all. So everyone starts with everything, and a computer that falls under 40 pictures per second steps down. Slowed down on purpose, it dropped the surfaces first and the
  extra pixels and glow after that.
- **Corrections after looking:** tree edges stayed white, dark brick and grass vanished at night, and sloped roofs looked snowed in.

**One command (31 December).** Starting the city took two terminals and three commands. Now it is `node start.mjs`.

- **Why a Node script:** Node is needed anyway, and the same file works on Mac, Linux and Windows. It adds no new dependency.
- **The two belong together.** When one stops, the other stops too, so no forgotten server drains a battery.
- **Tested like a stranger:** a fresh copy, a second start while one runs, stopping, a crashed server, and a computer without Go. Only tried on a Mac so far.

**Pictures that move (31 December).** The README got clips of a ride by day, a ride in the rain and the route search, and new pictures of the city as it looks now.

- **A bug found by filming.** One clip came out in plain white. The Mac's battery was at 20%, where Chrome saves energy and caps every page at 30 pictures per second. The app took that for a slow computer, and never looked again.
- **The fix is a better question.** Not "is it slow?" but "did plain graphics make it faster?". If not, everything comes back. If the computer was only busy for a moment, it comes back too.

**The film again (31 December).** All 14 scenes were filmed again in the new look. Voice, music and cuts stayed, because the scenes are code: one command films them, another cuts them. The older README pictures were retaken too.

**A trailer instead of a film (Igor).** Igor missed two things in the film: the four methods that search for a way, and the race between programming languages. And it
should feel like an anime or action trailer, with a false ending: "One. More. Thing." So the film was made anew. Cuts, titles, drums and voice now hang on one list of beats, in
`video-source/film/story.py`. The voice is deeper, the music is made from sine waves and noise, and the titles slam in with speed lines. The language race comes after
the false ending and says both halves of the truth: in the browser Go falls behind, outside of it Go catches up with Blood.

**Less to read, more to see (Igor).** The first cut had too much text that nobody spoke, and it showed the four searches only once they were finished. In the second cut, words appear
large only while the voice says them, and the panels are gone.

- **The search happens in front of you (Igor).** A*, Dijkstra and BFS find their ways within five seconds. Then DFS gets the whole picture: slow at first, then up to about 20 times as fast, with
  ticking that speeds up too. Its way would take 1 hour 35 minutes, against 2 minutes with A*.
- **BFS was too good (Igor).** On the trip in the first cut, BFS happened to find the same way as A*, though it had to look at four times as many blocks. That can happen, but it isn't typical. The
  recorder now picks a trip where BFS ends up on a detour, as it usually does.
- **A showroom (Igor).** All twelve kinds of vehicles flash by. The close-ups showed two mistakes in the models, which are
  fixed in the app too: you could look through a car above its wheels, and the sports car's front fender was lower than its wheel arch.
- **Tough, not cute (Igor).** At first every vehicle had a sound of its own: a taxi horn, air brakes, sirens. Igor found that corny, and it didn't fit a trailer. Now every one lands like a
  blow, with drums, a deep drop and struck steel, and one and the same heavy V8 climbs from car to car until the sports car roars. It is still made from noise and sine waves, without recordings.
- **In the end, no noise at all (Igor).** Twelve blows were cool at first and annoying by the end, and a single rising engine was still annoying. Now the voice fills the showroom: "Some drive to work. Some drive
  for a living. Some save lives. And some… just drive." Each line has the cars it talks about.
- **Inside the network (Igor).** After "learned to think" the camera flies into the network. Without a word of explanation that was confusing, so it now goes in three steps (Igor). First the idea, with
  three numbers: count the cars, then stay or switch. That one is simplified. Then the real network, with what a busy traffic light really saw. At last all 49 different networks
  kept from the trainings, each with its own weights, and the one that got the job lights up.
- **One false ending, not two (Igor).** "Wait. That's not it." and "One. More. Thing." right after each other were too much. Now it is "Wait…", more than a second of silence, and "There is one more thing."
  Without the silence it sounded like a computer.
- **Triple domain expansion (Igor).** Go, JavaScript and Blood each have a world: cars circling a black sun, golden rings like JavaScript's event loop, a red moon over a lake. In the first version each
  swallowed the whole screen. In the second, three slanted strips came in one after the other. Igor then recorded the scene from Jujutsu Kaisen, and the point of it is that all three act at the same time. So now: one
  grey evening with a sports car, a taxi and a truck; ink tears the picture into three strips; colour; all three cut to an eye at once, a headlight with that language's world in the iris, and the camera
  falls in; then the three fronts, and the names quickly one after the other. Only the way of telling it comes from the series, the drawings are our own.
- **The flash check earned its place.** It found up to 8 flashes a second in the first cut of these scenes. The pictures in ink now stand still, and the network is dimmer while the camera moves fast.
- **Effects from anime (Igor).** Hard hits get impact frames, two pictures in black and white ink and two inverted. Just before the title, scenes flash by for a few pictures each.
  `flashes.py` checks that there are never more than three flashes in a second, the limit that is safe for most people with photosensitive epilepsy.
- **One line was wrong.** "Then JavaScript" sounded as if Blood always beats JavaScript. Our own measurements go both ways, so the voice now says that both race on.

**Two cars in one place (Igor).** In the old film Igor saw a yellow taxi stuck inside a green pickup. That was no drawing mistake. A car that changed lanes counted as being
in the new lane at once, while it was still half in the old one, so the driver behind no longer saw it. With 2,000 cars, about three pairs overlapped at any moment, up
to 2.6 metres deep. Now a car counts in both lanes until it is across, and keeps its distance from the cars in both.

- **The old test looked in the wrong place.** It compared cars in the same lane only, and these were in two different ones. The new test compares the real outlines of all cars,
  whichever lane they are in. It finds 2,484 overlaps in the old version and none in the new one.
- **The first fix had its own mistake.** A changing car minded only the nearest car, a fast one, and saw the standing queue behind it too late. Now it minds both.
- **Buses are left out of the test.** The back of a long bus swings out in a turn and can brush a neighbour by a few tenths of a metre, for a moment.
- **The published numbers had to be measured again,** because real space makes traffic a little slower. In the [fifth final test](data/final-test-overlaps/result.md) the smart lights still
  wait 22% less than the timer with 2,000 cars, 185 s against 237 s, and win in 10 of 10 cities at every amount of traffic.

**The camera inside a truck (Igor).** In one scene the camera stood on a crossing street, and a truck drove through it. It now stands above every truck, and the recorder
reports each picture taken from inside a vehicle. There were none.

**Its own repository? (Igor)** Igor suggested one for a Blood backend. Not yet: the two versions have to change together, and there is no Blood backend so far. If there is one, it gets its own.

**A skill for videos (Igor).** Igor put together a setup for explainer videos with a natural voice, because the
Mac's default voice wasn't good. The road sensor video is the first one made with it. The second tells the whole
story up to the final test, as a presentation about the project, without naming anyone (Igor).

## Mistakes worth telling

1. The paper look: original, but hard to read.
2. The stadium event: a good story that the measurements didn't support.
3. Expecting longer training to be better.
4. The 80 m theory: sounded convincing, and was wrong. Only the test showed it.
5. Calling the short look ahead "the cause" after a single test.
6. Comparing sensor networks with the sensor switched off. It made a small gain look like a loss.
7. Explaining quiet streets from a single network. A look at three showed something else.

## Rules we work by

- Measure first, then decide. Write down what didn't work too.
- Choose on training traffic. The 10 test runs are used once, at the end.
- One change at a time, and say so when something was tried only once.
- One heavy task at a time, on the charger. Stop servers after use.
- Keep it explainable.

## Material for the final video

- **Videos:** [the film](../drive-around.mp4), [how it will learn](../learning-lights.mp4), [the first run](../first-training.mp4),
  [what went wrong](../training-progress.mp4), [road sensors](../road-sensors.mp4), and
  [the whole story up to the final test](../how-the-lights-learned.mp4). Their sources are in [video-source](video-source/).
- **Data of the copying test:** [data/copy-test](data/copy-test/).
- **Data of the "is anyone there?" test and the plain rule:** [data/anyone-test](data/anyone-test/),
  of training with the rule: [data/rule-test](data/rule-test/), and of the worst wait: [data/worst-wait-test](data/worst-wait-test/).
- **Numbers:** every training curve so far is in [data/training-curves.json](data/training-curves.json). The best
  network of the first run is in [data/short-run-network.json](data/short-run-network.json), the first one in the app in
  [data/final-test/network.json](data/final-test/network.json), and the one there now in [data/best-network.json](data/best-network.json). Everything from the sensor test is in [data/sensor-test](data/sensor-test/).
- **How the city looked:** older pictures are in git, for example
  `git show 8fd4e95:docs/images/city.jpg > paper.jpg` for the paper city.
- **The tile city:** no pictures were kept. Check out the main repo at `ff94de0`, with its submodules, and run it.

## Still open

- Can the worst wait get shorter without losing the average? (Shorter, yes, but in the third final test still 12 s above the timer with 2,000 cars.)
- Why does longer training still get worse?
