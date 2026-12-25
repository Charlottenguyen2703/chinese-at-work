# turns content.json into the data files of the site. Run after build.py
import json,re,os
O='../data'
C=json.load(open('content.json')); F=json.load(open('words_fin.json')); X=json.load(open('extra_tok.json'))
def dump(name,rows): open(f'{O}/{name}','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n')
# meanings for words outside the HSK lists: kept from the last build, new ones come from new_words.txt (word|pinyin|English|Vietnamese)
ext=[r for r in json.load(open(O+'/words.json')) if r[2]==0]; have={r[0] for r in ext}|{r[0] for r in F}
if os.path.exists('new_words.txt'):
    for l in open('new_words.txt',encoding='utf8'):
        p=l.strip().split('|')
        if len(p)>=4 and p[0] not in have: ext.append([p[0],p[1],0,p[2],p[3],'','']); have.add(p[0])
for k in C['w']:
    for a in k['t']:
        if a[0] not in have: ext.append([a[0],a[1],0,a[2],a[3],'','']); have.add(a[0])
miss=[(t,p) for t,p in X.items() if t not in have]
if miss: print('no meaning yet, add to new_words.txt if useful:',len(miss),miss[:60])
dump('words.json',F+ext)
# questions with a missing part of a character: strokes from the hanzi-writer-data package, kept in comp_strokes.json
CS=json.load(open('comp_strokes.json'))
for m in C['x']:
    for p in m['parts']:
        for i in p['items'] if p['t']=='comp' else []:
            for q in i['q']: q['st']=CS[q['c']]
for n,k in (('ex','ex'),('grammar','g'),('work','w'),('read','r'),('exam','m'),('ph7','ph'),('tests','x'),('prompts','pr')): dump(n+'.json',C[k])
for lv,rows in C['exl'].items():
    for r in rows:
        if 'a' in r and not os.path.exists(f"pcm/{r['a']}.mp3"): del r['a']
    dump(f'ex{lv}.json',rows)
dump('drill.json',C['dr']+C['qa']); dump('talk.json',C['tk']); dump('pinyin.json',C['yl'])
