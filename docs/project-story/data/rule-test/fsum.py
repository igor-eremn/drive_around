import json,statistics as st,math
R={}
for f in('rules12','R12','F12'):
    for l in open(f+'.jsonl'):
        r=json.loads(l); n=r['name']; R[n if f=='rules12' else f[0]+n[-6:-5],r['cars'],r['seed']]=r
Z=sorted({k[2] for k in R})
for c in(300,1000,1500,2000):
    print('==',c,len(Z),'runs')
    for n in('timer10','timer12','timer15','pressure0','pressure1'): print(f'  {n:10}',*[f"{k} {st.mean(R[n,c,z][k] for z in Z):.1f}" for k in('wait','stops','lost','worst')])
    for f in 'RF':
        print(' ',f,'mean',*[f"{k} {st.mean(R[f+s,c,z][k] for z in Z for s in '123'):.2f}" for k in('wait','stops','lost','worst','trips','stuck')],'| wait',[round(st.mean(R[f+s,c,z]['wait'] for z in Z),1) for s in '123'],'lost',[round(st.mean(R[f+s,c,z]['lost'] for z in Z),1) for s in '123'],'beats pressure',sum(R[f+s,c,z]['wait']<R['pressure0',c,z]['wait'] for z in Z for s in '123'),'/36')
    for k in('wait','lost'):
        d=[[R['F'+s,c,z][k]-R['R'+s,c,z][k] for z in Z] for s in '123']
        print('   F-R',k,[f"{st.mean(x):+.1f}±{st.stdev(x)/math.sqrt(len(x)):.1f}" for x in d],f"mean {st.mean(map(st.mean,d)):+.2f}")
