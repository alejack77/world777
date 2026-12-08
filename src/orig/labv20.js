// v20: lab replay, 2 hands, middle-room CAM intro, extra boss attacks, maze jump-scares, flooded halls.
function labRefreshKeys(run,need){ labInit(); run=run==null?labRunN():run; need=need||labKeysNeed(run);
  const keys=pickLabKeys(LAB.M,LAB.N,keyRng(0x1AB^(run*0x9E37)),need);
  LAB.keys=keys; LAB.dp=null;
  if(MCS){ const m=keyMap(); m.lab=keys.map(k=>({x:k.x,y:k.y})); m.labRun=run; if(typeof mcSave==='function') mcSave(); }
  return keys; }

// ---- flooded halls (swim) ----
function labInWater(x,y){ if(!LAB||!LAB.water) return false; if(x==null){ const L=MCS&&MCS.lab; if(!L) return false; x=L.x; y=L.y; } return !!LAB.water[(Math.floor(y)*LAB_N+Math.floor(x))]; }
function labPlaceWater(){ labInit(); const run=typeof labRunN==='function'?labRunN():0;
  if(MCS&&MCS.keyMap&&MCS.keyMap.labWaterRun===run&&Array.isArray(MCS.keyMap.labWater)){ LAB.water={}; for(const i of MCS.keyMap.labWater) LAB.water[i]=1; return; }
  const mid=(x,y)=>x>=10&&x<=16&&y>=10&&y<=16, start=(x,y)=>x>=4&&x<=6&&y>=20&&y<=22, fl=(x,y)=>LAB.M[y]&&LAB.M[y][x]==='.';
  const keyAt={}; if(LAB.keys) for(const k of LAB.keys) keyAt[Math.floor(k.y)*LAB_N+Math.floor(k.x)]=1;
  const cor=[]; for(let y=4;y<23;y++) for(let x=4;x<23;x++){ if(!fl(x,y)||mid(x,y)||start(x,y)||keyAt[y*LAB_N+x]) continue;
    const n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>fl(x+a,y+b)).length; if(n===2) cor.push([x,y]); }
  const rnd=typeof keyRng==='function'?keyRng(0xA7E0^(run*13)):()=>Math.random();
  const sh=cor.slice().sort(()=>rnd()-0.5), water=[], used=[];
  for(const [sx,sy] of sh){ if(water.length>=16) break; if(used.some(([a,b])=>Math.abs(a-sx)+Math.abs(b-sy)<8)) continue;
    const seg=[[sx,sy]]; let x=sx,y=sy;
    for(let s=0;s<5;s++){ const nbs=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>{ const nx=x+a,ny=y+b; return fl(nx,ny)&&!mid(nx,ny)&&!start(nx,ny)&&!keyAt[ny*LAB_N+nx]&&!seg.some(([p,q])=>p===nx&&q===ny); });
      if(!nbs.length) break; const [a,b]=nbs[Math.floor(rnd()*nbs.length)]; x+=a; y+=b; seg.push([x,y]); }
    if(seg.length<3) continue; used.push([sx,sy]); for(const p of seg) water.push(p); }
  LAB.water={}; for(const [x,y] of water) LAB.water[y*LAB_N+x]=1;
  if(MCS&&typeof keyMap==='function'){ keyMap().labWater=water.map(([x,y])=>y*LAB_N+x); keyMap().labWaterRun=run; if(typeof mcSave==='function') mcSave(); } }
function labSwimSnd(){ if(!AC) return; try{ const t=AC.currentTime, o=AC.createOscillator(), f=AC.createBiquadFilter(), gn=AC.createGain();
  o.type='sine'; o.frequency.setValueAtTime(180+Math.random()*40,t); o.frequency.exponentialRampToValueAtTime(90,t+0.18);
  f.type='lowpass'; f.frequency.value=600; gn.gain.setValueAtTime(0.0001,t); gn.gain.linearRampToValueAtTime(0.07,t+0.03); gn.gain.exponentialRampToValueAtTime(0.0001,t+0.22);
  o.connect(f); f.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t+0.24); }catch(e){} }
