import asyncio,sys
from playwright.async_api import async_playwright
U=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        for name,vw,vh in(('d',1200,860),('m',390,800)):
            c=await b.new_context(viewport={'width':vw,'height':vh},ignore_https_errors=False);pg=await c.new_page();errs=[];bad=[]
            pg.on('pageerror',lambda e:errs.append(str(e)[:300]));pg.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 and U.split('/')[2] in r.url else None)
            await pg.goto(U,wait_until='domcontentloaded');await pg.wait_for_selector('h1',timeout=60000);print(name,'first page:',await pg.inner_text('h1'),'| solo',await pg.evaluate('SOLO'))
            await pg.evaluate("core.seen=1;save()")
            for r in 'today plan grammar reading work listening speaking writing words cards tests progress progress-move guide papers practice role g06 r01 w08 m1L m1W do-new do-listen do-speak do-write p-lt-3 p-sr-5 p-wt-4 p-ws-6 p-lp-7 write-628a h4L h5R h6W h7T x7S task-6 task-40 chat compose'.split():
                await pg.evaluate(f"location.hash='{r}'");await pg.wait_for_timeout(700 if r[:2] in('do','p-','pr') else 300)
                o=await pg.evaluate("[document.documentElement.scrollWidth-innerWidth,document.querySelector('#main').innerText.length,/Claude/.test(document.querySelector('#main').innerText)]")
                if o[0]>0 or o[1]<60 or o[2]: print(name,r,o)
                if errs: print(name,r,errs);errs.clear()
            await pg.evaluate("location.hash='today'");await pg.wait_for_timeout(300)
            print(name,'sound:',await pg.evaluate("(async()=>{stopAudio();const a=await playKey('w:客户').catch(e=>String(e));const k=EX[5].a;return[a,await playKey(k).catch(e=>String(e))]})()"),'bad',bad[:5],'sw',await pg.evaluate("navigator.serviceWorker?.controller?1:navigator.serviceWorker?.getRegistration().then(r=>!!r)"))
            await c.close()
        await b.close()
asyncio.run(main())
