import json,collections,glob,sys
import statistics as st
R=collections.defaultdict(dict)
for f in ['rules']+['v00','v10','v01','v11','L01','L11']:
    for l in open(f+'.jsonl'):
        r=json.loads(l);n=r['name'].replace('runs/','').replace('.json','')
        R[n][r['cars'],r['seed']]=r
def m(n,c,k): return st.mean(R[n][c,s][k] for s in(3,4,5,6))
for c in(300,1000,1500,2000):
    print('==',c)
    for n in('timer10','timer12','timer15','pressure0','pressure1','far'): print(f'{n:10}',*[f'{k} {m(n,c,k):7.1f}' for k in('wait','stops','lost','worst','trips','stuck')])
    for v in('v00','v10','v01','v11','L01','L11'):
        rs=[[m(f'{v}-s{s}',c,k) for s in(1,2,3)] for k in('wait','stops','lost','worst','trips','stuck')]
        print(f'{v:10}',*[f'{k} {st.mean(x):7.1f}' for k,x in zip(('wait','stops','lost','worst','trips','stuck'),rs)],'| wait each',[round(a) for a in rs[0]],'lost',[round(a) for a in rs[2]])
