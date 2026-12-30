import json,statistics as st
R={}
for f in('v01','v11','L01','L11'):
    for l in open(f+'.jsonl'):
        r=json.loads(l);R[f,r['name'][-7:-5],r['cars'],r['seed']]=r
# paired: same training seed, same traffic, sensor minus no sensor
for a,b in(('v01','v11'),('L01','L11'),('v01','L01'),('v11','L11')):
    for k in('wait','lost','stops'):
        print(a,'->',b,k,*[f"{c}: {st.mean(d):+.2f} (better {sum(x<0 for x in d)}/12)" for c in(300,1000,1500,2000) for d in [[R[b,s,c,z][k]-R[a,s,c,z][k] for s in('s1','s2','s3') for z in(3,4,5,6)]]])
