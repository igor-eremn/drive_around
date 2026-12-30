"""Run in the folder above runs: python3 tsum.py"""
import json,statistics as st,math
T={300:('timer10','pressure0'),1000:('timer15','pressure0'),1500:('timer15','pressure0'),2000:('timer12','pressure1')}
for m in(20,60):
    R={(r['name'].replace('runs/','').replace('.json',''),r['cars'],r['seed']):r for f in('T','TF','TN') for r in map(json.loads,open(f'runs/{f}{m}.jsonl'))}
    Z=sorted({k[2] for k in R}); print(f'== {m} minutes, {len(Z)} cities')
    for c,(t,p) in T.items():
        for k in('wait','worst','trips'):
            v={n:[R[a,c,z][k] for z in Z] for n,a in(('timer',t),('pressure',p),('now','F-s1'),('new','N-s2'))}
            d=[a-b for a,b in zip(v['new'],v['now'])]; h=2.262*st.stdev(d)/math.sqrt(len(d))
            print(f"{c:5} {k:5} "+' '.join(f'{n} {st.mean(x):7.1f}' for n,x in v.items())+f"  new-now {st.mean(d):+6.1f} (95% {st.mean(d)-h:+.1f} to {st.mean(d)+h:+.1f}) lower in {sum(x<0 for x in d)}/10; vs pressure {sum(a<b for a,b in zip(v['new'],v['pressure']))}/10 timer {sum(a<b for a,b in zip(v['new'],v['timer']))}/10")
