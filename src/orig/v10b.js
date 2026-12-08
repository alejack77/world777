// ======================= v10b: CREEPIER ABOMINATION, clear STOMP/BREATH cues, ROOM KEY gate + CARD SWIPE =======================
// ---- frames (2-row sheets) ----
function abFrames(name,fw,fh,cols,rows){ const im=IMG[name]; if(!im||!im.width) return null; const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const t=c.getContext('2d'); t.drawImage(im,0,0); const d=t.getImageData(0,0,im.width,im.height).data, out=[];
  for(let r=0;r<rows;r++) for(let f=0;f<cols;f++){ const a=new Uint8ClampedArray(fw*fh*4); for(let y=0;y<fh;y++) for(let x=0;x<fw;x++){ const s=((r*fh+y)*im.width+f*fw+x)*4, o=(y*fw+x)*4; a[o]=d[s]; a[o+1]=d[s+1]; a[o+2]=d[s+2]; a[o+3]=d[s+3]; } out.push({w:fw,h:fh,d:a}); } return out; }
// ---- stop-motion twitch: frames are HELD for random times (no smooth cycle), position snaps, rare glitch frames ----
// returns index: 0-3 walk, 4/5 glitch, 6 wide mouth, 7 stare
function abTwitch(o,fast){ const now=T; if(o._tw===undefined||now>=o._tw){ const r=Math.random();
    if(r<0.07){ o._f=4+(Math.random()<0.5?0:1); o._tw=now+0.05+Math.random()*0.06; o._gl=now+0.12; }
    else if(r<0.13){ o._f=7; o._tw=now+0.45+Math.random()*0.5; }
    else if(r<0.18){ o._f=6; o._tw=now+0.3; }
    else { o._fs=((o._fs||0)+1)%4; o._f=o._fs; o._tw=now+(fast?0.05+Math.random()*0.1:0.09+Math.random()*0.28); }
    o._jx=(Math.random()-0.5)*(fast?0.1:0.05); o._jy=(Math.random()-0.5)*(fast?0.1:0.05); }
  return o._f; }
function abGlitching(o){ return o&&o._gl&&T<o._gl; }
// lab creature: use the new 8-frame sheet + twitch
{ const _ld=labDraw; labDraw=function(){ if(LAB&&(!LAB.cre||LAB.cre.length<8)){ const f=abFrames('lab_creature',64,64,4,2); if(f) LAB.cre=f; }
    if(LAB&&LABRT&&LAB.cre&&LAB.cre.length>=8){ const R=LABRT, i=abTwitch(R,R.mode==='chase'); R.anim=0; LAB._cf=i; }
    _ld(); const L=MCS.lab, R=LABRT; if(!L||!R||L.fighting||R.js) return;
    if(abGlitching(R)&&labProx()>0.25){ labStatic(0.12+labProx()*0.2); }
    if(L.boss&&abGlitching(L.boss)) labStatic(0.15);
    const p=labProx(); if(!L.boss&&!L.hide&&p>0.42&&!dialog){ const a=0.5+0.5*Math.sin(T*9); txt(p>0.7?'* HEAVY BREATHING... HIDE!':'* STOMP... STOMP... it is close. HIDE!',200,24,`rgba(255,${80+a*60|0},${70},${0.6+0.4*a})`,10,'center'); }
    if(L.hunt&&!L.boss&&!dialog) txt('RUN TO THE MIDDLE ROOM!',200,12,Math.floor(T*4)%2?'#ff4040':'#ffd040',10,'center'); }; }
// FP boss: front-view creepy sheet with twitch + glitch frames
{ const _da=doomArt; doomArt=function(){ const A=_da(); if(A&&!A.abomF){ const f=abFrames('abom_front',128,128,4,3); if(f){ A.abomF=f; A.boss=f.slice(0,4); A.bossA=f.slice(4,8); A.bossG=f.slice(8,12); } } return A; }; }
{ const _dsp=doomSprites; doomSprites=function(spr){ const n0=spr.length; _dsp(spr); const L=MCS.lab, A=LAB.da;
    for(let i=n0;i<spr.length;i++){ const s=spr[i]; if(s.boss&&L.boss&&A&&A.bossG){ const b=L.boss; if(b.down){ s.im=A.bossG[2]; continue; } const k=abTwitch(b,b.ph>1);
        s.im=k===4||k===5?A.bossG[k-4]:k===7?A.bossG[3]:k===6?A.bossA[2]:((b.atkT>0||b.stabT>0)?A.bossA[k%4]:A.boss[k%4]); s.x+=b._jx||0; s.y+=b._jy||0; } }
  }; }
