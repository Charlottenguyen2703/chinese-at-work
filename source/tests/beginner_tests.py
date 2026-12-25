import asyncio,json
from playwright.async_api import async_playwright
U='http://localhost:8123/index.html'
OLD={'core':{'v':1,'u':1766600000000,'set':{'ui':'vi','py':1,'vi':0,'rate':1,'early':0,'pl':3},'log':{'2026-12-24':{'steps':{'quick':1},'n':0,'r':5,'sk':{}}},'done':{'g01':90},'mist':{},'custom':{},'exams':{},'wb':{},'pr':{},'qc':170,'seen':1},'cards':{'客户':{'b':2,'d':20000,'n':3,'l':0,'u':1766600000000}}}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        async def new(vw=390,vh=800,solo=1,store=None,loc='vi-VN',date=None):
            c=await b.new_context(viewport={'width':vw,'height':vh},locale=loc);pg=await c.new_page();pg.errs=[]
            pg.on('pageerror',lambda e:pg.errs.append(str(e)[:400]));pg.on('console',lambda m:pg.errs.append(m.text[:300]) if m.type in('warning','error') and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
            if solo: await pg.add_init_script('window.CAW_SOLO=1')
            if store: await pg.add_init_script(f"if(!localStorage.getItem('caw1'))localStorage.setItem('caw1',{json.dumps(json.dumps(store))})")
            if date: await pg.clock.set_fixed_time(date)
            await pg.goto(U,wait_until='domcontentloaded');await pg.wait_for_selector('h1',timeout=20000);return pg
        async def chk(pg,t,shot=False):
            o=await pg.evaluate("document.documentElement.scrollWidth-innerWidth")
            if o>0: print(t,'overflow',o)
            if shot: await pg.screenshot(path=f'/tmp/b2-{t}.png',full_page=True)
            if pg.errs: print(t,pg.errs);pg.errs.clear()
        # existing user: plan unchanged
        pg=await new(store=OLD);print('old user',await pg.evaluate("[core.set.path,location.hash,$('h1').textContent,PH.length,PH===FIXED,newTarget(),quickList().length,stepsToday().map(s=>s.id+':'+s.why).join(' / ')]"));await chk(pg,'old',True)
        code=await pg.evaluate("packProgress()");print('code',str(code)[:14]);
        await pg.evaluate("location.hash='start'");await pg.wait_for_selector('#go');print('start checked',await pg.evaluate("$('[name=lv]:checked').value"));await pg.click('#go');await pg.wait_for_timeout(200);print('after save same',await pg.evaluate("[core.set.path,core.set.start,Object.keys(core.log)]"))
        # import an old copy (no path) into a fresh browser and into one that chose the beginner path
        o2=json.loads(json.dumps(OLD));
        for pre in(0,1):
            p2=await new()
            if pre: await p2.check('[value=zero]');await p2.click('#go');await p2.wait_for_timeout(900);await p2.wait_for_selector('h1')
            r=await p2.evaluate("async c=>{const o=await readProgress(c);delete o.core.set.path;const n=await mergeProgress(o);return[n,core.set.path,PH===FIXED,core.set.ui,core.set.gl]}",code);print('import',pre,r);await chk(p2,'import');await p2.context.close()
        # four tests, right answers
        p3=await new(store={**OLD,'core':{**OLD['core'],'set':{**OLD['core']['set'],'path':'h1','start':'2026-12-20'}}})
        for m in('h1','x1','h2','x2'):
            await p3.evaluate(f"location.hash='{m}'")
            for s in(['L','R'] if m[1]=='1' else ['L','R','W']):
                await p3.wait_for_selector('#sb');await chk(p3,f'{m}{s}',True)
                miss=await p3.evaluate("$$('[data-play]').flatMap(b=>b.dataset.play.split(',')).filter(k=>!AIDX.has(k)).length")
                await p3.evaluate("""([m,s])=>{const T=XTESTS.find(x=>x.id===m);const A=T.parts.filter(p=>p.s===s).flatMap(p=>p.items.flatMap(i=>i.q&&['picm','picr','bank','match','comp'].includes(p.t)?i.q.map(y=>y.a):p.t==='char'?[i.ok]:[i.a]));$$('.q').forEach((q,n)=>{if(typeof A[n]==='string'){const i=$('input',q);i.value=A[n]}else $$('.lets button',q)[A[n]].click()})}""",[m,s])
                await p3.click('#sb');await p3.wait_for_selector('#nx');print(m,s,await p3.inner_text('.fb h2'),'no clip',miss);await chk(p3,f'{m}{s}-done',s=='W');await p3.click('#nx')
            await p3.wait_for_timeout(200);print(await p3.inner_text('h1'))
        await p3.evaluate("location.hash='tests'");await p3.wait_for_timeout(200);print((await p3.evaluate("$$('.sec').at(-1).innerText"))[:300]);await chk(p3,'results')
        await b.close()
asyncio.run(main())