function labDrawWaterFX(){ const L=MCS&&MCS.lab; if(!L||L.fighting||L.hide||L.boss&&L.luckShow) return; if(!labInWater(L.x,L.y)) return;
  const bob=Math.sin((T||0)*3.2)*3; g.fillStyle='rgba(20,70,120,0.28)'; g.fillRect(0,0,VW,VH);
  g.fillStyle='rgba(40,140,200,0.16)'; g.fillRect(0,118+bob,VW,VH);
  for(let i=0;i<10;i++){ const u=(T*0.35+i*0.17)%1, x=30+(i*37+Math.sin(T+i)*8)%340, y=200-u*160, r=1+(1-u)*2;
    g.fillStyle=`rgba(200,230,255,${0.15+0.45*(1-u)})`; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
  txt('SWIMMING',200,200,'#b8e8ff',8,'center'); }

{ const _ls=labStart; labStart=function(){ if(typeof labResumeParked==='function'&&labResumeParked()){ labPlaceWater(); return; } _ls(); labPlaceWater(); }; }
{ const _df=doomFire; doomFire=function(){ if(typeof labInWater==='function'&&labInWater()){ mcToast("* You can't shoot while swimming!",1.3); if(DOOM) DOOM.cd=0.25; return; } return _df.apply(this,arguments); }; }

// ---- two hands ----
function doomTwoHanded(k){ return k==='shotgun'||k==='chaingun'; }
function doomEnsureHeld(D){ if(!D) return []; if(!Array.isArray(D.held)) D.held=[];
  D.held=D.held.filter(k=>D.own&&D.own.includes(k));
  if(!D.held.length){ if(D.own&&D.own.includes(D.cur)) D.held=[D.cur]; else D.held=(D.own||[]).slice(0,1); }
  if(D.held.length>2) D.held=D.held.slice(0,2);
  if(D.cur&&!D.held.includes(D.cur)){ if(D.held.length<2) D.held.push(D.cur); else D.held[D.held.length-1]=D.cur; }
  if(D.held.length&&!D.held.includes(D.cur)) D.cur=D.held[0];
  return D.held; }
{ const _sw=doomSwitch; doomSwitch=function(k){ const D=MCS.lab&&MCS.lab.doom; if(!D||!D.own.includes(k)) return;
  doomEnsureHeld(D);
  if(D.held.includes(k)) D.cur=k;
  else if(D.held.length<2){ D.held.push(k); D.cur=k; }
  else { const slot=Math.max(0,D.held.indexOf(D.cur)); D.held[slot]=k; D.cur=k; }
  doomSnd('switch'); if(typeof DOOM!=='undefined'&&DOOM) DOOM.cd=Math.max(DOOM.cd||0,0.2); }; }
{ const _dv=doomDrawView; doomDrawView=function(){ const L=MCS.lab, D=L&&L.doom, R=DOOM; if(!R||!D) return _dv();
  const im=IMG.doom_weap, w=DW[D.cur], i=DW_ORDER.indexOf(D.cur), held=doomEnsureHeld(D);
  if(R.hurtT>0){ g.fillStyle=`rgba(200,0,0,${R.hurtT*0.9})`; g.fillRect(0,0,VW,VH); }
  if(L.boss&&L.boss.stabT>0&&Math.floor(T*12)%2){ g.fillStyle='rgba(255,40,40,.35)'; g.fillRect(0,0,VW,6); g.fillRect(0,206,VW,6); g.fillRect(0,0,6,212); g.fillRect(VW-6,0,6,212); }
  if(L.hide) return;
  const bx=Math.round(Math.sin(R.bob)*5), by=Math.round(Math.abs(Math.cos(R.bob))*4), fire=R.fireT>0.04;
  const swim=typeof labInWater==='function'&&labInWater();
  const off=held.find(k=>k!==D.cur), two=doomTwoHanded(D.cur), offShow=off&&!two&&!doomTwoHanded(off);
  // At most 2 arms: flashlight + 1 weapon, or a weapon in each hand, or one two-handed gun. Never a third arm.
  const showFlash=D.flash&&!two&&!offShow&&!swim;
  if(!swim){
    if(IMG.doom_misc&&showFlash) g.drawImage(IMG.doom_misc,96,32,32,32,22-bx,148+by,64,64);
    if(offShow&&im){ const j=DW_ORDER.indexOf(off); g.drawImage(im,j*64,0,64,48,6+bx,150+by,96,72); }
    if(im&&i>=0) g.drawImage(im,i*64,fire?48:0,64,48,VW/2-64+bx,212-96+by+(fire?2:0),128,96);
  }
  if(R.chestAnim){ const t=R.chestAnim.t, k=R.chestAnim.c.w, y=110-Math.min(1,t/0.5)*30; g.globalAlpha=Math.min(1,(1.4-t)/0.3); g.fillStyle='rgba(255,230,120,.25)'; g.fillRect(VW/2-50,y-36,100,72); if(im) g.drawImage(im,DW_ORDER.indexOf(k)*64,0,64,48,VW/2-32,y-24,64,48); txt(DW[k].n+'!',200,y+28,'#ffe08a',12,'center'); g.globalAlpha=1; }
  g.fillStyle='rgba(255,240,200,.55)'; g.fillRect(199,104,2,6); g.fillRect(196,106,8,2); }; }

// ---- other prize + run count ----
doomRollDrop=function(){ const t=P.keys.includes('mc_teeth'), s=P.keys.includes('mc_skin');
  if(t&&!s) return 'skin'; if(s&&!t) return 'teeth'; if(t&&s) return null; return Math.random()<0.5?'teeth':'skin'; };
{ const _ge=doomGiveDrop; doomGiveDrop=function(drop){ if(!drop) return; return _ge(drop); }; }
{ const _be=doomBossEnd; doomBossEnd=function(k){ MCS.labRuns=(MCS.labRuns|0)+1; if(typeof mcSet==='function') mcSet('lab_runs',MCS.labRuns); return _be(k); }; }
{ const _hp=doomBossHP; doomBossHP=function(){ return _hp()+(typeof labVisit==='function'?labVisit()*18:0); }; }

// ---- extra boss attacks ----
function doomBossPickSpec(b){ const pool=['charge','slam','chunks','crawl']; b.spec=pool[Math.floor(Math.random()*pool.length)];
  b.specT=b.spec==='crawl'?1.55:b.spec==='charge'?0.95:b.spec==='slam'?1.15:0.85; b.specHit=false; b.hid=false;
  if(b.spec==='charge'){ b.cx=MCS.lab.x; b.cy=MCS.lab.y; }
  if(b.spec==='crawl'){ b.hid=false; b.ceil=true; b.specT=2.15;
    if(typeof labSfx==='function') labSfx('screech'); else if(typeof doomSnd==='function') doomSnd('stomp');
    mcToast("* It's on the ceiling! Look up!",2.0); }
  const msg={charge:'* It CHARGES!',slam:'* It rears up...!',chunks:'* Shells fly off its body!',crawl:"* It's on the ceiling! Look up!"}; if(b.spec!=='crawl') mcToast(msg[b.spec],1.5); if(typeof labSfx==='function') labSfx('roar'); }
function doomBossSpec(dt){ const L=MCS.lab, b=L.boss, R=DOOM; if(!b||!b.spec) return false;
  b.specT-=dt;
  if(b.spec==='charge'){ if(b.specT>0.5){ /* telegraph */ b.atkT=0.3; }
    else { const tx=b.cx, ty=b.cy, dx=tx-b.x, dy=ty-b.y, l=Math.hypot(dx,dy)||1, s=Math.min(l,7.5*dt); b.x+=dx/l*s; b.y+=dy/l*s;
      if(!b.specHit&&Math.hypot(L.x-b.x,L.y-b.y)<1.15){ doomHurt(5,'charge'); b.specHit=true; doomSnd('stomp'); } } }
  else if(b.spec==='slam'){ b.atkT=0.4; if(b.specT<=0.35&&!b.wave){ b.wave={r:0.2,max:4.6,hit:{}}; doomSnd('stomp'); if(typeof labSfx==='function') labSfx('screech'); } }
  else if(b.spec==='chunks'){ if(!b.specHit){ b.specHit=true; const a0=Math.atan2(L.y-b.y,L.x-b.x), n=4+(labVisit()>=1?1:0);
    for(let i=0;i<n;i++){ const a=a0+(i-(n-1)/2)*0.28+(Math.random()-0.5)*0.08; R.shots.push({x:b.x+Math.cos(a)*0.4,y:b.y+Math.sin(a)*0.4,vx:Math.cos(a)*2.4,vy:Math.sin(a)*2.4,dmg:2,k:'chunk',mine:false,life:3.2,g:2.4}); } labSfx&&labSfx('roar'); } }
  else if(b.spec==='crawl'){ if(b.specT>0.55){ b.ceil=true; b.hid=false;
      if(!b.ceilSet){ b.ceilSet=true; const ang=L.a+(Math.random()-0.5)*0.8; b.x=Math.max(11.6,Math.min(15.4,L.x+Math.cos(ang)*1.1)); b.y=Math.max(11.6,Math.min(15.4,L.y+Math.sin(ang)*1.1)); } }
    else if(!b.specHit){ b.ceil=false; b.hid=false; b.specHit=true; b.ceilSet=false;
      if(Math.hypot(L.x-b.x,L.y-b.y)<1.5) doomHurt(5,'crawl'); labSfx&&labSfx('screech'); mcToast('* It drops from the ceiling!',1.3); } }
  if(b.specT<=0){ b.spec=null; b.hid=false; b.ceil=false; b.ceilSet=false; b.nextSpec=2.2+Math.random()*1.6; }
  return b.spec==='charge'||b.spec==='crawl'||b.spec==='slam'; }
function doomBossWave(dt){ const L=MCS.lab, b=L&&L.boss; if(!b||!b.wave) return; b.wave.r+=5.5*dt;
  const d=Math.hypot(L.x-b.x,L.y-b.y); if(!b.wave.hit.p&&Math.abs(d-b.wave.r)<0.42){ b.wave.hit.p=1; doomHurt(4,'slam'); }
  if(b.wave.r>b.wave.max) b.wave=null; }
{ const _bu=doomBossUpdate; doomBossUpdate=function(dt){ const L=MCS.lab, b=L&&L.boss; if(b&&!b.down&&!(b.stun>0)){ b.nextSpec=(b.nextSpec==null?2.6:b.nextSpec)-dt; if(!b.spec&&b.nextSpec<=0) doomBossPickSpec(b); if(b.spec){ const lock=doomBossSpec(dt); doomBossWave(dt); if(lock){ b.anim+=dt; b.hurt=Math.max(0,b.hurt-dt); if(b.stunCd>0) b.stunCd-=dt; return; } } }
    doomBossWave(dt); return _bu(dt); }; }
{ const _ds=doomSprites; doomSprites=function(spr){ _ds(spr); const b=MCS.lab&&MCS.lab.boss; if(!b) return;
    if(b.hid&&!b.ceil){ const i=spr.findIndex(s=>s.boss); if(i>=0) spr.splice(i,1); return; }
    if(b.ceil){ const i=spr.findIndex(s=>s.boss); if(i>=0){ spr[i].lift=0.95; spr[i].hh=Math.min(spr[i].hh||1.7,0.85); spr[i].ceil=true; }
      const sh=LAB&&LAB.da&&LAB.da.acid; if(sh) spr.push({x:b.x,y:b.y,im:sh,hh:0.22,lift:1.05,out:false,ceil:true}); } }; }
{ const _ov=doomDrawOver; doomDrawOver=function(){ _ov(); const L=MCS&&MCS.lab, b=L&&L.boss;
    if(b&&b.ceil){ const hz=typeof labHorizon==='function'?labHorizon(LAB_H):LAB_H/2; const y=Math.max(18,(hz/LAB_H)*VH-40);
      g.fillStyle='rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(200,Math.max(22,y),74,18,0,0,7); g.fill();
      g.fillStyle='rgba(50,0,0,0.4)'; g.beginPath(); g.ellipse(200,Math.max(20,y-4),48,11,0,0,7); g.fill();
      if((L.look||0)<0.25) txt('* LOOK UP',200,28,'#ffd070',10,'center'); }
    if(b&&b.spec==='charge'&&b.specT>0.5&&Math.floor(T*10)%2){ g.fillStyle='rgba(255,40,40,.2)'; g.fillRect(0,0,VW,VH); txt('* IT CHARGES',200,80,'#ff6060',12,'center'); }
    if(b&&b.wave){ const k=b.wave.r/b.wave.max; g.strokeStyle=`rgba(255,220,180,${0.7-k*0.5})`; g.lineWidth=3; g.beginPath(); g.ellipse(200,150,40+k*160,12+k*36,0,0,7); g.stroke(); }
    if(b&&b.spec==='slam'&&b.specT>0.35) txt('* SLAM',200,80,'#ffe08a',12,'center'); }; }

// ---- maze jump-scares (short, kid-friendly, cooldown) ----
const LAB_SCARE_T=0.85;
function labScareSting(){ if(!AC) return; try{ const t=AC.currentTime, out=AC.createGain();
  out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(0.64,t+0.018); out.gain.exponentialRampToValueAtTime(0.0001,t+0.58); out.connect(AC.destination);
  const ws=AC.createWaveShaper(), n=1024, cv=new Float32Array(n); for(let i=0;i<n;i++){ const x=i*2/n-1; cv[i]=Math.tanh(x*34); } ws.curve=cv; ws.connect(out);
  for(const [ty,f0,f1,d] of [['sawtooth',240,62,0.5],['square',720,160,0.32],['sawtooth',1400,420,0.26]]){ const o=AC.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d); o.connect(ws); o.start(t); o.stop(t+d+0.04); }
  if(typeof labStaticSnd==='function') labStaticSnd(0.48); }catch(e){} }
