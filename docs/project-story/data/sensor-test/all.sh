for seed in 1 2 3; do for v in 00 10 01 11; do
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed v$v"; exit 1; }
 SENSOR=${v:0:1} DELAY=${v:1:1} ./train -rounds 250 -check 25 -seed $seed -out runs/v$v-s$seed.json > runs/v$v-s$seed.log 2>&1; echo "v$v seed $seed: $(tail -1 runs/v$v-s$seed.log)"
done; done
