export RULE=1 DELAY=1 FAR=1
for seed in 1 2 3; do
 grep -q "round 250 of 250" runs/F-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed"; exit 1; }
 ./trainlight -rounds 250 -check 25 -seed $seed -out runs/F-s$seed.json > runs/F-s$seed.log 2>&1; echo "seed $seed: $(tail -1 runs/F-s$seed.log)"
done
./compare -nets runs/F-s1.json,runs/F-s2.json,runs/F-s3.json > runs/F12.jsonl
FAR=0 ./compare -nets runs/R-s1.json,runs/R-s2.json,runs/R-s3.json > runs/R12.jsonl
./compare > runs/rules12.jsonl; echo finished
