export RULE=1 DELAY=1 FAR=1 WAIT=10
for seed in 1 2 3; do
 grep -q "round 250 of 250" runs/W-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed"; exit 1; }
 ./trainlight -rounds 250 -check 25 -seed $seed -out runs/W-s$seed.json > runs/W-s$seed.log 2>&1; echo "seed $seed: $(tail -1 runs/W-s$seed.log)"
done
W=runs/W-s1.json,runs/W-s2.json,runs/W-s3.json
./compare -nets $W > runs/W12.jsonl
export LONG=1
./compare -minutes 60 -nets $W > runs/Wlong.jsonl
./compare -minutes 60 -nets runs/F-s1.json,runs/F-s2.json,runs/F-s3.json > runs/Flong.jsonl
./compare -minutes 60 > runs/ruleslong.jsonl; echo finished
