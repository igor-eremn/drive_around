# The final test of the network that knows the lanes, 29 December 2026

Written before the test. Seeds 201 to 210, used once. Same settings as the [first final test](../final-test/): 5 minutes to settle, then 20 measured,
and the best timer and max-pressure for each amount of traffic. An hour measured is an extra.

- New: `../lanes-training/runs/N-s2.json` (SHA-256 `5ce8f20d126d47fc8a91ca10800887a0b05abc795809d05d910ea78920f16f42`)
- In the app at that moment: `../final-test/network.json`, here as `../rule-test/runs/F-s1.json`, the same network with its unused inputs

The new network passes if, over 20 minutes,

1. its average wait is clearly lower than the current network's with 1,500 and 2,000 cars (the 95% range stays below 0),
2. its average wait is at most 1 s longer with 300 and 1,000 cars, and
3. its average wait is shorter than both the timer's and max-pressure's at every amount of traffic.

The worst wait is reported but doesn't decide: that it may get longer was accepted before this test.

## Result: passed

The rule above is in git as it was before the test (`93b4182`). [tresult.txt](tresult.txt) is the output of `python3 tsum.py`; ranges are 95%, over cities.

1. 1,500 cars: -4.0 s (-6.5 to -1.5). 2,000 cars: -13.4 s (-17.6 to -9.3). Passed.
2. 300 cars: +0.5 s. 1,000 cars: -0.3 s. Passed.
3. Shorter than both at every amount of traffic. Passed, though only just against max-pressure with 300 cars: 13.8 against 14.0 s.

Seeds 201 to 210 are used up now. `final.sh` ran the test; `compare.patch` holds the changes to the comparison tool.
