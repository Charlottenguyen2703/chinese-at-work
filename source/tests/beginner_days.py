# plays through the daily steps of a new learner on several days
import asyncio,json,sys
from playwright.async_api import async_playwright
U='http://localhost:8123/index.html'
BOT="""()=>{const v=s=>[...document.querySelectorAll(s)].find(e=>e.offsetParent&&!e.disabled);
 const o=v('#qn')||v('.grades .btn:last-child')||v('.opt')&&[...document.querySelectorAll('.opt:not([disabled])')][0]||v('#ad')||v('#k1')||v('[data-g="1"]')||v('#qd')||v('#od')||v('#nx')||v('#gq')||v('#wq')||v('#fin')||v('#sm.btn')||v('#sh.btn')||v('#ok')||v('[data-p="1"]')||v('#show')||v('main .btn.p')||v('main .btn');
 if(!o)return 'none';o.click();return o.id||o.textContent.trim().slice(0,30)}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        for path,loc,days in(('zero','vi-VN',['2026-12-28','2026-12-29','2027-01-04','2027-01-08','2027-01-09','2027-01-20','2027-02-25','2027-03-18']),('h2','en-GB',['2026-12-28','2026-12-29','2026-12-30','2027-01-15'])):
            c=await b.new_context(viewport={'width':390,'height':800},locale=loc);pg=await c.new_page();errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)[:500]));pg.on('console',lambda m:errs.append(m.text[:300]) if m.type in('warning','error') and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
            await pg.add_init_script('window.CAW_SOLO=1')
            await pg.clock.install(time=days[0]+'T08:00:00');await pg.goto(U,wait_until='domcontentloaded');await pg.wait_for_selector('#go',timeout=20000);await pg.check(f'[value={path}]');await pg.click('#go');await pg.wait_for_timeout(900);await pg.wait_for_selector('ol.steps')
            for n,d in enumerate(days):
                await pg.clock.set_system_time(d+'T08:00:00')
                # pretend the days between were studied
                await pg.evaluate("n=>{for(const w of queue().slice(0,n))addCard(w.h)}",[0,2,20,14,2,60,200,60][n] if path=='zero' else [0,0,0,60][n])
                await pg.evaluate("location.hash='today';render()");await pg.wait_for_selector('.steps')
                st=await pg.evaluate("stepsToday().map(s=>s.id)");info=await pg.evaluate("stepsToday().map(s=>s.id+': '+s.en+(s.why?' ('+s.why+')':'')).join(' | ')");print(path,d,await pg.evaluate("phase(today()).id+' learned '+learned().length+' due '+due().length"),info)
                for s in st:
                    await pg.evaluate(f"location.hash='do-{s}'");k=0;last=[]
                    while k<260:
                        k+=1;await pg.wait_for_timeout(25)
                        if await pg.evaluate("location.hash")=='#today' or await pg.evaluate(f"!!logDay().steps['{s}']"): break
                        last.append(await pg.evaluate(BOT));await pg.clock.run_for(120)
                    ok=await pg.evaluate(f"!!logDay().steps['{s}']")
                    if not ok: print('   NOT DONE',s,k,last[-8:],await pg.evaluate("location.hash"));await pg.screenshot(path=f'/tmp/stuck-{path}-{s}.png')
                    if errs: print('   ',s,errs);errs.clear()
                print('   done',await pg.evaluate("[Object.keys(logDay().steps).length,Object.keys(core.done).join(' ')]"))
            await c.close()
        await b.close()
asyncio.run(main())
