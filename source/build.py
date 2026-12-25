import json,re,glob,hashlib,os
from pypinyin import pinyin,Style,load_phrases_dict
import logging; logging.disable(50)
PU='，。？！、：；“”《》（）…,.?!:'
W=json.load(open('words_raw.json')); WD={w[0]:w for w in W}
EX={}
for f in ('ex1','ex2','ex3'):
    for l in open(f'src/{f}.txt',encoding='utf8'):
        p=l.rstrip('\n').split('|'); EX[p[0]]=p
from cov import seg as SEG,LV as LVL
import random
def toks(s):
    if ' B：' in s:
        a,b=s.split(' B：'); return SEG(a.strip())+['  ']+SEG('B：'+b.strip())
    if ' ' not in s.strip() or '{' in s: return SEG(s.strip())
    out=[]
    for t in s.split():
        out+= [x for x in re.split(f'([{re.escape(PU)}]|_+)',t) if x]
    return out
TERM={}
for l in open('src/work.txt',encoding='utf8'):
    if l.startswith('T:'):
        a=l[2:].strip().split('|'); TERM[a[0]]=a
FIX={'得':'de','地':'de','着':'zhe','了':'le','还':'hái','为':'wèi','长':'cháng','都':'dōu','行':'xíng','要':'yào','只':'zhǐ','种':'zhǒng','干':'gàn','差':'chà','过':'guò','好':'hǎo','和':'hé','会':'huì','教':'jiāo','空':'kòng','重':'zhòng','发':'fā','间':'jiān','中':'zhōng','当':'dāng','便':'biàn','大':'dà','号':'hào','更':'gèng','刷':'shuā','系':'xì','场':'chǎng','几':'jǐ','把':'bǎ','那':'nà','哪':'nǎ','不':'bù','一':'yī','呢':'ne','啊':'a','吗':'ma','吧':'ba','的':'de','给':'gěi','上':'shàng','少':'shǎo','看':'kàn','没':'méi','子':'zi','挑':'tiāo','相':'xiàng','应':'yīng','数':'shù','假':'jià','量':'liàng','弹':'tán','背':'bēi','倒':'dào','卷':'juǎn','处':'chù','觉':'jué','省':'shěng','称':'chēng','分':'fēn','车':'chē','折':'zhé','色':'sè','区':'qū','出':'chū','角':'jiǎo','页':'yè','赢':'yíng'}
CTX=[(r'<干>(涸|脆|扰|涉)','gān'),(r'互不相<干>|不相<干>','gān'),(r'善<待>','dài'),(r'奉<为>','wéi'),(r'外地<调>|一并<调>出|<调>出来','diào'),(r'改<行>|<行>话|同<行>','háng'),(r'<倒>下','dǎo'),(r'<空>(子|缺|隙|白)','kòng'),
 (r'一<扇>|两<扇>|几<扇>','shàn'),(r'<差>价|误<差>|时<差>|落<差>|偏<差>|温<差>','chā'),(r'交<差>|出<差>','chāi'),(r'受<难>|灾<难>|苦<难>','nàn'),(r'<散>去|云<散>','sàn'),(r'<晃>动','huàng'),(r'<校>对','jiào'),(r'睡(了|个|不着|好)?一?<觉>|睡一<觉>|睡个好?<觉>|午<觉>|懒<觉>','jiào'),
 (r'刻<薄>|浅<薄>|淡<薄>','bó'),(r'<尽>(可能|量|早|管)','jǐn'),(r'病<假>|事<假>|婚<假>|年<假>','jià'),(r'校<舍>|宿<舍>|农<舍>','shè'),(r'<种>(植物|竹子|蔬菜|葡萄|粮食)','zhòng'),(r'原<子>核|<子>核','zǐ'),(r'<强>求|勉<强>|<强>迫','qiǎng'),(r'<重>(读|逢|现|复|启|来)','chóng'),
 (r'不用一<钉>|一<钉>一胶','dīng'),(r'配<给>|供<给>|自<给>','jǐ'),(r'<龈>','yín'),(r'竹<杠>','gàng'),(r'<屏>(住|息)','bǐng'),(r'<处>(世|理|于|罚|在)','chǔ'),(r'<抹>布','mā'),(r'估<量>|测<量>|衡<量>|思<量>|丈<量>','liáng'),(r'深<省>|反<省>','xǐng'),(r'<背>了(稿|单词|生词|课文)','bèi'),(r'拖<沓>','tà'),(r'<悄>然','qiǎo'),(r'闭<塞>|堵<塞>|阻<塞>','sè'),(r'一<通>(电话|及时)','tòng'),(r'一<场>(洪水|暴雨|大雨|大雪|暴风雪|大火|火灾|灾难)','cháng')]
