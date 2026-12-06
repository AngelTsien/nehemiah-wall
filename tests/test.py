import sys, json, asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8777/index.html'
OUT='/workspace/nehemiah-wall/shots/'
# (section index, fraction of the way through the section's own height to land at)
SHOTS=[('01-hero',0,0.01),('02-hero-split',0,0.5),('03-map-start',1,0.12),('04-map-route',1,0.5),('05-map-arrive',1,0.92),
 ('06-sec1-a',2,0.22),('07-sec1-b',2,0.5),('08-sec1-done',2,0.9),('09-p4-title',3,0.03),('10-p4-verse',3,0.75),('11-p5',4,0.5),('12-p6-night',5,0.45),
 ('13-sec2-done',6,0.85),('14-p8',7,0.45),('15-p9',8,0.4),('16-sec3-a',9,0.3),('17-sec3-done',9,0.88),('18-p11-fox',10,0.35),('19-p11-b',10,0.7),('20-p12',11,0.4),
 ('21-p13-split',12,0.2),('22-p13-verse',12,0.6),('23-p14',13,0.45),('24-sec4-sun',14,0.4),('25-sec4-done',14,0.9),('26-p16-emblem',15,0.1),('27-p16-verse',15,0.8),
 ('28-p17-prayer',16,0.3),('29-p18',17,0.5),('30-p19',18,0.4),('31-p20',19,0.45),('32-end-a',20,0.3),('33-end-b',20,0.6),('34-end-done',20,0.97),('35-endnote',20,1.0)]
async def run(pw, name, browser_type, ctxopts, tag, shots=True):
    b = await getattr(pw, browser_type).launch()
    ctx = await b.new_context(**ctxopts)
    page = await ctx.new_page()
    errs=[]; 
    page.on('console', lambda m: errs.append(('console.'+m.type, m.text)) if m.type in ('error','warning') else None)
    page.on('pageerror', lambda e: errs.append(('pageerror', str(e))))
    page.on('requestfailed', lambda r: errs.append(('reqfail', r.url)))
    resp = await page.goto(URL, wait_until='load')
    await page.wait_for_timeout(2500)
    info = await page.evaluate("""()=>({secs:document.querySelectorAll('section').length, scenes:document.querySelectorAll('.scene').length, h:document.documentElement.scrollHeight, vh:innerHeight, lenis:!!window.__lenis, introDone:document.getElementById('intro').classList.contains('done')})""")
    print(tag, resp.status, info)
    if shots:
        for (nm, idx, fr) in SHOTS:
            y = await page.evaluate("""([idx,fr])=>{const s=document.querySelectorAll('section')[idx];const r=s.getBoundingClientRect();const top=r.top+scrollY;return top+ (r.height-innerHeight)*fr + (idx==0?0:0)}""",[idx,fr])
            # scroll progressively so scrubs/ST settle
            await page.evaluate("y=>{ if(window.__lenis) window.__lenis.scrollTo(y,{immediate:true}); else window.scrollTo(0,y)}", y)
            await page.wait_for_timeout(900)
            await page.screenshot(path=f'{OUT}{tag}-{nm}.png')
    # scroll through whole page quickly for errors/perf
    H=info['h']; 
    t = await page.evaluate("""async()=>{const H=document.documentElement.scrollHeight;let frames=0,long=0,last=performance.now();let worst=0;
      return await new Promise(res=>{let y=0;const step=()=>{const n=performance.now();const d=n-last;last=n;frames++;if(d>34)long++;worst=Math.max(worst,d);y+=Math.max(14,H/900);if(window.__lenis)window.__lenis.scrollTo(y,{immediate:true});else scrollTo(0,y);if(y<H)requestAnimationFrame(step);else res({frames,long,worst:Math.round(worst)})};requestAnimationFrame(step)})}""")
    print(tag,'scroll-through frames/long>34ms/worst', t)
    print(tag,'ERRORS:', errs if errs else 'none')
    await b.close()
async def main():
    which = sys.argv[1] if len(sys.argv)>1 else 'all'
    async with async_playwright() as pw:
        if which in('all','ipad'):
            await run(pw,'ipad','webkit',dict(viewport={'width':1180,'height':820},device_scale_factor=2,has_touch=True,is_mobile=True),'webkit-ipad')
        if which in('all','iphone'):
            await run(pw,'iphone','webkit',dict(viewport={'width':428,'height':926},device_scale_factor=3,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'),'webkit-iphone')
        if which in('all','chromium'):
            await run(pw,'chromium','chromium',dict(viewport={'width':1440,'height':900},device_scale_factor=1),'chromium-desktop')
asyncio.run(main())
