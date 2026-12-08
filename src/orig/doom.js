// ======================= v10: DOOM LAB - the Abomination part plays like DOOM =======================
// You start with a FLASHLIGHT (cone of light, F / LIGHT button), a PISTOL and some ammo. Ammo + health pickups lie around.
// CHESTS along the corridors hold new weapons: SHOTGUN (2), CHAINGUN (3), NAILGUN (4), LEAF BLASTER (5).
// LAB IMPS (fishy mutants) throw slime. The creature can be shot: it flinches, and enough hits drive it off for a while (it can't die).
// At the exit, THE ABOMINATION is a first-person DOOM boss. When it falls: FINISH IT (kill -> Arm of the Killer) or SPARE IT (Hull Shell).
// Controls: arrows/WASD move+turn, Q/E strafe, X or Ctrl = fire (hold = auto), Z = use (lockers, notes, chests, door) - Z on nothing fires,
// 1-5 / R = switch weapon, F = flashlight. iPad: drag left half = move, tap right half = use/fire, buttons LIGHT / SWITCH / USE / FIRE.
const DW={ // weapon table: ammo type, dmg, cooldown, pellets, spread, projectile speed (0 = hitscan)
  pistol:  {n:'PISTOL',slot:1,am:'bullets',use:1,dmg:2,cd:0.38,pel:1,spr:0.02,proj:0},
  shotgun: {n:'SHOTGUN',slot:2,am:'shells',use:1,dmg:1.3,cd:0.85,pel:7,spr:0.16,proj:0},
  chaingun:{n:'CHAINGUN',slot:3,am:'bullets',use:1,dmg:1,cd:0.1,pel:1,spr:0.05,proj:0,auto:true},
  nailgun: {n:'NAILGUN',slot:4,am:'nails',use:1,dmg:1.6,cd:0.14,pel:1,spr:0.03,proj:9,auto:true},
  leaf:    {n:'LEAF BLASTER',slot:5,am:'cells',use:1,dmg:4,cd:0.3,pel:1,spr:0,proj:7,splash:0.9},
};
const DW_ORDER=['pistol','shotgun','chaingun','nailgun','leaf'];
const DAM_MAX={bullets:200,shells:50,nails:200,cells:100};
const DAM_NAME={bullets:'BULLETS',shells:'SHELLS',nails:'NAILS',cells:'LEAF CELLS'};
const DMPICK={bullets:['bullets',12],shells:['shells',6],nails:['nails',25],cells:['cells',15],health:['health',10]};
let DOOM=null, DOOM_PEACE=false;   // DOOM = runtime (imps, shots, fx). DOOM_PEACE: tests can turn the imps off for long walks.
function labLuck(){ return !!(typeof MCS!=='undefined'&&MCS&&(MCS.luck||(MCS.flags&&MCS.flags.lab_luck))); }
function labGrantLuck(){ if(!MCS) return; MCS.luck=true; if(!MCS.flags) MCS.flags={}; MCS.flags.lab_luck=true;
  P.max=Math.max(P.max|0,100); P.hp=100; if(typeof mcSet==='function') mcSet('lab_luck',true); mcSave(); }
function labLuckTick(dt){ const L=MCS&&MCS.lab; if(!L||!L.luckShow) return; L.luckShow.t=(L.luckShow.t||0)+dt;
  if(L.luckShow.t>=2.8){ const fn=L.luckThen; L.luckShow=null; L.luckThen=null; if(fn) fn(); } }
function labLuckDraw(){ const L=MCS&&MCS.lab, S=L&&L.luckShow; if(!S) return;
  const a=Math.min(1,S.t*3, Math.max(0,(2.8-S.t)/0.4));
  g.fillStyle=`rgba(0,0,0,${0.55*a})`; g.fillRect(0,40,VW,110);
  g.strokeStyle=`rgba(255,225,74,${0.85*a})`; g.lineWidth=2; g.strokeRect(40.5,48.5,319,94);
  const drop=S.drop, teeth=drop==='teeth', both=!drop;
  g.globalAlpha=a; txt('LUCK',200,54,'#ffe14a',26,'center');
  if(both){ txt('YOU ALREADY HAVE BOTH',200,84,'#ffe08a',12,'center'); txt('The teeth and the skin are yours.',200,100,'#fff',10,'center'); }
  else { txt(teeth?'ABOMINATION TEETH':'ABOMINATION SKIN',200,84,teeth?'#ff7070':'#9fe8ff',12,'center');
    txt(teeth?'Your ATTACK is stronger in battles.':'Your DEFENSE is stronger in battles.',200,100,'#fff',10,'center'); }
  txt('HP 100',200,118,'#ffe08a',10,'center'); g.globalAlpha=1; }

function doomNewSave(){ return {ammo:{bullets:42,shells:2,nails:0,cells:0},own:['pistol'],cur:'pistol',flash:true,chests:[],picks:[],dead:[],intro:false}; }
function doomEnsure(L){ if(!L) return null; if(!L.doom) L.doom=doomNewSave(); const D=L.doom; for(const k of ['chests','picks','dead']) if(!Array.isArray(D[k])) D[k]=[]; if(!D.ammo) D.ammo={bullets:30,shells:0,nails:0,cells:0}; if(!D.own||!D.own.length) D.own=['pistol']; if(!DW[D.cur]) D.cur=D.own[0]; return D; }
// ---- placement: chests / imps / pickups on corridor cells, spread out (deterministic from the lab map) ----
function doomPlace(){ if(LAB.dp) return doomAddGoldBoxes(LAB.dp); const M=LAB.M, N=LAB_N, d0=LAB.d0; let seed=4242; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const fl=(x,y)=>M[y]&&M[y][x]==='.', room=(x,y)=>(x>=12&&x<=14&&y>=12&&y<=14)||(x>=17&&y<=8)||(x<=7&&y<=6)||(x<=6&&y>=20);
  const used=[[5,21],[5,4],[13,13],...LAB.keys.map(k=>[Math.floor(k.x),Math.floor(k.y)]),...LAB.notes.map(n=>[Math.floor(n.x),Math.floor(n.y)])];
  const cor=[]; for(let y=4;y<23;y++) for(let x=4;x<23;x++){ if(!fl(x,y)||room(x,y)||d0[y*N+x]<3) continue; const n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>fl(x+a,y+b)).length; if(n===2) cor.push([x,y,d0[y*N+x],rnd()]); }
  const far=(x,y,list,m)=>list.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=m);
  const maxd=Math.max(...cor.map(c=>c[2])), chests=[];
  ['shotgun','chaingun','nailgun','leaf'].forEach((w,i)=>{ const want=maxd*[0.12,0.35,0.6,0.85][i]; const c=cor.filter(([x,y])=>far(x,y,[...used,...chests],5)).sort((a,b)=>Math.abs(a[2]-want)-Math.abs(b[2]-want))[0]; if(c) chests.push([c[0],c[1],w]); });
  const taken=[...used,...chests]; const imps=[];
  for(const c of cor.slice().sort((a,b)=>a[3]-b[3])){ if(imps.length>=7) break; if(c[2]>=7&&far(c[0],c[1],[...taken,...imps],5)) imps.push([c[0],c[1]]); }
  const picks=[], kinds=['bullets','bullets','bullets','bullets','bullets','bullets','shells','shells','shells','shells','nails','nails','nails','cells','cells','health','health','health','health','bullets'];
  for(const c of cor.slice().sort((a,b)=>a[3]-b[3])){ if(picks.length>=kinds.length) break; if(far(c[0],c[1],[...taken,...picks],2)) picks.push([c[0],c[1]]); }
  LAB.dp={chests:chests.map(([x,y,w],i)=>({i,x:x+0.5,y:y+0.5,w})),imps:imps.map(([x,y],i)=>({i,x:x+0.5,y:y+0.5})),picks:picks.map(([x,y],i)=>({i,x:x+0.5,y:y+0.5,k:kinds[i]}))};
  return doomAddGoldBoxes(LAB.dp); }
