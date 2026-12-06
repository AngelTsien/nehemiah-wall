import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b=await pw.webkit.launch(); ctx=await b.new_context(viewport={'width':1180,'height':820},device_scale_factor=1,has_touch=True,is_mobile=True); p=await ctx.new_page()
        await p.goto('http://localhost:8777/index.html'); await p.wait_for_timeout(2500)
        for i in (3,15,16,12):
            await p.evaluate("i=>{const s=document.getElementById('s-'+i);scrollTo(0,s.getBoundingClientRect().top+scrollY)}",i); await p.wait_for_timeout(2200)
            await p.screenshot(path=f'/tmp/title{i}.png')
        await b.close()
asyncio.run(main())
