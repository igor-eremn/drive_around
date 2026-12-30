import json,statistics as st,collections
R=collections.defaultdict(dict)
for l in open('runs/compare.jsonl'):
    r=json.loads(l); R[r['who'].split('/')[-1].replace('.json','')][r['cars'],r['seed']]=r
print(len(R),'controllers,',sum(map(len,R.values())),'runs')
seeds=range(51,63)
def by(g,c,k): # mean of the trainings, per city
    nets=['timer'] if g=='timer' else [f'{g}-s{i}' for i in (1,2,3)]
    return [st.mean(R[n][c,s][k] for n in nets) for s in seeds]
for k in ('wait','worst','trips','side','rest'):
    print('==',k,'(mean of 12 cities; difference from N with two standard errors)')
    for c in (300,1000,1500,2000):
        n=by('N',c,k); line=f"  {c:5} timer {st.mean(by('timer',c,k)):7.1f}  N {st.mean(n):7.1f}"
        for g in ('pick','P60','P20'):
            x=by(g,c,k); d=[a-b for a,b in zip(x,n)]
            line+=f"  {g} {st.mean(x):7.1f} ({st.mean(d):+.1f} ±{2*st.stdev(d)/12**.5:.1f}, {100*st.mean(d)/st.mean(n):+.1f}%)"
        print(line)
t=st.mean(by('timer',2000,'side')); n=st.mean(by('N',2000,'side'))-t
print('== the rule'); print(f'  extra cars on the ten streets, 2,000 cars: N {n:.1f}')
for g in ('pick','P60','P20'):
    e=st.mean(by(g,2000,'side'))-t
    one=e<=.75*n; two=all(st.mean(by(g,c,'wait'))<=1.02*st.mean(by('N',c,'wait')) for c in (300,1000,1500,2000)); three=st.mean(by(g,2000,'worst'))<=st.mean(by('N',2000,'worst'))
    print(f'  {g}: extra {e:.1f} ({100*(e/n-1):+.0f}%) {one}; average wait {two}; worst wait {three}')
print('== each network, 2,000 cars: wait, worst, trips, side, rest')
for w in sorted(R): print(f'  {w:8}',*(f"{st.mean(R[w][2000,s][k] for s in seeds):8.1f}" for k in ('wait','worst','trips','side','rest')))
print('== one network each, against N-s2, which is in the app')
for g in ('P60-s1','P60-s2','P60-s3'):
    for k in ('wait','worst','trips','side','rest'):
        line=f'  {g} {k:5}'
        for c in (300,1000,1500,2000):
            d=[R[g][c,s][k]-R['N-s2'][c,s][k] for s in seeds]; m=st.mean(R['N-s2'][c,s][k] for s in seeds)
            line+=f'  {c}: {st.mean(d):+7.1f} ±{2*st.stdev(d)/12**.5:.1f} ({100*st.mean(d)/m:+.1f}%)'
        print(line)
