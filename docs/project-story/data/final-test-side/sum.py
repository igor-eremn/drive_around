import json,statistics as st
R={}
for l in open('final.jsonl'):
    r=json.loads(l); R[r['who'].split('/')[-1].replace('.json',''),r['cars'],r['seed']]=r
print(len(R),'runs'); seeds=range(301,311); L=(300,1000,1500,2000); W=('timer','pressure','in-the-app','network')
v=lambda w,c,k:[R[w,c,s][k] for s in seeds]; m=lambda w,c,k:st.mean(v(w,c,k))
for k in ('wait','worst','trips','side','rest'):
    print('==',k)
    for c in L:
        d=[a-b for a,b in zip(v('network',c,k),v('in-the-app',c,k))]
        print(f'  {c:5}',*(f'{w} {m(w,c,k):8.2f} ' for w in W),f"new-app {st.mean(d):+.2f} ±{2*st.stdev(d)/10**.5:.2f} ({100*st.mean(d)/m('in-the-app',c,k):+.2f}%), lower in {sum(x<0 for x in d)}/10")
t=m('timer',2000,'side'); a=m('in-the-app',2000,'side')-t; n=m('network',2000,'side')-t
print(f'1. extra cars {a:.1f} -> {n:.1f} ({100*(n/a-1):+.1f}%):',n<=.75*a)
print('2. average wait at most 2% longer:',{c:m('network',c,'wait')<=1.02*m('in-the-app',c,'wait') for c in L})
print('3. worst wait not longer:',m('network',2000,'worst')<=m('in-the-app',2000,'worst'))
