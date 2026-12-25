# writes ../index.html with a version mark on every file, so browsers fetch what changed. Always the last step
import os,re,json,hashlib
D='..'
h=lambda p:hashlib.sha1(open(os.path.join(D,p),'rb').read()).hexdigest()[:8]
V={p:h(p) for p in sorted(['data/'+f for f in os.listdir(D+'/data')]+['voice.js','lib/hanzi-writer.min.js'])}
t=open('index.template.html').read()
def r(a,b,n=1):
    global t
    assert len(re.findall(a,t))>=n,a; t=re.sub(a,lambda m:b,t)
r(r'<meta name="claude:search"[^>]*>\n','<meta name="description" content="Self-study Mandarin for work, from HSK 1 to HSK 9.">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#1c3fae">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n')
r(r'  <claude-share></claude-share>\n','')
t=t.replace('href="app.css"',f'href="app.css?v={h("app.css")}"')
t=re.sub(r'<script src="([\w.]+)"></script>',lambda m:f'<script src="{m[1]}?v={h(m[1])}"></script>',t)
t=t.replace('<script src="core.js','<script>window.CAW_SOLO=1;window.CAW_V='+json.dumps(V,separators=(',',':'))+'</script>\n<script src="core.js',1)
t=t.replace('</body>',"<script>if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}</script>\n</body>")
open(D+'/index.html','w').write(t); print('index.html ready')