function doomAddGoldBoxes(dp){ if(!dp) return dp;
  labInit(); const M=LAB.M, N=LAB_N, used=[];
  for(const c of (dp.chests||[])) used.push([Math.floor(c.x),Math.floor(c.y)]);
  for(const p of (dp.picks||[])) used.push([Math.floor(p.x),Math.floor(p.y)]);
  for(const k of (LAB.keys||[])) used.push([Math.floor(k.x),Math.floor(k.y)]);
  const taken=(x,y,m)=>used.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=m);
  const fl=(x,y)=>M[y]&&M[y][x]==='.';
  const spots=[];
  // One box in sight of the lab entrance: spawn is (5.5,21.5) facing north, and (5,19) is a wall,
  // so (5,20) sits dead-center in the first view (also works for mid-lab saves from before v22).
  const hasEnt=(dp.picks||[]).some(p=>p.gold&&Math.hypot((p.x||0)-5.5,(p.y||0)-20.5)<1.15);
  if(!hasEnt){ for(const [x,y] of [[5,20],[6,20],[4,20],[6,21],[4,21],[5,22]]){ if(fl(x,y)){ spots.push([x,y]); used.push([x,y]); break; } } }
  if(!dp.boxV2){
    for(const [x,y] of [[12,13],[14,13],[13,12],[13,14],[11,13],[15,13],[12,12],[14,14]]){
      if(spots.filter(([a,b])=>a>=11&&a<=15&&b>=11&&b<=15).length>=4) break;
      if(fl(x,y)&&taken(x,y,1)){ spots.push([x,y]); used.push([x,y]); } }
    const mid=(x,y)=>x>=11&&x<=15&&y>=11&&y<=15;
    const hall=[]; for(let y=3;y<24;y++) for(let x=3;x<24;x++){ if(!fl(x,y)||mid(x,y)) continue; if(LAB.d0&&LAB.d0[y*N+x]<2) continue; hall.push([x,y]); }
    hall.sort((a,b)=>((a[0]*31+a[1]*17)%97)-((b[0]*31+b[1]*17)%97));
    let n=0; for(const [x,y] of hall){ if(n>=10) break; if(taken(x,y,3)){ spots.push([x,y]); used.push([x,y]); n++; } }
  }
  let i0=0; for(const p of (dp.picks||[])) if((p.i|0)>=i0) i0=(p.i|0)+1;
  if(!dp.picks) dp.picks=[];
  for(const [x,y] of spots) dp.picks.push({i:i0++,x:x+0.5,y:y+0.5,k:'bullets',gold:true});
  dp.boxV2=true; dp.boxV3=true; return dp; }
// Respawning gold ammo boxes in the middle-room Abomination fight (final battle).
const DOOM_FIGHT_BOX_SPOTS=[[11.5,11.5],[15.5,11.5],[11.5,13.5],[15.5,13.5],[11.5,15.5],[15.5,15.5]];
const DOOM_FIGHT_BOX_RESPAWN=17;
function doomFightBoxesEnsure(){ const L=MCS&&MCS.lab, R=DOOM; if(!L||!L.boss||!R) return [];
  if(!R.fightBoxes) R.fightBoxes=DOOM_FIGHT_BOX_SPOTS.map((p,i)=>({i:2000+i,x:p[0],y:p[1],k:'bullets',gold:true,up:true,rt:0}));
  return R.fightBoxes; }
function doomFightBoxesTick(dt){ const boxes=doomFightBoxesEnsure(); for(const b of boxes){ if(!b.up){ b.rt-=dt; if(b.rt<=0){ b.up=true; b.rt=0; } } } }
function doomFightBoxesPick(){ const L=MCS.lab, R=DOOM; if(!L||!L.boss||!R) return;
  for(const b of doomFightBoxesEnsure()){ if(!b.up||Math.hypot(b.x-L.x,b.y-L.y)>0.95) continue; if(doomTake(b.k)){ b.up=false; b.rt=DOOM_FIGHT_BOX_RESPAWN; } } }
function doomAmmoLook(p,i){ const gold=!!(p&&(p.gold||p.fight||p.gold===true)); const n=Number(String(i).replace?String(i).replace(/\D+/g,''):i); const ph=(isFinite(n)&&n)?n:((p.x||0)*10+(p.y||0)); return {x:p.x,y:p.y,im:(LAB.da&&LAB.da.ammo)||(LAB.da&&LAB.da.pick&&LAB.da.pick.bullets),hh:gold?0.62:0.22,lift:gold?(0.14+0.10*Math.sin(T*5+ph)):0.04*Math.sin(T*3+ph),label:gold?'AMMO':null,ammo:gold}; }
function doomBlob(n,c1,c2){ const rows=[]; for(let y=0;y<n;y++){ let r=''; for(let x=0;x<n;x++){ const d=Math.hypot(x+0.5-n/2,y+0.5-n/2)/(n/2); r+=d<0.5?'B':d<0.95?'b':'.'; } rows.push(r); } return labTiny(rows,{b:c1,B:c2}); }
function doomArt(){ if(LAB.da) return LAB.da; const ex=(name,fw,fh,cols,row,ox)=>{ const im=IMG[name]; if(!im||!im.width) return null; const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const t=c.getContext('2d'); t.drawImage(im,0,0); const d=t.getImageData(0,0,im.width,im.height).data;
    const out=[]; for(let f=0;f<cols;f++){ const a=new Uint8ClampedArray(fw*fh*4); for(let y=0;y<fh;y++) for(let x=0;x<fw;x++){ const s=((row*fh+y)*im.width+(ox||0)+f*fw+x)*4, o=(y*fw+x)*4; for(let k=0;k<4;k++) a[o+k]=d[s+k]; } out.push({w:fw,h:fh,d:a}); } return out; };
  const misc=ex('doom_misc',32,32,7,0), pk=ex('doom_misc',16,16,5,2);
  LAB.da={imp:misc?misc.slice(0,5):null,chest:misc?misc.slice(5,7):null,pick:pk?{bullets:pk[0],shells:pk[1],nails:pk[2],cells:pk[3],health:pk[4]}:null,
    boss:ex('b_abomination',128,128,4,0),bossA:ex('b_abomination',128,128,4,1),
    nail:labTiny(['..oo..','oooooo','..oo..'],{o:[220,224,236]}),bolt:doomBlob(8,[60,200,70],[230,255,180]),slime:doomBlob(8,[110,190,40],[210,255,130]),acid:doomBlob(10,[230,60,40],[255,220,140])};
  LAB.da.ammo=labTiny([
    '............................',
    '..hhhhhhhhhhhhhhhhhhhhhhhh..',
    '.hhxxxxxxxxxxxxxxxxxxxxxxhh.',
    '.hxYYYYYYYYYYYYYYYYYYYYYYxh.',
    '.hxYyyyyyyyyyyyyyyyyyyyyYxh.',
    '.hxYy..................yYxh.',
    '.hxYy...k..k.k.k.k.kkk.yYxh.',
    '.hxYy..kkk.kkk.kkk.k.k.yYxh.',
    '.hxYy..k.k.k.k.k.k.k.k.yYxh.',
    '.hxYy..k.k.k.k.k.k.kkk.yYxh.',
    '.hxYy..................yYxh.',
    '.hxYyyyyyyyyyyyyyyyyyyyyYxh.',
    '.hxYy.AAAA........AAAA.yYxh.',
    '.hxYy.AAAA........AAAA.yYxh.',
    '.hxYyyyyyyyyyyyyyyyyyyyyYxh.',
    '.hxYYYYYYYYYYYYYYYYYYYYYYxh.',
    '.hhxxxxxxxxxxxxxxxxxxxxxxhh.',
    '..hhhhhhhhhhhhhhhhhhhhhhhh..',
    '............................'],
    {x:[50,32,10],Y:[255,210,40],y:[230,170,30],A:[255,245,120],h:[255,200,40],k:[40,18,8]});
  if(LAB.da.ammo) LAB.da.ammo.glow=true;
  if(LAB.da.pick&&!LAB.da.pick.bullets) LAB.da.pick.bullets=LAB.da.ammo;
  for(const k of ['nail','bolt','slime','acid']) LAB.da[k].glow=true; return LAB.da; }
