/* ===== Abomination Maze: the loop (title -> hatch -> security cameras -> LAB -> keys -> middle room -> boss -> again) ===== */
// Beginner-friendly tuning on top of the real lab (all other numbers are the real WORLDS ones):
//  * difficulty = WORLDS "easy" (creature slower, imps hurt less, boss has less HP, more forgiving lab).
//  * keys needed per loop: 5, 6, 7, 8, 8, ... (WORLDS asks 5, 8, 11, 14, 17).
//  * creature "learning" stops growing after loop 4 (WORLDS keeps growing).
labKeysNeed=function(run){ if(run==null) run=labVisit(); return Math.min(8,5+(run|0)); };
labVisit=function(){ const L=MCS&&MCS.lab, r=(L&&L.run!=null)?(L.run|0):labRunN(); return Math.min(3,r); };
ABOM116.HP_MUL=2;   // WORLDS: 3. Phase 2 (wings, toxic waste) is still there.
const AMX={
  best:parseInt((function(){ try{ return localStorage.getItem('abomMazeBest'); }catch(e){ return null; } })()||'0',10)||0,
  started:false,
  loop(){ return ((MCS&&MCS.labRuns)|0)+1; },
  saveBest(){ const n=this.loop(); if(n>this.best){ this.best=n; try{ localStorage.setItem('abomMazeBest',String(n)); }catch(e){} } },
  begin(){ // first tap on the title screen
    if(this.started) return; this.started=true; initAudio();
    document.getElementById('ov').className='hide';
    MCS=mcNew(); MCS.diff='easy'; DIFF='easy'; MCS.keySeed=((Math.random()*0xffffffff)|0)>>>0||1; MCS.keyMap=null;
    P.hp=P.max=100; P.keys=[]; P.inv=[]; state='mc'; dialog=null;
    say(['* CLUNK. The hatch swings open...','* A ladder goes down into a dark old LABORATORY.','* Something is breathing down there.','* At the bottom of the ladder, an old computer is still on.','* Its screen shows... security cameras.'],()=>labCamOpen());
  },
  nextRun(){ // after the boss: the real "it remembers you" replay of the lab
    try{ if(ABOM116.wallsRestore) ABOM116.wallsRestore(true); }catch(e){}
    MCS.lab=null; LABRT=null; LAB&&(LAB.dp=null); P.hp=P.max; MCS.cut=null; dialog=null;
    this.saveBest(); labStart(); },
  bossWon(drop){ const L=MCS.lab; if(L){ L.fighting=true; }
    this.saveBest();
    say(['* THE ABOMINATION collapses... then the middle room floor CRACKS.','* You fall... and fall... and land back at the bottom of the ladder.','* LOOP '+(this.loop())+'. The hatch is open again. Something is moving down there.'],()=>this.nextRun()); }
};
// Beginner touch: on the security-camera screen you can simply TAP a button.
function camTap(){ const C=LABCAM; if(!C||C.mode!=='cams'||!LASTTAP||performance.now()-LASTTAP.t>250) return; const t=LASTTAP; LASTTAP=null;
  for(const [i,x] of [[0,80],[1,210]]){ if(t.x>=x&&t.x<=x+110&&t.y>=170&&t.y<=190){ C.sel=i; pressed.a=true; } } }
