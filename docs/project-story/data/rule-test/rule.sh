export RULE=1 DELAY=1
for seed in 1 2 3; do
 grep -q "round 250 of 250" runs/R-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed"; exit 1; }
 ./trainlight -rounds 250 -check 25 -seed $seed -out runs/R-s$seed.json > runs/R-s$seed.log 2>&1; echo "seed $seed: $(tail -1 runs/R-s$seed.log)"
done
./compare -nets runs/R-s1.json,runs/R-s2.json,runs/R-s3.json > runs/R.jsonl; echo finished
