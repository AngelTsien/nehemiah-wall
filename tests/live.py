import asyncio
from playwright.async_api import async_playwright
URL='https://angeltsien.github.io/nehemiah-wall/'
async def main():
    async with async_playwright() as pw:
        for tag,opts in [('ipad',dict(viewport={'width':1180,'height':820},device_scale_factor=2,has_touch=True,is_mobile=True)),('iphone',dict(viewport={'width':428,'height':926},device_scale_factor=3,has_touch=True,is_mobile=True))]:
            b=await pw.webkit.launch(); ctx=await b.new_context(**opts); p=await ctx.new_page(); errs=[]
            p.on('console',lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None)
            p.on('pageerror',lambda e: errs.append(('pageerror',str(e)))); p.on('requestfailed',lambda r: errs.append(('reqfail',r.url)))
            await p.goto(URL,wait_until='load'); await p.wait_for_timeout(3000)
            info=await p.evaluate("()=>({secs:document.querySelectorAll('main section').length,h:document.documentElement.scrollHeight})")
            await p.screenshot(path=f'/workspace/nehemiah-wall/shots/live-{tag}-hero.png')
            await p.evaluate("()=>{const s=document.getElementById('s-15');scrollTo(0,s.getBoundingClientRect().top+scrollY+innerHeight*1.2)}"); await p.wait_for_timeout(1800)
            await p.screenshot(path=f'/workspace/nehemiah-wall/shots/live-{tag}-p16.png')
            await p.evaluate("()=>scrollTo(0,document.documentElement.scrollHeight)"); await p.wait_for_timeout(2000)
            await p.screenshot(path=f'/workspace/nehemiah-wall/shots/live-{tag}-end.png')
            print(tag,info,'errors:',errs or 'none'); await b.close()
asyncio.run(main())