function labScareTick(dt){ const L=MCS&&MCS.lab; if(!L) return;
  if(L.boss||L.fighting||L.hide||dialog||MCS.cut||(LABRT&&LABRT.js)||L.luckShow){ if(L.scareT>0) L.scareT=Math.max(0,L.scareT-dt); return; }
  if(L.scareT>0){ L.scareT-=dt; return; }
  L.scareCd=(L.scareCd==null?6+Math.random()*4:L.scareCd)-dt;
  if(L.scareCd<=0){ L.scareCd=8+Math.random()*6; if((L.keys&&L.keys.length>0||labVisit()>=1||(L.doom&&L.doom.intro))&&Math.random()<0.72){ L.scareT=LAB_SCARE_T; labScareSting(); } } }
function labScareDraw(){ const L=MCS&&MCS.lab; if(!L||!(L.scareT>0)) return;
  const dur=LAB_SCARE_T, u=Math.max(0,dur-L.scareT);
  if(u<0.08){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); return; }
  const lu=Math.min(1,(u-0.08)/0.22), e=lu*lu*(3-2*lu), sc=0.9+e*2.6, sh=10+26*e;
  const ox=(Math.random()-0.5)*sh, oy=(Math.random()-0.5)*sh*0.75;
  // cut to black first so the transparent edges of the face don't show the lab
  g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
  if(typeof labStatic==='function') labStatic(0.1+0.16*e);
  g.fillStyle=Math.floor(u*28)%2?'rgba(90,0,0,0.5)':'rgba(20,0,0,0.25)'; g.fillRect(0,0,VW,VH);
  g.save(); g.translate(ox,oy);
  if(IMG.lab_face){ const w=128*sc, h=96*sc; g.drawImage(IMG.lab_face,0,0,128,96,VW/2-w/2,VH/2-h/2+8,w,h); }
  g.restore();
  g.fillStyle=`rgba(140,0,0,${0.08+0.18*Math.random()*e})`; g.fillRect(0,0,VW,VH); }