function doomRT(){ const L=MCS.lab, D=doomEnsure(L), dp=doomPlace();
  if(!DOOM||DOOM.lab!==L){ DOOM={lab:L,cd:0,fireT:0,flashT:0,bob:0,shots:[],fx:[],glass:[],hurtT:0,dieT:0,chestAnim:null,msgT:0,
    imps:dp.imps.filter(m=>!D.dead.includes(m.i)).map(m=>({i:m.i,x:m.x,y:m.y,hx:m.x,hy:m.y,hp:4,mode:'idle',t:Math.random()*2,atk:1.5+Math.random(),hurt:0,path:[],think:0,anim:Math.random()*3})), corpses:dp.imps.filter(m=>D.dead.includes(m.i)).map(m=>({x:m.x,y:m.y}))}; }
  return DOOM; }
function doomDmgMul(){ return [0,0.6,1,1.25,1.5][DIFF_N[DIFF]||2]; }
function doomHurt(n,src){ const R=DOOM; if(!R||R.dieT>0||MCS.lab.hide) return; const L=MCS.lab;
  const d=Math.max(1,Math.round(n*doomDmgMul())); P.hp=Math.max(0,P.hp-d); R.hurtT=0.35; beep(140,0.12,'sawtooth',0.07); beep(90,0.18,'square',0.05);
  if(P.hp<=0){ R.dieT=0.01; labHush(2.2); beep(220,0.6,'sawtooth',0.08); setTimeout(()=>beep(110,0.8,'sawtooth',0.08),250); } }
// ---- sounds: all Web Audio, generated live ----
function doomSnd(k){ if(!AC) return; try{ const t=AC.currentTime, out=AC.createGain(); out.connect(AC.destination);
    const noise=(dur,f,q,v,type)=>{ const nb=AC.createBuffer(1,Math.floor(AC.sampleRate*dur),AC.sampleRate), ch=nb.getChannelData(0); for(let i=0;i<ch.length;i++) ch[i]=(Math.random()*2-1)*Math.pow(1-i/ch.length,2);
      const s=AC.createBufferSource(); s.buffer=nb; const bf=AC.createBiquadFilter(); bf.type=type||'lowpass'; bf.frequency.value=f; bf.Q.value=q||1; const gn=AC.createGain(); gn.gain.value=v; s.connect(bf); bf.connect(gn); gn.connect(out); s.start(t); };
    const tone=(f0,f1,dur,type,v,dl)=>{ const o=AC.createOscillator(), gn=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t+(dl||0)); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+(dl||0)+dur); gn.gain.setValueAtTime(0.0001,t); gn.gain.setValueAtTime(v,t+(dl||0)); gn.gain.exponentialRampToValueAtTime(0.0001,t+(dl||0)+dur); o.connect(gn); gn.connect(out); o.start(t); o.stop(t+(dl||0)+dur+0.05); };
    if(k==='pistol'){ noise(0.18,2400,0.8,0.5); tone(320,80,0.12,'square',0.12); }
    else if(k==='shotgun'){ noise(0.42,1200,0.6,0.9); tone(150,40,0.3,'sawtooth',0.18); noise(0.08,4000,1,0.2,'highpass'); tone(900,700,0.04,'square',0.05,0.45); tone(700,900,0.04,'square',0.05,0.55); }
    else if(k==='chaingun'){ noise(0.09,3000,0.9,0.4); tone(260,120,0.06,'square',0.08); }
    else if(k==='nailgun'){ noise(0.06,6000,2,0.25,'highpass'); tone(1400,700,0.05,'square',0.06); tone(180,120,0.05,'triangle',0.08); }
    else if(k==='leaf'){ tone(220,880,0.18,'sawtooth',0.07); tone(660,1320,0.2,'sine',0.1); noise(0.2,1800,6,0.15,'bandpass'); }
    else if(k==='empty'){ tone(1200,1100,0.03,'square',0.05); }
    else if(k==='chest'){ tone(220,110,0.25,'square',0.06); [523,659,784,1047].forEach((f,i)=>tone(f,f,0.12,'triangle',0.08,0.25+i*0.09)); }
    else if(k==='pick'){ tone(880,1320,0.08,'square',0.05); }
    else if(k==='switch'){ tone(300,500,0.05,'square',0.04); tone(500,300,0.05,'square',0.04,0.07); }
    else if(k==='light'){ tone(1800,1700,0.02,'square',0.05); }
    else if(k==='imphit'){ tone(500,200,0.12,'sawtooth',0.06); }
    else if(k==='impdie'){ tone(400,60,0.5,'sawtooth',0.09); noise(0.4,800,1,0.3); }
    else if(k==='impsee'){ tone(220,520,0.25,'sawtooth',0.05); tone(230,540,0.25,'square',0.03); }
    else if(k==='throw'){ noise(0.25,700,3,0.25,'bandpass'); }
    else if(k==='splat'){ noise(0.2,500,1,0.35); }
    else if(k==='bosshit'){ tone(120,60,0.2,'sawtooth',0.08); }
    else if(k==='stomp'){ tone(70,30,0.4,'sine',0.4); noise(0.3,300,1,0.5); }
    else if(k==='glass'){ noise(0.22,6000,0.7,0.7,'highpass'); noise(0.35,1800,1.2,0.35,'bandpass'); tone(2400,400,0.28,'triangle',0.08); tone(1800,280,0.22,'sine',0.05,0.04); tone(3200,900,0.12,'square',0.04,0.06); tone(1400,200,0.18,'triangle',0.05,0.1); }
  }catch(e){} }
// ---- shooting ----
function doomTargets(){ const L=MCS.lab, R=DOOM, T=[]; for(const m of R.imps) if(m.hp>0) T.push({k:'imp',m,x:m.x,y:m.y,r:0.32});
  if(L.boss&&!L.boss.down) T.push({k:'boss',x:L.boss.x,y:L.boss.y,r:0.62}); else if(!L.boss&&LABRT&&labInside(LABRT.x,LABRT.y)) T.push({k:'cre',x:LABRT.x,y:LABRT.y,r:0.4}); return T; }
