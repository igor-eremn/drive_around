while pgrep -f "[.]/train -rounds 40" >/dev/null; do sleep 2; done
for seed in 1 2 3; do for c in 40 0; do
 grep -q "round 250 of 250" runs/c$c-s$seed.log 2>/dev/null && continue
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before c$c s$seed"; exit 1; }
 ./train -rounds 250 -copy $c -check 25 -seed $seed -out runs/c$c-s$seed.json > runs/c$c-s$seed.log 2>&1; echo "copy $c seed $seed: $(tail -1 runs/c$c-s$seed.log)"
done; done
for c in 40 0; do ./compare -nets runs/c$c-s1.json,runs/c$c-s2.json,runs/c$c-s3.json > runs/c$c.jsonl; done; echo finished