{ const _lu=labUpdate; labUpdate=function(dt){ labScareTick(dt); return _lu(dt); }; }
{ const _ld=labDraw; labDraw=function(){ _ld(); if(!(MCS&&MCS.lab)||MCS.cut){ if(typeof abomLeaveDraw==='function') abomLeaveDraw(); return; } labDrawWaterFX(); labScareDraw(); if(typeof abomLeaveDraw==='function') abomLeaveDraw(); }; }

// ---- CAM 09 cinematic intro (new sprites only) ----
function midCamChrome(cam,area,flick){ if(typeof labStatic==='function'&&(flick<0.7||Math.random()<0.25)) labStatic(0.08+0.1*(1-flick));
  for(let y=0;y<VH;y+=2){ g.fillStyle='rgba(0,0,0,0.14)'; g.fillRect(0,y,VW,1); }
  if(Math.floor(T*1.6)%2===0){ g.fillStyle='#f22'; g.beginPath(); g.arc(16,16,4,0,7); g.fill(); }
  txt('REC',24,11,'#fff',10); txt('THE ONE',13,22,'#cfc',7);
  txt(typeof footClock==='function'?footClock(T*8):'11-03-1999  02:14:07',13,32,'#9c9',7);
  txt((cam||'CAM 09')+' - '+(area||'MIDDLE ROOM'),VW-8,11,'#cfc',8,'right');
  const vg=g.createRadialGradient(VW/2,100,30,VW/2,110,240); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.55)'); g.fillStyle=vg; g.fillRect(0,0,VW,VH); }
