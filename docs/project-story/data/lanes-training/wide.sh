export RULE=1 DELAY=1 FAR=1
for seed in 1 2 3; do
 grep -q "round 250 of 250" runs/N-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed"; exit 1; }
 LANES=1 ./trainlight -rounds 250 -check 25 -seed $seed -out runs/N-s$seed.json > runs/N-s$seed.log 2>&1; echo "seed $seed: $(tail -1 runs/N-s$seed.log)"
done
N=runs/N-s1.json,runs/N-s2.json,runs/N-s3.json
LANES=1 ./compare -nets $N > runs/N12.jsonl
export FRESH=1
LANES=1 ./compare -nets $N > runs/N12fresh.jsonl
./compare -nets runs/F-s1.json,runs/F-s2.json,runs/F-s3.json > runs/F12fresh.jsonl
echo finished; date
