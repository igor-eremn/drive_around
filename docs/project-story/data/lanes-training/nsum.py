import json,statistics as st,math
"""Run in the folder above runs: python3 nsum.py. N knows the lanes, F is the round of today's network."""
R={}
for f in('F12','F12fresh','N12','N12fresh'):
    for l in open(f'runs/{f}.jsonl'):
        r=json.loads(l); R[f[0]+r['name'][-6:-5],r['cars'],r['seed']]=r
Z=sorted({k[2] for k in R}); C=(300,1000,1500,2000)
def show(title,Z):
    print('==',title,len(Z),'cities')
    for k in('wait','worst','trips'):
        for c in C:
            m=lambda f:st.mean(R[f+s,c,z][k] for s in '123' for z in Z)
            d=[st.mean(R['N'+s,c,z][k]-R['F'+s,c,z][k] for s in '123') for z in Z]
            print(f"  {k:5} {c:5}: F {m('F'):7.1f}  N {m('N'):7.1f}  N-F {st.mean(d):+6.1f} ±{2*st.stdev(d)/math.sqrt(len(d)):.1f}  lower in {sum(x<0 for x in d)}/{len(Z)}",' by network F',[round(st.mean(R['F'+s,c,z][k] for z in Z),1) for s in '123'],'N',[round(st.mean(R['N'+s,c,z][k] for z in Z),1) for s in '123'])
show('all',Z); show('fresh',[z for z in Z if z>30])
print('== one network each: N2 against F1, which is in the app')
for k in('wait','worst'):
    for c in C:
        d=[R['N2',c,z][k]-R['F1',c,z][k] for z in Z]
        print(f"  {k:5} {c:5}: F1 {st.mean(R['F1',c,z][k] for z in Z):7.1f}  N2 {st.mean(R['N2',c,z][k] for z in Z):7.1f}  {st.mean(d):+6.1f} ±{2*st.stdev(d)/math.sqrt(len(d)):.1f}")
