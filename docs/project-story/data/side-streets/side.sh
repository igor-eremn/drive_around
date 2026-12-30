# Three ideas, three trainings each, then all of them against the old three.
mkdir -p runs
one() { # name, PATIENCE, seed
 grep -q "round 250 of 250" runs/$1-s$3.log 2>/dev/null && return
 pmset -g batt | grep -q "AC Power" || { echo "on battery, stopped before $1-s$3"; exit 1; }
 SIDE=1 PATIENCE=$2 ./train-side -rounds 250 -check 25 -seed $3 -out runs/$1-s$3.json > runs/$1-s$3.log 2>&1 || exit 1; echo "$1-s$3: $(tail -1 runs/$1-s$3.log)"
}
for seed in 1 2 3; do one pick "" $seed; one P60 60 $seed; one P20 20 $seed; done
./compare-side N-s?.json runs/*-s?.json > runs/compare.jsonl && echo finished
