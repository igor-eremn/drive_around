export ANYONE=1 DELAY=1
for seed in 1 2 3; do
 grep -q "round 250 of 250" runs/A-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed"; exit 1; }
 ./trainlight -rounds 250 -check 25 -seed $seed -out runs/A-s$seed.json > runs/A-s$seed.log 2>&1; echo "seed $seed: $(tail -1 runs/A-s$seed.log)"
done
./compare -nets runs/A-s1.json,runs/A-s2.json,runs/A-s3.json > runs/A.jsonl; echo finished
