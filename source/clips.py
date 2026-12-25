# python3 clips.py unpack : cut the sound bundles of the site into single clips (pcm/)
# python3 clips.py pack   : join the clips again and write data/audio.json
import json,os,glob,sys
O='../data'; I=json.load(open(O+'/audio.json')); os.makedirs('pcm',exist_ok=True)
if sys.argv[1]=='unpack':
    B={}
    for k,b,o,n in I:
        if k[:2] in('w:','y:'): continue
        d=B.setdefault(b,open(f'{O}/{b}.mp3','rb').read()); open(f'pcm/{k}.mp3','wb').write(d[o:o+n])
    print('clips',len(os.listdir('pcm')))
else:
    A=json.load(open('aud.json')); B={}; miss=[k for k in A if not os.path.exists(f'pcm/{k}.mp3')]
    if miss: sys.exit(f'{len(miss)} clips are missing, run record.py first')
    for f in glob.glob(O+'/a-*.mp3'): os.remove(f)
    for k,(t,v,b) in A.items(): B.setdefault(b,[]).append(k)
    rows=[]
    for b,ks in B.items():
        off=0
        with open(f'{O}/a-{b}.mp3','wb') as f:
            for k in ks: d=open(f'pcm/{k}.mp3','rb').read(); f.write(d); rows.append([k,'a-'+b,off,len(d)]); off+=len(d)
    rows+=[r for r in I if r[0][:2] in('w:','y:')]
    open(O+'/audio.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n'); print('clips',len(A))
