// ======================= v116: THE ABOMINATION is MUCH harder + PHASE 2 =======================
// Phase 1 (the first-person lab fight): 3x HP, the guns hurt it less (the chaingun most), and the stun is short.
// When the whole red bar is empty it is NOT dead: cutscene -> it falls, eyes turn PURPLE, it stands up, WINGS split out of its back,
// it breaks the walls around the middle room (the fight opens into the big lab maze), five MINIONS crawl out of the vents.
// Phase 2: TWO full bars (each = the whole phase-1 bar), CANNOT be stunned, throws TOXIC WASTE, flies after you, dives,
// and calls five more minions when the second bar starts. New boss music (original chiptune-rock, procedural Web Audio).
// New art: newassets/abom_p2_v116.png (192x192 frames, 4x4) from mc/art_abom_p2_v116.py - the original abom sprites are untouched.
// To extend phase 2: add an attack to ABOM116.ATTACKS (name -> {tel,fire(b,L,R),dur}) and a line to ABOM116.TAUNTS.
const ABOM116={HP_MUL:3, BARS:2, STUN_MAX:1.1, STUN_CD_MIN:11, AMMO_BOX:25,
  RESIST:{pistol:0.9,shotgun:0.75,chaingun:0.6,nailgun:0.65,leaf:1},
  TAUNTS:[['"My toxic waste never runs out!"'],['"You cannot STUN me.','You cannot STOP me."'],['"Run, little knight. RUN!"'],['"Your tiny gun only tickles."'],['"The whole lab glows for ME."'],['"I am not sleeping anymore..."']],
  shake:0, flash:0, bn:null, tip:null, n:0, wallQ:null};