// ---- main loop ----
let last=performance.now(), toastDt=0;
function step(dt){
  if(state==='title'){ titleDraw(); return; }
  MCS.time=(MCS.time||0)+dt;
  if(MCS.toast){ MCS.toast.t-=dt; if(MCS.toast.t<=0) MCS.toast=null; }
  if(typeof LABCAM!=='undefined'&&LABCAM) camTap();
  if(dialog) updateDialog(dt);
  else if(MCS.cut){}
  else if(typeof LABCAM!=='undefined'&&LABCAM) labCamUpdate(dt);
  else if(MCS.lab) labUpdate(dt);
  if(MCS.cut){ mcDrawCut(); return; }
  if(!MCS.lab&&!(typeof LABCAM!=='undefined'&&LABCAM)){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); drawDialog(12,166,376,66,null); return; }
  if(typeof LABCAM!=='undefined'&&LABCAM){ labCamDraw(); drawDialog(12,166,376,66,null);
    if(LABCAM.mode==='cams'){ txt(IS_TOUCH?'TAP A BUTTON':'LEFT / RIGHT, then Z',200,196,'#9f9',8,'center'); } return; }
  if(MCS.lab){ labDraw(); drawDialog(12,166,376,66,null);
    if(!MCS.lab.fighting&&!(LABRT&&LABRT.js)){ txt('LOOP '+AMX.loop()+'  BEST '+Math.max(AMX.best,AMX.loop()),4,2,'#9fb',8); if(AMX.loop()>AMX.best) AMX.saveBest(); } }
}
function titleDraw(){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
  const s=1.7+0.05*Math.sin(T*2); if(IMG.abom_front&&IMG.abom_front.width){ const f=Math.floor(T*5)%4, w=128*s; g.drawImage(IMG.abom_front,f*128,0,128,128,VW/2-w/2,VH/2-w/2+4+Math.sin(T*2)*3,w,w); } }
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now; T+=dt;
  try{
    if(loaded<names.length){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); txt('Loading...',200,110,'#fff',12,'center'); }
    else step(dt);
  }catch(err){ console.error(err); window.__AMERR=(window.__AMERR||[]); window.__AMERR.push(String(err&&err.stack||err)); }
  for(const k in pressed) delete pressed[k];
  ctx.imageSmoothingEnabled=false; ctx.fillStyle='#000'; ctx.fillRect(0,0,cv.width,cv.height);
  ctx.drawImage(buf,0,0,VW,VH,ox,oy,VW*scale,VH*scale);
  document.getElementById('pad').style.visibility=(state==='title')?'hidden':'visible';
  requestAnimationFrame(frame);
}
// ---- title overlay, mute, PWA ----
const OV=document.getElementById('ov');
OV.innerHTML='<div><h1>ABOMINATION<br>MAZE</h1><div class="sub">WORLDS &bull; GAME 777</div></div><div class="mid"></div>'+
  '<div><div class="go">TAP TO START</div><div class="how">The secret Abomination lab from WORLDS. Find the keys, hide in lockers, reach the middle room, beat the Abomination... then do it all again, forever.<br>'+
  (IS_TOUCH?'Drag the left side to move. Drag the right side to look. USE / FIRE buttons.':'Arrows or WASD move. Z uses. X fires. F flashlight. Q/E strafe.')+'</div>'+
  '<div class="links"><a href="abomination-maze.zip" download>Download the game (zip)</a>'+(STANDALONE?'':'<br>Install: Share &gt; Add to Home Screen (works offline)')+'</div></div>';
OV.addEventListener('pointerup',e=>{ if(e.target&&e.target.tagName==='A') return; AMX.begin(); });
window.addEventListener('keydown',e=>{ if(state==='title'&&(e.code==='Enter'||e.code==='Space'||e.code==='KeyZ')) AMX.begin(); });
const BM=document.getElementById('bm'); let muted=false; try{ muted=localStorage.getItem('abomMazeMuted')==='1'; }catch(e){}
function applyMute(){ BM.innerHTML=muted?'&times;':'&#9835;'; if(AC){ if(muted) AC.suspend(); else AC.resume(); } }
BM.addEventListener('click',e=>{ e.stopPropagation(); muted=!muted; try{ localStorage.setItem('abomMazeMuted',muted?'1':'0'); }catch(_){} initAudio(); applyMute(); });
{ const _ia=initAudio; initAudio=function(){ _ia(); if(AC&&muted) AC.suspend(); }; }
resize(); applyMute();
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){ window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); }); }
window.__AM={get state(){return state;},get loop(){return AMX.loop();},get best(){return AMX.best;},get MCS(){return MCS;},get err(){return window.__AMERR||[];},begin:()=>AMX.begin()};
