import base64, os, zipfile, hashlib, random
from PIL import Image, ImageDraw, ImageFont
R=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.dirname(R)
def b64(p): return base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
html=open(os.path.join(R,'game.html')).read().replace('__SPRA__',b64('abom_front_2rows.png')).replace('__SPRP__',b64('abom_p2_v116_2rows.png'))
open(os.path.join(OUT,'index.html'),'w').write(html)
# art
sheet=Image.open(os.path.join(R,'abom_front_2rows.png')).convert('RGBA'); frame=sheet.crop((0,0,128,128))
def bg(w,h,seed=7):
    im=Image.new('RGB',(w,h),(10,13,20)); d=ImageDraw.Draw(im); t=max(16,w//16); rnd=random.Random(seed)
    for y in range(0,h,t):
        for x in range(0,w,t):
            wall=rnd.random()<0.42
            d.rectangle([x,y,x+t-1,y+t-1],fill=(85,101,122) if wall else (27,40,51))
            d.rectangle([x,y,x+t-1,y+3],fill=(111,129,152) if wall else (34,52,66))
            d.rectangle([x,y+t-4,x+t-1,y+t-1],fill=(55,68,90) if wall else (20,30,40))
    ov=Image.new('RGBA',(w,h)); od=ImageDraw.Draw(ov)
    for i in range(14,0,-1): od.ellipse([w/2-w*i/20,h/2-h*i/14,w/2+w*i/20,h/2+h*i/14],fill=(0,0,6,int(150*(1-i/14)+10)))
    # darker edges via inverse: draw vignette
    v=Image.new('RGBA',(w,h),(2,4,12,170)); m=Image.new('L',(w,h),0); md=ImageDraw.Draw(m)
    for i in range(30,0,-1): md.ellipse([w/2-w*0.62*i/30,h/2-h*0.62*i/30,w/2+w*0.62*i/30,h/2+h*0.62*i/30],fill=int(255*(i/30)**0.7*0.0+ (255 if i==30 else 0)))
    im=im.convert('RGBA'); g=Image.radial_gradient('L').resize((w,h)); v.putalpha(g.point(lambda p:int(p*0.75)))
    im.alpha_composite(v); return im
def icon(sz):
    im=bg(sz,sz); s=int(sz*0.92); a=frame.resize((s,s),Image.NEAREST); im.alpha_composite(a,((sz-s)//2,int(sz*0.5-s*0.53))); return im.convert('RGB')
icon(512).save(os.path.join(OUT,'icon-512.png'),optimize=True); icon(192).save(os.path.join(OUT,'icon-192.png'),optimize=True); icon(180).save(os.path.join(OUT,'apple-touch-icon.png'),optimize=True)
# og image
og=bg(1200,630,11); s=640; a=frame.resize((s,s),Image.NEAREST); og.alpha_composite(a,(1200-s-20,-5))
d=ImageDraw.Draw(og)
fb='/usr/share/fonts/truetype/sand-box/google/IBM Plex Mono/IBMPlexMono-Bold.ttf'
def F(n): 
    try: return ImageFont.truetype(fb,n)
    except Exception: return ImageFont.load_default()
def shadow(xy,t,f,c):
    d.text((xy[0]+4,xy[1]+4),t,font=f,fill=(60,8,16)); d.text(xy,t,font=f,fill=c)
shadow((50,150),'ABOMINATION',F(96),(255,74,86)); shadow((50,250),'MAZE',F(96),(255,74,86))
shadow((54,390),'WORLDS GAME 777',F(40),(255,224,102)); shadow((54,450),'Endless maze. Free. Works offline.',F(28),(205,214,234))
og.convert('RGB').save(os.path.join(OUT,'og-image.png'),optimize=True)
open(os.path.join(OUT,'manifest.webmanifest'),'w').write('''{
  "name": "WORLDS Game 777 - Abomination Maze",
  "short_name": "Abom Maze",
  "description": "Endless pixel-art maze chase from the WORLDS game. Works offline.",
  "id": "./",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "orientation": "any",
  "background_color": "#0a0d14",
  "theme_color": "#0a0d14",
  "icons": [
    {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"}
  ]
}
''')
FILES=['index.html','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','apple-touch-icon.png']
ver=hashlib.md5(b''.join(open(os.path.join(OUT,f),'rb').read() for f in FILES if f!='sw.js')).hexdigest()[:10]
open(os.path.join(OUT,'sw.js'),'w').write('''// Abomination Maze service worker: caches everything so the game works offline.
const CACHE='abom-maze-%s';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url); if(u.origin!==location.origin)return;
  const page=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  if(page){ // network first so updates show up, cache when offline
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r;})));
  }
});
''' % ver)
with zipfile.ZipFile(os.path.join(OUT,'abomination-maze.zip'),'w',zipfile.ZIP_DEFLATED) as z:
    for f in FILES: z.write(os.path.join(OUT,f),'abomination-maze/'+f)
    z.writestr('abomination-maze/README.txt','ABOMINATION MAZE (WORLDS Game 777)\nOpen index.html in a browser to play. Needs no internet.\nTo install: host the folder or use https://alejack77.github.io/world777/ and Add to Home Screen.\n')
print('built',ver)
