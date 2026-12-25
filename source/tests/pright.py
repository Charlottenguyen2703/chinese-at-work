# answers with the right answer everywhere, checks scoring, fake speech recognition, daily steps on several dates
import re,json
from playwright.sync_api import sync_playwright
SRM="""window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){setTimeout(()=>{const t=window.__say||'';this.onresult&&this.onresult({results:[Object.assign([{transcript:t}],{isFinal:true})]});this.onend&&this.onend()},20)}abort(){}};"""
def right(pg,L,k):
    # expose current items by wrapping runQuiz
    for step in range(80):
        if pg.query_selector('#ag') or not pg.query_selector('#qb'): break
        q=pg.evaluate("window.__items&&window.__items[(+document.querySelector('.qtop .small').textContent.split('/')[0])-1]")
        t=q['t']
        if t=='mc': pg.click(f"#qb .opt[data-i='{q['a']}']")
        elif t=='type':
            z=''.join(re.findall('[\u4e00-\u9fff]',q['z'][0]))
            if step%2 and not q.get('only'): z=q['z'][1].replace('|',' ')
            pg.fill('#ti',z); pg.click('#tf .btn.p')
        elif t=='order':
            for w in [x for x in q['s']['z'][0].split('|') if re.search('[\u4e00-\u9fff0-9A-Z]',x)]:
                pg.evaluate("w=>[...document.querySelectorAll('#qb [data-p]')].find(x=>x.textContent===w).click()",w)
            pg.click('#oc')
        elif t=='match':
            for h in q['ws']: pg.click(f"#qb [data-m='{h}']"); pg.click(f"#qb [data-n='{h}']")
        elif t=='bank':
            T=q['x']['z'][0].split('|')
            for g in q['g']: pg.click(f"#qb [data-k='{T[g]}']")
            pg.click('#oc')
        elif t=='sort':
            for i in range(1,len(q['s'])): pg.click(f"#qb button[data-i='{i}']")
            pg.click('#oc')
        elif t=='own':
            pg.fill('#ti','我'+q['h']+'今天很好'); pg.click('#oc'); pg.click('#sg [data-g="1"]')
        elif t=='say':
            pg.evaluate("s=>window.__say=s",q['z'][0].replace('|','')); pg.click('#ck'); pg.wait_for_timeout(60)
            m=pg.inner_text('#sm'); 
            if step==0: print('   ',k,m[-70:].replace('\n',' '))
            pg.click('#qb [data-g="1"]')
        pg.wait_for_selector('#qn',timeout=3000); h=pg.inner_text('#qf h3')
        if h not in('Correct','Đúng'): print('WRONG',k,t,json.dumps(q,ensure_ascii=False)[:400])
        pg.click('#qn'); pg.wait_for_timeout(3)
with sync_playwright() as p:
    b=p.chromium.launch(); 
    c=b.new_context(viewport={'width':390,'height':844}); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.route(re.compile('fonts|jsdelivr|accounts'),lambda r:r.abort()); pg.add_init_script(SRM)
    pg.goto('http://localhost:8123/#practice'); pg.wait_for_selector('.pgrid',timeout=60000)
    pg.evaluate("core.set.pn=10;play=async()=>true;(()=>{const r=runQuiz;runQuiz=(el,it,o)=>{window.__items=JSON.parse(JSON.stringify(it));return r(el,it,o)}})()")
    n=0
    for k in pg.evaluate("Object.keys(KINDS)"):
        for l in ([3,5,7,'w'] if k not in('lq','lp') else [2,4,6]):
            if not pg.evaluate(f"poolOf('{k}',{json.dumps(l)}).length"): continue
            pg.evaluate("location.hash='practice'"); pg.wait_for_timeout(20); pg.evaluate(f"location.hash='p-{k}-{l}'"); pg.wait_for_selector('#qb *',timeout=5000); right(pg,l,k); n+=1
            if not pg.query_selector('#ag'): print('no end',k,l)
    print('sets',n,'errors',errs[:5])
    pg.evaluate("core.set.ui='vi';save();location.hash='practice'"); pg.wait_for_timeout(200); pg.screenshot(path='shots/p_vi.png')
    # daily steps over several days
    for d in range(28,36):
        day=f'2026-12-{d}' if d<32 else f'2027-01-0{d-31}'
        c2=b.new_context(viewport={'width':390,'height':844}); g=c2.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.route(re.compile('fonts|jsdelivr|accounts'),lambda r:r.abort())
        g.clock.install(time=f'{day}T09:00:00'); g.add_init_script(SRM); g.goto('http://localhost:8123/#today'); g.clock.run_for(3000); g.wait_for_timeout(1500); g.clock.run_for(1000)
        g.evaluate("core.seen=1;play=async()=>true;(()=>{const r=runQuiz;runQuiz=(el,it,o)=>{window.__items=JSON.parse(JSON.stringify(it));return r(el,it,o)}})()"); r=[]
        for s in('listen','speak','write'):
            g.evaluate(f"location.hash='do-{s}'"); g.clock.run_for(2000); g.wait_for_timeout(700); g.clock.run_for(500)
            r.append((s,g.evaluate("window.__items&&document.querySelector('#qb')?window.__items[0].t+' '+(window.__items[0].mode||'')+' '+window.__items.length:document.querySelector('main').innerText.slice(0,40).replace(/\\n/g,' ')")))
        print(day,r,er); c2.close()