function doomRayHit(a,maxd){ const L=MCS.lab, dx=Math.cos(a), dy=Math.sin(a); let best=null, bt=maxd||14;
  for(const t of doomTargets()){ const ox=t.x-L.x, oy=t.y-L.y, along=ox*dx+oy*dy, perp=Math.abs(-ox*dy+oy*dx); if(along<0.1||along>bt||perp>t.r) continue; if(!labLOS(L.x,L.y,t.x,t.y)&&along>0.7) continue; bt=along; best=t; }
  return best; }
function doomDropAmmo(x,y,n,k){ const R=DOOM, L=MCS&&MCS.lab; if(!R||!L) return []; k=k||'bullets'; n=n||1; if(!R.drops) R.drops=[]; const out=[];
  const floor=(px,py)=>{ if(typeof labCell==='function'&&labCell(px,py)==='.') return [px,py]; let best=null,bd=99;
    for(let oy=-4;oy<=4;oy++) for(let ox=-4;ox<=4;ox++){ const fx=Math.floor(px)+ox+0.5, fy=Math.floor(py)+oy+0.5; if(typeof labCell==='function'&&labCell(fx,fy)==='.'){ const d=Math.hypot(fx-px,fy-py); if(d<bd){ bd=d; best=[fx,fy]; } } }
    return best||[L.x,L.y]; };
  for(let i=0;i<n;i++){ const [px,py]=floor(x,y); const drop={x:px+(i?0.28:-0.04),y:py+(i?0.22:0),k}; R.drops.push(drop); out.push(drop); }
  return out; }
function doomDamage(t,d){ const L=MCS.lab, R=DOOM; /* teeth boost ATTACK in battles, not the lab gun */
  if(t.k==='imp'){ const m=t.m; m.hp-=d; m.hurt=0.2; m.mode='chase'; doomSnd('imphit'); if(m.hp<=0){ doomSnd('impdie'); if(!m.minion) L.doom.dead.push(m.i); R.corpses.push({x:m.x,y:m.y}); doomDropAmmo(m.x,m.y,1); } }
  else if(t.k==='cre'){ const C=LABRT; C.hits=(C.hits||0)+d; doomSnd('bosshit');
    if(!(C.stun>0)&&!(C.stunCd>0)){ C.stun=(typeof labStunTime==='function'?labStunTime():3); C.stunCd=(typeof labStunCd==='function'?labStunCd():7); if(typeof labStunSnd==='function') labStunSnd(); else if(typeof labStaticSnd==='function') labStaticSnd(0.25); mcToast('* The shot STUNS it! Run!',1.8); doomDropAmmo(C.x,C.y,1+(Math.random()<0.5?1:0)); }
    if(C.hits>=12){ C.hits=0; C.flee=7; C.mode='roam'; C.path=[]; C.grace=6; labSfx('screech'); mcToast('* It shrieks and scuttles away into the dark!',2.4); } }
  else if(t.k==='boss'){ const b=L.boss; b.hp=Math.max(0,b.hp-d); b.hurt=0.15; doomSnd('bosshit');
    if(!b.down&&!(b.stun>0)&&!(b.stunCd>0)){ b.stun=(typeof labStunTime==='function'?labStunTime():3); b.stunCd=(typeof labStunCd==='function'?labStunCd():7); if(typeof labStunSnd==='function') labStunSnd(); else if(typeof labStaticSnd==='function') labStaticSnd(0.25); mcToast('* The shot STUNS it!',1.8); }
    if(b.hp<=0) doomBossDown(); } }
function doomRaySolid(a,maxd){ if(!LAB||!MCS||!MCS.lab) return null;
  const L=MCS.lab, M=LAB.M, dx=Math.cos(a), dy=Math.sin(a);
  let mx=Math.floor(L.x), my=Math.floor(L.y);
  const ddx=Math.abs(1/(dx||1e-9)), ddy=Math.abs(1/(dy||1e-9)), stx=dx<0?-1:1, sty=dy<0?-1:1;
  let sdx=(dx<0?L.x-mx:mx+1-L.x)*ddx, sdy=(dy<0?L.y-my:my+1-L.y)*ddy, side=0, guard=0;
  const max=maxd||14;
  while(guard++<80){ if(sdx<sdy){ sdx+=ddx; mx+=stx; side=0; } else { sdy+=ddy; my+=sty; side=1; }
    const pd=side===0?sdx-ddx:sdy-ddy; if(pd>max) return null;
    const c=(M[my]&&M[my][mx])||'#';
    if(c==='.'||c==='O'||(c==='W'&&labWinBroken(mx,my)&&!(DOOM&&DOOM.crack&&DOOM.crack.x===mx&&DOOM.crack.y===my))) continue;
    return {c,x:mx,y:my,d:pd,side}; }
  return null; }
function labShatter(wx,wy,d){ const L=MCS.lab, R=DOOM; if(!L||labWinBroken(wx,wy)) return false;
  const k=wx+','+wy; labBrokeList().push(k); if(R){ R.crack={x:wx,y:wy,t:0.16,d:d||2}; } doomSnd('glass'); mcSave(); return true; }
function labGlassBurst(wx,wy,d){ const R=DOOM, L=MCS.lab; if(!R||!L) return;
  if(!R.glass) R.glass=[];
  const dx=Math.cos(L.a), dy=Math.sin(L.a), px=-dy*0.66, py=dx*0.66, inv=1/(px*dy-dx*py);
  const sx=wx+0.5-L.x, sy=wy+0.5-L.y, tz=inv*(-py*sx+px*sy), tx=inv*(dy*sx-dx*sy);
  if(tz<0.2) return;
  const scx=VW/2*(1+tx/tz), full=VH/tz, top=VH/2-full/2, bot=VH/2+full/2;
  for(let i=0;i<18;i++){ const ang=(Math.random()-0.5)*1.4, sp=40+Math.random()*140;
    R.glass.push({x:scx+(Math.random()-0.5)*24, y:top+Math.random()*(bot-top)*0.7, vx:Math.sin(ang)*sp+(Math.random()-0.5)*40, vy:-30-Math.random()*80, life:0.45+Math.random()*0.55, max:0.9, w:1+Math.random()*3, h:2+Math.random()*5, col:Math.random()<0.35?'#d8e8f8':'#9ec0d8'}); } }
function doomGlassTick(dt){ const R=DOOM; if(!R) return;
  if(R.crack){ R.crack.t-=dt; if(R.crack.t<=0){ labGlassBurst(R.crack.x,R.crack.y,R.crack.d); R.crack=null; } }
  if(R.glass){ for(const s of R.glass){ s.life-=dt; s.vy+=380*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; } R.glass=R.glass.filter(s=>s.life>0&&s.y<VH+8); } }
function doomDrawGlass(){ const R=DOOM; if(!R||!R.glass) return;
  for(const s of R.glass){ const a=Math.max(0,s.life/s.max); g.globalAlpha=Math.min(1,a*1.4); g.fillStyle=s.col; g.fillRect(Math.round(s.x),Math.round(s.y),Math.max(1,Math.round(s.w)),Math.max(1,Math.round(s.h))); }
  g.globalAlpha=1; }

