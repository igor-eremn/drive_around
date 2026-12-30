import json,statistics as st,collections
R=collections.defaultdict(dict)
for f in('../../sensor-test/runs/rules','../../sensor-test/runs/v01','../../sensor-test/runs/L01','c0','c40'):
    for l in open(f+'.jsonl'):
        r=json.loads(l); n=r['name'].replace('runs/','').replace('.json','')
        if f[-3:] in('v01','L01'): n=f[-3:]+n[-3:]
        R[n][r['cars'],r['seed']]=r
K=('wait','worst','trips','stuck')
for c in(300,1000,1500,2000):
    print('==',c)
    print('pressure ',*[f"{k} {st.mean(R['pressure0'][c,s][k] for s in(3,4,5,6)):.1f}" for k in K])
    for v in('v01','L01','c0','c40'):
        x=[[st.mean(R[f'{v}-s{t}'][c,s][k] for s in(3,4,5,6)) for t in(1,2,3)] for k in K]
        win=sum(R[f'{v}-s{t}'][c,s]['wait']<R['pressure0'][c,s]['wait'] for t in(1,2,3) for s in(3,4,5,6))
        print(f'{v:9}',*[f'{k} {st.mean(a):.1f}' for k,a in zip(K,x)],'each',[round(a,1) for a in x[0]],f'beats pressure {win}/12')