// the creature billboard is pushed inside labDraw after doomSprites; swap it via LAB.cre proxy frame 0
{ const _ld2=labDraw; labDraw=function(){ const C=LAB&&LAB.cre; if(C&&C.length>=8&&LABRT){ if(!LAB._cre0) LAB._cre0=C.slice(); const fr=LAB._cre0[LAB._cf||0]; C[0]=C[1]=C[2]=C[3]=fr; const R=LABRT, ox=R.x, oy=R.y; R.x+=R._jx||0; R.y+=R._jy||0; try{ _ld2(); } finally { R.x=ox; R.y=oy; } return; } _ld2(); }; }
// ---- SOUND: clear STOMPS while it walks (louder as it nears), HEAVY distorted BREATHING when very close, WHISPERS ----
function abDist(){ const L=MCS.lab; if(!L) return 99; if(L.boss) return Math.hypot(L.x-L.boss.x,L.y-L.boss.y); if(!LABRT) return 99; return Math.hypot(L.x-LABRT.x,L.y-LABRT.y)*(labInside(LABRT.x,LABRT.y)?1:1.6); }
function abBus(){ const A=LABAU; if(!A) return null; if(!A.ws){ const ws=AC.createWaveShaper(), n=512, cv=new Float32Array(n); for(let i=0;i<n;i++){ const x=i*2/n-1; cv[i]=Math.tanh(x*6); } ws.curve=cv; const g2=AC.createGain(); g2.gain.value=0.8; ws.connect(g2); g2.connect(A.m); A.ws=ws; } return A.ws; }
function abStomp(v){ if(!AC||!LABAU) return; const t=AC.currentTime, o=AC.createOscillator(), gn=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(62,t); o.frequency.exponentialRampToValueAtTime(28,t+0.28); gn.gain.setValueAtTime(0.0001,t); gn.gain.exponentialRampToValueAtTime(Math.max(0.0002,0.9*v),t+0.012); gn.gain.exponentialRampToValueAtTime(0.0001,t+0.34); o.connect(gn); gn.connect(LABAU.m); o.start(t); o.stop(t+0.4);
  labNoise(0.16,420,140,0.55*v,1.2); setTimeout(()=>LABAU&&labNoise(0.08,2200,900,0.12*v,2),60); }   // thud + floor crunch + clicky leg tip
function abBreath(v){ if(!AC||!LABAU) return; const bus=abBus(), t=AC.currentTime, A=LABAU;
  const seg=(t0,dur,f0,f1,vol)=>{ const s=AC.createBufferSource(); s.buffer=A.nb; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=2.2; bp.frequency.setValueAtTime(f0,t+t0); bp.frequency.linearRampToValueAtTime(f1,t+t0+dur); const gn=AC.createGain(); gn.gain.setValueAtTime(0.0001,t+t0); gn.gain.linearRampToValueAtTime(vol,t+t0+dur*0.45); gn.gain.linearRampToValueAtTime(0.0001,t+t0+dur); s.connect(bp); bp.connect(gn); gn.connect(bus); s.start(t+t0,Math.random()); s.stop(t+t0+dur+0.05); };
  seg(0,0.75,520,900,0.5*v); seg(0.85,1.05,700,300,0.75*v);                     // wet inhale ... long growly exhale
  const o=AC.createOscillator(), gn=AC.createGain(); o.type='sawtooth'; o.frequency.setValueAtTime(58,t+0.85); o.frequency.linearRampToValueAtTime(44,t+1.9); gn.gain.setValueAtTime(0.0001,t+0.85); gn.gain.linearRampToValueAtTime(0.14*v,t+1.2); gn.gain.linearRampToValueAtTime(0.0001,t+1.9); o.connect(gn); gn.connect(bus); o.start(t+0.85); o.stop(t+2); }