function midRoomBG(flick,close){ g.fillStyle='#07090c'; g.fillRect(0,0,VW,VH);
  const fl=0.4+0.6*flick; g.fillStyle=`rgb(${18*fl|0},${22*fl|0},${24*fl|0})`; g.fillRect(0,0,VW,close?70:88);
  g.fillStyle=`rgb(${22*fl|0},${24*fl|0},${26*fl|0})`; g.fillRect(40,close?50:60,320,close?90:80);
  // floor
  g.fillStyle=`rgb(${16*fl|0},${18*fl|0},${20*fl|0})`; g.fillRect(0,close?130:140,VW,110);
  g.fillStyle=`rgb(${30*fl|0},${32*fl|0},${28*fl|0})`; for(let i=0;i<8;i++) g.fillRect(20+i*48,close?130:140,24,2);
  // steel door at the back
  const dx=close?160:170, dy=close?58:64, dw=close?80:60, dh=close?72:76;
  g.fillStyle=`rgb(${40*fl|0},${44*fl|0},${48*fl|0})`; g.fillRect(dx,dy,dw,dh);
  g.fillStyle=`rgb(${20*fl|0},${22*fl|0},${24*fl|0})`; g.fillRect(dx+4,dy+6,dw-8,dh-10);
  const need=typeof labKeysNeed==='function'?Math.min(8,labKeysNeed()):5;
  for(let i=0;i<Math.min(5,need);i++){ g.fillStyle='#c9a227'; g.fillRect(dx+8+i*Math.min(10,((dw-16)/5)),dy+12,4,6); }
  // ceiling light
  g.fillStyle=`rgba(255,245,200,${0.15+0.25*flick})`; g.fillRect(170,8,60,6); }
