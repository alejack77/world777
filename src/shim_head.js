/* ===== Abomination Maze: tiny engine shim =====
   The lab, the creature, the DOOM-style gun/flashlight, the middle-room boss and the music below are the REAL WORLDS code
   (copied unchanged from WORLDS mc/lab3d.js, doom.js, v10b.js, keyseed.js, labv20.js, abom116.js, abom117_theme.js).
   This shim only supplies the few engine pieces those files expect (screen, input, dialog box, audio, player stats). */
"use strict";
const ASSETS=__ASSETS__;
const VW=400, VH=240;
const cv=document.getElementById('c'), ctx=cv.getContext('2d');
const buf=document.createElement('canvas'); buf.width=VW; buf.height=VH;
const g=buf.getContext('2d'); g.imageSmoothingEnabled=false;
let scale=1, ox=0, oy=0;
const IS_TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const STANDALONE=(navigator.standalone===true)||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
function resize(){
  const dpr=window.devicePixelRatio||1, w=window.innerWidth, h=window.innerHeight;
  cv.width=Math.floor(w*dpr); cv.height=Math.floor(h*dpr);
  const fit=Math.min(cv.width/VW,cv.height/VH), ifit=Math.floor(fit);
  scale=(ifit>=1&&fit-ifit<0.08)?ifit:fit;
  ox=Math.floor((cv.width-VW*scale)/2); oy=Math.floor((cv.height-VH*scale)/2);
  if(IS_TOUCH){ document.getElementById('pad').style.display='block'; oy=0;
    document.getElementById('rot').style.display=h>w?'flex':'none';
    const S=Math.round(Math.max(40,Math.min(58,h*0.075))), AB=Math.round(S*1.5), m=14;
    const abx=w-m-AB*2-12, aby=h-m-AB-10;
    JOY.rx=m+76; JOY.ry=h-m-76; if(!JOY.id) placeJoy(JOY.rx,JOY.ry);
    document.querySelectorAll('#pad .b').forEach(el=>{ const k=el.dataset.k; el.style.bottom=''; el.style.right='';
      if(el.classList.contains('lb')){ const LS=Math.round(S*1.15), idx=['f','sw','u'].indexOf(k);
        el.style.width=Math.round(LS*1.55)+'px'; el.style.height=LS+'px'; el.style.left=(abx-(idx+1)*(Math.round(LS*1.55)+10)-8)+'px'; el.style.top=Math.round(Math.min(aby+AB-LS,h*0.87-LS-4))+'px'; }
      else { el.style.width=AB+'px'; el.style.height=AB+'px'; el.style.left=(k==='a'?abx+AB+12:abx)+'px'; el.style.top=(k==='a'?aby-AB*0.45:aby)+'px'; } });
  } }
const IMG={}; let loaded=0; const names=Object.keys(ASSETS);
names.forEach(n=>{ const im=new Image(); im.onload=()=>{loaded++;}; im.src=ASSETS[n]; IMG[n]=im; });
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
function txt(s,x,y,col='#fff',size=10,align='left'){ g.font=`bold ${size}px "Courier New",monospace`; g.textAlign=align; g.textBaseline='top'; g.fillStyle='#000'; g.fillText(s,x+1,y+1); g.fillStyle=col; g.fillText(s,x,y); }
function wrap(s,maxw,size=10){ g.font=`bold ${size}px "Courier New",monospace`; const out=[]; s.split('\n').forEach(par=>{let line=''; par.split(' ').forEach(w=>{const t=line?line+' '+w:w; if(g.measureText(t).width>maxw&&line){out.push(line);line=w;} else line=t;}); out.push(line);}); return out; }
function box(x,y,w,h){ g.fillStyle='#000'; g.fillRect(x,y,w,h); g.strokeStyle='#fff'; g.lineWidth=2; g.strokeRect(x+1,y+1,w-2,h-2); }
function sprite(name,col,row,x,y,s=1,fw=64,fh=64,axx=32,ayy=61){ const im=IMG[name]; if(!im) return; g.drawImage(im,col*fw,row*fh,fw,fh,Math.round(x-axx*s),Math.round(y-ayy*s),fw*s,fh*s); }
// ---------------- audio ----------------
let AC=null;
function initAudio(){ if(AC){ if(AC.state==='suspended') AC.resume(); return; } try{ AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); }catch(e){} }
function beep(f=440,d=0.06,type='square',v=0.05){ if(!AC) return; const o=AC.createOscillator(), gn=AC.createGain(); o.type=type; o.frequency.value=f;
  gn.gain.setValueAtTime(v,AC.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+d); o.connect(gn); gn.connect(AC.destination); o.start(); o.stop(AC.currentTime+d); }
const SFX={sel:()=>beep(660,0.05),ok:()=>{beep(520,0.06);setTimeout(()=>beep(780,0.08),60)},text:()=>beep(300+Math.random()*80,0.025,'square',0.025),
  hurt:()=>beep(120,0.15,'sawtooth',0.08),hit:()=>{beep(200,0.08,'square',0.07);setTimeout(()=>beep(140,0.1),70)},
  win:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,0.1,'triangle',0.07),i*110))}};
