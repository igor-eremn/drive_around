"""Sums up the check: python3 lanes.py full"""
import csv,sys,statistics as st
from collections import defaultdict
def load(p): return [{k:float(v) for k,v in r.items()} for r in csv.DictReader(open(p))]
def group(r):
    d=r['red_lanes']-r['green_lanes']; return 'red wider' if d>0 else 'same' if d==0 else 'red narrower'
def run(r): return r['cars'],r['seed']
def mean(rows,f):
    """Mean, and its standard error with the 18 runs as the independent units."""
    by=defaultdict(list)
    for r in rows: by[run(r)].append(f(r))
    m=[sum(v) for v in by.values()]; n=[len(v) for v in by.values()]; avg=sum(m)/sum(n); k=len(m)
    se=(k/(k-1)*sum((a-avg*b)**2 for a,b in zip(m,n)))**.5/sum(n)
    return f'{avg:7.2f} ±{1.96*se:5.2f}'
G=['red wider','same','red narrower']
A=load(sys.argv[1]+'-choices.csv'); T=load(sys.argv[1]+'-tried.csv')
print('choices',len(A),'tried',len(T))
for name,pick in {'red queue at least 2x green cars, 6+ standing':lambda r:r['red_standing']>=max(6,2*r['green_near'])}.items():
    print(name)
    for g in G:
        q=[r for r in A if group(r)==g and pick(r)]
        if q: print(f'  {g:13} n={len(q):5} keeps red % {mean(q,lambda r:100*(1-r["switch"]))}  longest wait {mean(q,lambda r:r["red_longest"])}')
gain=lambda k:(lambda r:r[k+'_keep']-r[k+'_switch'])   # above 0: changing was better
def table(T,title):
    print(title,'(gain of changing; + means changing is better)')
    for g in G:
        q=[r for r in T if group(r)==g]
        if len({run(r) for r in q})<3: continue
        print(f'  {g:13} n={len(q):4} expected {mean(q,gain("cost"))} real {mean(q,gain("soon"))} missed {mean(q,lambda r:gain("soon")(r)-gain("cost")(r))} right% {mean(q,lambda r:100*((gain("soon")(r)>0)==(r["switch"]==1)))} regret {mean(q,lambda r:max(0,(gain("soon")(r))*(1 if r["switch"]==0 else -1)))} local40 {mean(q,gain("local"))}')
table(T,'all'); table([r for r in T if r['switch']==0],'kept'); table([r for r in T if r['switch']==1],'changed')
table([r for r in T if r['red_standing']>=max(6,2*r['green_near'])],'long red queue')
for c in (1000,1500,2000): table([r for r in T if r['cars']==c],f'{c} cars')

print('\nequally full per lane: cars standing at red, per lane; missed gain')
for lo,hi in ((0,1),(1,2),(2,4),(4,99)):
    for g in G:
        q=[r for r in T if group(r)==g and lo<=r['red_standing']/r['red_lanes']<hi]
        if len(q)>=15: print(f'  {lo}-{hi} {g:13} n={len(q):4} expected {mean(q,gain("cost"))} real {mean(q,gain("soon"))} missed {mean(q,lambda r:gain("soon")(r)-gain("cost")(r))}')
# Missed gain per extra waiting lane, with everything the network does see held equal.
import random
def fit(rows):
    X=[[1,r['red_lanes']-r['green_lanes'],r['red_near']/r['red_lanes'],r['red_standing']/r['red_lanes'],r['green_near']/r['green_lanes'],r['green_standing']/r['green_lanes'],min(r['red_longest'],120)/60,min(r['green_longest'],120)/60,r['since']/60] for r in rows]
    y=[gain('soon')(r)-gain('cost')(r) for r in rows]; n=len(X[0])
    M=[[sum(x[i]*x[j] for x in X) for j in range(n)]+[sum(x[i]*b for x,b in zip(X,y))] for i in range(n)]
    for i in range(n):
        p=max(range(i,n),key=lambda k:abs(M[k][i])); M[i],M[p]=M[p],M[i]
        M[i]=[v/M[i][i] for v in M[i]]
        for k in range(n):
            if k!=i: M[k]=[a-M[k][i]*b for a,b in zip(M[k],M[i])]
    return M[1][-1]
V=[r for r in T if r['green_lanes'] and r['red_lanes']]
runs=defaultdict(list)
for r in V: runs[run(r)].append(r)
random.seed(1); b=sorted(fit(sum((random.choice(list(runs.values())) for _ in runs),[])) for _ in range(500))
print(f'missed gain per extra lane at red, all else equal: {fit(V):.2f} (95%: {b[12]:.2f} to {b[487]:.2f}), n={len(V)}')
