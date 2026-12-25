# records every clip that aud.json asks for and pcm/ does not have, and listens to each one to check it
import json,os,re
from regen import gen,trim,hear,save,pin
A=json.load(open('aud.json')); V={'F1':[(20,.86),(20,.8),(5,.86)],'M1':[(60,.86),(60,.8),(68,.86)],'F2':[(5,.92),(5,.86),(20,.86)],'M2':[(68,.92),(68,.86),(60,.86)]}
Q=[k for k in A if not os.path.exists(f'pcm/{k}.mp3')]; print('to record',len(Q),flush=True)
for i,k in enumerate(Q):
    t,v,b=A[k][:3]; t2=re.sub(r'\b([A-Z]{2,4})\b',lambda m:' '.join(m[1]),t); first=None; ok=False
    for sid,sp in V[v]:
        sp*=.9 if re.match(r'(x1|c1|d1|g1|h1|q1|r1)(-|b|$)',b) else .95 if re.match(r'(x2|c2|d2|g2|h2|q2|r2)(-|b|$)',b) else 1   # slower for HSK 1 and 2
        a=trim(gen(t2,sid,sp)); first=a if first is None else first; h=hear(a)
        if len(t)>60 or pin(h)==pin(t): ok=True; break
    save(k,a if ok else first)
    if not ok: print('check by ear:',k,t,'| heard',h,flush=True)
    if i%25==0: print(i,flush=True)