function abWhisper(v){ if(!AC||!LABAU) return; const A=LABAU, t=AC.currentTime, pan=AC.createStereoPanner?AC.createStereoPanner():null; if(pan){ pan.pan.value=Math.random()*1.6-0.8; pan.connect(A.dl); pan.connect(A.m); }
  const n=3+Math.floor(Math.random()*4); for(let i=0;i<n;i++){ const t0=t+i*0.16+Math.random()*0.05, s=AC.createBufferSource(); s.buffer=A.nb; const hp=AC.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1400; const f1=AC.createBiquadFilter(); f1.type='bandpass'; f1.Q.value=6; f1.frequency.value=[1800,2400,3100,2000][i%4];
    const gn=AC.createGain(); gn.gain.setValueAtTime(0.0001,t0); gn.gain.linearRampToValueAtTime(0.09*v,t0+0.05); gn.gain.linearRampToValueAtTime(0.0001,t0+0.14); s.connect(hp); hp.connect(f1); f1.connect(gn); gn.connect(pan||A.m); s.start(t0,Math.random()); s.stop(t0+0.2); } }
{ const _at=labAudioTick; labAudioTick=function(){ _at(); const A=LABAU, L=MCS.lab; if(!A||!L||!AC) return; if(dialog||L.fighting) return; const R=LABRT, now=AC.currentTime, d=abDist(); if(!isFinite(d)) return;
    const v=Math.max(0,1-d/14);   // stomps carry far (14 tiles)
    // stomp each time it has walked a stride (fast when chasing)
    const src=L.boss||R; if(src){ if(A.px===undefined){ A.px=src.x; A.py=src.y; } A.walk=(A.walk||0)+Math.hypot(src.x-A.px,src.y-A.py); A.px=src.x; A.py=src.y;
      if(A.walk>0.55){ A.walk=0; if(v>0.02) abStomp(v*v*1.2+0.04*v); } }
    if(d<5.5&&now>(A.nextBreath||0)){ A.nextBreath=now+(d<2.5?1.9:2.4); abBreath(Math.min(1,(1-d/5.5)*1.3)); }
    if(d<9&&now>(A.nextWh||0)){ A.nextWh=now+5+Math.random()*7; if(Math.random()<0.7) abWhisper(Math.min(1,1.2-d/9)); } }; }
// ---- ROOM KEY: hidden at a RANDOM spot in Chapter 3 (rooms before the lab); new spot every new attempt / page load ----
let RKS=null;
function rkPick(force){ if(RKS&&!force) return RKS; const ch=MC_CH[3]; if(!ch) return null; const c=[];
  for(const r of [0,1,2,3]){ const m=ch.rooms[r]&&ch.rooms[r].map; if(!m) continue; for(let y=2;y<m.length-2;y++) for(let x=2;x<24;x++){ if(r===2&&x>=17) continue;
      const ok=(a,b)=>m[b]&&m[b][a]==='.'; if(ok(x,y)&&ok(x+1,y)&&ok(x-1,y)&&ok(x,y+1)&&ok(x,y-1)) c.push([r,x*16+8,y*16+12]); } }
  const p=c[Math.floor(Math.random()*c.length)]; RKS={r:p[0],x:p[1],y:p[2],n:c.length}; return RKS; }
function rkObj(r){ return {k:'roomkey',get x(){ return rkPick().x; },get y(){ return rkPick().y; },rad:14,
  show:()=>MCS.ch===3&&rkPick().r===r&&!mcFlag('got_roomkey')&&!mcFlag('boss_abomination'),
  draw:(o,X,Y)=>{ const y=Y-8+Math.round(Math.sin(T*3)*2), gl=0.25+0.2*Math.sin(T*5); g.fillStyle=`rgba(120,220,255,${gl})`; g.fillRect(X-10,y-8,20,15);
    g.fillStyle='#1a1a24'; g.fillRect(X-8,y-6,16,11); g.fillStyle='#e8eef4'; g.fillRect(X-7,y-5,14,9); g.fillStyle='#3a7ad0'; g.fillRect(X-7,y-5,14,3); g.fillStyle='#e0c040'; g.fillRect(X-5,y,4,3); g.fillStyle='#555'; g.fillRect(X+1,y+1,5,1); g.fillRect(X+1,y+3,4,1);
    if(Math.floor(T*3)%3===0){ g.fillStyle='#fff'; g.fillRect(X+7,y-8,1,3); g.fillRect(X+6,y-7,3,1); } },
  touch:(o)=>{ mcSet('got_roomkey'); fanfareSmall(); mcSave(); say(['* You found the ROOM KEY!','* A plastic lab keycard: "DEEP SEA LAB - ROOM ACCESS".','* (Swipe it at the old bunker hatch in the CORAL MAZE.)']); }}; }
if(MC_CH[3]) for(const r of [0,1,2,3]){ const rm=MC_CH[3].rooms[r]; if(rm){ rm.objs=rm.objs||[]; rm.objs.push(rkObj(r)); } }
// hatch: no ROOM KEY -> no way in (no cam computer intro)
{ const rm=MC_CH[3]&&MC_CH[3].rooms[2], h=rm&&rm.objs.find(o=>o.k==='npc'&&o.x===40&&o.y===44); if(h){ const t0=h.talk; h.talk0=t0; h.talk=(o)=>{
    if(mcFlag('got_code')&&!mcFlag('boss_abomination')&&!mcFlag('got_roomkey')){ say(['* The old BUNKER hatch. Next to the lock there is a CARD READER.','* A red light blinks: "ROOM KEY REQUIRED."','* (The ROOM KEY is hidden somewhere in this sea... it could be anywhere!)']); return; }
    return t0(o); }; } }
