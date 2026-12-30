# Continues where it stopped: finished trainings are skipped.
go build -o trainlight ./cmd/train && go build -o compare ./cmd/compare || exit 1
for seed in 1 2 3; do for v in 01 11; do
 grep -q "round 250 of 250" runs/L$v-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before s$seed v$v"; exit 1; }
 SENSOR=${v:0:1} DELAY=${v:1:1} ./trainlight -rounds 250 -check 25 -seed $seed -out runs/L$v-s$seed.json > runs/L$v-s$seed.log 2>&1; echo "L$v seed $seed: $(tail -1 runs/L$v-s$seed.log)"
done; done
for v in 01 11; do SENSOR=${v:0:1} ./compare -nets runs/L$v-s1.json,runs/L$v-s2.json,runs/L$v-s3.json > runs/L$v.jsonl; done; echo finished
