import asyncio,sys
from playwright.async_api import async_playwright
U='http://localhost:8123/index.html'; ids=sys.argv[1:]
RIGHT="""(id)=>{const m=XTESTS.find(x=>x.id===id);return 1}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
        c=await b.new_context(viewport={'width':390,'height':800}); pg=await c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        await pg.goto(U,wait_until='domcontentloaded'); await pg.wait_for_selector('h1'); await pg.evaluate("core.seen=1;save()")
        for id in ids:
            secs=await pg.evaluate("id=>[...new Set(XTESTS.find(x=>x.id===id).parts.map(p=>p.s))]",id)
            for s in secs:
                await pg.evaluate("location.hash='today'"); await pg.wait_for_timeout(100); await pg.evaluate("r=>location.hash=r",id+s)
                if s=='S':
                    await pg.wait_for_selector('#sh')
                    for i in range(12):
                        await pg.screenshot(path=f'shots/{id}S{i}.png',full_page=True); await pg.click('#rc'); await pg.wait_for_timeout(250); await pg.click('#rc'); await pg.wait_for_timeout(100)
                        await pg.click('#sh'); await pg.click('[data-p="1"]'); await pg.wait_for_timeout(60)
                        if not await pg.query_selector('#sh'): break
                    print(id,s,i+1,await pg.inner_text('#main h1'),errs); errs.clear(); continue
                await pg.wait_for_selector('#sb')
                # answer everything right
                r=await pg.evaluate("""([id,s])=>{const m=XTESTS.find(x=>x.id===id),A=[];for(const p of m.parts.filter(p=>p.s===s))for(const it of p.items){const L=['dlg','pas','talk','read'].includes(p.t)?[it.a]:['bank','cloze'].includes(p.t)?it.q.map(q=>q.a):p.t==='gaps'||p.t==='order'?it.a:p.t==='tf'?it.q.map(q=>q.a?0:1):p.t==='short'?it.q.map(q=>q.ok[0]):p.t==='word'?[it.z[0].replace(/\\|/g,'')]:[it.m[0].replace(/\\|/g,'')];A.push(...L)}
                  let big=0;A.forEach((a,i)=>{const l=document.querySelector(`.lets[data-q="${i}"]`);if(l){const o=l.children[a];if(!o)throw Error('no option '+i);o.click()}else{const e=document.querySelector('#w'+i);if(!e)throw Error('no box '+i);e.value=a;e.oninput&&e.oninput()}});const one=[...document.querySelectorAll('.lets button')].filter(b=>/^[A-H] .$/.test(b.textContent)).length;return [A.length,document.querySelectorAll('.q').length,one,document.documentElement.scrollWidth-innerWidth]}""",[id,s])
                await pg.screenshot(path=f'shots/{id}{s}-a.png',full_page=True)
                await pg.click('#sb'); await pg.wait_for_timeout(150); await pg.evaluate("document.querySelectorAll('[data-self]').forEach(e=>e.value='1')")
                await pg.screenshot(path=f'shots/{id}{s}-b.png',full_page=True)
                await pg.click('#nx'); await pg.wait_for_timeout(150); print(id,s,r,await pg.inner_text('#main h1'),errs); errs.clear()
        await b.close()
asyncio.run(main())