// ---- CARD SWIPE (Among Us style) at the lab door: drag the card through the reader at the right speed ----
let CARDSW=null;
const CS={x0:70,x1:330,y:96,ok:[0.45,1.05]};   // reader track (game px) + accepted time window (s)
function cardSwipeOpen(then){ CARDSW={t:0,cx:CS.x0-40,cy:150,drag:false,state:'wallet',msg:'PLEASE INSERT CARD',mc:'#9fe89f',then,tries:0,st:0,dragX:0,kb:0}; }
function csPtr(kind,x,y){ const C=CARDSW; if(!C) return false;
  if(kind==='down'){ if(C.state==='wallet'&&Math.abs(x-C.cx)<50&&Math.abs(y-C.cy)<40){ C.state='ready'; C.cx=CS.x0-30; C.cy=CS.y; C.msg='PLEASE SWIPE CARD'; C.mc='#9fe89f'; SFX.sel(); }
    if(C.state==='ready'&&Math.abs(y-CS.y)<50&&x<CS.x0+30){ C.drag=true; C.off=x-C.cx; C.st=0; C.started=false; } return true; }
  if(kind==='move'&&C.drag){ const nx=Math.max(CS.x0-30,Math.min(CS.x1+10,x-C.off)); if(!C.started&&nx>CS.x0){ C.started=true; C.st=C.t; } C.cx=nx; if(nx>=CS.x1){ csEnd(); } return true; }
  if(kind==='up'&&C.drag){ C.drag=false; if(C.state==='ready'&&C.started&&C.cx<CS.x1) csResult('BAD READ. TRY AGAIN.'); return true; }
  return false; }
function csEnd(){ const C=CARDSW; C.drag=false; const dt=C.t-C.st; if(dt<CS.ok[0]) csResult('TOO FAST. TRY AGAIN.'); else if(dt>CS.ok[1]) csResult('TOO SLOW. TRY AGAIN.'); else { C.state='ok'; C.msg='ACCEPTED. THANK YOU.'; C.mc='#7cff7c'; C.okT=0; beep(880,0.08,'square',0.05); setTimeout(()=>beep(1320,0.14,'square',0.05),90); } C.last=dt; }
function csResult(m){ const C=CARDSW; C.tries++; C.msg=m; C.mc='#ff6a5a'; C.cx=CS.x0-30; C.started=false; C.kb=0; beep(150,0.22,'square',0.06); }
function cardSwipeUpdate(dt){ const C=CARDSW; C.t+=dt;
  if(C.state==='ok'){ C.okT+=dt; if(C.okT>1.1){ const f=C.then; CARDSW=null; f&&f(); } return; }
  if(C.state==='wallet'){ if(pressed.a||pressed.right){ csPtr('down',C.cx,C.cy); } return; }
  // keyboard: hold RIGHT (or Z) to slide the card - it speeds up the longer you hold, so let go at the right moment... or don't stop
  const k=held.right||held.a; if(k){ if(!C.kbOn){ C.kbOn=true; C.kb=0; C.started=false; } C.kb+=dt; const v=110+330*C.kb; const nx=Math.min(CS.x1+10,C.cx+v*dt); if(!C.started&&nx>CS.x0){ C.started=true; C.st=C.t; } C.cx=nx; if(C.cx>=CS.x1) csEnd(); }
  else if(C.kbOn){ C.kbOn=false; if(C.started&&C.cx<CS.x1) csResult('BAD READ. TRY AGAIN.'); }
  if(pressed.b){ /* can't back out: the door is shut behind you */ } }