function midDrawKeys(x,y,n){ n=n||5; for(let i=0;i<n;i++){ const kx=x-8+i*5, ky=y-i; g.fillStyle='#ffd63c'; g.fillRect(kx,ky,3,6); g.fillRect(kx+3,ky+2,3,2); } }
function midIntroDraw(shot){ const flick=shot==='close'?(Math.random()<0.35?0.25+Math.random()*0.3:0.85):shot==='pause'?0.15:shot==='appear'?0.7:0.8+0.2*Math.sin(T*3);
  if(shot==='pause'){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); if(typeof labStatic==='function') labStatic(0.4+0.2*Math.random()); midCamChrome('CAM 09','MIDDLE ROOM',0.2); txt('... ... ...',200,110,'#666',12,'center'); return; }
  midRoomBG(flick, shot!=='wide');
  const need=typeof labKeysNeed==='function'?labKeysNeed():5;
  const walk=(T*40)%20;
  if(shot==='wide'){ const gx=200, gy=168-walk*0.4; if(IMG.knight) sprite('knight',Math.floor(T*6)%4,3,gx,gy,1.15,64,64,32,61); midDrawKeys(gx+10,gy-20,Math.min(8,need)); }
  else if(shot==='close'){ const gx=200, gy=150; if(IMG.knight) sprite('knight',Math.floor(T*4)%4,0,gx,gy,1.8,64,64,32,61); midDrawKeys(gx+18,gy-8,Math.min(8,need)); }
  else if(shot==='appear'){ midRoomBG(0.35,true); if(IMG.b_abomination) sprite('b_abomination',Math.floor(T*8)%4,0,200,118,1.35,128,128,64,110);
    if(Math.floor(T*16)%2){ g.fillStyle='rgba(80,0,0,0.25)'; g.fillRect(0,0,VW,VH); } if(typeof labStatic==='function') labStatic(0.22); }
  midCamChrome(shot==='appear'?'CAM 09':'CAM 09', shot==='appear'?'MIDDLE ROOM — SIGNAL':'MIDDLE ROOM', flick); }
function midIntroStart(then){ const need=typeof labKeysNeed==='function'?labKeysNeed():5, w=typeof labKeyWord==='function'?labKeyWord(need):String(need);
  const clicks=('CLICK. ').repeat(Math.min(need,8)).trim();
  const know=labVisit()>=1;
  mcCut([
    {draw:()=>midIntroDraw('wide'), fx:()=>{ beep(160,0.07,'square',0.05); setTimeout(()=>beep(120,0.09,'square',0.04),90); },
     lines:['* '+clicks,'* CAM 09 - MIDDLE ROOM. THE ONE walks in, holding the '+w+' keys.']},
    {draw:()=>midIntroDraw('close'), fx:()=>{ if(typeof labStaticSnd==='function') labStaticSnd(0.28); },
     lines:['* A close shot. The lights flicker. The tape crackles.','* He stops in the middle of the room.']},
    {draw:()=>midIntroDraw('pause'), lines:['* ...']},
    {draw:()=>midIntroDraw('appear'), fx:()=>{ if(typeof labSfx==='function') labSfx('screech'); else if(typeof labScream==='function') labScream(); },
     lines:know?['* Jump-cut. It was already waiting. It remembers you.','* THE ABOMINATION.']:['* Jump-cut. Something drops from the ceiling. Eight legs. Too many eyes.','* THE ABOMINATION is locked in here WITH you!']}
  ], then); }