function doomFire(){ const L=MCS.lab, D=L.doom, R=DOOM, w=DW[D.cur]; if(R.cd>0) return;
  if((D.ammo[w.am]||0)<w.use){ R.cd=0.3; doomSnd('empty'); const alt=DW_ORDER.slice().reverse().find(k=>D.own.includes(k)&&D.ammo[DW[k].am]>0); if(alt&&alt!==D.cur){ D.cur=alt; doomSnd('switch'); mcToast('* Out of ammo! Switched to the '+DW[alt].n+'.',1.6); } else mcToast('* Out of ammo! Look for ammo boxes.',1.6); return; }
  D.ammo[w.am]-=w.use; R.cd=w.cd; R.fireT=0.12; R.flashT=0.07; R.shotsFired=(R.shotsFired||0)+1; doomSnd(D.cur);
  if(LABRT&&!L.boss){ const d=Math.hypot(LABRT.x-L.x,LABRT.y-L.y); if(d<9&&LABRT.mode!=='chase'&&!(LABRT.flee>0)&&Math.random()<0.2) LABRT.alarm=Math.max(LABRT.alarm,2); }   // gunshots are loud...
  for(let p=0;p<w.pel;p++){ const a=L.a+(Math.random()*2-1)*w.spr;
    if(w.proj){ R.shots.push({x:L.x+Math.cos(a)*0.3,y:L.y+Math.sin(a)*0.3,vx:Math.cos(a)*w.proj,vy:Math.sin(a)*w.proj,dmg:w.dmg,k:D.cur==='leaf'?'bolt':'nail',mine:true,life:3,splash:w.splash||0}); continue; }
    const wall=doomRaySolid(a), t=doomRayHit(a), td=t?Math.hypot(t.x-L.x,t.y-L.y):99;
    if(wall&&wall.c==='W'&&!labWinBroken(wall.x,wall.y)&&wall.d<=td){ labShatter(wall.x,wall.y,wall.d); }
    else if(t){ doomDamage(t,w.dmg); R.fx.push({x:t.x,y:t.y,t:0.15,k:'blood'}); } } }
function doomSwitch(k){ const D=MCS.lab.doom; if(!D.own.includes(k)||D.cur===k) return; D.cur=k; doomSnd('switch'); DOOM.cd=Math.max(DOOM.cd,0.2); }
function doomChestNear(){ const L=MCS.lab, D=L.doom; for(const c of doomPlace().chests){ if(D.chests.includes(c.i)) continue; const d=Math.hypot(c.x-L.x,c.y-L.y); if(d>1.25) continue; const a=Math.atan2(c.y-L.y,c.x-L.x); let da=a-L.a; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI; if(Math.abs(da)<0.8||d<0.55) return c; } return null; }
function doomOpenChest(c){ const L=MCS.lab, D=L.doom, w=DW[c.w]; D.chests.push(c.i); if(!D.own.includes(c.w)) D.own.push(c.w); D.own.sort((a,b)=>DW[a].slot-DW[b].slot);
  const gift={shotgun:12,chaingun:60,nailgun:80,leaf:40}[c.w]; D.ammo[w.am]=Math.min(DAM_MAX[w.am],(D.ammo[w.am]||0)+gift); D.cur=c.w; doomSnd('chest'); DOOM.chestAnim={c,t:0}; mcSave();
  mcToast(`* The chest creaks open... you got the ${w.n}! (${w.slot})  +${gift} ${DAM_NAME[w.am]}`,3.2); }
// ---- imps ----
function doomImps(dt){ const L=MCS.lab, R=DOOM; if(DOOM_PEACE) return;
  for(const m of R.imps){ if(m.hp<=0) continue; m.anim+=dt; m.hurt=Math.max(0,m.hurt-dt); const d=Math.hypot(L.x-m.x,L.y-m.y), los=labLOS(m.x,m.y,L.x,L.y), see=!L.hide&&los&&d<(L.doom.flash?7.5:4.5);
    if(m.mode==='idle'){ if(see){ m.mode='chase'; doomSnd('impsee'); } continue; }
    if(L.hide){ m.mode=d>6?'idle':'chase'; continue; }
    m.think-=dt; if(m.think<=0){ m.think=0.5; m.path=d>1.5?labPath(m.x,m.y,L.x,L.y).filter(([x,y])=>labInside(x,y)):[]; }
    if(m.path.length&&d>1.4&&m.hurt<=0){ const [px,py]=m.path[0], dx=px-m.x, dy=py-m.y, l=Math.hypot(dx,dy); if(l<0.08) m.path.shift(); else { const s=Math.min(l,1.15*dt); m.x+=dx/l*s; m.y+=dy/l*s; } }
    m.atk-=dt; if(m.atk<=0&&los&&d<8){ m.atk=2.2+Math.random()*1.0; m.throwT=0.35;
      if(d<0.9){ doomHurt(1,'imp'); } else { const a=Math.atan2(L.y-m.y,L.x-m.x)+(Math.random()-0.5)*0.12; R.shots.push({x:m.x,y:m.y,vx:Math.cos(a)*3.1,vy:Math.sin(a)*3.1,dmg:2,k:'slime',mine:false,life:4}); doomSnd('throw'); } }
    m.throwT=Math.max(0,(m.throwT||0)-dt); if(d>12) m.mode='idle'; } }
// ---- projectiles + pickups ----
function doomShots(dt){ const L=MCS.lab, R=DOOM;
  for(const s of R.shots){ s.life-=dt; if(s.k==='chunk') s.vy+=(s.g||2.2)*dt; const n=3; for(let i=0;i<n&&s.life>0;i++){ s.x+=s.vx*dt/n; s.y+=s.vy*dt/n;
      const cx=Math.floor(s.x), cy=Math.floor(s.y), cc=labCell(s.x,s.y);
      if(cc==='W'&&!labWinBroken(cx,cy)){ labShatter(cx,cy,Math.hypot(s.x-L.x,s.y-L.y)); s.life=0; R.fx.push({x:s.x,y:s.y,t:0.2,k:'spark'}); break; }
      if(!labShotClear(s.x,s.y)){ s.life=0; R.fx.push({x:s.x-s.vx*0.02,y:s.y-s.vy*0.02,t:0.2,k:s.k==='bolt'?'leafpop':'spark'}); if(s.splash) doomSplash(s); break; }
      if(s.mine){ for(const t of doomTargets()){ if(Math.hypot(t.x-s.x,t.y-s.y)<t.r+0.08){ doomDamage(t,s.dmg); s.life=0; R.fx.push({x:s.x,y:s.y,t:0.2,k:s.k==='bolt'?'leafpop':'blood'}); if(s.splash) doomSplash(s,t); break; } } }
      else if(Math.hypot(L.x-s.x,L.y-s.y)<0.3){ s.life=0; doomHurt(s.dmg,s.k); doomSnd('splat'); } } }
  R.shots=R.shots.filter(s=>s.life>0); for(const f of R.fx) f.t-=dt; R.fx=R.fx.filter(f=>f.t>0); doomGlassTick(dt);
  const D=L.doom; for(const p of doomPlace().picks){ const r=(p.gold||p.k==='bullets')?0.95:0.6; if(D.picks.includes(p.i)||Math.hypot(p.x-L.x,p.y-L.y)>r) continue; if(doomTake(p.k)) D.picks.push(p.i); }
  if(R.drops) R.drops=R.drops.filter(p=>!(Math.hypot(p.x-L.x,p.y-L.y)<0.95&&doomTake(p.k)));
  doomFightBoxesPick(); }