function cardSwipeDraw(){ const C=CARDSW; g.fillStyle='#07090c'; g.fillRect(0,0,VW,VH);
  // wall panel
  g.fillStyle='#2a3038'; g.fillRect(30,20,340,190); g.fillStyle='#3a424c'; g.fillRect(30,20,340,4); g.fillStyle='#1a1e24'; g.fillRect(30,206,340,4);
  for(const [x,y] of [[36,26],[358,26],[36,198],[358,198]]){ g.fillStyle='#5a646e'; g.fillRect(x,y,6,6); g.fillStyle='#22262c'; g.fillRect(x+2,y+2,2,2); }
  // LCD
  g.fillStyle='#0c140c'; g.fillRect(70,34,260,26); g.fillStyle='#16241a'; g.fillRect(72,36,256,22); txt(C.msg,200,41,C.mc,10,'center');
  // reader: slot track
  g.fillStyle='#14171c'; g.fillRect(CS.x0-40,CS.y-22,CS.x1-CS.x0+80,44); g.fillStyle='#5c6570'; g.fillRect(CS.x0-40,CS.y-22,CS.x1-CS.x0+80,10); g.fillStyle='#48505a'; g.fillRect(CS.x0-40,CS.y+12,CS.x1-CS.x0+80,10);
  g.fillStyle='#0a0b0e'; g.fillRect(CS.x0-40,CS.y-12,CS.x1-CS.x0+80,4);
  const lit=C.state==='ok'?'#40ff60':(C.mc==='#ff6a5a'&&Math.floor(T*6)%2?'#ff3030':'#802020'); g.fillStyle=lit; g.fillRect(CS.x1+24,CS.y-34,8,8); g.fillStyle=C.state==='ok'?'#40ff60':'#204020'; g.fillRect(CS.x1+12,CS.y-34,8,8);
  // card (in the slot, or in the wallet)
  const cx=Math.round(C.cx), cy=Math.round(C.cy);
  if(C.state==='wallet'){ g.fillStyle='#5a3a20'; g.fillRect(cx-46,cy-26,92,56); g.fillStyle='#704a28'; g.fillRect(cx-46,cy-26,92,6); g.fillStyle='#3a2410'; g.fillRect(cx-46,cy+24,92,6); }
  g.fillStyle='#101418'; g.fillRect(cx-31,cy-19,62,40); g.fillStyle='#e8eef4'; g.fillRect(cx-30,cy-18,60,38); g.fillStyle='#3a7ad0'; g.fillRect(cx-30,cy-18,60,10); txt('ROOM KEY',cx-26,cy-17,'#fff',7);
  g.fillStyle='#e0c040'; g.fillRect(cx-24,cy-4,10,8); g.fillStyle='#b09020'; g.fillRect(cx-24,cy,10,1); g.fillStyle='#8a8a90'; g.fillRect(cx-8,cy-3,30,2); g.fillRect(cx-8,cy+2,22,2); g.fillStyle='#c8d0d8'; g.fillRect(cx+12,cy+6,14,10);
  if(C.state==='wallet') { g.fillStyle='#704a28'; g.fillRect(cx-46,cy+6,92,24); g.fillStyle='#5a3a20'; g.fillRect(cx-46,cy+6,92,2); }
  const hint=C.state==='wallet'?(IS_TOUCH?'tap the card to take it out':'Z: take the card out'):(IS_TOUCH?'drag the card across the reader - not too fast, not too slow!':'hold RIGHT (or Z) to swipe - let it run all the way across!');
  txt(hint,200,190,'#bbb',8,'center'); if(C.last!==undefined&&C.state!=='wallet') txt(`last swipe: ${C.last.toFixed(2)}s`,360,176,'#667',7,'right'); }
// hook into the engine (same place as the cam computer) + pointer input
{ const _mu=mcUpdate; mcUpdate=function(dt){ if(CARDSW){ cardSwipeUpdate(dt); return; } return _mu(dt); }; }
{ const _md=mcDraw; mcDraw=function(){ if(CARDSW){ cardSwipeDraw(); return; } return _md(); }; }
{ const toG=e=>{ const dpr=window.devicePixelRatio||1; return [(e.clientX*dpr-ox)/scale,(e.clientY*dpr-oy)/scale]; };
  cv.addEventListener('pointerdown',e=>{ if(!CARDSW) return; const [x,y]=toG(e); if(csPtr('down',x,y)){ e.stopImmediatePropagation(); e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} } },{capture:true});
  cv.addEventListener('pointermove',e=>{ if(!CARDSW) return; const [x,y]=toG(e); if(csPtr('move',x,y)){ e.stopImmediatePropagation(); } },{capture:true});
  const up=e=>{ if(!CARDSW) return; const [x,y]=toG(e); csPtr('up',x,y); }; cv.addEventListener('pointerup',up,{capture:true}); cv.addEventListener('pointercancel',up,{capture:true}); }
// the cam computer's OPEN VIDEO now leads to the card reader on the lab door, THEN the DOOM maze starts
{ const _cu=labCamUpdate; labCamUpdate=function(dt){ const C=LABCAM; if(C&&C.mode==='pull'){ C.pt+=dt; if(C.pt>1.3){ LABCAM=null; say(['* You climb down to the LAB DOOR.','* A card reader glows next to it: "ROOM KEY - PLEASE SWIPE."'],()=>cardSwipeOpen(()=>labStart())); } return; } return _cu(dt); }; }