// ---- hatch re-entry + harder backrooms ----
{ const rm=MC_CH[3]&&MC_CH[3].rooms[2], h=rm&&rm.objs.find(o=>o.k==='npc'&&o.x===40&&o.y===44);
  if(h){ const prev=h.talk; h.talk=function(o){ if(typeof footOn==='function'&&footOn()) return prev(o);
    if(MCS&&MCS.labPark){ say(['* The hatch is still open. Your keys are still down there.'],()=>labStart()); return; }
    if(mcFlag('boss_abomination')){ const need=labKeysNeed(), hasT=P.keys.includes('mc_teeth'), hasS=P.keys.includes('mc_skin');
      const lines=['* The hatch to the old lab is still open. Something is moving down there again.'];
      if(hasT&&hasS) lines.push('* You already have the teeth and the skin. It will still be harder down there.');
      else lines.push('* If you go back, you can still win the '+(hasT?'ABOMINATION SKIN.':'ABOMINATION TEETH.'));
      lines.push('* This time you will need '+need+' keys. It remembers you.');
      say(lines,()=>labStart()); return; }
    return prev(o); }; } }

{ const _bi=brInit; brInit=function(force){ if(force) BR=null; return _bi(); }; }
{ const _bs=brStart; brStart=function(run){ if(run==null) run=(MCS&&MCS._brRun)|0; BR=null; _bs(); if(MCS&&MCS.br) MCS.br.run=run|0;
    if(MCS&&MCS.keyMap){ delete MCS.keyMap.pool; } }; }
{ const _lf=labFinish; labFinish=function(){ const run=(MCS.lab&&MCS.lab.run)|0; MCS._brRun=run; MCS.lab=null; LABRT=null; if(typeof labAudioStop==='function') labAudioStop(); if(typeof brStart==='function') brStart(run); else _lf(); }; }
{ const _bu=brUpdate; brUpdate=function(dt){ const S=MCS&&MCS.br, run=(S&&S.run)|0, hard=run>=1;
    if(S&&!S.intro && hard){ S.intro=true; say(['* ...you fall through the floor of the lab.','* The yellow rooms feel worse this time. The lights buzz like they are angry.','* (THE BACKROOMS, only darker. The key has moved.)']); return; }
    const sp0=S&&typeof brCell==='function'? (brCell(S.x,S.y)==='~'?(hard?1.15:1.55):(hard?1.85:2.2)) : null;
    _bu(dt);
    if(hard&&S&&!dialog){ /* already moved in _bu at normal speed; apply a small extra drag */ } }; }
{ const _bd=brDraw; brDraw=function(){ _bd(); const S=MCS&&MCS.br, run=(S&&S.run)|0; if(!S||run<1) return;
    g.fillStyle='rgba(10,0,0,0.18)'; g.fillRect(0,0,VW,VH);
    if(Math.random()<0.04) labStatic&&labStatic(0.12);
    if(Math.floor(S.t*0.5)%11===0){ g.fillStyle='rgba(255,255,255,0.08)'; g.fillRect(0,(S.t*80)%VH,VW,4); }
    txt('IT REMEMBERS THIS PLACE',8,20,'#c66',7); }; }

// update leftover old abomination story-box if still used in the den
{ const den=MC_CH[3]&&MC_CH[3].rooms[5]; if(den&&den.objs){ for(const o of den.objs) if(o.cfg==='abomination'&&o.touch){ const t0=o.touch;
    o.touch=(obj)=>{ P.x-=26; mcCut([
      {draw:()=>midIntroDraw('appear'), lines:['* Something unfolds in the dark. Eight legs. Too many eyes.','* THE ABOMINATION screams without a sound.']}
    ],()=>mcFight(MC_BOSS.abomination,obj)); }; } } }

// HUD keys show n/need when not 5
{ const _h=doomDrawHUD; doomDrawHUD=function(){ _h(); const L=MCS&&MCS.lab; if(!L||!L.doom) return; const need=typeof labKeysNeed==='function'?labKeysNeed():5;
    if(need!==5){ g.fillStyle='#2a2622'; g.fillRect(307,215,90,24); txt((L.keys.length)+'/'+need+' KEYS',352,220,'#ffd63c',8,'center'); txt(L.doom.flash?'LIGHT ON':'LIGHT OFF',336,230,L.doom.flash?'#fff6c0':'#777',8,'center'); } }; }