function doomSplash(s,skip){ for(const t of doomTargets()) if(t!==skip&&Math.hypot(t.x-s.x,t.y-s.y)<s.splash) doomDamage(t,s.dmg*0.5); }
function doomTake(k){ const D=MCS.lab.doom, [am,n]=DMPICK[k];
  if(am==='health'){ if(P.hp>=P.max) return false; P.hp=Math.min(P.max,P.hp+Math.round(P.max*0.25)); doomSnd('pick'); mcToast('* You picked up a MEDKIT.',1.4); return true; }
  if(D.ammo[am]>=DAM_MAX[am]) return false; D.ammo[am]=Math.min(DAM_MAX[am],D.ammo[am]+n); doomSnd('pick'); mcToast(`* Picked up ${n} ${DAM_NAME[am]}.`,1.4); return true; }
// ---- per-frame update (called from labUpdate before walking) ----
function doomUpdate(dt){ const L=MCS.lab, R=doomRT(), D=L.doom; R.cd=Math.max(0,R.cd-dt); R.fireT=Math.max(0,R.fireT-dt); R.flashT=Math.max(0,R.flashT-dt); R.hurtT=Math.max(0,R.hurtT-dt); labLuckTick(dt);
  if(L.boss) doomFightBoxesTick(dt);
  if(!D.boxHint&&D.intro&&!dialog&&!L.boss){ D.boxHint=true; mcToast('* Gold AMMO boxes glow in the dark. Gold dots mark them on the map.',2.8); }
  if(R.chestAnim){ R.chestAnim.t+=dt; if(R.chestAnim.t>1.4) R.chestAnim=null; }
  if(R.dieT>0){ R.dieT+=dt; if(R.dieT>2.4){ R.dieT=0; P.hp=P.max; R.shots=[]; if(L.boss){ doomBossReset(); } else { labAfterCatch(); for(const m of R.imps) if(m.hp>0){ m.mode='idle'; m.x=m.hx; m.y=m.hy; } } } return true; }
  if(!D.intro){ D.intro=true; mcSave(); say(['* Something is lying by the ladder... a FLASHLIGHT, a PISTOL and a box of ammo.','* (F or LIGHT: flashlight.  X or tap: shoot.  Z: use.  1-5 / SWITCH: weapons.)','* There are CHESTS somewhere in these halls. Maybe more weapons...']); return true; }
  if(pressed.f){ D.flash=!D.flash; doomSnd('light'); }
  for(const k of DW_ORDER) if(pressed['w'+DW[k].slot]) doomSwitch(k);
  if(pressed.sw){ const o=D.own, i=o.indexOf(D.cur); doomSwitch(o[(i+1)%o.length]); }
  R.useOnly=!!pressed.u; if(pressed.u){ const c=doomChestNear(); if(c){ doomOpenChest(c); } else pressed.a=true; }
  if(!L.hide){ const w=DW[D.cur]; if(pressed.b||(w.auto&&held.b)) doomFire(); if(w.auto&&held.a&&R.heldA>0.25) doomFire(); R.heldA=held.a?(R.heldA||0)+dt:0; }
  if(L.boss) doomBossUpdate(dt); else doomImps(dt);
  doomShots(dt);
  if(held.sl||held.sr){ const s=((held.sr?1:0)-(held.sl?1:0))*2.0*dt, nx=L.x-Math.sin(L.a)*s, ny=L.y+Math.cos(L.a)*s, r=0.22; const free=(x,y)=>labCell(x-r,y-r)==='.'&&labCell(x+r,y-r)==='.'&&labCell(x-r,y+r)==='.'&&labCell(x+r,y+r)==='.'; if(free(nx,L.y)) L.x=nx; if(free(L.x,ny)) L.y=ny; }
  if(held.up||held.down||held.sl||held.sr) R.bob+=dt*9; return false; }
// pressed Z on nothing usable: open a chest or shoot
function doomUse(){ const c=doomChestNear(); if(c){ doomOpenChest(c); return; } doomFire(); }
// ---- THE ABOMINATION: first-person boss ----
function doomBossHP(){ return [0,45,60,75,90][DIFF_N[DIFF]||2]; }
function doomBossStart(){ const L=MCS.lab; doomRT(); L.fighting=false; L.hunt=false; L.x=12.5; L.y=15.3; L.a=-Math.PI/2; const hp=doomBossHP();
  L.boss={hp,max:hp,x:13.5,y:11.8,hx:13.5,hy:11.8,t:0,spit:2.2,stab:0,stabT:0,hurt:0,anim:0,down:false,choice:0,summoned:false,ph:1};
  DOOM.shots=[]; DOOM.fightBoxes=null; doomFightBoxesEnsure(); for(const m of DOOM.imps) m.mode='idle'; LABRT.x=1.5; LABRT.y=1.5; LABRT.path=[]; labAudioStart(); mcSave(); mcToast('* THE ABOMINATION! Gold AMMO boxes in this room come back after a few seconds. Shoot it!',2.8); }
function doomBossReset(){ const L=MCS.lab, b=L.boss; b.hp=b.max; b.x=13.5; b.y=11.8; b.down=false; b.spit=2.5; b.stabT=0; b.summoned=false; L.x=12.5; L.y=15.3; L.a=-Math.PI/2; DOOM.shots=[];
  DOOM.imps=DOOM.imps.filter(m=>!m.boss); DOOM.fightBoxes=null; doomFightBoxesEnsure(); say(['* ...you get back up. Your weapons are still with you.','* THE ABOMINATION is waiting in the middle room.']); }
function doomBossUpdate(dt){ const L=MCS.lab, b=L.boss, R=DOOM; b.anim+=dt; b.hurt=Math.max(0,b.hurt-dt);
  if(b.stunCd>0) b.stunCd-=dt;
  if(b.stun>0&&!b.down){ b.stun-=dt; return; }
  if(b.down){ b.downT=(b.downT||0)+dt; if(!b.ended&&b.downT>1.15){ b.ended=true; doomBossEnd(); } return; }
  b.t+=dt; const d=Math.hypot(L.x-b.x,L.y-b.y), los=labLOS(b.x,b.y,L.x,L.y)||d<1.2; b.ph=b.hp<=b.max*0.5?2:1;
  // walk slowly toward you, but stay near the door it is guarding
  if(!L.hide&&d>1.6){ const tx=L.x, ty=L.y; if(!b.path||b.think<=0){ b.think=0.6; b.path=labPath(b.x,b.y,tx,ty).filter(([x,y])=>labInside(x,y)); } b.think-=dt;
    if(b.path.length){ const [px,py]=b.path[0], dx=px-b.x, dy=py-b.y, l=Math.hypot(dx,dy); if(l<0.08) b.path.shift(); else if(Math.hypot(px-(b.hx||13.5),py-(b.hy||11.8))<5.5){ const s=Math.min(l,(b.ph>1?0.95:0.75)*dt); b.x+=dx/l*s; b.y+=dy/l*s; } } }
  if(L.hide) return;
  // ACID SPIT: a fan of 3 (5 when hurt) acid blobs
  b.spit-=dt; if(b.spit<=0&&los&&d<10&&b.stabT<=0){ b.spit=b.ph>1?1.7:2.3; b.atkT=0.5; const a0=Math.atan2(L.y-b.y,L.x-b.x), n=b.ph>1?5:3;
    for(let i=0;i<n;i++){ const a=a0+(i-(n-1)/2)*0.22; R.shots.push({x:b.x+Math.cos(a)*0.5,y:b.y+Math.sin(a)*0.5,vx:Math.cos(a)*2.7,vy:Math.sin(a)*2.7,dmg:3,k:'acid',mine:false,life:5}); } labSfx('roar'); }
  // LEG STAB: if you get too close, the legs rise (0.65s warning, screen edges flash), then stab
  if(b.stabT>0){ b.stabT-=dt; if(b.stabT<=0){ doomSnd('stomp'); b.atkT=0.3; if(Math.hypot(L.x-b.x,L.y-b.y)<2.0) doomHurt(5,'stab'); } }
  else if(d<1.9){ b.stab-=dt; if(b.stab<=0){ b.stab=1.6; b.stabT=0.9; } }
  b.atkT=Math.max(0,(b.atkT||0)-dt);
  // SCREECH at half HP: calls two lab imps
  if(b.ph>1&&!b.summoned){ b.summoned=true; labSfx('screech'); mcToast('* THE ABOMINATION screeches! Something answers from the vents...',2.6);
    for(const [x,y] of [[11.5,14.5],[15.5,14.5]]) if(labInside(x,y)) R.imps.push({i:900+R.imps.length,x,y,hx:x,hy:y,hp:4,mode:'chase',t:0,atk:2.5,hurt:0,path:[],think:0,anim:0,boss:true}); }
  doomImps(dt); }
