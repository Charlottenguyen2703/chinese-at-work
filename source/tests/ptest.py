# opens every practice kind at every level and answers a set
import sys,json,re
from playwright.sync_api import sync_playwright
only=sys.argv[1:] 
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1200,'height':900}); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.route(re.compile('fonts|jsdelivr|accounts'),lambda r:r.abort())
    pg.goto('http://localhost:8123/#practice'); pg.wait_for_selector('.pgrid',timeout=60000)
    kinds=pg.evaluate("Object.keys(KINDS)"); lv=pg.evaluate("PLV")
    print(json.dumps(pg.evaluate("Object.fromEntries(PLV.map(l=>[l,Object.fromEntries(Object.keys(KINDS).map(k=>[k,poolOf(k,l).length]))]))")))
    pg.evaluate("core.set.pn=5;play=async()=>true")
    for k in kinds:
        if only and k not in only: continue
        for l in lv:
            if not pg.evaluate(f"poolOf('{k}',{json.dumps(l)}).length"): continue
            pg.evaluate(f"location.hash='practice'"); pg.wait_for_timeout(30); pg.evaluate(f"location.hash='p-{k}-{l}'"); 
            try:
                pg.wait_for_selector('#qb *',timeout=5000)
                for step in range(40):
                    if pg.query_selector('#ag'): break
                    r=pg.evaluate("""()=>{const b=document.querySelector('#qb');const q=window.__q=null;const T=t=>b.querySelector(t);
                      if(T('#ti')&&T('#oc')){return 'own'} if(T('#ti'))return 'type'; if(T('.mt'))return 'match'; if(T('.gap'))return 'bank'; if(T('.srt'))return 'sort'; if(T('#rc'))return 'say'; if(T('.ans'))return 'order'; return 'mc'}""")
                    if r=='mc':
                        n=pg.evaluate("document.querySelectorAll('#qb .opt').length"); assert n in (2,3,4),n
                        tx=pg.evaluate("[...document.querySelectorAll('#qb .opt')].map(x=>x.innerText)"); assert len(set(t[1:] for t in tx))==len(tx),tx
                        pg.click('#qb .opt >> nth=0')
                    elif r=='type': pg.fill('#ti','wo bu zhidao' if step%2 else '我不知道'); pg.click('#tf .btn.p')
                    elif r=='own':
                        pg.click('#qd'); pg.click('#sg [data-g="1"]')
                    elif r=='say': pg.click('#qb [data-g="1"]')
                    elif r=='match': pg.click('#qd')
                    elif r=='bank':
                        for w in range(5): pg.click('#qb [data-k]:not([disabled]) >> nth=0')
                        pg.click('#oc')
                    elif r=='sort':
                        for w in range(pg.evaluate("document.querySelectorAll('#qb button.srt').length")): pg.click('#qb button.srt:not(.on) >> nth=0')
                        pg.click('#oc')
                    elif r=='order': pg.click('#od')
                    pg.wait_for_selector('#qn',timeout=3000); 
                    if pg.evaluate("document.documentElement.scrollWidth>innerWidth+1"): print('overflow',k,l)
                    pg.click('#qn'); pg.wait_for_timeout(5)
                assert pg.query_selector('#ag'),'not finished'
            except Exception as e: print('FAIL',k,l,str(e)[:300]); pg.evaluate("busyFlag=false")
    print('errors',errs[:10]); print('mist',pg.evaluate("Object.keys(core.mist).length"),pg.evaluate("JSON.stringify(core.mist).length"),pg.evaluate("JSON.stringify(core.pr)")[:300])