def sentpy(ts):
    res=[];n=len(ts)
    for i,t in enumerate(ts):
        if not re.search('[一-鿿]',t): res.append(''); continue
        prev=ts[i-1] if i else ''; nxt=ts[i+1] if i+1<n else ''
        if t in TERM: p=TERM[t][1].replace(' ','')
        elif len(t)>1 and t in WD: p=WD[t][1].replace(' ','')
        elif len(t)==1:
            p=FIX.get(t) or (WD[t][1] if t in WD else pinyin(t,style=Style.TONE)[0][0])
            if t=='了' and prev in('不','得') and i>1 and re.search('[一-鿿]',ts[i-2]): p='liǎo'
            if t=='倒': p='dǎo' if prev in('摔','推','打','撞','吹','晕','病','跌','绊','滑') else 'dào'
            if t=='空': p='kòng' if prev in('有','没','没有','抽','留') else 'kōng'
            if t=='散' and nxt in('散步','散','心'): p='sàn'
            if t=='假': p='jià' if prev in('请','放','休','有','请了','几','天') else 'jiǎ'
            if t=='背': p='bēi' if nxt in('着','上','起','包','了','孩子') and prev not in('会','要') else 'bèi'
            if t=='长' and nxt in('大','高','出','成','满','在'): p='zhǎng'
            if t=='得' and prev in('我','你','我们','也'): p='děi'
            if t=='地' and nxt in('上',): p='dì'
            if t=='长' and nxt=='得': p='zhǎng'
            if t=='还' and nxt in('给',) and prev in ('伞','书','把 伞','他'): p='huán'
            if t=='干' and prev=='很': p='gān'
            if t=='只' and prev in('一','这','那','两','三','四','五','六','几','十'): p='zhī'
            if t=='觉' and prev[:1]=='_': p='jiào'
            if t=='得' and prev in('总','都','还','就','非','又','才','可','只'): p='děi'
            if t=='种' and re.search('[一二三四五六七八九十百千万]$',prev): p='zhǒng'
            elif t=='种': p='zhòng' if nxt in('下','下去','菜','花','树','水稻','茶','地','满','上','出','好','咖啡','的','了','着','在','得','梨','果树') and prev not in('这','那','一','几','各','哪','两','三','四','多','某','每','种','此','何','有','有的') else p
            if t=='场' and prev in('一','这','两') and nxt in('雨','雪','大雨','大雪','阵雨','误会','病','大病','梦','暴雨','噩梦','战争','灾难','大火','暴风雨','，','。','争论','变革','灾害','风波'): p='cháng'
            if t=='还' and nxt in('清','钱','款','书','贷款','给他','回去','回来'): p='huán'
            if t=='调' and nxt in('出','到','来','走'): p='diào'
            if t=='相': p='xiàng' if prev in('照','长','丑') else 'xiāng'
            if t=='铺' and prev in('商','店'): p='pù'
            if t=='应' and nxt in('试','邀','对'): p='yìng'
            if t=='待' and (nxt in('人','到','客','我','他','你') or prev in('对','等','有','亟')): p='dài'
            if t=='系' and nxt in('好','鞋带','上','着','领带','安全带'): p='jì'
            if t=='了' and prev=='得' and i>1 and ts[i-2] in('夺','赢','获','取','懂','显','变','值'): p='le'
            if t=='盛' and prev in('鼎','兴','丰'): p='shèng'
            if t=='似': p='shì' if nxt=='的' else 'sì'
            if t=='散' and prev in('失','分','解','驱','吹','飘'): p='sàn'
            if t=='重' and nxt in('蹈','返','修','建','写','做','演','新','访','播','置'): p='chóng'
            if t=='模' and nxt in('板','样','具'): p='mú'
            if t=='为' and (prev in('评','作','成','变','视','称','改','分','译','选','命名','誉','化','转','列','定','当','以','升','解释','沦','不','被称','理解','视','减','定位','赋','改编','转化','替代') or nxt in('人','主','期','由')): p='wéi'
            if t=='为' and (prev=='混' or nxt in('主要','强','例','准','生','中心','题材','主题','荣','首','师','邻','目标','基础','依据','核心','重点','原则','友') or prev in('更','颇','极','大约','之','发展','任命','当选','地点','订单号','试用期','合并','约','尤','大','较','甚','称之','周期','时间','总数','人数','取名') or prev.startswith('[') or (prev in('他','她','它','其') and i>1 and ts[i-2] in('称','选','评','任命','视','聘'))): p='wéi'
            if t=='场' and prev in('一','这','两','那','几') and (nxt in('战争','火灾','车祸','变革','大火') or (nxt=='大' and i+2<n and ts[i+2] in('雨','雪','火','病'))): p='cháng'
            if t=='系' and nxt=='鞋': p='jì'
            if t=='了' and nxt=='之': p='liǎo'
            if t=='划' and nxt in('定','清','分','出','算'): p='huà'
            if t=='教' and (prev=='赐' or nxt=='诲'): p='jiào'
            if t=='弹' and prev=='防': p='dàn'
            if t=='血': p='xuè'
            if t=='嗑': p='kè'
            if t=='当' and prev in('正','妥','恰','适'): p='dàng'
            if t=='少' and (prev=='年' or nxt=='林'): p='shào'
            if t=='盛': p='chéng' if nxt in('一','饭','汤','碗','满','了') and prev not in('鼎','兴','丰') else 'shèng'
            if t=='场' and prev=='一' and nxt=='空': p='cháng'
            if t=='中' and prev in('击','射','打','猜','看','选','抽'): p='zhòng'
            if t=='头' and prev in('拳','骨'): p='tou'
            if t=='闷' and nxt=='酒': p='mèn'
            if t=='抹' and nxt=='桌子': p='mā'
            if t=='露' and prev=='泄': p='lòu'
            if t=='缝' and nxt in('衣服','衣','好','上'): p='féng'
            if t=='薄' and prev in('稀','单','浅'): p='bó'
            if t=='差' and nxt[:1]=='旅': p='chāi'
            if t=='勒' and nxt=='索': p='lè'
            if t=='与' and nxt[:1]=='会': p='yù'
            if t=='乐' and nxt[:1] in('谱','曲','器','队'): p='yuè'
            if t=='还' and nxt=='债': p='huán'
            if t=='杆' and prev=='旗': p='gān'
            if t=='为' and nxt in('之','玉'): p='wéi'
            if t=='长' and prev in('班','列车','社','馆','厂','店','校','船','队','部','市','局','院','处','科','组','村','行'): p='zhǎng'
            # exact contexts: text around the character, the character itself in <>
            cx=''.join(ts[max(0,i-3):i])[-4:]+'<'+t+'>'+''.join(ts[i+1:i+4])[:4]
            for rx,q in CTX:
                if re.search(rx,cx): p=q
        else: p=''.join(x[0] for x in pinyin(t,style=Style.TONE))
        p={'北京':'Běijīng','河内':'Hénèi','越南':'Yuènán','上海':'Shànghǎi','北宁':'Běiníng','有时候':'yǒushíhou','看看':'kànkan','尝尝':'chángchang','坐坐':'zuòzuo','走走':'zǒuzou','问问':'wènwen','学生卡':'xuéshengkǎ','十二点':"shí'èrdiǎn",'一天':'yìtiān','一千':'yìqiān','一两':'yìliǎng','一月':'yīyuè','玩儿':'wánr','点儿':'diǎnr','早点儿':'zǎodiǎnr','去过':'qùguo','来过':'láiguo','找过':'zhǎoguo','吃过':'chīguo','一百':'yìbǎi','一点八':'yīdiǎnbā','十一点':'shíyīdiǎn','越来越':'yuèláiyuè'}.get(t,p)
        res.append(p.split('/')[0])
    return res