(function(){
const A=ABOM116;
const lab=()=>{ const L=(typeof MCS!=='undefined'&&MCS)?MCS.lab:null; return L; };
const bossOf=()=>{ const L=lab(); return L&&L.boss; };
function banner(lines,col,hold){ A.bn={lines:Array.isArray(lines)?lines:[lines],t:0,hold:hold||2.6,col:col||'#e6c8ff'}; }
function tip(t,sec){ A.tip={t:sec||1.1,txt:t}; }
function mkMinions(n){ const R=DOOM; if(!R||DOOM_PEACE) return 0; let made=0;
  const spots=[[11.5,11.5],[15.5,11.5],[11.5,15.5],[15.5,15.5],[13.5,9.5],[13.5,17.5],[9.5,13.5],[17.5,13.5]];
  for(const [sx,sy] of spots){ if(made>=n) break; let x=sx,y=sy;
    if(!labInside(x,y)){ let best=null,bd=9; for(let oy=-3;oy<=3;oy++) for(let ox=-3;ox<=3;ox++){ const fx=Math.floor(sx)+ox+0.5, fy=Math.floor(sy)+oy+0.5; if(labInside(fx,fy)){ const d=Math.hypot(fx-sx,fy-sy); if(d<bd){ bd=d; best=[fx,fy]; } } } if(!best) continue; [x,y]=best; }
    R.imps.push({i:3000+(A.n++),x,y,hx:x,hy:y,hp:3,mode:'chase',t:0,atk:1.8+Math.random()*1.2,hurt:0,path:[],think:0,anim:Math.random()*3,minion:true}); made++; }
  if(made){ doomSnd('impsee'); labSfx&&labSfx('screech'); }
  return made; }
// ---------- art ----------
{ const _da=doomArt; doomArt=function(){ const a=_da(); if(a&&!a.p2116){ const f=abFrames('abom_p2_v116',192,192,4,4); if(f) a.p2116=f; }
    if(a&&!a.toxic){ a.toxic=doomBlob(10,[46,214,70],[206,255,120]); a.toxic.glow=true; } return a; }; }
// ---------- HP, resistance, stun ----------
{ const _hp=doomBossHP; doomBossHP=function(){ return Math.round(_hp()*A.HP_MUL); }; }
{ const _dd=doomDamage; doomDamage=function(t,d){ const L=lab(), b=L&&L.boss;
    if(t&&t.k==='boss'&&b){ if(b.tf||b.down) return;
      d=d*(A.RESIST[L.doom&&L.doom.cur]||1); b.hp=Math.max(0,b.hp-d); b.hurt=0.15; doomSnd('bosshit');
      if(b.p2){ b.stun=0; b.stunCd=1e9; if(!(A.immuneT>0)){ A.immuneT=7; tip('* IT CANNOT BE STUNNED!',1.3); } }
      else if(!b.stun&&!(b.stunCd>0)){ b.stun=Math.min(A.STUN_MAX,labStunTime()); b.stunCd=Math.max(A.STUN_CD_MIN,labStunCd()); if(typeof labStunSnd==='function') labStunSnd(); mcToast('* The shot STUNS it!',1.4); }
      if(b.hp<=0) doomBossDown(); return; }
    return _dd(t,d); }; }
{ const _dt=doomTargets; doomTargets=function(){ const T0=_dt(), b=bossOf(); return (b&&b.tf)?T0.filter(t=>t.k!=='boss'):T0; }; }
{ const _dh=doomHurt; doomHurt=function(n,src){ const b=bossOf(); if(b&&b.tf) return; return _dh(n,src); }; }
{ const _tk=doomTake; doomTake=function(k){ const L=lab();
    if(k==='bullets'&&L&&L.boss&&L.doom){ const D=L.doom; if(D.ammo.bullets>=DAM_MAX.bullets) return false; D.ammo.bullets=Math.min(DAM_MAX.bullets,D.ammo.bullets+A.AMMO_BOX); doomSnd('pick'); mcToast('* Picked up '+A.AMMO_BOX+' BULLETS.',1.4); return true; }
    return _tk(k); }; }
// ---------- phase change ----------
{ const _bd=doomBossDown; doomBossDown=function(){ const L=lab(), b=L&&L.boss;
    if(b&&!b.p2&&!b.tf){ tfStart(b); return; }
    if(b&&b.p2){ banner(['"No... not like this...','The waste... was supposed to keep me alive..."'],'#e6c8ff',3); musStop(); }
    return _bd(); }; }
function tfStart(b){ b.tf=true; b.tfT=0; b.tfEv={}; b.hp=0; b.stun=0; b.stunCd=1e9; b.spec=null; b.ceil=false; b.hid=false; b.wave=null; b.atkT=0; b.stabT=0; b.at=null; DOOM.shots=[];
  for(const m of DOOM.imps) if(m.boss||m.minion) m.hp=0; labSfx&&labSfx('roar'); mcSave(); }
function wallList(){ const M=LAB.M, out=[]; for(let y=4;y<=22;y++) for(let x=4;x<=22;x++){ const c=M[y][x]; if((c==='w'||c==='E')&&Math.hypot(x+0.5-13.5,y+0.5-13.5)<=6.4) out.push([x,y,c]); } return out; }
function wallsStart(instant){ if(LAB.abomOrig116) return; const list=wallList(); LAB.abomOrig116=list.map(a=>a.slice());
  list.sort((a,b)=>Math.hypot(a[0]-13.5,a[1]-13.5)-Math.hypot(b[0]-13.5,b[1]-13.5)); A.wallQ=list; A.wallAcc=0;
  if(instant){ for(const [x,y] of list) LAB.M[y][x]='.'; A.wallQ=[]; } }
function wallsTick(dt){ if(!A.wallQ||!A.wallQ.length) return; A.wallAcc+=dt*30; let n=0; while(A.wallAcc>=1&&A.wallQ.length){ A.wallAcc--; const [x,y]=A.wallQ.shift(); LAB.M[y][x]='.'; if(n++%6===0) doomSnd('stomp'); if(n%4===0) doomSnd('glass'); } A.shake=Math.max(A.shake,0.55); }
function wallsRestore(force){ if(!LAB||!LAB.abomOrig116) return; const L=lab(); const cells=LAB.abomOrig116;
  if(!force&&L){ const px=Math.floor(L.x), py=Math.floor(L.y); if(cells.some(([x,y])=>Math.abs(x-px)<=0&&Math.abs(y-py)<=0)) return; }
  for(const [x,y,c] of cells) LAB.M[y][x]=c; LAB.abomOrig116=null; A.wallQ=null; }
{ const _st=doomBossStart; doomBossStart=function(){ wallsRestore(true); A.immuneT=0; A.shake=0; A.flash=0; A.bn=null; musStop(); _st(); }; }
{ const _bu=doomBossUpdate; doomBossUpdate=function(dt){ const L=lab(), b=L&&L.boss;
    if(b&&!b.down&&(b.tf||b.p2)){ if(b.p2&&!LAB.abomOrig116) wallsStart(true); if(b.tf) tfUpdate(dt); else p2Update(dt); return; }
    return _bu(dt); }; }
{ const _br=doomBossReset; doomBossReset=function(){ const L=lab(), b=L&&L.boss;
    if(b&&b.p2){ b.hp=b.max*A.BARS; b.x=13.5; b.y=11.8; b.down=false; b.at=null; b.cd=2.2; b.wave2=false; b.stunCd=1e9; L.x=12.5; L.y=15.3; L.a=-Math.PI/2; DOOM.shots=[];
      DOOM.imps=DOOM.imps.filter(m=>!(m.minion||m.boss)); DOOM.fightBoxes=null; doomFightBoxesEnsure(); mkMinions(5); banner(['"AGAIN."'],'#e6c8ff',2); return; }
    wallsRestore(true); return _br(); }; }
function tfUpdate(dt){ const L=lab(), b=L.boss; b.tfT+=dt; b.anim+=dt; b.hurt=0; DOOM.shots=[]; const t=b.tfT, ev=b.tfEv, once=(k,f)=>{ if(!ev[k]){ ev[k]=1; f(); } };
  once('fall',()=>{ doomSnd('stomp'); A.shake=1; banner('* THE ABOMINATION crashes to the floor...','#ffffff',1.6); });
  if(t>=1.5) once('eyes',()=>{ labSfx&&labSfx('screech'); banner('* The red eyes flicker... and turn PURPLE.','#e0a8ff',1.8); });
  if(t>=3.1) once('talk1',()=>{ banner(['"Did you think it was OVER?','Little knight... I was only SLEEPING."'],'#e6c8ff',2.6); });
  if(t>=4.9) once('rise',()=>{ doomSnd('stomp'); A.shake=0.8; banner('* It stands back up. Slowly. Smiling.','#ffffff',1.2); });
  if(t>=6.0) once('wings',()=>{ A.flash=1; A.shake=1.2; doomSnd('stomp'); labSfx&&labSfx('roar'); musStart(); banner('* WINGS split out of its back!','#ffe9ff',1.4); });
  if(t>=6.0) b.hp=Math.min(b.max*A.BARS,b.max*A.BARS*(t-6.0)/1.6);
  if(t>=7.5) once('talk2',()=>{ banner(['"NOW I CAN REACH YOU EVERYWHERE.','NO WALL IS GOING TO SAVE YOU!"'],'#e6c8ff',2.0); });
  if(t>=9.3) once('walls',()=>{ wallsStart(false); labSfx&&labSfx('roar'); banner(['* It tears down every wall!','"NO MORE MAZE. NO MORE HIDING.','THIS WHOLE LAB IS MINE!"'],'#ffe0b0',2.6); });
  wallsTick(dt);
  if(t>=11.4) once('minions',()=>{ const n=mkMinions(5); b.minions1=n; banner(['"COME, MY LITTLE ONES...','PLAY WITH THE KNIGHT!"'],'#e6c8ff',2.4); mcToast('* FIVE MINIONS crawl out of the vents! Shoot them!',2.6); });
  if(t>=12.6){ b.tf=false; b.p2=true; b.ph=2; b.hp=b.max*A.BARS; b.stunCd=1e9; b.at=null; b.cd=1.6; b.tauntT=9; b.wave2=false; wallsTick(1); mcSave(); } }
function fireFan(b,L,n,spread,spd,dmg){ const a0=Math.atan2(L.y-b.y,L.x-b.x); for(let i=0;i<n;i++){ const a=a0+(i-(n-1)/2)*spread; DOOM.shots.push({x:b.x+Math.cos(a)*0.5,y:b.y+Math.sin(a)*0.5,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,dmg:dmg,k:'toxic',mine:false,life:5}); } doomSnd('throw'); }
function fireRing(b,n,spd,dmg){ const o=Math.random()*6.28; for(let i=0;i<n;i++){ const a=o+i*6.2832/n; DOOM.shots.push({x:b.x+Math.cos(a)*0.5,y:b.y+Math.sin(a)*0.5,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,dmg:dmg,k:'toxic',mine:false,life:4.5}); } doomSnd('throw'); }
A.ATTACKS={
  volley:{tel:0.55,dur:0.85,name:'* TOXIC WASTE!',fire(b,L){ fireFan(b,L,b.hp<=b.max?7:5,0.21,2.5,3); if(b.hp<=b.max) b.at.again=1; }},
  ring:{tel:0.7,dur:0.9,name:'* TOXIC RING!',fire(b,L){ fireRing(b,b.hp<=b.max?12:9,2.1,2); }},
  dive:{tel:0.9,dur:1.9,name:'* IT DIVES!',fire(b,L){ b.at.tx=L.x; b.at.ty=L.y; }}
};
function p2Update(dt){ const L=lab(), b=L.boss, R=DOOM; b.anim+=dt; b.hurt=Math.max(0,b.hurt-dt); b.stun=0; b.stunCd=1e9; b.t+=dt; b.ph=2; A.immuneT=Math.max(0,(A.immuneT||0)-dt);
  wallsTick(dt);
  const d=Math.hypot(L.x-b.x,L.y-b.y), los=labLOS(b.x,b.y,L.x,L.y)||d<1.2;
  if(!b.wave2&&b.hp<=b.max){ b.wave2=true; mkMinions(5); banner(['"MORE! ALL OF YOU, OUT OF THE VENTS!"'],'#e6c8ff',2.2); mcToast('* Five more MINIONS!',2); }
  b.tauntT=(b.tauntT==null?9:b.tauntT)-dt; if(b.tauntT<=0&&!b.at){ b.tauntT=15+Math.random()*6; banner(A.TAUNTS[Math.floor(Math.random()*A.TAUNTS.length)],'#d9b0ff',2.2); }
  const at=b.at;
  if(at){ at.t+=dt; const def=A.ATTACKS[at.k];
    if(at.k==='dive'){ if(at.t<def.tel){ b.atkT=0.3; if(at.t<dt+0.001){ at.tx=L.x; at.ty=L.y; } }
      else { b.atkT=0.3; const dx=at.tx-b.x, dy=at.ty-b.y, l=Math.hypot(dx,dy), s=Math.min(l,8.2*dt); if(l>0.05){ b.x+=dx/l*s; b.y+=dy/l*s; }
        if(!at.hit&&Math.hypot(L.x-b.x,L.y-b.y)<1.1){ at.hit=1; doomHurt(5,'dive'); doomSnd('stomp'); }
        if(l<=0.06||at.t>=def.dur){ b.at=null; b.cd=2.2; } } }
    else { b.atkT=0.3; if(!at.fired&&at.t>=def.tel){ at.fired=1; def.fire(b,L,R); }
      if(at.again&&!at.f2&&at.t>=def.tel+0.45){ at.f2=1; fireFan(b,L,3,0.3,2.7,3); }
      if(at.t>=def.dur+(at.again?0.5:0)){ b.at=null; b.cd=b.hp<=b.max?1.5:2.0; } }
  } else {
    // FLYING chase: follow the open floor, hover at a distance and circle you
    b.think=(b.think||0)-dt; if(b.think<=0){ b.think=0.45; b.path=d>2.2?labPath(b.x,b.y,L.x,L.y).filter(([x,y])=>labInside(x,y)):[]; }
    if(d>3.0&&b.path&&b.path.length){ const [px,py]=b.path[0], dx=px-b.x, dy=py-b.y, l=Math.hypot(dx,dy); if(l<0.08) b.path.shift(); else { const s=Math.min(l,1.5*dt); b.x+=dx/l*s; b.y+=dy/l*s; } }
    else if(d<=3.0&&d>0.3){ const sx=-(L.y-b.y)/d, sy=(L.x-b.x)/d, dir=(Math.floor(b.t/3)%2?1:-1), nx=b.x+sx*dir*0.9*dt-(L.x-b.x)/d*(d<2?0.8:0)*dt, ny=b.y+sy*dir*0.9*dt-(L.y-b.y)/d*(d<2?0.8:0)*dt; if(labInside(nx,ny)){ b.x=nx; b.y=ny; } }
    b.atkT=Math.max(0,(b.atkT||0)-dt);
    b.cd=(b.cd==null?1.6:b.cd)-dt;
    if(!L.hide&&b.cd<=0&&los&&d<11){ b.pickN=(b.pickN||0)+1; let k; if(b.pickN%4===0&&d>3.2) k='dive'; else if(d<3.4&&Math.random()<0.55) k='ring'; else k='volley';
      b.at={k,t:0}; tip(A.ATTACKS[k].name,A.ATTACKS[k].tel+0.4); labSfx&&labSfx('roar'); } }
  doomImps(dt); }
// ---------- drawing ----------
{ const _ds=doomSprites; doomSprites=function(spr){ _ds(spr); const L=lab(), b=L&&L.boss, a=LAB&&LAB.da; if(!b||!a) return;
    for(const s of spr) if(a.toxic&&s.im===a.toxic){ s.hh=0.13; }
    if(!a.p2116||!(b.tf||b.p2)) return; const i=spr.findIndex(s=>s.boss); if(i<0) return; const s=spr[i], F=a.p2116, K=1.5;
    const lerp=(x,y,k)=>x+(y-x)*Math.max(0,Math.min(1,k));
    if(b.tf){ const t=b.tfT; s.ceil=false; s.out=false;
      if(t<1.2){ s.im=a.bossG[2]; s.hh=0.9; s.lift=-0.15; }
      else if(t<4.0){ s.im=(t<2.4&&Math.floor(t*9)%2)?a.bossG[2]:F[8]; s.hh=0.9*K; s.lift=-0.15; }
      else if(t<6.0){ const k=(t-4.0)/1.4; s.im=F[k<0.35?8:9]; s.hh=lerp(0.9*K,1.7*K,k); s.lift=lerp(-0.15,0,k); s.x+=Math.sin(t*50)*0.02*(t>5.2?1:0); }
      else if(t<6.7){ s.im=F[10]; s.hh=1.7*K; s.lift=0; }
      else { s.im=F[11]; s.hh=1.7*K; s.lift=lerp(0,0.2,(t-6.7)/1.2); } return; }
    if(b.down){ s.im=F[12]; s.hh=0.9*K; s.lift=-0.15; return; }
    const f=Math.floor(b.anim*8)%4, atk=b.atkT>0||(b.at&&b.at.k!=='dive'||(b.at&&b.at.t<0.9)); s.im=F[(atk?4:0)+f]; s.hh=1.7*K; s.lift=0.2+0.05*Math.sin(T*3); s.ceil=false; } }
{ const _ld=labDraw; labDraw=function(){ if(A.shake>0){ g.save(); const m=Math.min(1,A.shake)*5; g.translate(Math.round((Math.random()-0.5)*m),Math.round((Math.random()-0.5)*m)); try{ _ld(); } finally { g.restore(); } } else _ld(); }; }
{ const _ov=doomDrawOver; doomDrawOver=function(){ const L=lab(), b=L&&L.boss, ph2=!!(b&&(b.p2||b.tf)&&!b.down);
    if(ph2){ const hp=b.hp; b.hp=0; try{ _ov(); } finally { b.hp=hp; } } else _ov();
    if(b&&(b.p2||b.tf)){ g.fillStyle='rgba(0,0,0,.72)'; g.fillRect(100,14,200,31); txt('THE ABOMINATION',200,16,'#d9a0ff',8,'center');
      const H=b.max, hp=b.hp, up=Math.max(0,hp-H)/H, lo=Math.min(hp,H)/H;
      g.fillStyle='#2a0a40'; g.fillRect(110,26,180,4); g.fillRect(110,32,180,4); g.fillStyle='#c060ff'; g.fillRect(110,26,Math.round(180*up),4); g.fillStyle='#8a30e0'; g.fillRect(110,32,Math.round(180*lo),4);
      g.fillStyle='#e6c8ff'; g.fillRect(110,26,Math.round(180*up),1); g.fillRect(110,32,Math.round(180*lo),1);
      txt(b.tf?'...':'STUN IMMUNE  |  2 BARS',200,37,'#b890d8',8,'center'); }
    if(A.flash>0){ g.fillStyle='rgba(255,240,255,'+Math.min(1,A.flash)*0.85+')'; g.fillRect(0,0,VW,VH); }
    if(b&&b.tf&&b.tfT>3.1&&b.tfT<6.0){ g.fillStyle='rgba(60,0,90,'+(0.18+0.1*Math.sin(T*8))+')'; g.fillRect(0,0,VW,212); }
    if(b&&b.p2&&b.at&&b.at.k==='dive'&&b.at.t<0.9&&Math.floor(T*10)%2){ g.fillStyle='rgba(255,40,40,.18)'; g.fillRect(0,0,VW,212); }
    if(A.tip&&A.tip.t>0&&b&&!b.down){ txt(A.tip.txt,200,52,'#b8ff70',10,'center'); }
    const bn=A.bn; if(bn){ const full=bn.lines.join(''), n=Math.min(full.length,Math.floor(bn.t*42)); let left=n; const y0=176;
      g.fillStyle='rgba(0,0,0,.72)'; g.fillRect(34,y0-4,332,bn.lines.length*12+8); g.strokeStyle='rgba(176,100,255,.8)'; g.lineWidth=1; g.strokeRect(34.5,y0-3.5,331,bn.lines.length*12+7);
      bn.lines.forEach((ln,i)=>{ const part=ln.slice(0,Math.max(0,left)); left-=ln.length; txt(part,200,y0+i*12,bn.col,9,'center'); }); } }; }
{ const _du=doomUpdate; doomUpdate=function(dt){ const r=_du(dt), L=lab();
    A.shake=Math.max(0,A.shake-dt*1.4); A.flash=Math.max(0,A.flash-dt*2.2); if(A.tip) A.tip.t-=dt; if(A.bn){ A.bn.t+=dt; if(A.bn.t>A.bn.hold+A.bn.lines.join('').length/42) A.bn=null; }
    if(L&&!L.boss&&LAB&&LAB.abomOrig116){ wallsRestore(false); musStop(); }
    return r; }; }
// ---------- NEW boss music: original driving chiptune-rock (E minor, 172 BPM, 8-bar loop with a B-section; procedural Web Audio) ----------
const M={on:false,g:null,next:0,step:0,nb:null};
const BPM=172, S16=60/BPM/4;
const ROOT=[52,52,48,50,52,52,53,47], BASS=[[0,0,12,0,0,12,0,0,0,0,12,0,0,12,10,7],[0,0,12,0,0,12,0,0,0,0,12,0,7,7,5,3]];
const LEAD=[[76,1,0,76,79,1,76,0,74,0,76,1,71,1,0,0],[71,0,74,0,76,1,1,0,79,0,78,0,76,1,74,0],[72,1,0,72,76,1,72,0,71,0,72,1,67,1,0,0],[74,0,78,0,81,1,1,0,78,0,74,0,78,1,81,1],
  [83,1,0,83,81,0,79,0,76,1,79,0,83,1,1,0],[79,0,81,0,83,1,86,1,83,0,81,0,79,1,76,0],[77,1,0,77,81,1,77,0,76,0,77,1,72,1,0,0],[71,0,74,0,78,1,83,1,82,0,81,0,78,1,75,1]];
const mf=n=>440*Math.pow(2,(n-69)/12);
function musMuted(){ if(typeof MUS_MUTE!=='undefined'&&MUS_MUTE) return true; if(typeof musicMuted==='function'&&musicMuted()) return true; if(typeof SETTINGS!=='undefined'&&SETTINGS&&(SETTINGS.mute||SETTINGS.music===false)) return true; return false; }
function musVol(){ if(musMuted()) return 0; let v=0.34; if(typeof MUSIC_VOL==='number') v*=MUSIC_VOL; if(typeof SETTINGS!=='undefined'&&SETTINGS&&typeof SETTINGS.musicVol==='number') v*=SETTINGS.musicVol; return Math.max(0,Math.min(1,v)); }
function osc(type,f,t,dur,vol,dest,det){ const o=AC.createOscillator(), gn=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(det) o.detune.value=det; gn.gain.setValueAtTime(0.0001,t); gn.gain.exponentialRampToValueAtTime(vol,t+0.008); gn.gain.setValueAtTime(vol,t+Math.max(0.01,dur*0.7)); gn.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(gn); gn.connect(dest); o.start(t); o.stop(t+dur+0.03); }
function nz(t,dur,vol,f,type,dest){ const s=AC.createBufferSource(); s.buffer=M.nb; const bf=AC.createBiquadFilter(); bf.type=type; bf.frequency.value=f; const gn=AC.createGain(); gn.gain.setValueAtTime(vol,t); gn.gain.exponentialRampToValueAtTime(0.0001,t+dur); s.connect(bf); bf.connect(gn); gn.connect(dest); s.start(t,Math.random()*0.5); s.stop(t+dur+0.02); }
function sched(step,t){ const bar=Math.floor(step/16)%16, s=step%16, ci=bar%8, o=M.g, sect=bar>=8;
  const bs=BASS[ci===3||ci===7?1:0][s]; osc('sawtooth',mf(ROOT[ci]-12+bs),t,S16*0.9,0.16,o);                              // driving bass
  if(s%2===0) osc('square',mf(ROOT[ci]+[0,7,12,7][(s/2)%4]),t,S16*1.6,0.045,o,sect?7:0);                                  // power-chord arp
  const ln=LEAD[ci][s]; if(ln>1){ let len=1; while(len<16-s&&LEAD[ci][s+len]===1) len++; const nn=ln+(sect&&ci%2?12:0)-(sect?0:0);
    osc('square',mf(nn),t,S16*len*0.95,0.07,o,4); osc('sawtooth',mf(nn),t,S16*len*0.95,0.025,o,-6); }
  if(s%4===0||(s===10&&ci%2===1)){ osc('sine',150,t,0.12,0.5,o); const k=AC.createOscillator(), kg=AC.createGain(); k.type='sine'; k.frequency.setValueAtTime(150,t); k.frequency.exponentialRampToValueAtTime(40,t+0.12); kg.gain.setValueAtTime(0.55,t); kg.gain.exponentialRampToValueAtTime(0.0001,t+0.14); k.connect(kg); kg.connect(o); k.start(t); k.stop(t+0.16); }
  if(s===4||s===12){ nz(t,0.16,0.28,1800,'bandpass',o); osc('triangle',190,t,0.09,0.12,o); }
  if((ci===3||ci===7)&&s>=12) nz(t,0.07,0.16,2200,'bandpass',o);                                                           // snare fill
  if(s%2===0) nz(t,0.04,s%4===2?0.1:0.06,7000,'highpass',o);
  if(s===0&&(ci===0||ci===4)) nz(t,0.9,0.12,5200,'highpass',o); }
function musTick(){ if(!AC||A.offline) return; const b=bossOf(), ok=b&&(b.p2||(b.tf&&b.tfT>=6))&&!b.down&&state==='mc'&&lab();
  if(!M.on) return; if(!ok){ musStop(); return; }
  M.g.gain.setTargetAtTime(musVol(),AC.currentTime,0.15);
  const TH=(typeof ABOM117_THEME!=='undefined'&&M.th)?ABOM117_THEME:null, st=TH?TH.S16:S16; let n=0; while(M.next<AC.currentTime+0.3&&n++<16){ if(TH) TH.sched(M.step,Math.max(M.next,AC.currentTime),M.th); else sched(M.step,Math.max(M.next,AC.currentTime)); M.step++; M.next+=st; } }
function musStart(){ if(!AC||M.on) return; try{ if(!M.nb){ M.nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate); const c=M.nb.getChannelData(0); for(let i=0;i<c.length;i++) c[i]=Math.random()*2-1; }
    M.g=AC.createGain(); M.g.gain.value=0; const cp=AC.createDynamicsCompressor(); M.g.connect(cp); cp.connect(AC.destination); M.th=null; if(typeof ABOM117_THEME!=='undefined'){ try{ M.th=ABOM117_THEME.make(AC,M.g); }catch(e){ M.th=null; } } /* v117: Empress-of-Light-style theme (old v116 theme stays as fallback) */ M.on=true; M.step=0; M.next=AC.currentTime+0.12; A.musicOn=true; A.musStarts=(A.musStarts||0)+1;
    if(typeof LABAU!=='undefined'&&LABAU) LABAU.m.gain.setTargetAtTime(0.12,AC.currentTime,0.3); }catch(e){ M.on=false; } }
function musStop(){ if(!M.on) return; M.on=false; A.musicOn=false; try{ const t=AC.currentTime; M.g.gain.cancelScheduledValues(t); M.g.gain.setTargetAtTime(0,t,0.12); const gg=M.g; setTimeout(()=>{ try{ gg.disconnect(); }catch(e){} },900); if(typeof LABAU!=='undefined'&&LABAU) LABAU.m.gain.setTargetAtTime(1,t,0.5); }catch(e){} }
setInterval(musTick,60);
A.sched=sched; A.S16=S16; A.theme=()=>M.th?'abom117':'v116'; A.musVol=musVol; A.musStart=musStart; A.musStop=musStop; A.mkMinions=mkMinions; A.wallsStart=wallsStart; A.wallsRestore=wallsRestore; A.musState=M;
})();
