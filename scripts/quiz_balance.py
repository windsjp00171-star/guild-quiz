import itertools, random, collections
K,H,M,R,B,G='騎士','補師','法師','刺客','詩人','遊俠'
Q=[
 [(K,H),(H,B),(M,G),(R,K)],
 [(G,R),(B,G),(M,G),(R,M)],
 [(H,K),(B,H),(R,M),(K,R)],
 [(M,K),(B,G),(G,R),(H,K)],
 [(R,B),(K,M),(B,H),(G,M)],
 [(H,M),(B,R),(R,K),(G,B)],
 [(K,H),(R,G),(M,R),(G,M)],
 [(K,H),(H,B),(M,G),(B,G)],
]
prim=collections.Counter(p for q in Q for p,_ in q)
sec=collections.Counter(s for q in Q for _,s in q)
print('primary',dict(prim)); print('secondary',dict(sec))
ORDER=[K,H,M,R,B,G]
def result(ans):
    sc=collections.Counter(); pc=collections.Counter()
    for q,a in zip(Q,ans):
        p,s=q[a]; sc[p]+=2; sc[s]+=1; pc[p]+=1
    top=max(sc.values()); t=[c for c in ORDER if sc[c]==top]
    if len(t)>1:
        tp=max(pc[c] for c in t); t=[c for c in t if pc[c]==tp]
    if len(t)>1:
        last=Q[7][ans[7]][0]
        t=[last] if last in t else t[:1]
    return t[0]
dist=collections.Counter(result(a) for a in itertools.product(range(4),repeat=8))
tot=sum(dist.values())
print({c:f'{dist[c]/tot:.1%}' for c in ORDER})
