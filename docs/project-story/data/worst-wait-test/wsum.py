import json,statistics as st,math
def load(*fs):
    R={}
    for f in fs:
        for l in open(f+'.jsonl'):
            r=json.loads(l); n=r['name']; R[n if f.startswith('rules') else f[0]+n[-6:-5],r['cars'],r['seed']]=r
    return R
R=load('rules12','F12','W12'); Z=sorted({k[2] for k in R})
T={300:'timer10',1000:'timer15',1500:'timer15',2000:'timer12'}
def row(R,c,n,Z): return ' '.join(f"{k} {st.mean(R[n,c,z][k] for z in Z):.1f}" for k in('wait','lost','worst'))
for c in T:
    print('==',c); print('  timer   ',row(R,c,T[c],Z)); print('  pressure',row(R,c,'pressure0',Z))
    for f in 'FW':
        for s in '123':
            d=[R[f+s,c,z]['worst']-R[T[c],c,z]['worst'] for z in Z]
            print('  ',f+s,row(R,c,f+s,Z),f"worst-timer {st.mean(d):+.0f}±{st.stdev(d)/math.sqrt(len(d)):.0f}")
        print('  ',f,'mean',*[f"{k} {st.mean(R[f+s,c,z][k] for s in '123' for z in Z):.1f}" for k in('wait','lost','worst')])
L=load('ruleslong','Flong','Wlong'); Z=sorted({k[2] for k in L}); print('== one hour, 2000 cars',len(Z),'runs')
for n in('timer10','timer12','timer15','pressure0','pressure1','F1','F2','F3','W1','W2','W3'): print('  ',n,row(L,2000,n,Z),'stuck',st.mean(L[n,2000,z]['stuck'] for z in Z))