function doomBossDown(){ const L=MCS.lab, b=L.boss; b.down=true; b.downT=0; DOOM.shots=[]; for(const m of DOOM.imps) if(m.boss) m.hp=0; labSfx('roar'); }
function doomRollDrop(){ return Math.random()<0.5?'teeth':'skin'; }
function doomGiveDrop(drop){ const k=drop==='teeth'?'mc_teeth':'mc_skin'; if(!P.keys.includes(k)) P.keys.push(k); mcSet('abom_drop',drop); MCS.drop=drop; }
function doomBossEnd(k){ const L=MCS.lab; L.boss=null;
  const drop=(k==='teeth'||k==='skin')?k:doomRollDrop();
  mcSet('boss_abomination','win'); P.exp+=60; P.kills++; P.gold+=120;
  doomGiveDrop(drop); labGrantLuck();
  L.luckShow={t:0,drop}; L.luckThen=()=>{ L.fighting=true; MC_BOSS.abomination.onEnd(drop); };
  mcSave(); }
// ---- drawing helpers ----
function doomLight(dist,x,out,flick){ const L=MCS.lab, D=L&&L.doom, W=LAB_W, c=(x-W/2)/(W/2); let l;
  if(!D) return null;
  if(D.flash){ const cone=Math.max(0,1-Math.pow(c/0.62,2)); l=0.03+1.2/(1+dist*dist*0.22)*(0.08+0.92*cone)*flick; }
  else l=0.03+0.45/(1+dist*dist*0.7)*(1-0.6*c*c)*flick;
  if(DOOM&&DOOM.flashT>0) l+=0.45/(1+dist*0.5); if(out) l+=0.3; return l>0.97?0.97:l; }
function doomSprites(spr){ const L=MCS.lab, R=DOOM, A=doomArt(), D=L.doom; if(!R||!A) return;
  if(A.chest) for(const c of doomPlace().chests){ const op=D.chests.includes(c.i); spr.push({x:c.x,y:c.y,im:A.chest[op?1:0],hh:0.36,lift:0}); }
  for(const p of doomPlace().picks) if(!D.picks.includes(p.i)){ const gold=!!p.gold; const im=gold?(A.ammo||(A.pick&&A.pick.bullets)):((A.pick&&A.pick[p.k])||A.ammo); if(!im) continue; spr.push(Object.assign(doomAmmoLook(p,p.i),{im})); }
  for(const p of R.drops||[]){ const im=A.ammo||(A.pick&&A.pick[p.k])||A.ammo; if(!im) continue; spr.push(Object.assign(doomAmmoLook({x:p.x,y:p.y,gold:true},p.x),{im})); }
  if(L.boss) for(const p of doomFightBoxesEnsure()) if(p.up){ const im=A.ammo||(A.pick&&A.pick.bullets); if(!im) continue; spr.push(Object.assign(doomAmmoLook(p,p.i),{im,fight:true})); }
  for(const c of R.corpses) spr.push({x:c.x,y:c.y,im:A.imp[4],hh:0.5,lift:0});
  for(const m of R.imps) if(m.hp>0) spr.push({x:m.x,y:m.y,im:A.imp[m.hurt>0?3:m.throwT>0?2:Math.floor(m.anim*4)%2],hh:0.62,lift:0,cre:true});
  for(const s of R.shots){ const im=A[s.k]||A.acid||A.nail; if(!im) continue; spr.push({x:s.x,y:s.y,im,hh:s.k==='chunk'?0.12:s.k==='acid'?0.1:s.k==='nail'?0.04:0.07,lift:0.42,glowAll:true}); }
  if(L.boss&&A.boss){ const b=L.boss, f=Math.floor(b.anim*(b.ph>1?7:4))%4; spr.push({x:b.x,y:b.y,im:(b.atkT>0||b.stabT>0)&&A.bossA?A.bossA[f]:A.boss[f],hh:b.down?0.9:1.7,lift:b.down?-0.15:(b.stabT>0?0.05:0),cre:true,boss:true}); } }
function doomDrawAmmoLabels(spr,W,H,hz){ if(!spr) return;
  for(const s of spr){ if(!s.label||!(s.tz>0.25)) continue; const scx=W/2*(1+s.tx/s.tz); if(scx<2||scx>W-2) continue;
    const col=Math.floor(scx); if(col>=0&&col<W&&LAB.z&&s.tz>=LAB.z[col]) continue;
    const full=H/s.tz, sh=full*s.hh, fy=hz+full/2-s.lift*full, top=fy-sh;
    const X=scx*VW/W, Y=Math.max(16,top*VH/H-9);
    g.fillStyle='rgba(0,0,0,0.6)'; g.fillRect(X-16,Y-1,32,11);
    txt(s.label,X,Y,'#ffe14a',8,'center'); } }
function doomAmmoBlips(ox,oy){ const L=MCS&&MCS.lab, D=L&&L.doom; if(!L) return;
  const dot=(x,y)=>{ const pulse=0.55+0.45*Math.sin(T*6+x); g.fillStyle='rgb('+(200+55*pulse|0)+','+(150+70*pulse|0)+',20)'; g.fillRect(ox+Math.floor(x*2)-1,oy+Math.floor(y*2)-1,3,3); };
  if(typeof doomPlace==='function'){ for(const p of doomPlace().picks||[]){ if(!p.gold) continue; if(D&&(D.picks||[]).includes(p.i)) continue; dot(p.x,p.y); } }
  if(DOOM&&DOOM.drops) for(const p of DOOM.drops) dot(p.x,p.y);
  if(L.boss&&DOOM&&DOOM.fightBoxes) for(const p of DOOM.fightBoxes) if(p.up) dot(p.x,p.y); }