function fanfareSmall(){ [660,880,1100].forEach((f,i)=>setTimeout(()=>beep(f,0.09,'triangle',0.06),i*90)); }
// ---------------- input (same keys and touch pad as WORLDS) ----------------
const held={}, pressed={};
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  KeyZ:'a',Enter:'a',Space:'a',KeyX:'b',Escape:'b',ShiftLeft:'b',ControlLeft:'b',ControlRight:'b',
  KeyF:'f',KeyQ:'sl',KeyE:'sr',KeyR:'sw',Digit1:'w1',Digit2:'w2',Digit3:'w3',Digit4:'w4',Digit5:'w5',PageUp:'looku',PageDown:'lookd'};
function press(k){ if(!held[k]) pressed[k]=true; held[k]=true; initAudio(); }
function release(k){ held[k]=false; }
window.addEventListener('keydown',e=>{ const k=KEYMAP[e.code]; if(k){ press(k); e.preventDefault(); } });
window.addEventListener('keyup',e=>{ const k=KEYMAP[e.code]; if(k){ release(k); e.preventDefault(); } });
document.querySelectorAll('#pad .b').forEach(el=>{ const k=el.dataset.k;
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); press(k); });
  const up=e=>{ el.classList.remove('on'); release(k); };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); el.addEventListener('lostpointercapture',up); });
const JOY={id:null,cx:0,cy:0,rx:90,ry:600,R:56};
function placeJoy(x,y){ const b=document.getElementById('joyb'); b.style.left=x+'px'; b.style.top=y+'px'; }
function knob(dx,dy){ document.getElementById('joyk').style.transform=`translate(${dx}px,${dy}px)`; }
function joyDirs(dx,dy){ const L=Math.hypot(dx,dy), dead=JOY.R*0.28; const want={up:false,down:false,left:false,right:false};
  if(L>dead){ const a=Math.atan2(dy,dx), oct=Math.round(a/(Math.PI/4)); const v=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]][(oct+8)%8];
    want.right=v[0]>0; want.left=v[0]<0; want.down=v[1]>0; want.up=v[1]<0; }
  for(const k in want){ if(want[k]&&!held[k]) press(k); else if(!want[k]&&held[k]) release(k); } }
let state='title', T=0, LASTTAP=null;
const TAPSTATES=['title','gameover'];
function tapMode(){ return TAPSTATES.includes(state)||!!dialog||!!(MCS&&MCS.cut)||(typeof LABCAM!=='undefined'&&!!LABCAM); }
function joyRelease(){ JOY.id=null; JOY.dx=0; JOY.dy=0; knob(0,0); for(const k of ['up','down','left','right']) if(held[k]) release(k); placeJoy(JOY.rx,JOY.ry); }
const LOOK={id:null,y:0,x0:0,y0:0,dragged:false};
function lookMax(){ return 35*Math.PI/180; }
function lookApply(dy){ if(!(MCS&&MCS.lab)) return; const a=(MCS.lab.look||0)-dy*0.0065; MCS.lab.look=Math.max(-lookMax(),Math.min(lookMax(),a)); }
cv.addEventListener('pointerdown',e=>{ e.preventDefault(); initAudio();
  if(IS_TOUCH&&JOY.id===null&&e.clientX<window.innerWidth*0.5&&!tapMode()){
    JOY.id=e.pointerId; JOY.dx=0; JOY.dy=0; JOY.cx=e.clientX; JOY.cy=e.clientY; placeJoy(JOY.cx,JOY.cy); knob(0,0); try{ cv.setPointerCapture(e.pointerId); }catch(_){} return; }
  if(IS_TOUCH&&LOOK.id===null&&e.clientX>=window.innerWidth*0.5&&!tapMode()&&MCS&&MCS.lab&&!MCS.cut&&!dialog&&!MCS.lab.hide){
    LOOK.id=e.pointerId; LOOK.y=e.clientY; LOOK.x0=e.clientX; LOOK.y0=e.clientY; LOOK.dragged=false; try{ cv.setPointerCapture(e.pointerId); }catch(_){} return; }
  { const dpr=window.devicePixelRatio||1; LASTTAP={x:(e.clientX*dpr-ox)/scale,y:(e.clientY*dpr-oy)/scale,t:performance.now()}; }
  press('a'); setTimeout(()=>release('a'),60); });
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===LOOK.id){ e.preventDefault(); const dy=e.clientY-LOOK.y; LOOK.y=e.clientY; if(Math.abs(e.clientY-LOOK.y0)+Math.abs(e.clientX-LOOK.x0)>8) LOOK.dragged=true; lookApply(dy); return; }
  if(e.pointerId!==JOY.id) return; e.preventDefault();
  let dx=e.clientX-JOY.cx, dy=e.clientY-JOY.cy; const L=Math.hypot(dx,dy); if(L>JOY.R){dx*=JOY.R/L;dy*=JOY.R/L;}
  JOY.dx=dx; JOY.dy=dy; knob(dx,dy); joyDirs(dx,dy); });
