import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:8777/index.html'
OUT='/workspace/nehemiah-wall/shots/'
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        # 1. 首屏请求量 + 菜单 + 跳转
        ctx=await b.new_context(viewport={'width':1440,'height':900}); p=await ctx.new_page()
        errs=[]; reqs=[]
        p.on('console',lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None)
        p.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
        p.on('response',lambda r: reqs.append((r.url.split('/')[-1].split('?')[0], r.status)))
        await p.goto(URL,wait_until='load'); await p.wait_for_timeout(2500)
        imgs=[n for n,s in reqs if n.endswith('.webp')]
        print('initial webp requests:',imgs, 'non-200:',[r for r in reqs if r[1]!=200])
        await p.click('#menu'); await p.wait_for_timeout(800); await p.screenshot(path=OUT+'chromium-menu.png')
        await p.click('#toc li:nth-child(17) button'); await p.wait_for_timeout(3500)
        print('after goTo 17th:', await p.evaluate("()=>({y:Math.round(scrollY),top:Math.round(document.getElementById('s-16').getBoundingClientRect().top),label:document.getElementById('label').textContent})"))
        await p.screenshot(path=OUT+'chromium-after-menu-jump.png')
        # 滚到底，统计加载过的图
        await p.evaluate("()=>{window.__lenis&&window.__lenis.scrollTo(1e9,{immediate:true})}"); await p.wait_for_timeout(1500)
        imgs=[n for n,s in reqs if n.endswith('.webp')]; print('webp loaded after jump to end:',len(imgs))
        print('stones filled at end (wall canvas):', await p.evaluate("()=>document.querySelector('#progress i').style.transform"))
        print('errors:',errs or 'none'); await ctx.close()
        # 2. reduced motion
        ctx=await b.new_context(viewport={'width':1180,'height':820},reduced_motion='reduce'); p=await ctx.new_page(); errs=[]
        p.on('console',lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None); p.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
        await p.goto(URL,wait_until='load'); await p.wait_for_timeout(1800)
        for nm,i in [('rm-p16',15),('rm-end',20),('rm-map',1)]:
            await p.evaluate("i=>{const s=document.getElementById('s-'+i);window.scrollTo(0,s.getBoundingClientRect().top+scrollY+ (i==20?innerHeight*1.3:i==1?innerHeight*.2:innerHeight*1.3))}",i); await p.wait_for_timeout(900); await p.screenshot(path=OUT+f'chromium-{nm}.png')
        print('reduced-motion errors:',errs or 'none'); await b.close()
asyncio.run(main())
