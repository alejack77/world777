from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1180,'height':820},has_touch=True)
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8777/index.html'); pg.wait_for_timeout(500); pg.mouse.click(590,400); pg.wait_for_timeout(300)
    # walk a bit: put player mid maze on a floor tile, abom a few tiles away
    pg.evaluate("""()=>{const m=__AM.maze,P=__AM.player,A=__AM.abom;let best=null;
      for(let y=1;y<m.h;y+=2)for(let x=1;x<m.w;x+=2){const d=Math.hypot(x-m.w/2,y-m.h/2);if(!best||d<best.d)best={d,x,y};}
      P.x=best.x+.5;P.y=best.y+.5;
      let b2=null;for(let y=1;y<m.h;y+=2)for(let x=1;x<m.w;x+=2){const d=Math.hypot(x-best.x,y-best.y);if(d>=3.5&&d<=5&&(!b2||Math.random()<.3))b2={x,y};}
      A.x=b2.x+.5;A.y=b2.y+.5;A.tx=b2.x;A.ty=b2.y;A.sleep=0;A.awake=true;}""")
    pg.wait_for_timeout(250)
    pg.wait_for_timeout(2400); pg.screenshot(path='/tmp/am_shot_raw.png'); print(errs)
    pg.mouse.click(590,400)
    b.close()