const lookEnd=e=>{ if(e.pointerId!==LOOK.id) return; const tap=!LOOK.dragged; LOOK.id=null; if(tap){ press('a'); setTimeout(()=>release('a'),60); } };
cv.addEventListener('pointerup',lookEnd); cv.addEventListener('pointercancel',lookEnd); cv.addEventListener('lostpointercapture',lookEnd);
const joyEnd=e=>{ if(e.pointerId!==JOY.id) return; joyRelease(); };
cv.addEventListener('pointerup',joyEnd); cv.addEventListener('pointercancel',joyEnd); cv.addEventListener('lostpointercapture',joyEnd);
for(const ev of ['pointerup','pointercancel']) window.addEventListener(ev,joyEnd,true);
function releaseAll(){ joyRelease(); for(const k in held) if(held[k]) release(k); document.querySelectorAll('#pad .b.on').forEach(el=>el.classList.remove('on')); }
window.addEventListener('blur',releaseAll); window.addEventListener('pagehide',releaseAll); document.addEventListener('visibilitychange',()=>{ if(document.hidden) releaseAll(); });
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());
window.addEventListener('resize',resize); window.addEventListener('orientationchange',()=>setTimeout(resize,200));
// ---------------- player, difficulty, dialog box (same look as WORLDS) ----------------
const P={x:40,y:384,dir:0,frame:0,anim:0,hp:100,max:100,lv:1,exp:0,kills:0,spares:0,gold:0,inv:[],keys:[]};
const DIFFS=['easy','medium','hard','extreme'], DIFF_N={easy:1,medium:2,hard:3,extreme:4}, DIFF_M={easy:0,medium:1,hard:2,extreme:3};
let DIFF='easy';
let dialog=null, B=null, ENC=null, MENU=null, owFace=null, encGrace=0;
function say(lines,then,opt){ dialog={lines:Array.isArray(lines)?lines:[lines],i:0,chars:0,then,cancel:!!(opt&&(opt.cancel||opt===true))}; }
function sayAsk(lines,then){ say(lines,then,{cancel:true}); }
function updateDialog(dt){ const d=dialog, full=d.lines[d.i];
  if(d.chars<full.length){ const before=Math.floor(d.chars); d.chars+=dt*45; if(Math.floor(d.chars)>before&&full[before]!==' ') SFX.text(); }
  if(pressed.b&&d.cancel){ dialog=null; SFX.sel(); return; }
  if(pressed.a||pressed.b){ if(d.chars<full.length) d.chars=full.length; else { d.i++; d.chars=0; if(d.i>=d.lines.length){ const t=d.then; dialog=null; if(t) t(); } } } }
function drawDialog(x=12,y=166,w=376,h=66,face=null){ if(!dialog) return; box(x,y,w,h); let tx=x+10;
  const lines=wrap(dialog.lines[dialog.i].slice(0,Math.floor(dialog.chars)),w-(tx-x)-10); lines.forEach((l,i)=>txt(l,tx,y+8+i*13));
  if(dialog.chars>=dialog.lines[dialog.i].length&&Math.floor(T*3)%2) txt('\u25BC',x+w-16,y+h-14,'#ff0'); }
// ---------------- the little bit of "multiverse" engine the lab files talk to ----------------
let MCS=null;
function mcNew(){ return {ch:3,room:2,flags:{},rs:{},shards:{},code:'0000',v:1,time:0,labRuns:0}; }
function mcSave(){ return true; }
function mcFlag(f){ return !!(MCS&&MCS.flags[f]); }
function mcSet(f,v=true){ MCS.flags[f]=v; }
function mcToast(msg,t=2.2){ MCS.toast={msg,t}; }
function mcCut(list,then){ MCS.cut={list,i:-1,then}; mcCutNext(); }
function mcCutNext(){ const c=MCS.cut; c.i++; if(c.i>=c.list.length){ MCS.cut=null; if(c.then) c.then(); return; } const s=c.list[c.i]; if(s.fx) s.fx(); say(s.lines,()=>mcCutNext()); }
function mcDrawCut(){ const c=MCS.cut, s=c.list[Math.max(0,c.i)]; g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
  if(s&&s.draw) s.draw();
  if(s&&s.title){ g.fillStyle='rgba(0,0,0,.7)'; g.fillRect(0,8,VW,40); txt(s.title,200,12,'#ffe14a',16,'center'); if(s.sub) txt(s.sub,200,32,'#fff',10,'center'); }
  drawDialog(12,166,376,66,null); }
function mcEnterRoom(){}
function mcRespawn(){ if(MCS.lab){ labRespawnFight(); return; } }
const MC_CH=[]; const KEYITEMS={}; const MC_BOSS={abomination:{onEnd:function(drop){ if(typeof AMX!=='undefined') AMX.bossWon(drop); }}};
function footOn(){ return false; }
