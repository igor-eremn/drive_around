export RULE=1 DELAY=1 FAR=1 FINAL=1
pmset -g batt | grep -q "AC Power" || { echo on battery; exit 1; }
for m in 20 60; do
 ./compare -minutes $m > runs/T$m.jsonl
 ./compare -minutes $m -nets runs/F-s1.json > runs/TF$m.jsonl
 LANES=1 ./compare -minutes $m -nets runs/N-s2.json > runs/TN$m.jsonl
 echo "$m minutes done"; date
done
