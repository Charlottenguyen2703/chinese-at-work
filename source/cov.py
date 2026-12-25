import jieba,json,re,sys,logging
jieba.setLogLevel(60)
F=json.load(open('words_fin.json')); LV={w[0]:w[2] for w in F}
X=json.load(open('extra_tok_base.json'))
T=[l[2:].strip().split('|')[0] for l in open('src/work.txt',encoding='utf8') if l.startswith('T:')]
import math
jieba.initialize(); FQ=jieba.dt.FREQ; TOT=jieba.dt.total
EXTRA=set(open('src/extra_words.txt',encoding='utf8').read().split())
DIC={w for w in LV if re.match('^[一-鿿]+$',w)}|set(T)|{w for w in X if len(w)>1}|EXTRA
SPLIT=set('穿着 得手 正当 才能 都会 有的 会上 一起来 个人 不知 上去年 就算'.split())
MAXW=max(map(len,DIC))
def lp(w):
    f=FQ.get(w,0) or 0
    if w in LV and LV[w]<=6: f=max(f,30)
    if len(w)==1: f=max(f,5)
    return math.log(max(f,3)/TOT)
def cut(t):
    n=len(t); best=[(0,0)]+[(-1e9,0)]*n
    for i in range(n):
        for j in range(i+1,min(n,i+MAXW)+1):
            w=t[i:j]
            if j-i>1 and (w not in DIC or w in SPLIT): continue
            if w=='个人' : continue
            sc=best[i][0]+lp(w)
            if w=='十分' and t[j:j+1]=='钟': sc-=20
            if sc>best[j][0]: best[j]=(sc,i)
    out=[];j=n
    while j: i=best[j][1]; out.append(t[i:j]); j=i
    return out[::-1]
def seg(s,force=()):
    out=[]
    # {词} in the source forces a token
    for blk in re.split(r'(\{[^}]+\}|\[\d+\])',s):
        if blk.startswith('{'): out.append(blk[1:-1]); continue
        if re.match(r'\[\d+\]$',blk): out.append(blk); continue
        for part in re.split(r'(_+|[，。？！、：；“”《》（）…,.?!:%A-Za-z0-9·—\-]+)',blk):
            if not part: continue
            if not re.search('[一-鿿]',part): out+= [part] if re.match('[_A-Za-z0-9]',part) else list(part); continue
            out+=cut(part)
    return out
def load(f):
    R=[]
    for n,l in enumerate(open(f,encoding='utf8')):
        l=l.rstrip('\n')
        if not l or l[0]=='#': continue
        p=l.split('|'); 
        if len(p)<2: print('BAD',f,n+1,l[:60]); continue
        R.append(p)
    return R
if __name__=='__main__':
    lv=int(sys.argv[1]); fs=sys.argv[2:]; need=[w for w in LV if LV[w]==lv]; got=set(); soft={}
    n=0; over={}
    for f in fs:
        for p in load(f):
            n+=1; z=p[0]; ts=seg(z); got|=set(ts)
            for w in need:
                if w in z and w not in ts: soft.setdefault(w,z+' => '+'/'.join(ts))
            for t in ts:
                if LV.get(t,0)>lv: over[t]=over.get(t,0)+1
    miss=[w for w in need if w not in got]
    print('sentences',n,'covered',len(need)-len(miss),'of',len(need)); print('missing',' '.join(w for w in miss if w not in soft)); print('inside:',' '.join(w for w in miss if w in soft))
    print('above level',len(over),' '.join(list(over)[:80]))
