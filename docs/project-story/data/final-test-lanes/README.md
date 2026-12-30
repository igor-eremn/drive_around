# The final test of the network that knows the lanes, 29 December 2026

Written before the test. Seeds 201 to 210, used once. Same settings as the [first final test](../final-test/): 5 minutes to settle, then 20 measured,
and the best timer and max-pressure for each amount of traffic. An hour measured is an extra.

- New: `../lanes-training/runs/N-s2.json` (SHA-256 `5ce8f20d126d47fc8a91ca10800887a0b05abc795809d05d910ea78920f16f42`)
- Now in the app: `../best-network.json`, here as `../rule-test/runs/F-s1.json`, the same network with its unused inputs

The new network passes if, over 20 minutes,

1. its average wait is clearly lower than the current network's with 1,500 and 2,000 cars (the 95% range stays below 0),
2. its average wait is at most 1 s longer with 300 and 1,000 cars, and
3. its average wait is shorter than both the timer's and max-pressure's at every amount of traffic.

The worst wait is reported but doesn't decide: that it may get longer was accepted before this test.