function doomDrawView(){ const L=MCS.lab, D=L.doom, R=DOOM; if(!R) return; const im=IMG.doom_weap, w=DW[D.cur], i=DW_ORDER.indexOf(D.cur);
  if(R.hurtT>0){ g.fillStyle=`rgba(200,0,0,${R.hurtT*0.9})`; g.fillRect(0,0,VW,VH); }
  if(L.boss&&L.boss.stabT>0&&Math.floor(T*12)%2){ g.fillStyle='rgba(255,40,40,.35)'; g.fillRect(0,0,VW,6); g.fillRect(0,206,VW,6); g.fillRect(0,0,6,212); g.fillRect(VW-6,0,6,212); }
  if(L.hide) return;
  const bx=Math.round(Math.sin(R.bob)*5), by=Math.round(Math.abs(Math.cos(R.bob))*4), fire=R.fireT>0.04, sw=R.cd>0&&R.fireT<=0&&R.cd>w.cd+0.01;
  if(IMG.doom_misc&&D.flash) g.drawImage(IMG.doom_misc,96,32,32,32,22-bx,148+by,64,64);
  if(im) g.drawImage(im,i*64,fire?48:0,64,48,VW/2-64+bx,212-96+by+(fire?2:0),128,96);
  if(R.chestAnim){ const t=R.chestAnim.t, k=R.chestAnim.c.w, y=110-Math.min(1,t/0.5)*30; g.globalAlpha=Math.min(1,(1.4-t)/0.3); g.fillStyle='rgba(255,230,120,.25)'; g.fillRect(VW/2-50,y-36,100,72); if(im) g.drawImage(im,DW_ORDER.indexOf(k)*64,0,64,48,VW/2-32,y-24,64,48); txt(DW[k].n+'!',200,y+28,'#ffe08a',12,'center'); g.globalAlpha=1; }
  // crosshair
  g.fillStyle='rgba(255,240,200,.55)'; g.fillRect(199,104,2,6); g.fillRect(196,106,8,2); }
function doomDrawHUD(){ const L=MCS.lab, D=L.doom, w=DW[D.cur], y=212; g.fillStyle='#3a3530'; g.fillRect(0,y,VW,VH-y); g.fillStyle='#5a524a'; g.fillRect(0,y,VW,2); g.fillStyle='#24201c'; g.fillRect(0,VH-2,VW,2);
  const cell=(x,wd,label,val,col)=>{ g.fillStyle='#2a2622'; g.fillRect(x,y+3,wd,24); g.fillStyle='#4a443c'; g.fillRect(x,y+3,wd,1); txt(val,x+wd/2,y+5,col,12,'center'); txt(label,x+wd/2,y+19,'#c8bca8',8,'center'); };
  cell(3,60,DAM_NAME[w.am],String(D.ammo[w.am]),'#ff4030');
  cell(66,52,'HEALTH',Math.round(P.hp/P.max*100)+'%','#ff4030');
  // the knight's face (hurt = cracked visor)
  { const fx=122, f=P.hp/P.max; g.fillStyle='#2a2622'; g.fillRect(fx,y+3,26,24); g.fillStyle='#9aa0b0'; g.fillRect(fx+5,y+5,16,18); g.fillStyle='#cfd4e0'; g.fillRect(fx+5,y+5,16,3); g.fillStyle='#1a1c24'; g.fillRect(fx+8,y+12,10,3);
    g.fillStyle=f<0.3?'#ff3030':'#ffe060'; g.fillRect(fx+9+(Math.floor(T*0.7)%3===0?1:0),y+13,2,1); g.fillRect(fx+15+(Math.floor(T*0.7)%3===0?1:0),y+13,2,1); g.fillStyle='#d23'; g.fillRect(fx+11,y+3,4,3);
    if(f<0.6){ g.fillStyle='#600'; g.fillRect(fx+6,y+17,3,4); } if(f<0.3){ g.fillRect(fx+16,y+8,3,6); g.fillRect(fx+12,y+19,4,2); } if(DOOM&&DOOM.hurtT>0){ g.fillStyle='rgba(255,0,0,.4)'; g.fillRect(fx+5,y+5,16,18); } }
  // ARMS 1-5
  g.fillStyle='#2a2622'; g.fillRect(151,y+3,62,24); DW_ORDER.forEach((k,i)=>{ const own=D.own.includes(k); txt(String(i+1),160+i*11,y+5,D.cur===k?'#ffe060':own?'#e8dcc0':'#5a524a',8,'center'); }); txt('ARMS',182,y+19,'#c8bca8',8,'center');
  cell(216,88,'WEAPON',w.n,'#ffe08a');
  // keys + flashlight
  g.fillStyle='#2a2622'; g.fillRect(307,y+3,90,24); for(let i=0;i<5;i++){ const got=i<L.keys.length; g.fillStyle=got?'#ffd63c':'#4a443c'; g.fillRect(312+i*11,y+6,4,7); g.fillRect(316+i*11,y+9,4,2); g.fillRect(318+i*11,y+9,1,4); }
  txt(D.flash?'LIGHT ON':'LIGHT OFF',336,y+18,D.flash?'#fff6c0':'#777',8,'center'); g.fillStyle=D.flash?'#fff6a0':'#555'; g.fillRect(378,y+8,12,6); g.fillRect(390,y+6,4,10); }
function doomDrawOver(){ const L=MCS.lab, R=DOOM;
  doomDrawGlass();
  labLuckDraw();
  if(L.boss){ const b=L.boss; g.fillStyle='rgba(0,0,0,.6)'; g.fillRect(100,16,200,16); txt('THE ABOMINATION',200,17,'#ff6060',8,'center'); g.fillStyle='#400'; g.fillRect(110,26,180,4); g.fillStyle='#e33'; g.fillRect(110,26,Math.round(180*b.hp/b.max),4);
    if(b.down){ g.fillStyle='rgba(0,0,0,.7)'; g.fillRect(60,120,280,40); txt('* THE ABOMINATION collapses...',200,128,'#fff',10,'center'); txt('A prize drops from its body.',200,144,'#ffe08a',8,'center'); } }
  if(R&&R.dieT>0){ const k=Math.min(1,R.dieT/1.2); g.fillStyle=`rgba(120,0,0,${0.4+0.5*k})`; g.fillRect(0,0,VW,VH); g.fillStyle=`rgba(0,0,0,${k*0.6})`; g.fillRect(0,0,VW,VH*k*0.6); if(R.dieT>0.6) txt('YOU DIED',200,100,'#ff3030',16,'center'); } }
// ---- iPad buttons (LIGHT / SWITCH / USE), only shown in the lab ----
let DOOM_PADV=null;
function doomPad(on){ on=!!(on&&IS_TOUCH);
  if(DOOM_PADV!==on){ DOOM_PADV=on; document.querySelectorAll('#pad .lb').forEach(el=>{ if(el.dataset.k==='leave'||el.dataset.k==='noclip') return; el.style.display=on?'flex':'none'; }); }
  if(typeof abomLeavePad==='function') abomLeavePad(); }
setInterval(()=>{ if(!(state==='mc'&&typeof MCS!=='undefined'&&MCS&&MCS.lab)) doomPad(false); else if(typeof abomLeavePad==='function') abomLeavePad(); },300);

// v10: chase minions - every time THE ABOMINATION starts chasing (and every few seconds during the final hunt) it spits out lab imps near itself
function doomMinions(R,n){ if(DOOM_PEACE||!DOOM) return; const alive=DOOM.imps.filter(m=>m.hp>0&&m.minion).length; if(alive>=6) return; let made=0;
  for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){ if(made>=n) break; const x=Math.floor(R.x)+a+0.5, y=Math.floor(R.y)+b+0.5; if(!labInside(x,y)) continue;
    DOOM.imps.push({i:1000+DOOM.imps.length,x,y,hx:x,hy:y,hp:3,mode:'chase',t:0,atk:1.6+Math.random(),hurt:0,path:[],think:0,anim:Math.random()*3,minion:true}); made++; }
  if(made){ doomSnd('impsee'); mcToast(made>1?'* It spits out '+made+' MINIONS! Shoot them!':'* It spits out a MINION! Shoot it!',1.8); } }
