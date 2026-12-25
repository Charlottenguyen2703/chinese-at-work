import sherpa_onnx,json,re,glob,subprocess,numpy as np,os,sys,shutil
from pypinyin import lazy_pinyin,Style
d='kokoro-multi-lang-v1_1'
c=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx',voices=f'{d}/voices.bin',tokens=f'{d}/tokens.txt',data_dir=f'{d}/espeak-ng-data',dict_dir=f'{d}/dict',lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt'),num_threads=int(os.environ.get('NT','2'))),rule_fsts=f'{d}/date-zh.fst,{d}/number-zh.fst')
t=sherpa_onnx.OfflineTts(c)
m=glob.glob('sherpa-onnx-sense-voice*/')[0]
r=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=m+'model.int8.onnx',tokens=m+'tokens.txt',num_threads=int(os.environ.get('NT','2')),use_itn=False,language='zh')
def pin(x): return lazy_pinyin(re.sub(r'[^一-鿿]','',x),style=Style.NORMAL)
def trim(a):
    i=np.where(np.abs(a)>.01)[0]
    return a[max(0,i[0]-2400):i[-1]+2400] if len(i) else a
def hear(a):
    a=np.interp(np.arange(0,len(a),1.5),np.arange(len(a)),a).astype(np.float32); a=np.concatenate([np.zeros(6400,np.float32),a,np.zeros(4800,np.float32)])
    s=r.create_stream(); s.accept_waveform(16000,a); r.decode_stream(s); return s.result.text
def save(k,a):
    q=np.sqrt((a[np.abs(a)>.01]**2).mean()); a=np.clip(a*(.11/q),-.97,.97)
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','32k','-write_xing','0','-id3v2_version','0',f'pcm/{k}.mp3'],input=(a*32767).astype('int16').tobytes())
def gen(tx,sid,sp): return np.array(t.generate(tx,sid=sid,speed=sp).samples,dtype=np.float32)
# carrier: say "请说，X。" and keep what follows the pause
def carrier(tx,sid,sp):
    a=gen('请跟我说，，'+tx+'。',sid,sp); e=np.convolve(np.abs(a),np.ones(480)/480,'same')>.006
    runs=[];st=None
    for i in range(0,len(e),240):
        if not e[i] and st is None: st=i
        if e[i] and st is not None: runs.append((i-st,st,i)); st=None
    runs=[x for x in runs if x[1]>12000 and x[2]<len(a)-4800]
    if not runs: return None
    g=max(runs); return a[max(0,g[2]-1200):] if g[0]>=960 else None
if __name__=='__main__':
    for tx in ('名片','报价单','订舱','着急','付'):
        for sid,sp in((20,.8),(5,.85),(60,.8),(68,.85)):
            a=trim(gen(tx+'。',sid,sp)); b=carrier(tx,sid,sp); print(tx,sid,hear(a),round(len(a)/24000,2),'|',hear(trim(b)) if b is not None else None,round(len(b)/24000,2) if b is not None else '')
