import sys, json
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    ctx=b.new_context(viewport={'width':1180,'height':820},has_touch=True,is_mobile=False)
    pg=ctx.new_page(); pg.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8777/index.html'); pg.wait_for_timeout(800)
    print('title:',pg.title()); print('state',pg.evaluate('__AM.state'))
    assert 'ABOMINATION' in pg.inner_text('#ov'); print('overlay ok, link:',pg.get_attribute('#ov a','href'))
    pg.screenshot(path='/tmp/am_title.png')
    pg.mouse.click(590,400); pg.wait_for_timeout(600)
    print('after tap',pg.evaluate('[__AM.state,__AM.loop,__AM.hearts,__AM.sig]'))
    s1=pg.evaluate('__AM.sig')
    # keyboard movement
    x0=pg.evaluate('__AM.player.x'); y0=pg.evaluate('__AM.player.y')
    pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(700); pg.keyboard.up('ArrowRight')
    pg.keyboard.down('KeyS'); pg.wait_for_timeout(700); pg.keyboard.up('KeyS')
    x1=pg.evaluate('__AM.player.x'); y1=pg.evaluate('__AM.player.y'); print('moved',(x0,y0),'->',(x1,y1))
    pg.wait_for_timeout(3500)
    print('abom awake',pg.evaluate('__AM.abom.awake'))
    pg.screenshot(path='/tmp/am_play.png')
    # reach exit
    pg.evaluate('__AM.toExit()'); pg.wait_for_timeout(2200)
    print('after exit',pg.evaluate('[__AM.state,__AM.loop,__AM.hearts,__AM.sig,__AM.best]'))
    s2=pg.evaluate('__AM.sig'); assert s1!=s2 and pg.evaluate('__AM.loop')==2
    # caught
    pg.wait_for_timeout(3600)
    pg.evaluate('__AM.abomOnPlayer()'); pg.wait_for_timeout(300)
    print('after caught',pg.evaluate('[__AM.state,__AM.hearts]'))
    # lose all
    for i in range(3):
        pg.wait_for_timeout(2800); pg.evaluate('__AM.abomOnPlayer()'); pg.wait_for_timeout(250)
        print(pg.evaluate('[__AM.state,__AM.hearts]'))
    assert pg.evaluate('__AM.state')=='over'
    pg.screenshot(path='/tmp/am_over.png')
    pg.mouse.click(590,400); pg.wait_for_timeout(500); print('retry',pg.evaluate('[__AM.state,__AM.loop,__AM.hearts,__AM.best]'))
    # sw / manifest
    pg.wait_for_timeout(1200)
    print('sw',pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!r)"))
    pg.evaluate('navigator.serviceWorker.ready.then(()=>1)') if False else None
    print('cache',pg.evaluate("caches.keys().then(k=>Promise.all(k.map(n=>caches.open(n).then(c=>c.keys().then(r=>r.map(x=>new URL(x.url).pathname))))))"))
    # offline reload
    ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(800); print('offline title:',pg.title(), pg.evaluate('__AM.state')); ctx.set_offline(False)
    # touch layout screenshot
    ctx2=b.new_context(viewport={'width':1180,'height':820},has_touch=True,is_mobile=True,device_scale_factor=2)
    p2=ctx2.new_page(); p2.on('pageerror',lambda e: errs.append('PAGEERR '+str(e))); p2.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    p2.goto('http://localhost:8777/index.html'); p2.wait_for_timeout(500); p2.touchscreen.tap(500,300); p2.wait_for_timeout(4200)
    p2.screenshot(path='/tmp/am_touch.png'); print('touch dpad visible',p2.is_visible('#dpad'), p2.evaluate('__AM.state'))
    b.close()
print('ERRORS:',errs)