AUD={}
def aud(text,voice,b):
    text=text.replace('{','').replace('}',''); t=re.sub(r'\s+','',text) if re.search('[一-鿿]',text) else text
    k=hashlib.md5((voice+t).encode()).hexdigest()[:8]
    AUD.setdefault(k,(t,voice,b)); return k
def Z(s): 
    ts=toks(s); return ['|'.join(ts),'|'.join(sentpy(ts))]
def sent(p,voice=None,b=None):
    zh,en,vi=p; o={'z':Z(zh),'en':en,'vi':vi}
    if voice: o['a']=aud(zh,voice,b)
    return o
exo=[]
for i,(w,p) in enumerate(EX.items()):
    o=sent(p[3:6],'F1' if i%2 else 'M1',f'ex{i//100}'); o['w']=w; exo.append(o)
G=[];cur=None
for l in open('src/grammar.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('# '):
        a=l[2:].split('|'); cur={'id':a[0],'lv':int(a[1]),'en':a[2],'vi':a[3],'pt':a[4],'x':[],'q':[]}; G.append(cur)
    elif l[:2]=='E:': cur['ee']=l[3:]
    elif l[:2]=='V:': cur['ev']=l[3:]
    elif l[:2]=='X:': cur['x'].append(sent(l[3:].split('|'),'F1' if len(cur['x'])%2 else 'M1','g' if int(cur['id'][1:])<31 else f"g{cur['lv']}"))
    elif l[:2]=='Q:':
        a=l[3:].split('|'); assert len(a)==6,(l,len(a)); cur['q'].append({'z':Z(a[0]),'o':[x.replace(' ','') for x in a[1:5]],'why':a[5]})
    elif l[:2]=='F:':
        a=l[3:].split('|'); assert len(a)==4,l; cur['q'].append({'fix':1,'o':[Z(x)for x in a[:3]],'why':a[3]})
K=[]
for l in open('src/work.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('# '):
        a=l[2:].split('|'); cur={'id':a[0],'en':a[1],'vi':a[2],'cat':a[3],'d':[],'t':[],'q':[]}; K.append(cur)
    elif l[:2]=='R:': cur['role']=l[3:]
    elif l[:2] in('A:','B:'):
        o=sent(l[3:].split('|'),'F2' if l[0]=='A' else 'M2','w'); o['s']=l[0]; cur['d'].append(o)
    elif l[:2]=='T:':
        a=l[3:].split('|'); cur['t'].append(a+[aud(a[0],'F1','w')])
    elif l[:2]=='Q:':
        a=l[3:].split('|'); assert len(a)==6,l; cur['q'].append({'z':Z(a[0]),'o':[x.replace(' ','') for x in a[1:5]],'why':a[5]})
R=[]
for l in open('src/read.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('# '):
        a=l[2:].split('|'); cur={'id':a[0],'lv':int(a[1]),'en':a[2],'vi':a[3],'q':[]}; R.append(cur)
    elif l[:2]=='P:': cur['z']=Z(l[3:]); cur['a']=aud(l[3:],'F2' if int(cur['id'][1:])%2 or cur['lv']==3 and int(cur['id'][1:])<45 else 'M2','r' if int(cur['id'][1:])<21 else f"r{cur['lv']}"+('b' if int(cur['id'][1:])>44 else ''))
    elif l[:2]=='E:': cur['te']=l[3:]
    elif l[:2]=='V:': cur['tv']=l[3:]
    elif l[:2]=='Q:':
        a=l[3:].split('|'); assert len(a) in(5,6),l; cur['q'].append({'z':Z(a[0]),'o':[Z(x) for x in a[1:-1]],'why':a[-1]})
M=[];sec=None;pics=opts=bank=None;lastp=None
AB='ABCDEF'
def lines(s):
    out=[]
    for m in re.finditer(r'([MF]): (.*?)(?= [MF]: |$)',s): out.append([m[1],m[2].strip()])
    return out
for l in open('src/exam.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('==='):
        a=l[3:].split('|'); a[0]=a[0].strip(); cur={'id':a[0],'en':a[1],'L1':[],'L2':[],'L3':[],'R1':[],'R2':[],'R3':[],'W1':[],'W2':[],'S1':[],'S2':[],'S3':[]}; M.append(cur); b=a[0]; continue
    if l.startswith('@'): sec=l[1:]; continue
    if sec=='L1':
        if l.startswith('pics'): pics=l.split()[1:]; assert len(pics)==6,l; cur['L1'].append({'pics':pics,'q':[]}); continue
        d,a=l.split(' > '); assert a in pics,l
        cur['L1'][-1]['q'].append({'d':[[v,Z(t),aud(t,v+'2',b)] for v,t in lines(d)],'ans':pics.index(a)})
    elif sec in('L2','L3'):
        body,a=l.rsplit(' > ',1); d,q=re.split(r' ?\? ',body,maxsplit=1) if not l.startswith('^') else ('^',body[1:].strip()[1:].strip())
        # question text up to first |
        q0,*op=[x.strip() for x in q.split('|')]; assert len(op)==3,(l,op)
        o={'q':Z(q0),'qa':aud(q0,'F1',b),'o':[Z(x) for x in op],'ans':AB.index(a)}
        if sec=='L2': o['d']=[[v,Z(t),aud(t,v+'2',b)] for v,t in lines(d)]; assert o['d'],l
        elif d=='^': o['same']=1
        else: o['p']=Z(d[3:]); o['pa']=aud(d[3:],'M2' if len(cur['L3'])%2 else 'F2',b)
        cur[sec].append(o)
    elif sec=='R1':
        if l.startswith('opts'): opts=l[5:].split('|'); assert len(opts)==6,l; cur['R1'].append({'o':[Z(x) for x in opts],'q':[]}); continue
        q,a=l.split(' > '); cur['R1'][-1]['q'].append({'z':Z(q),'ans':int(a)-1})
    elif sec=='R2':
        if l.startswith('bank'): bank=l.split()[1:]; assert len(bank)==6,l; cur['R2'].append({'o':bank,'q':[]}); continue
        q,a=l.split(' > '); cur['R2'][-1]['q'].append({'z':Z(q),'ans':bank.index(a.strip())})
    elif sec=='R3':
        body,a=l.rsplit(' > ',1); d,q=body.split(' ? ',1) if not l.startswith('^') else ('^',body.split('? ',1)[1])
        q0,*op=[x.strip() for x in q.split('|')]; assert len(op)==3,(l,op)
        o={'q':Z(q0),'o':[Z(x) for x in op],'ans':AB.index(a)}
        if d=='^': o['same']=1
        else: o['p']=Z(d[3:])
        cur['R3'].append(o)
    elif sec=='W1': a=l.split('|'); cur['W1'].append({'py':a[0],'z':Z(a[1]),'ans':a[2]})
    elif sec=='W2': a=l.split('|'); cur['W2'].append({'w':a[0],'pic':a[1],'z':Z(a[2]),'en':a[3]})
    elif sec=='S1': cur['S1'].append({'z':Z(l),'a':aud(l,('F2','M2')[len(cur['S1'])%2],b)})
    elif sec=='S2': a=l.split('|'); cur['S2'].append({'pic':a[0],'z':Z(a[1])})
    elif sec=='S3': a=l.split('|'); cur['S3'].append({'z':Z(a[0]),'m':Z(a[1])})
for m in M:
    print(m['id'],{k:(sum(len(x['q']) for x in v) if k in('L1','R1','R2') else len(v)) for k,v in m.items() if k not in('id','en')})

# ---- HSK 4-9: example sentences by level ----
import glob as _g
EXL={}
for lv in (1,2,4,5,6,7):
    rows=[];got=set()
    for f in sorted(_g.glob(f'src/ex{lv}[a-z].txt')):
        for l in open(f,encoding='utf8'):
            l=l.rstrip('\n')
            if not l: continue
            p=l.split('|'); assert len(p) in(2,3),(f,l)
            o={'z':Z(p[0]),'en':p[1],'vi':p[2] if len(p)>2 else ''}
            i=len(rows)
            if lv<=7: o['a']=aud(p[0],'F1' if i%2 else 'M1',f'x{lv}-{i//100}')
            t=[x for x in o['z'][0].split('|') if (LVL.get(x)==lv or lv==2 and LVL.get(x)==1 and len(rows)<122) and x not in got]; got|=set(t)
            o['w']=max(t,key=len) if t else ''
            rows.append(o)
    EXL[lv]=rows; print('ex',lv,len(rows),'words',len(got))
PH=[];phgot=set()
for f in sorted(_g.glob('src/ph7*.txt')):
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        p=l.split('|'); assert len(p)==3,(f,l)
        o={'z':Z(p[0]),'en':p[1],'vi':p[2]}; t=[x for x in o['z'][0].split('|') if LVL.get(x)==7 and x not in phgot]; phgot|=set(t); o['w']=max(t,key=len) if t else ''; PH.append(o)
print('phrases',len(PH),'words',len(phgot))
# ---- mock tests for HSK 4-9, one generic shape: the first option in the source is the right one ----
XM=[];part=None;pend=None
def opts(op,seed):
    r=random.Random(seed); ix=list(range(len(op))); r.shuffle(ix); return [op[i] for i in ix],ix.index(0)
for f in ('src/x4.txt','src/x5.txt','src/x6.txt','src/x7.txt','src/y4.txt','src/y5.txt','src/y6.txt','src/y7.txt','src/z1.txt'):
    if not os.path.exists(f): continue
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        if l.startswith('==='):
            a=l[3:].strip().split('|'); cur={'id':a[0],'lv':int(a[1]),'en':a[2],'parts':[]}; XM.append(cur); b=a[0]; n=0; continue
        if l[0]=='@':
            a=l.split('|'); s,t=a[0][1:].split(); part={'s':s,'t':t,'h':a[1],'d':a[2],'dv':a[3],'items':[]}; cur['parts'].append(part); continue
        n+=1; I=part['items']; t=part['t']; v=('F2','M2')[len(I)%2]
        if t in('dlg','pas','read'):
            if l[0]=='^': o={'same':1}; q=l[1:].strip().lstrip('?').strip()
            else:
                d,q=l.split(' ? ',1); o={}
                if t=='dlg': o['d']=[[x,Z(y),aud(y,x+'2',b)] for x,y in lines(d)]; assert o['d'],l
                else:
                    o['p']=Z(d[3:])
                    if t=='pas': 
                        # interviews keep both voices
                        o['pa']=aud(d[3:],v,b)
            q0,*op=[x.strip() for x in q.split('|')]; assert len(op) in(3,4),(l,op)
            o['q']=Z(q0); oo,o['a']=opts(op,b+str(n)); o['o']=[Z(x) for x in oo]
            if part['s']=='L': o['qa']=aud(q0,'F1',b)
            I.append(o)
        elif t=='talk':
            # interview: lines M:/F: then questions with ^
            if l[0]=='^': q=l[1:].strip().lstrip('?').strip(); o={'same':1}
            else: d,q=l.split(' ? ',1); o={'d':[[x,Z(y),aud(y,x+'2',b)] for x,y in lines(d)]}
            q0,*op=[x.strip() for x in q.split('|')]; assert len(op) in(3,4),(l,op)
            o['q']=Z(q0); oo,o['a']=opts(op,b+str(n)); o['o']=[Z(x) for x in oo]; o['qa']=aud(q0,'F1',b); I.append(o)
        elif t=='bank':
            if l.startswith('bank'): pend=l.split()[1:]; I.append({'bank':pend,'q':[]}); continue
            q,a=l.split(' > '); I[-1]['q'].append({'z':Z(q),'a':pend.index(a.strip())})
        elif t=='gaps':
            if l[:2]=='P:': pend=l[3:]; continue
            op=l[3:].split('|'); ix=list(range(len(op))); random.Random(b+str(n)).shuffle(ix)
            I.append({'p':Z(pend),'o':[Z(op[i]) for i in ix],'a':[ix.index(i) for i in range(len(re.findall(r'\[\d+\]',pend)))]})
        elif t=='order':
            op=[x.strip() for x in l.split('||')]; ix=list(range(len(op))); random.Random(b+str(n)).shuffle(ix)
            I.append({'p':[Z(op[i]) for i in ix],'a':[ix.index(i) for i in range(len(op))]})
        elif t=='cloze':
            if l[:2]=='P:': I.append({'p':Z(l[3:]),'q':[]}); continue
            op=l.split('|'); o,a=opts(op,b+str(n)); I[-1]['q'].append({'o':o,'a':a})
        elif t=='tf':
            if l[:2]=='P:': I.append({'p':Z(l[3:]),'pa':aud(l[3:],v,b),'q':[]}); continue
            a=l.split('|'); I[-1]['q'].append({'z':Z(a[0]),'a':a[1]=='T'})
        elif t=='short':
            if l[:2]=='P:': I.append({'p':Z(l[3:]),'q':[]}); continue
            a=l.split('|'); I[-1]['q'].append({'z':Z(a[0]),'ok':a[1:]})
        elif t=='pic3':
            q,a=l.split(' > '); oo,k=opts(a.split(),b+str(n)); I.append({'p':Z(q),'pa':aud(q,'F2' if len(I)%2 else 'M2',b),'pics':oo,'a':k})
        elif t=='rep':
            q,a=l.split(' ? '); oo,k=opts([x.strip() for x in a.split('|')],b+str(n)); I.append({'p':Z(q),'pa':aud(q,'F2' if len(I)%2 else 'M2',b),'o':[Z(x) for x in oo],'a':k})
        elif t=='picm':
            if l.startswith('pics'): I.append({'pics':l.split()[1:],'q':[]}); continue
            d,a=l.split(' > '); assert a.strip() in I[-1]['pics'],l; I[-1]['q'].append({'d':[[x,Z(y),aud(y,x+'2',b)] for x,y in lines(d)],'a':I[-1]['pics'].index(a.strip())})
        elif t=='picr':
            if l.startswith('pics'): I.append({'pics':l.split()[1:],'q':[]}); continue
            q,a=l.split(' > '); assert a.strip() in I[-1]['pics'],l; I[-1]['q'].append({'z':Z(q),'a':I[-1]['pics'].index(a.strip())})
        elif t=='match':
            if l.startswith('opts'): I.append({'o':[Z(x) for x in l[5:].split('|')],'q':[]}); assert len(I[-1]['o'])==6,l; continue
            q,a=l.split(' > '); I[-1]['q'].append({'z':Z(q),'a':int(a)-1})
        elif t=='comp':
            if l.startswith('parts'): I.append({'parts':l.split()[1:],'q':[]}); continue
            a=l.split('|'); f,e=map(int,a[1].split('-')); I[-1]['q'].append({'c':a[0],'py':sentpy([a[0]])[0],'hide':[f,e],'a':I[-1]['parts'].index(a[2]),'en':a[3],'vi':a[4]})
        elif t=='char':
            a=l.split('|'); I.append({'z':Z(a[0]),'py':a[1],'ok':a[2]})
        elif t=='word': a=l.split('|'); I.append({'w':a[0],'pic':a[1],'z':Z(a[2]),'en':a[3]})
        elif t in('essay','trans'):
            a=l.split('|'); assert len(a) in(4,5),l; o={'z':Z(a[0]) if t=='essay' else a[0],'en':a[1],'min':int(a[2]),'m':Z(a[3])}
            if len(a)>4: o['x']=json.loads(a[4]) if a[4][:1] in '[{' else a[4]
            I.append(o)
        elif t in('retell','listen'):
            a=l.split('|'); o={'z':Z(a[0]),'a':aud(a[0],v,b)}
            if len(a)>1: o['q']=Z(a[1]); o['m']=Z(a[2])
            I.append(o)
        elif t=='pic': a=l.split('|'); I.append({'pic':a[0],'z':Z(a[1]),'m':Z(a[2])})
        elif t=='ask': a=l.split('|'); I.append({'z':Z(a[0]),'m':Z(a[1])})
        else: raise Exception(t)
for m in XM: print(m['id'],[(p['s'],p['t'],sum(len(i['q']) if isinstance(i.get('q'),list) and i['q'] and isinstance(i['q'][0],dict) else len(i['a']) if p['t'] in('gaps','order') else 1 for i in p['items'])) for p in m['parts']])
# ---- conversations for beginners and the pinyin course ----
TK=[]
for l in open('src/talk.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('# '):
        a=l[2:].split('|'); cur={'id':a[0],'lv':int(a[1]),'en':a[2],'vi':a[3],'w':a[4].split(),'d':[]}; TK.append(cur)
    elif l[:2] in('A:','B:'):
        o=sent(l[3:].split('|'),'F2' if l[0]=='A' else 'M2',f"c{cur['lv']}"); o['s']=l[0]; cur['d'].append(o)
    elif l[:2]=='N:': cur['n']=l[3:].split('|')
YL=[]
for l in open('src/pinyin.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('# '): a=l[2:].split('|'); cur={'id':a[0],'en':a[1],'vi':a[2],'g':[],'r':[],'p':[],'s':[]}; YL.append(cur)
    elif l[:2]=='E:': cur['ee']=l[3:]
    elif l[:2]=='V:': cur['ev']=l[3:]
    elif l[:2]=='G:': a=l[3:].split('|'); assert len(a)==5,l; cur['g'].append(a[:4]+[a[4].split()])
    elif l[:2]=='R:': cur['r'].append(l[3:].split('|'))
    elif l[:2]=='P:': a=l[3:].split('|'); cur['p'].append(a[:3]+[a[3].split()])
    elif l[:2]=='S:': cur['s'].append(l[3:].split('|'))
    elif l[:2]=='C:': k,*w=l[3:].split(); cur['c']=[k]+w
print('conversations',len(TK),'pinyin',len(YL))
# ---- extra practice: short dialogues with a question, and spoken questions ----
DR=[];QA=[]
for l in open('src/dl.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if not l: continue
    if l[:3]=='===': dlv=int(l[4:]); continue
    d,q=l.split(' ? ',1); q0,*op=q.split('|'); oo,a=opts(op,'dl'+str(len(DR)))
    DR.append({'lv':dlv,'d':[[x,Z(y),aud(y,x+'2',f'd{dlv}')] for x,y in lines(d)],'q':Z(q0),'qa':aud(q0,'F1',f'd{dlv}'),'o':[Z(x) for x in oo],'a':a})
if os.path.exists('src/qa.txt'):
    for l in open('src/qa.txt',encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        a=l.split('|'); assert len(a)==5,l; v=('F1','M1')[len(QA)%2]; lv=int(a[0])
        QA.append({'lv':lv,'z':Z(a[1]),'a':aud(a[1],v,f'q{lv}'),'en':a[2],'m':Z(a[3]),'ma':aud(a[3],'M2' if v=='F1' else 'F2',f'q{lv}'),'me':a[4]})
print('dialogues',len(DR),'questions',len(QA))
# ---- speaking and writing prompts by level ----
PR=[]
if os.path.exists('src/prompts.txt'):
    for l in open('src/prompts.txt',encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        a=l.split('|'); assert len(a)==6,l
        PR.append({'k':a[0],'lv':int(a[1]),'z':Z(a[2]),'en':a[3],'min':int(a[4]),'m':Z(a[5])})
json.dump({'ex':exo,'exl':EXL,'ph':PH,'g':G,'w':K,'r':R,'m':M,'x':XM,'pr':PR,'dr':DR,'qa':QA,'tk':TK,'yl':YL},open('content.json','w'),ensure_ascii=False)
json.dump({k:v for k,v in AUD.items()},open('aud.json','w'),ensure_ascii=False)
from collections import Counter
print(len(AUD),sum(len(v[0]) for v in AUD.values()),Counter(v[2] for v in AUD.values()))
# unknown tokens and pinyin review
seen={}
def walk(o):
    if isinstance(o,list):
        if len(o)==2 and all(isinstance(x,str) for x in o) and o[0].count('|')==o[1].count('|') and re.search('[一-鿿]',o[0]):
            for t,p in zip(o[0].split('|'),o[1].split('|')):
                if p and t not in WD and t not in TERM: seen.setdefault(t,p)
        else:
            for x in o: walk(x)
    elif isinstance(o,dict):
        for x in o.values(): walk(x)
walk([exo,G,K,R,M,[r['z'] for v in EXL.values() for r in v],[r['z'] for r in PH],XM,PR,DR,QA,TK]); json.dump(seen,open('extra_tok.json','w'),ensure_ascii=False)
print(len(seen)); print(' '.join(f'{t}={p}' for t,p in seen.items()))