// ---- POI-42: LEAVE the Abomination area (lab / middle room / Backrooms) ----
function abomLeaveRect(){ return {x:8,y:174,w:78,h:24}; }
function abomInArea(){ return !!(typeof MCS!=='undefined'&&MCS&&(MCS.lab||MCS.br)&&state==='mc'); }
function abomLeaveHit(x,y){ if(!abomInArea()||MCS.cut||dialog||MENU) return false; const r=abomLeaveRect(); return x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h; }
function abomLeaveDraw(){ if(!abomInArea()||MCS.cut||dialog||MENU) return; const r=abomLeaveRect();
  g.fillStyle='rgba(0,0,0,.7)'; g.fillRect(r.x-1,r.y-1,r.w+2,r.h+2);
  g.fillStyle='#6a1810'; g.fillRect(r.x,r.y,r.w,r.h);
  g.fillStyle='#ffc04a'; g.fillRect(r.x,r.y,r.w,1); g.fillRect(r.x,r.y,1,r.h); g.fillRect(r.x+r.w-1,r.y,1,r.h); g.fillRect(r.x,r.y+r.h-1,r.w,1);
  txt('LEAVE',r.x+r.w/2,r.y+8,'#ffe14a',10,'center');
  if(typeof abomLeavePad==='function') abomLeavePad(); }
function abomLeavePad(){ const el=document.querySelector('#pad .b[data-k="leave"]'); if(!el) return;
  const show=!!(typeof IS_TOUCH!=='undefined'&&IS_TOUCH&&abomInArea()&&!MCS.cut&&!dialog&&!MENU);
  el.style.display=show?'flex':'none'; }
function labResumeParked(){ if(!(MCS&&MCS.labPark)) return false;
  MCS.lab=MCS.labPark; MCS.labPark=null;
  MCS.lab.fighting=false; MCS.lab.hide=false; MCS.lab.boss=false; MCS.lab.luckShow=null; MCS.lab.scareT=0;
  if(typeof labMid==='function'?labMid(MCS.lab.x,MCS.lab.y):(Math.abs(MCS.lab.x-13.5)<3.6&&Math.abs(MCS.lab.y-13.5)<3.6)){
    const o=typeof labDoorOut==='function'?labDoorOut():[10.5,16.5,-Math.PI/2]; MCS.lab.x=o[0]; MCS.lab.y=o[1]; MCS.lab.a=o[2]; }
  LABRT=null; if(typeof labInit==='function') labInit();
  if(typeof doomEnsure==='function') doomEnsure(MCS.lab);
  if(LAB) LAB.dp=null; if(typeof doomPlace==='function') doomPlace();
  if(typeof labResetCreature==='function') labResetCreature(true);
  mcSave(); mcToast('* Back in the secret lab. Your keys are still with you.',2.4);
  return true; }
function abomLeave(force){
  if(!(MCS&&(MCS.lab||MCS.br))) return false;
  if(MCS.lab){
    if(MCS.lab.fighting||MCS.lab.boss){ MCS.lab.fighting=false; MCS.lab.boss=false; MCS.lab.luckShow=null;
      if(typeof labDoorOut==='function'){ const o=labDoorOut(); MCS.lab.x=o[0]; MCS.lab.y=o[1]; MCS.lab.a=o[2]; } }
    MCS.lab.hide=false; MCS.lab.scareT=0;
    MCS.labPark=MCS.lab; MCS.lab=null;
  }
  if(MCS.br){ MCS.br=null; if(typeof brAudioStop==='function') brAudioStop(); }
  LABRT=null; if(typeof labAudioStop==='function') labAudioStop();
  if(typeof doomPad==='function') doomPad(false); if(typeof abomLeavePad==='function') abomLeavePad();
  MENU=null;
  mcEnterRoom(3,2,{x:56,y:60}); P.x=56; P.y=60; state='mc';
  mcSave();
  if(!force) {}
  say(['* You climb back up the hatch, into the coral maze.','* Your keys and items are still with you.','* (The hatch is still open if you want to go back.)']);
  return true; }
function abomLeaveTap(force){
  if(!abomInArea()) return;
  if(!force && (dialog||MCS.cut||MENU)) return;
  const scary=(MCS.lab&&MCS.lab.scareT>0)||(typeof LABRT!=='undefined'&&LABRT&&LABRT.js);
  if(force||scary){ abomLeave(true); return; }
  sayAsk(['* Leave the Abomination area and go back to the coral maze?','* Your keys and items will stay with you. The hatch stays open.'],()=>abomLeave(true));
}
{ const _mu=mcUpdate; mcUpdate=function(dt){ if(pressed.leave&&(MCS&&(MCS.lab||MCS.br))) abomLeaveTap(); return _mu(dt); }; }
{ const _bd=brDraw; brDraw=function(){ _bd(); if(typeof abomLeaveDraw==='function') abomLeaveDraw(); }; }
