// ======================= v8: THE SECRET LAB - a real 3-D first-person maze (raycaster) =======================
// Lives inside state 'mc' as an overlay: while MCS.lab is set, mcUpdate/mcDraw hand over to labUpdate/labDraw.
// Map cells: # rock  O open water outside the lab  w lab wall  g green-room wall  C scratched clue wall  L locker (hide)
//            W window (see-through)  V vent (only the creature fits)  E exit door  . floor
// Sounds: everything is synthesised live with WebAudio (oscillators + generated noise). No sound files or kits.
const LAB_N=27, LAB_W=200, LAB_H=120;
function labLookMax(){ return 35*Math.PI/180; }
function labHorizon(H){ H=H||LAB_H; const a=Math.max(-labLookMax(),Math.min(labLookMax(),(MCS&&MCS.lab&&MCS.lab.look)||0)); return Math.round(H/2+Math.tan(a)*(H/2)); }
function labLookTick(dt){ const L=MCS&&MCS.lab; if(!L) return; let d=0; if(held.looku) d+=1.4*dt; if(held.lookd) d-=1.4*dt; if(d) L.look=Math.max(-labLookMax(),Math.min(labLookMax(),(L.look||0)+d)); }
let LAB=null, LABRT=null, LABAU=null;
function labRunN(){ return (MCS&&(MCS.labRuns|0))||0; }
function labVisit(){ const L=MCS&&MCS.lab; return (L&&L.run!=null)?(L.run|0):labRunN(); }
function labKeysNeed(run){ if(run==null) run=labVisit(); return 5+3*(run|0); }
function labKeyWord(n){ return ({5:'FIVE',8:'EIGHT',11:'ELEVEN',14:'FOURTEEN',17:'SEVENTEEN'}[n]||String(n)); }
function labStunTime(){ return Math.max(0.8, 3-0.8*labVisit()); }
function labStunCd(){ return 7+3*labVisit(); }
function labNoteText(id){ const n=labKeysNeed(), w=labKeyWord(n), raw=LAB_TXT[id]||[]; return raw.map(s=>s.replace(/FIVE/g,w).replace(/5 keys/g,n+' keys')); }
const LAB_TXT={
  n1:['* A crumpled note: "FIVE keys open the EXIT. The exit is the MIDDLE ROOM."','* "If you hear BREATHING or STOMPING, hide in a LOCKER. Fast."'],
  n2:['* A note in shaky writing: "One key is in the GREEN ROOM."','* "No keys in the middle room. The middle room IS the way out."'],
  n3:['* A note, torn: "Every key I took... it got SMARTER. Faster."','* "When I took the last one it never stopped chasing me. RUN to the middle."'],
  c1:['* Scratched into the wall: "THE WINDOWS... IT SWIMS AROUND US"'],
  c2:['* Scratched into the wall: "IT CAN\'T SEE INSIDE THE LOCKERS"'],
  c3:['* Scratched into the wall: "IT SQUEEZES IN THROUGH THE VENTS"'],
  c4:['* Deep scratches: "THE MIDDLE ROOM IS THE EXIT. FIVE LOCKS. FIVE KEYS."']};
function labGen(){ let seed=90210; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const N=LAB_N, M=[]; for(let y=0;y<N;y++){ M.push([]); for(let x=0;x<N;x++) M[y].push(x===0||y===0||x===N-1||y===N-1?'#':(x<3||x>23||y<3||y>23)?'O':'w'); }
  const C=10, vis=[], st=[[0,9]]; for(let i=0;i<C*C;i++) vis.push(false); vis[9*C]=true; M[22][4]='.';
  while(st.length){ const [i,j]=st[st.length-1], nb=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>{ const a=i+dx,b=j+dy; return a>=0&&b>=0&&a<C&&b<C&&!vis[b*C+a]; });
    if(!nb.length){ st.pop(); continue; } const [dx,dy]=nb[Math.floor(rnd()*nb.length)], a=i+dx, b=j+dy; vis[b*C+a]=true; M[4+2*b][4+2*a]='.'; M[4+2*j+dy][4+2*i+dx]='.'; st.push([a,b]); }
  for(let k=0;k<28;k++){ const x=5+2*Math.floor(rnd()*9), y=4+2*Math.floor(rnd()*10); if(rnd()<0.5) M[y][x]='.'; else M[x][y]='.'; }   // more loops: fewer dead ends, a bit easier to run circles
  for(let k=0;k<8;k++){ const x=5+Math.floor(rnd()*17), y=5+Math.floor(rnd()*17); if(!(M[y]&&M[y][x]==='w')) continue; if(x>=10&&x<=16&&y>=10&&y<=16) continue; const n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>M[y+b]&&M[y+b][x+a]==='.').length; if(n>=1&&n<=2) M[y][x]='.'; }
  const room=(x0,y0,x1,y1)=>{ for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) M[y][x]='.'; };
  room(4,20,6,22); room(11,11,15,15); room(18,4,22,7); room(4,4,7,6);
  for(let y=3;y<=8;y++) for(let x=17;x<=23;x++) if(M[y][x]==='w') M[y][x]='g'; M[8][19]='.'; M[8][21]='.';     // green room walls, two ways in
  const outer=(x,y)=>x===3||y===3||x===23||y===23, inward=(x,y)=>x===3?[4,y]:x===23?[22,y]:y===3?[x,4]:[x,22];
  for(const [x,y] of [[3,21],[5,23],[3,13],[13,23],[23,15],[23,9],[9,3],[15,3],[3,9],[19,23]]){ const [ix,iy]=inward(x,y); M[y][x]='W'; M[iy][ix]='.'; }
  for(const [x,y] of [[3,17],[23,19],[11,3],[23,5]]){ const [ix,iy]=inward(x,y); M[y][x]='V'; M[iy][ix]='.'; }
  M[22][3]='L'; M[6][3]='L';
  const fl=(x,y)=>M[y]&&M[y][x]==='.', cand=[];
  for(let y=4;y<23;y++) for(let x=4;x<23;x++) if(M[y][x]==='w'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>fl(x+a,y+b))) cand.push([x,y,rnd()]);
  cand.sort((a,b)=>a[2]-b[2]); const lockers=[[3,22],[3,6]];
  for(const [x,y] of cand){ if(lockers.length>=13) break; if(lockers.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=5)){ M[y][x]='L'; lockers.push([x,y]); } }
  const wallNear=(fx,fy,code)=>{ for(const [a,b] of [[0,-1],[1,0],[-1,0],[0,1]]) if(M[fy+b][fx+a]==='w'){ M[fy+b][fx+a]=code; return; } };
  // v10: the MIDDLE ROOM is the locked EXIT: every way into it becomes an EXIT door (opens with 5 keys)
  const doors=[[12,16]];
  for(let y=10;y<=16;y++) for(let x=10;x<=16;x++) if(x===10||x===16||y===10||y===16) M[y][x]='w';
  M[16][12]='E'; M[17][12]='.';
  { // repair: anything the sealed ring cut off gets re-connected around it
    const ok=(x,y)=>M[y]&&(M[y][x]==='.'), inBox=(x,y)=>x>=10&&x<=16&&y>=10&&y<=16;
    for(let it=0;it<200;it++){ const d=new Uint8Array(N*N), q=[[5,21]]; d[21*N+5]=1; while(q.length){ const [x,y]=q.pop(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a, ny=y+b; if(ok(nx,ny)&&!d[ny*N+nx]&&!inBox(nx,ny)){ d[ny*N+nx]=1; q.push([nx,ny]); } } }
      let lost=false, fixed=false; for(let y=4;y<23&&!fixed;y++) for(let x=4;x<23&&!fixed;x++){ if(!ok(x,y)||inBox(x,y)||d[y*N+x]) continue; lost=true;
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const wx=x+a, wy=y+b, ox=x+2*a, oy=y+2*b; if(M[wy]&&M[wy][wx]==='w'&&!inBox(wx,wy)&&ok(ox,oy)&&d[oy*N+ox]&&!inBox(ox,oy)){ M[wy][wx]='.'; fixed=true; break; } } }
      if(!lost) break; } }
  M[17][11]='C';   // c4: scratched on the wall right next to the exit door
  // BFS from the start
  const bfs=(sx,sy)=>{ const d=new Array(N*N).fill(-1), q=[[sx,sy]]; d[sy*N+sx]=0; while(q.length){ const [x,y]=q.shift(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a, ny=y+b; if(fl(nx,ny)&&d[ny*N+nx]<0){ d[ny*N+nx]=d[y*N+x]+1; q.push([nx,ny]); } } } return d; };
  const d0=bfs(5,21); const dead=[];
  for(let y=4;y<23;y++) for(let x=4;x<23;x++) if(fl(x,y)&&d0[y*N+x]>0){ const n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>fl(x+a,y+b)).length; const inRoom=(x>=10&&x<=16&&y>=10&&y<=16)||(x>=17&&y<=8)||(x<=7&&y<=6)||(x<=6&&y>=20); if(n===1&&!inRoom) dead.push([x,y,d0[y*N+x]]); }
  dead.sort((a,b)=>b[2]-a[2]); const keys=[[20,5],[6,5]];
  for(const [x,y] of dead){ if(keys.length>=5) break; if(keys.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=6)) keys.push([x,y]); }
  // scratched clue walls: pick walls near a few spots
  const spots=[]; for(const [x,y] of dead) if(!keys.some(([a,b])=>a===x&&b===y)) spots.push([x,y]);
  const clues=[['c1',[4,13]],['c2',spots[0]||[10,20]],['c3',spots[2]||[16,16]]];
  for(const [id,[x,y]] of clues){ for(const [a,b] of [[0,-1],[1,0],[-1,0],[0,1]]){ const c=M[y+b]&&M[y+b][x+a]; if(c==='w'){ M[y+b][x+a]='C'; LAB_CLUEAT[(y+b)*N+x+a]=id; break; } } }
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(M[y][x]==='C'&&!LAB_CLUEAT[y*N+x]) LAB_CLUEAT[y*N+x]='c4';
  const notes=[['n1',5.5,20.45],['n2',9.5,16.5],['n3',7.3,4.6]];
  return {M,N,keys:keys.map(([x,y],i)=>({i,x:x+0.5,y:y+0.5})),notes:notes.map(([id,x,y])=>({id,x,y})),bait:{x:13.5,y:13.5},doors,d0}; }
const LAB_CLUEAT={};
function labCell(x,y){ const r=LAB.M[Math.floor(y)]; return r?(r[Math.floor(x)]||'#'):'#'; }
function labBrokeList(){ const L=MCS&&MCS.lab; if(!L) return []; if(!Array.isArray(L.broke)) L.broke=[]; return L.broke; }
function labWinBroken(x,y){ return labBrokeList().indexOf((x|0)+','+(y|0))>=0; }
function labShotClear(x,y){ const c=labCell(x,y); if(c==='.'||c==='O') return true; if(c==='W'&&labWinBroken(Math.floor(x),Math.floor(y))) return true; return false; }
function labGreen(x,y){ return x>=17&&x<24&&y>=3&&y<9; }
function labMid(x,y){ return x>=11&&x<16&&y>=11&&y<16; }
// ---------- textures (16x16, procedural pixel art) ----------
function labTex(){ const T={}, mk=(fn)=>{ const a=new Uint8ClampedArray(16*16*4); for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const c=fn(x,y), i=(y*16+x)*4; a[i]=c[0]; a[i+1]=c[1]; a[i+2]=c[2]; a[i+3]=c[3]===undefined?255:c[3]; } return a; };
  const h=(x,y)=>((x*73856093^y*19349663)>>>0)%100;
  const wall=(x,y)=>{ if(y===0||y===8||x===0) return [52,58,60]; const n=h(x,y); if(n<6) return [104,74,52]; return y<8?[92+n%8,100+n%6,98]:[84+n%8,92+n%6,92]; };
  T.w=mk(wall);
  T.g=mk((x,y)=>{ if(x%5===0||y%5===0) return [30,70,40]; const n=h(x,y); return [50+n%10,130+n%20,70]; });
  T.C=mk((x,y)=>{ const s=(Math.abs(y-(x*0.7+3))<0.8&&x<12)||(Math.abs(y-(15-x*0.8))<0.8&&x>3)||(x===8&&y>2&&y<13)||(y===11&&x>2&&x<13&&x%3); return s?[214,206,190]:wall(x,y); });
  T.L=mk((x,y)=>{ if(x===0||x===15||y===0||y===15) return [30,34,40]; if(x===8) return [26,30,36]; if((y===3||y===5||y===7)&&(x>2&&x<7||x>9&&x<14)) return [14,16,20]; if(x===6&&y===10||x===10&&y===10) return [200,190,120]; return [70,90,110]; });
  T.V=mk((x,y)=>{ if(x===0||x===15||y===0||y===15) return [60,64,70]; return y%3===0?[110,116,120]:[10,10,14]; });
  T['#']=mk((x,y)=>{ const n=h(x,y); return [24+n%14,32+n%14,48+n%16]; });
  T.W=mk((x,y)=>(x<2||x>13||y<2||y>13)?[60,70,80]:[0,0,0,0]);
  for(let k=0;k<=5;k++) T['E'+k]=mk((x,y)=>{ if(x===0||x===15||y===0) return [40,30,24]; if(y===12&&x>1&&x<14) return [30,24,20];
      for(let j=0;j<5;j++) if(y===4&&x===2+j*3||y===4&&x===3+j*3) return j<k?[80,255,120]:[200,40,30]; if(x===12&&y===8) return [220,200,90]; return [120+h(x,y)%10,70,40]; });
  T.fl=mk((x,y)=>{ if(x===0||y===0) return [40,44,44]; const n=h(x,y); return [62+n%8,66+n%8,66]; });
  T.fg=mk((x,y)=>{ if(x===0||y===0) return [20,60,30]; return [40,96+h(x,y)%14,52]; });
  T.fo=mk((x,y)=>{ const n=h(x,y); return [20+n%10,40+n%12,64+n%12]; });
  T.ce=mk((x,y)=>{ if(y===7||y===8) return [50,52,50]; if(x===4&&y%4===0) return [90,80,40]; return [26,28,30]; });
  return T; }
function labSpriteData(name,fw,fh,frames){ const im=IMG[name]; if(!im||!im.width) return null; const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const t=c.getContext('2d'); t.drawImage(im,0,0); const d=t.getImageData(0,0,im.width,im.height);
  const out=[]; for(let f=0;f<frames;f++){ const a=new Uint8ClampedArray(fw*fh*4); for(let y=0;y<fh;y++) for(let x=0;x<fw;x++){ const s=(y*im.width+f*fw+x)*4, o=(y*fw+x)*4; for(let k=0;k<4;k++) a[o+k]=d.data[s+k]; } out.push({w:fw,h:fh,d:a}); } return out; }
function labTiny(rows,pal){ const h=rows.length, w=rows[0].length, a=new Uint8ClampedArray(w*h*4); rows.forEach((r,y)=>[...r].forEach((ch,x)=>{ const c=pal[ch]; if(!c) return; const i=(y*w+x)*4; a[i]=c[0]; a[i+1]=c[1]; a[i+2]=c[2]; a[i+3]=255; })); return {w,h,d:a,glow:true}; }
function labInit(){ if(LAB) return; const g0=labGen(); LAB=g0; LAB.T=labTex(); LAB.cv=document.createElement('canvas'); LAB.cv.width=LAB_W; LAB.cv.height=LAB_H; LAB.ctx=LAB.cv.getContext('2d'); LAB.img=LAB.ctx.createImageData(LAB_W,LAB_H);
  LAB.z=new Float32Array(LAB_W); LAB.gz=new Float32Array(LAB_W); LAB.gb=new Float32Array(LAB_W); LAB.gx=new Int8Array(LAB_W);
  LAB.key=labTiny(['..oo....','.o..o...','.o..oooo','..oo.o.o','........'],{o:[255,214,60]});
  LAB.note=labTiny(['oooooo','o----o','o-----','o----o','oooooo'],{o:[236,230,206],'-':[120,110,100]}); LAB.note.glow=false; }
// ---------- state ----------
function labNew(){ return {x:5.5,y:21.5,a:-Math.PI/2,keys:[],read:{},hide:false,lastHide:null,seen:'',bait:true,fighting:false,doom:doomNewSave()}; }
function labStart(){ labInit();
  const run=labRunN(), need=labKeysNeed(run);
  if(typeof labRefreshKeys==='function') labRefreshKeys(run,need);
  else if(typeof LAB!=='undefined'&&LAB) LAB.dp=null;
  MCS.lab=labNew(); MCS.lab.run=run; MCS.lab.need=need;
  labResetCreature(true);
  if(run>=1){ MCS.lab.hunt=true; MCS.lab.knows=true; if(LABRT){ LABRT.grace=Math.min(LABRT.grace,0.8); LABRT.mode='chase'; LABRT.seen=[MCS.lab.x,MCS.lab.y]; }
    labSfx&&labSfx('screech'); mcToast('* THE SECRET LAB. It remembers you. Find '+need+' keys.',3.6);
    say(['* The lab is darker than last time. It already knows you are here.','* This time you need '+need+' keys. The Abomination will not wait.','* It remembers the lockers you hid in. Keep moving.']); }
  else mcToast('* THE SECRET LAB. Find '+need+' keys. Don\'t let it find you.',3.5);
  mcSave(); }
function labResetCreature(far){ labInit(); const L=MCS.lab, N=LAB_N; let best=null, bd=-1;
  for(let y=1;y<N-1;y++) for(let x=1;x<N-1;x++) if(LAB.M[y][x]==='O'){ const d=Math.hypot(x+0.5-L.x,y+0.5-L.y); if(d>bd){ bd=d; best=[x,y]; } }
  LABRT={x:best[0]+0.5,y:best[1]+0.5,path:[],mode:'roam',t:0,lost:0,grace:far?5:3,seen:null,think:0,anim:0,js:null,alarm:0}; }
function labWalk(c){ return c==='.'||c==='O'||c==='V'; }
function labPath(sx,sy,tx,ty){ const N=LAB_N, M=LAB.M, prev=new Int32Array(N*N).fill(-2); sx=Math.floor(sx); sy=Math.floor(sy); tx=Math.floor(tx); ty=Math.floor(ty);
  const q=[sy*N+sx]; prev[sy*N+sx]=-1; let h=0; while(h<q.length){ const c=q[h++]; if(c===ty*N+tx) break; const x=c%N, y=(c/N)|0;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a, ny=y+b, n=ny*N+nx; if(prev[n]===-2&&labWalk(M[ny][nx])){ prev[n]=c; q.push(n); } } }
  if(prev[ty*N+tx]===-2) return []; const p=[]; for(let c=ty*N+tx;c!==sy*N+sx&&c>=0;c=prev[c]) p.unshift([c%N+0.5,((c/N)|0)+0.5]); return p; }
function labLOS(x0,y0,x1,y1){ const d=Math.hypot(x1-x0,y1-y0), n=Math.ceil(d/0.2); for(let i=1;i<n;i++){ if(!labShotClear(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n)) return false; } return true; }
function labSpeedMul(){ const k=MCS.lab?MCS.lab.keys.length:0; return [0,0.72,0.86,0.97,1.08][DIFF_N[DIFF]||2]*(1+0.06*k)*0.85*(1+0.16*labVisit()); }
function labIQ(){ return (MCS.lab?MCS.lab.keys.length:0)+3*labVisit(); }
function labDoorOut(){ const d=(LAB.doors&&LAB.doors[0])||[13,16], [x,y]=d; const o=x===10?[x-1,y]:x===16?[x+1,y]:y===10?[x,y-1]:[x,y+1]; return [o[0]+0.5,o[1]+0.5,Math.atan2(y-o[1],x-o[0])]; }
function labKeySmarter(){ const L=MCS.lab, k=L.keys.length, R=LABRT, need=labKeysNeed();
  if(k>=need){ L.hunt=true; if(R){ R.grace=Math.min(R.grace,1.5); R.mode='chase'; R.seen=[L.x,L.y]; } labSfx('screech'); say(['* The last key! Somewhere in the lab, every light flickers RED.','* A horrible SCREECH. It knows. It is coming for you and it will NOT stop.','* RUN TO THE MIDDLE ROOM!'],()=>{ R&&(R.spawnT=0.5); }); return; }
  setTimeout(()=>{ if(MCS.lab===L&&!dialog) mcToast(['','* Far away, something sniffs the air... it is getting SMARTER.','* The stomping gets faster. It is learning your smell.','* It knows the lockers now. Don\'t hide too close to it.','* It hears EVERYTHING. One key left...'][Math.min(k,4)]||('* '+(need-k)+' keys left... it is learning your smell.'),2.6); },2700); }
function labInside(x,y){ return labCell(x,y)==='.'; }
function labCreatureUpdate(dt){ const L=MCS.lab, R=LABRT; if(L.boss) return; R.anim+=dt;
  if(R.stunCd>0) R.stunCd-=dt;
  if(R.stun>0){ R.stun-=dt; return; }   // shot stun: frozen in place (v17: ~3s)
  if(R.flee>0){ R.flee-=dt; R.grace=Math.max(R.grace,0.6); R.mode='roam'; if(!R.path.length){ let best=null,bd=-1; for(let y=1;y<LAB_N-1;y++) for(let x=1;x<LAB_N-1;x++) if(LAB.M[y][x]==='O'){ const d=Math.hypot(x+0.5-L.x,y+0.5-L.y); if(d>bd){bd=d;best=[x,y];} } R.path=labPath(R.x,R.y,best[0],best[1]); }
    if(R.path.length){ const [px,py]=R.path[0], dx=px-R.x, dy=py-R.y, l=Math.hypot(dx,dy); if(l<0.06) R.path.shift(); else { const s=Math.min(l,2.8*dt); R.x+=dx/l*s; R.y+=dy/l*s; } } return; } R.grace=Math.max(0,R.grace-dt); R.alarm=Math.max(0,R.alarm-dt); R.think-=dt;
  const d=Math.hypot(L.x-R.x,L.y-R.y), inside=labInside(R.x,R.y);
  const iq=labIQ(), sees=!L.hide&&inside&&R.grace<=0&&((d<(L.doom&&!L.doom.flash?5+iq*0.8:7.5+iq*1.2)&&labLOS(R.x,R.y,L.x,L.y))||d<1.8+iq*0.25);
  if(L.hunt&&!L.hide&&R.grace<=0){ R.alarm=Math.max(R.alarm,1); }    // after key 5: it hunts you nonstop
  // v10: from key 2 on it checks the lockers near where it lost you
  const hideN=Math.max(1.0, Math.max(2.4,8.0-iq*1.1)-1.6*labVisit());
  if(L.hide&&labVisit()>=1&&L.lastHide&&R.think<=0){ R.think=0.2; R.seen=[L.lastHide.x,L.lastHide.y]; R.path=labPath(R.x,R.y,R.seen[0],R.seen[1]); R.mode='chase'; if(!R.predMsg){ R.predMsg=true; mcToast('* It is heading for the locker you hid in!',2.2); } }
  if(L.hide&&iq>=2&&d<2.4&&inside){ R.sniff=(R.sniff||0)+dt; if(!R.sniffMsg){ R.sniffMsg=true; mcToast('* ...it is sniffing at the lockers...',2.2); } if(R.sniff>hideN){ R.sniff=0; R.sniffMsg=false; L.hide=false; labCaught(); return; } } else if(!L.hide){ R.sniff=0; R.sniffMsg=false; }
  if(sees||(R.alarm>0&&!L.hide)){ if(R.mode!=='chase'){ R.mode='chase'; labSfx('roar'); R.spawnT=Math.min(R.spawnT||9,0.6); } R.lost=0; R.seen=[L.x,L.y]; }
  if(R.mode==='chase'){ if(!sees&&R.alarm<=0) R.lost+=dt; if(R.think<=0){ R.think=Math.max(0.12,0.3-iq*0.04); if(iq>=3&&!L.hide) R.seen=[L.x,L.y]; R.path=labPath(R.x,R.y,R.seen[0],R.seen[1]); }
    if(R.lost>4+iq*1.5||(!R.path.length&&!sees&&R.alarm<=0)){ R.mode='search'; R.t=2.2; R.path=[]; } }
  else if(R.mode==='search'){ R.t-=dt; if(R.t<=0) R.mode='roam'; }
  else if(!R.path.length){ const N=LAB_N; let tx,ty, k=0; const pick=Math.random();
    do{ k++; if(pick<0.3+iq*0.1){ tx=Math.floor(L.x+(Math.random()*12-6)); ty=Math.floor(L.y+(Math.random()*12-6)); } else { tx=1+Math.floor(Math.random()*(N-2)); ty=1+Math.floor(Math.random()*(N-2)); } }
    while(k<60&&!(LAB.M[ty]&&labWalk(LAB.M[ty][tx])&&(pick<0.3+iq*0.1||pick<0.75?LAB.M[ty][tx]==='.':LAB.M[ty][tx]==='O')));
    R.path=labPath(R.x,R.y,tx,ty); }
  const sp=(R.mode==='chase'?(L.hunt?2.05:2.45):R.mode==='search'?0:1.45)*labSpeedMul();
  if(R.path.length&&sp>0){ const [px,py]=R.path[0], dx=px-R.x, dy=py-R.y, l=Math.hypot(dx,dy); if(l<0.06){ R.path.shift(); } else { const s=Math.min(l,sp*dt); R.x+=dx/l*s; R.y+=dy/l*s; } }
  if(R.mode==='chase'&&sees&&d<1.6&&d>0.02&&inside){ const s=Math.min(d,sp*dt); R.x+=(L.x-R.x)/d*s*0.5; R.y+=(L.y-R.y)/d*s*0.5; }
  if(R.mode==='chase'&&!L.hide){ R.spawnT=(R.spawnT===undefined?0.6:R.spawnT)-dt; if(R.spawnT<=0){ R.spawnT=L.hunt?7:11; doomMinions(R,L.hunt?2:1); } }
  if(!L.hide&&inside&&R.grace<=0&&Math.hypot(L.x-R.x,L.y-R.y)<0.55) labCaught(); }
function labCaught(){ const R=LABRT; R.js={t:0,sc:false,st:false}; labHush(2.4); }
// FNAF-style jump scare: 0.3s of dead silence -> face lunges small->huge, jaw snaps open, hard shake, crackly distorted scream -> ~1s of TV static -> respawn
const LABJS={quiet:0.3,lunge:0.25,face:1.15,stat:2.15,end:2.2};
function labHush(d){ if(!LABAU||!AC) return; try{ const t=AC.currentTime, m=LABAU.m.gain; m.cancelScheduledValues(t); m.setValueAtTime(0,t); m.setValueAtTime(0,t+d); m.linearRampToValueAtTime(1,t+d+1.5); }catch(e){} }
function labScream(){ if(!AC) return; try{ const t=AC.currentTime, out=AC.createGain(); out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(0.72,t+0.02); out.gain.setValueAtTime(0.72,t+0.55); out.gain.exponentialRampToValueAtTime(0.0001,t+1.05); out.connect(AC.destination);
  const ws=AC.createWaveShaper(), n=1024, cv=new Float32Array(n); for(let i=0;i<n;i++){ const x=i*2/n-1; cv[i]=Math.tanh(x*28)*(0.85+0.15*Math.sign(Math.sin(i*1.7))); } ws.curve=cv; ws.oversample='none'; ws.connect(out);
  const pre=AC.createGain(); pre.gain.value=0.9; pre.connect(ws);
  for(const [ty,f0,f1] of [['sawtooth',380,980],['square',530,1240],['sawtooth',760,1600]]){ const o=AC.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+0.18); o.frequency.exponentialRampToValueAtTime(f1*0.7,t+0.95);
    const v=AC.createOscillator(), vg=AC.createGain(); v.frequency.value=38; vg.gain.value=f0*0.18; v.connect(vg); vg.connect(o.frequency); o.connect(pre); o.start(t); v.start(t); o.stop(t+1.05); v.stop(t+1.05); }
  { const o=AC.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(70,t); o.frequency.exponentialRampToValueAtTime(38,t+0.6); o.connect(pre); o.start(t); o.stop(t+0.7); }
  const nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate), ch=nb.getChannelData(0); for(let i=0;i<ch.length;i++) ch[i]=(Math.random()*2-1)*(Math.random()<0.08?1:0.5);
  const ns=AC.createBufferSource(); ns.buffer=nb; const hp=AC.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=900; const ng=AC.createGain(); ng.gain.value=0.7; ns.connect(hp); hp.connect(ng); ng.connect(ws); ns.start(t); ns.stop(t+1); }catch(e){} }
function labStunSnd(){ if(!AC) return; try{ const t=AC.currentTime;
  const o=AC.createOscillator(); o.type='square'; o.frequency.setValueAtTime(720,t); o.frequency.exponentialRampToValueAtTime(180,t+0.18);
  const g1=AC.createGain(); g1.gain.setValueAtTime(0.08,t); g1.gain.exponentialRampToValueAtTime(0.0001,t+0.22); o.connect(g1); g1.connect(AC.destination); o.start(t); o.stop(t+0.23);
  if(typeof labStaticSnd==='function') labStaticSnd(0.2); }catch(e){} }
function labStaticSnd(d){ if(!AC) return; try{ const t=AC.currentTime, nb=AC.createBuffer(1,Math.floor(AC.sampleRate*d),AC.sampleRate), ch=nb.getChannelData(0); for(let i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
  const s=AC.createBufferSource(); s.buffer=nb; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=3200; bp.Q.value=0.6; const gn=AC.createGain(); gn.gain.setValueAtTime(0.12,t); gn.gain.linearRampToValueAtTime(0.0001,t+d); s.connect(bp); bp.connect(gn); gn.connect(AC.destination); s.start(t); }catch(e){} }
let LABST=null;
function labStatic(a){ if(!LABST){ LABST=document.createElement('canvas'); LABST.width=100; LABST.height=60; LABST.d=LABST.getContext('2d').createImageData(100,60); }
  const d=LABST.d.data; for(let i=0;i<d.length;i+=4){ const v=Math.random()*255|0; d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } const y0=(T*120)%60|0; for(let x=0;x<100;x++) for(const yy of [y0,(y0+1)%60]){ const i=(yy*100+x)*4; d[i]=d[i+1]=d[i+2]=230; }
  LABST.getContext('2d').putImageData(LABST.d,0,0); const sm=g.imageSmoothingEnabled; g.imageSmoothingEnabled=false; g.globalAlpha=a; g.drawImage(LABST,0,0,VW,VH); g.globalAlpha=1; g.imageSmoothingEnabled=sm; }
function labDrawJS(t){ const J=LABJS; g.fillStyle='#000'; g.fillRect(0,0,VW,VH); if(t<J.quiet) return;
  if(t<J.face){ const u=t-J.quiet, k=Math.min(1,u/J.lunge), e=k*k*(3-2*k), sc=0.28+e*4.35, jaw=Math.min(1,Math.max(0,(u-J.lunge*0.55)/0.12)), sh=k<1?10:26*(1-Math.min(1,(u-J.lunge)/0.9))+8;
    const ox=(Math.random()-0.5)*sh*2, oy=(Math.random()-0.5)*sh*2, im=IMG.lab_face; g.fillStyle=Math.floor(t*28)%2?'#4a0008':'#120000'; g.fillRect(0,0,VW,VH);
    if(im){ const w=128*sc, cx=VW/2+ox, cy=VH/2+oy+8, top=cy-48*sc, cut=60, open=jaw*36*sc;
      g.fillStyle='#1a0004'; g.fillRect(cx-w*0.32,top+42*sc,w*0.64,open+22*sc);
      g.drawImage(im,0,0,128,cut,cx-w/2,top-open*0.25,w,cut*sc); g.drawImage(im,0,cut,128,96-cut,cx-w/2,top+cut*sc+open*0.75,w,(96-cut)*sc); }
    g.fillStyle=`rgba(255,0,0,${(0.12+0.28*e)*Math.random()})`; g.fillRect(0,0,VW,VH); if(k>=0.4&&Math.random()<0.55) labStatic(0.2+0.25*e); return; }
  labStatic(1); g.fillStyle=`rgba(80,0,0,${0.2*Math.random()})`; g.fillRect(0,0,VW,VH); if(t>J.stat-0.15){ g.fillStyle=`rgba(0,0,0,${(t-(J.stat-0.15))/0.2})`; g.fillRect(0,0,VW,VH); } }
function labAfterCatch(){ const L=MCS.lab; P.hp=P.max; if(DOOM) DOOM.imps=DOOM.imps.filter(m=>!m.minion); if(L.lastHide){ L.x=L.lastHide.x; L.y=L.lastHide.y; L.a=L.lastHide.a; } else { L.x=5.5; L.y=21.5; L.a=-Math.PI/2; } labResetCreature(true); mcSave();
  say(['* ...you wake up with a gasp.',L.lastHide?'* You are back by the last locker you hid in. Your keys are still in your pocket.':'* You are back at the start. Your keys are still in your pocket.']); }
function labFacing(){ const L=MCS.lab, dx=Math.cos(L.a), dy=Math.sin(L.a); for(let s=0.05;s<1.4;s+=0.05){ const x=L.x+dx*s, y=L.y+dy*s, c=labCell(x,y); if(c!=='.') return {c,x:Math.floor(x),y:Math.floor(y),d:s}; } return null; }
function labNoteNear(){ const L=MCS.lab; for(const n of LAB.notes){ const d=Math.hypot(n.x-L.x,n.y-L.y); if(d<1.15) return n; } return null; }
function labUpdate(dt){ labInit(); const L=MCS.lab; if(!L) return; if(!LABRT) labResetCreature(true);
  if(L.fighting){ if(state==='mc'&&!B){ L.fighting=false; const o=labDoorOut(); L.x=o[0]; L.y=o[1]; L.a=o[2]; labResetCreature(true); mcToast('* You ran back into the dark...'); } return; }
  const R=LABRT; if(R.js){ const J=R.js; J.t+=dt; if(!J.sc&&J.t>=LABJS.quiet){ J.sc=true; labScream(); } if(!J.st&&J.t>=LABJS.face){ J.st=true; labStaticSnd(1.0); } if(J.t>LABJS.end){ R.js=null; labAfterCatch(); } return; }
  if(doomUpdate(dt)) return;
  if(L.hide){ if(pressed.a){ L.hide=false; SFX.sel(); } labCreatureUpdate(dt); return; }
  const turn=2.5, wet=typeof labInWater==='function'&&labInWater(L.x,L.y), sp=wet?1.15:2.3; if(held.left) L.a-=turn*dt; if(held.right) L.a+=turn*dt;
  if(typeof labLookTick==='function') labLookTick(dt);
  const mv=(held.up?1:0)-(held.down?1:0); if(mv){ const nx=L.x+Math.cos(L.a)*sp*dt*mv, ny=L.y+Math.sin(L.a)*sp*dt*mv, r=0.22;
    const free=(x,y)=>labCell(x-r,y-r)==='.'&&labCell(x+r,y-r)==='.'&&labCell(x-r,y+r)==='.'&&labCell(x+r,y+r)==='.';
    if(free(nx,L.y)) L.x=nx; if(free(L.x,ny)) L.y=ny; L.step=(L.step||0)+dt; if(L.step>(wet?0.55:0.42)){ L.step=0; if(wet&&typeof labSwimSnd==='function') labSwimSnd(); else beep(70+Math.random()*20,0.04,'triangle',0.02); } }
  { const N=LAB_N; if(!L.seen||L.seen.length!==N*N) L.seen=(L.seen||'').padEnd(N*N,'0').slice(0,N*N); const cx=Math.floor(L.x), cy=Math.floor(L.y); let s=L.seen.split('');
    for(let y=cy-1;y<=cy+1;y++) for(let x=cx-1;x<=cx+1;x++) if(x>=0&&y>=0&&x<N&&y<N) s[y*N+x]='1'; L.seen=s.join(''); }
  for(const k of LAB.keys) if(!L.keys.includes(k.i)&&Math.hypot(k.x-L.x,k.y-L.y)<0.55){ L.keys.push(k.i); fanfareSmall(); mcSave(); mcToast(`* You found a KEY! (${L.keys.length}/${labKeysNeed()})`+(labGreen(k.x,k.y)?'  The green room key!':''),2.6); labKeySmarter(); }
  if(pressed.a){ if(typeof labShortcutUse==='function'&&labShortcutUse()) return; const f=labFacing(), n=labNoteNear(), ch=doomChestNear(); if(ch){ doomOpenChest(ch); return; }
    if(f&&f.c==='L'&&f.d<1.2){ L.hide=true; const cx=Math.floor(L.x)+0.5, cy=Math.floor(L.y)+0.5; L.x=cx; L.y=cy; L.a=Math.atan2(cy-(f.y+0.5),cx-(f.x+0.5)); L.lastHide={x:cx,y:cy,a:L.a}; beep(120,0.15,'square',0.04); mcSave(); return; }
    if(f&&f.c==='C'&&f.d<1.3){ const id=LAB_CLUEAT[f.y*LAB_N+f.x]||'c4'; L.read[id]=1; say(labNoteText(id)); return; }
    if(f&&f.c==='E'&&f.d<1.3){ labExit(); return; }
    if(f&&f.c==='W'&&f.d<1.3){ say(labWinBroken(f.x,f.y)?['* The window is smashed. Cold water air blows in.','* Jagged glass still hangs in the frame.'] :['* Thick old glass. Dark water outside.','* ...was that something moving out there?']); return; }
    if(f&&f.c==='V'&&f.d<1.3){ say(['* A big air vent. Something slimy is smeared on the bars.']); return; }
    if(n){ L.read[n.id]=1; say(labNoteText(n.id)); return; }
    if(f&&f.d<1.3&&typeof brWallLook==='function'&&brWallLook(f.c,f.x,f.y,'lab')) return;
    if(!DOOM.useOnly) doomFire(); }
  labCreatureUpdate(dt); }
function labExit(){ const L=MCS.lab, n=L.keys.length, need=labKeysNeed(), w=labKeyWord(need); if(L.boss){ say(['* THE ABOMINATION is in the way!']); return; }
  if(n<need){ say(['* The MIDDLE ROOM. The EXIT. A heavy steel door with '+w+' keyholes.',`* You have ${n} of ${need} keys.`]); return; }
  L.fighting=true; L.hunt=false; labAudioStop();
  if(typeof midIntroStart==='function') midIntroStart(()=>doomBossStart());
  else mcCut([{img:'mcp_13',lines:['* The middle room door unlocks...','* THE ABOMINATION is locked in here WITH you!']}],()=>{ doomBossStart(); }); }
function labFinish(){ MCS.lab=null; LABRT=null; labAudioStop(); mcEnterRoom(3,2,{x:56,y:60}); P.x=56; P.y=60; mcSave(); }
function labRespawnFight(){ P.hp=P.max; B=null; ENC=null; MENU=null; dialog=null; state='mc'; const L=MCS.lab; L.fighting=false; const o=labDoorOut(); L.x=o[0]; L.y=o[1]; L.a=o[2]; labResetCreature(true); encGrace=2; mcToast('* You get back up... next to the middle room door.'); }
// ---------- renderer ----------
function labDraw(){ labInit(); const L=MCS.lab; if(!LABRT) labResetCreature(true); labAudioTick();
  if(L.fighting){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); return; }
  if(!LAB.cre) LAB.cre=labSpriteData('lab_creature',64,64,4);
  const W=LAB_W, H=LAB_H, buf=LAB.img.data, TX=LAB.T, M=LAB.M, R=LABRT;
  const dx=Math.cos(L.a), dy=Math.sin(L.a), px=-dy*0.66, py=dx*0.66, prox=labProx();
  let flick=1; if(prox>0.55&&Math.random()<prox*0.12) flick=0.35+Math.random()*0.4;
  const light=(dist,x,out)=>{ const dl=doomLight(dist,x,out,flick); if(dl!==null) return dl; const c=(x-W/2)/(W/2); let l=0.05+1.05/(1+dist*dist*0.4)*(1-0.6*c*c)*flick; if(out) l+=0.34; return l>0.95?0.95:l; };
  const hz=typeof labHorizon==='function'?labHorizon(H):(H/2);
  // floor + ceiling (y-shear so you can look up/down about ±35°)
  const fillRow=(y,rd,ceil)=>{ const rx0=dx-px, ry0=dy-py, sx=(2*px)*rd/W, sy=(2*py)*rd/W; let fx=L.x+rd*rx0, fy=L.y+rd*ry0;
    for(let x=0;x<W;x++,fx+=sx,fy+=sy){ const cx=Math.floor(fx), cy=Math.floor(fy), c=(M[cy]&&M[cy][cx])||'#', out=c==='O'; const tx=Math.floor((fx-cx)*16)&15, ty=Math.floor((fy-cy)*16)&15, ti=(ty*16+tx)*4;
      const l=light(rd,x,out); const i=(y*W+x)*4;
      if(ceil){ if(out){ const w=0.5+0.5*Math.sin(fx*2+T*1.3)*Math.sin(fy*2.3-T); buf[i]=6; buf[i+1]=18+w*10; buf[i+2]=34+w*16; } else { const tc=TX.ce; buf[i]=tc[ti]*l; buf[i+1]=tc[ti+1]*l; buf[i+2]=tc[ti+2]*l; } }
      else { const tf=out?TX.fo:labGreen(fx,fy)?TX.fg:TX.fl; const wet= !out && typeof labInWater==='function' && labInWater(fx,fy);
        if(wet){ const w=Math.sin(fx*5+T*1.6)*Math.sin(fy*4.3-T*1.2); buf[i]=tf[ti]*l*0.35+12+w*8; buf[i+1]=tf[ti+1]*l*0.45+55+w*16; buf[i+2]=tf[ti+2]*l*0.5+110+w*22; }
        else { buf[i]=tf[ti]*l+(out?4:0); buf[i+1]=tf[ti+1]*l+(out?10:0); buf[i+2]=tf[ti+2]*l+(out?22:0); } }
      buf[i+3]=255; } };
  for(let y=hz+1;y<H;y++) fillRow(y,(H/2)/Math.max(0.5,y-hz),false);
  for(let y=0;y<hz;y++) fillRow(y,(H/2)/Math.max(0.5,hz-y),true);
  if(hz>=0&&hz<H){ buf.fill(0,(hz*W)*4,((hz+1)*W)*4); for(let x=0;x<W;x++) buf[(hz*W+x)*4+3]=255; }
  // walls (DDA). windows are see-through: remember the first glass, keep going
  for(let x=0;x<W;x++){ const cam=2*x/W-1, rx=dx+px*cam, ry=dy+py*cam; let mx=Math.floor(L.x), my=Math.floor(L.y);
    const ddx=Math.abs(1/rx), ddy=Math.abs(1/ry), stx=rx<0?-1:1, sty=ry<0?-1:1; let sdx=(rx<0?L.x-mx:mx+1-L.x)*ddx, sdy=(ry<0?L.y-my:my+1-L.y)*ddy, side=0, c='#', guard=0;
    LAB.gz[x]=1e9; LAB.gb[x]=1e9; let out=false;
    while(guard++<80){ if(sdx<sdy){ sdx+=ddx; mx+=stx; side=0; } else { sdy+=ddy; my+=sty; side=1; } c=(M[my]&&M[my][mx])||'#'; if(c==='O') out=true;
      if(c==='.'||c==='O') continue; const pd=side===0?sdx-ddx:sdy-ddy; let wx=side===0?L.y+pd*ry:L.x+pd*rx; wx-=Math.floor(wx);
      if(c==='W'){ const broke=labWinBroken(mx,my), crack=DOOM&&DOOM.crack&&DOOM.crack.x===mx&&DOOM.crack.y===my;
        if(broke&&!crack){ if(LAB.gb[x]===1e9){ LAB.gb[x]=pd; LAB.gx[x]=Math.floor(wx*16)&15; LAB.gs=LAB.gs||new Int8Array(W); LAB.gs[x]=side; } continue; }
        if(LAB.gz[x]===1e9){ LAB.gz[x]=pd; LAB.gx[x]=Math.floor(wx*16)&15; LAB.gs=LAB.gs||new Int8Array(W); LAB.gs[x]=side; } continue; }
      const tex=c==='E'?TX['E'+Math.min(5,L.keys.length)]:(TX[c]||TX.w), lh=Math.floor(H/pd), y0=Math.floor(hz-lh/2), tx=Math.floor(wx*16)&15, l=light(pd,x,out||c==='#')*(side?0.75:1);
      LAB.z[x]=pd; for(let y=Math.max(0,y0);y<Math.min(H,y0+lh);y++){ const ty=Math.floor((y-y0)*16/lh)&15, ti=(ty*16+tx)*4, i=(y*W+x)*4; buf[i]=tex[ti]*l; buf[i+1]=tex[ti+1]*l; buf[i+2]=tex[ti+2]*l; buf[i+3]=255; }
      break; } }
  // sprites: far ones (behind glass) -> glass -> near ones
  const spr=[]; for(const k of LAB.keys) if(!L.keys.includes(k.i)) spr.push({x:k.x,y:k.y,im:LAB.key,hh:0.22,lift:0.25+0.05*Math.sin(T*3+k.i)});
  for(const n of LAB.notes) spr.push({x:n.x,y:n.y,im:LAB.note,hh:0.14,lift:0});
  doomSprites(spr);
  if(typeof labShortcutSpr==='function'){ const s=labShortcutSpr(); if(s) spr.push(s); }
  if(LAB.cre&&!L.boss) spr.push({x:R.x,y:R.y,im:LAB.cre[Math.floor(R.anim*(R.mode==='chase'?8:4))%4],hh:1.05,lift:0,cre:true,out:!labInside(R.x,R.y)});
  const inv=1/(px*dy-dx*py); for(const s of spr){ const sx=s.x-L.x, sy=s.y-L.y; s.tx=inv*(dy*sx-dx*sy); s.tz=inv*(-py*sx+px*sy); }
  spr.sort((a,b)=>b.tz-a.tz);
  const drawS=(pass)=>{ for(const s of spr){ if(s.tz<0.15) continue; const scx=Math.floor(W/2*(1+s.tx/s.tz)), full=H/s.tz, sh=full*s.hh, sw=sh*s.im.w/s.im.h, fy=hz+full/2-s.lift*full, top=fy-sh, l0=Math.floor(scx-sw/2);
      for(let x=Math.max(0,l0);x<Math.min(W,l0+sw);x++){ if(s.tz>=LAB.z[x]) continue; const behind=s.tz>LAB.gz[x]; if(pass!==behind) continue; const u=Math.floor((x-l0)*s.im.w/sw); const l=light(s.tz,x,s.out);
        for(let y=Math.max(0,Math.floor(top));y<Math.min(H,top+sh);y++){ const v=Math.floor((y-top)*s.im.h/sh); if(v<0||v>=s.im.h||u<0||u>=s.im.w) continue; const si=(v*s.im.w+u)*4, a=s.im.d[si+3]; if(!(a>=128)) continue; const r=s.im.d[si], gg=s.im.d[si+1], b=s.im.d[si+2], i=(y*W+x)*4;
          const eye=r>200&&gg<90, k=s.im.glow||eye?Math.max(0.85,l):l*(s.cre?0.9:1); buf[i]=r*k; buf[i+1]=gg*k; buf[i+2]=b*k; } } } };
  drawS(true);
  for(let x=0;x<W;x++){ if(LAB.gz[x]>=LAB.z[x]||LAB.gz[x]===1e9) continue; const pd=LAB.gz[x], lh=Math.floor(H/pd), y0=Math.floor(hz-lh/2), tx=LAB.gx[x], l=light(pd,x,false);
    const crack=DOOM&&DOOM.crack;
    for(let y=Math.max(0,y0);y<Math.min(H,y0+lh);y++){ const ty=Math.floor((y-y0)*16/lh)&15, i=(y*W+x)*4; if(tx<2||tx>13||ty<2||ty>13){ buf[i]=60*l; buf[i+1]=70*l; buf[i+2]=80*l; } else { buf[i]=buf[i]*0.8+10; buf[i+1]=buf[i+1]*0.85+22; buf[i+2]=buf[i+2]*0.85+34; if((tx+ty)%11===0){ buf[i]+=30; buf[i+1]+=40; buf[i+2]+=50; }
      if(crack){ const on=((tx===ty)||(tx===15-ty)||(ty===8&&tx>3&&tx<13)||(tx===8&&ty>3&&ty<13)); if(on){ buf[i]=220; buf[i+1]=230; buf[i+2]=240; } } } } }
  // broken window: empty hole, jagged frame + leftover shards in the sash
  for(let x=0;x<W;x++){ if(LAB.gb[x]>=LAB.z[x]||LAB.gb[x]===1e9) continue; const pd=LAB.gb[x], lh=Math.floor(H/pd), y0=Math.floor(hz-lh/2), tx=LAB.gx[x], l=light(pd,x,false);
    for(let y=Math.max(0,y0);y<Math.min(H,y0+lh);y++){ const ty=Math.floor((y-y0)*16/lh)&15, i=(y*W+x)*4;
      const frame=tx<2||tx>13||ty<2||ty>13, shard=(tx+ty*3)%7===0&&(ty<5||ty>11||tx<4||tx>12);
      if(frame){ buf[i]=40*l; buf[i+1]=48*l; buf[i+2]=58*l; }
      else if(shard){ buf[i]=Math.min(255,buf[i]+90); buf[i+1]=Math.min(255,buf[i+1]+110); buf[i+2]=Math.min(255,buf[i+2]+130); } } }
  drawS(false);
  LAB.ctx.putImageData(LAB.img,0,0); g.imageSmoothingEnabled=false; g.drawImage(LAB.cv,0,0,VW,VH);
  // vignette
  const vg=g.createRadialGradient(VW/2,VH/2,60,VW/2,VH/2,250); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.85)'); g.fillStyle=vg; g.fillRect(0,0,VW,VH);
  if(typeof doomDrawAmmoLabels==='function') doomDrawAmmoLabels(spr,W,H,hz);
  if(prox>0.3){ g.fillStyle=`rgba(120,0,0,${(prox-0.3)*0.25*(0.6+0.4*Math.sin(T*9))})`; g.fillRect(0,0,VW,VH); }
  if((R&&R.stun>0)||(L.boss&&L.boss.stun>0)){ if(Math.floor(T*16)%2){ g.fillStyle='rgba(220,220,255,0.10)'; g.fillRect(0,0,VW,VH); } if(typeof labStatic==='function') labStatic(0.18+0.08*Math.sin(T*20)); g.fillStyle='#ffe86a'; for(let i=0;i<5;i++){ const a=T*4+i*1.26, x=200+Math.cos(a)*28, y=54+Math.sin(a*1.4)*8-i; g.fillRect(x,y,2,2); g.fillRect(x-2,y+1,6,1); } txt('* STUNNED',200,44,'#ffe86a',10,'center'); }
  doomDrawView();
  if(L.hide){ g.fillStyle='#05070a'; g.fillRect(0,0,VW,96); g.fillRect(0,106,VW,14); g.fillRect(0,130,VW,14); g.fillRect(0,154,VW,VH-154); g.fillStyle='#1c242c'; for(const y of [96,120,144]){ g.fillRect(0,y-2,VW,2); g.fillRect(0,y+10,VW,2); }
    txt('* Hiding in a locker...  (Z to step out)',200,200,'#9ab',10,'center'); }
  // HUD
  g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(0,0,VW,13); txt('THE SECRET LAB',VW/2,2,'#9fb',8,'center');
  { const N=LAB_N, s=L.seen||'', ox=VW-4-N*2, oy=34; g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(ox-2,oy-2,N*2+4,N*2+4);
    for(let y=3;y<24;y++) for(let x=3;x<24;x++){ if(s[y*N+x]!=='1') continue; const c=M[y][x]; g.fillStyle=c==='.'?(labMid(x,y)?'#5a6a3a':labGreen(x,y)?'#2c6a3a':'#4a5050'):c==='L'?'#6a8aaa':c==='E'?'#c87a40':c==='W'?(labWinBroken(x,y)?'#1c2830':'#5a8ac8'):'#1a1e22'; g.fillRect(ox+x*2,oy+y*2,2,2); }
    // MID marker for the middle room (always, so you can find the center)
    g.strokeStyle='#ffe14a'; g.lineWidth=1; g.strokeRect(ox+11*2-0.5, oy+11*2-0.5, 5*2+1, 5*2+1);
    txt('MID', ox+13*2+1, oy+11*2-8, '#ffe14a', 6, 'center');
    if(typeof doomAmmoBlips==='function') doomAmmoBlips(ox,oy);
    g.fillStyle='#fff'; g.fillRect(ox+Math.floor(L.x*2)-1,oy+Math.floor(L.y*2)-1,2,2); }
  if(!dialog&&!L.hide&&!R.js){ const f=labFacing(), n=labNoteNear(); let p='';
    if(doomChestNear()) p='Z: open the chest'; else if(f&&f.c==='L'&&f.d<1.2) p='Z: hide in the locker'; else if(f&&f.c==='C'&&f.d<1.3) p='Z: read the scratches'; else if(typeof labShortcutNear==='function'&&labShortcutNear()) p='Z: ride the BACKROOMS slide'; else if(f&&f.c==='E'&&f.d<1.3) p='Z: open the exit door'; else if(n) p='Z: read the note';
    if(p) txt(p,200,196,'#ffe08a',10,'center'); }
  doomDrawHUD(); doomDrawOver(); doomPad(true);
  if(MCS.toast) txt(MCS.toast.msg,200,40,'#ffe08a',10,'center');
  if(R.js){ labDrawJS(R.js.t); } }
function labProx(){ if(!LABRT||!MCS.lab) return 0; const d=Math.hypot(MCS.lab.x-LABRT.x,MCS.lab.y-LABRT.y); if(!isFinite(d)) return 0;  const out=!labInside(LABRT.x,LABRT.y); return Math.max(0,1-d/9)*(out?0.55:1); }
// ---------- audio (all synthesised with WebAudio) ----------
function labAudioStart(){ if(!AC||LABAU) return; try{ const t=AC.currentTime, m=AC.createGain(); m.gain.setValueAtTime(0,t); m.gain.linearRampToValueAtTime(1,t+2); m.connect(AC.destination);
  const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=240; lp.connect(m); const dg=AC.createGain(); dg.gain.value=0.045; dg.connect(lp); const nodes=[];
  for(const [ty,f] of [['sawtooth',49],['sawtooth',49.7],['sine',73.4],['triangle',97.9]]){ const o=AC.createOscillator(); o.type=ty; o.frequency.value=f; o.connect(dg); o.start(); nodes.push(o); }
  const lfo=AC.createOscillator(), lg=AC.createGain(); lfo.frequency.value=0.06; lg.gain.value=110; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); nodes.push(lfo);
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate), ch=nb.getChannelData(0); for(let i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
  const ns=AC.createBufferSource(); ns.buffer=nb; ns.loop=true; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=480; bp.Q.value=1.4; const bg=AC.createGain(); bg.gain.value=0; ns.connect(bp); bp.connect(bg); bg.connect(m); ns.start(); nodes.push(ns);
  const dl=AC.createDelay(); dl.delayTime.value=0.38; const fb=AC.createGain(); fb.gain.value=0.45; dl.connect(fb); fb.connect(dl); dl.connect(m);
  LABAU={m,nodes,bg,nb,dl,last:performance.now(),nextNote:t+3,thump:0,beat:0}; }catch(e){ LABAU=null; } }
function labAudioStop(){ if(!LABAU) return; const A=LABAU; LABAU=null; try{ const t=AC.currentTime; A.m.gain.cancelScheduledValues(t); A.m.gain.setValueAtTime(A.m.gain.value,t); A.m.gain.linearRampToValueAtTime(0,t+0.25); setTimeout(()=>{ for(const n of A.nodes){ try{ n.stop(); }catch(e){} } A.m.disconnect(); },400); }catch(e){} }
function labTone(f0,f1,dur,type,vol,dest,filt){ const t=AC.currentTime, o=AC.createOscillator(), gn=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); gn.gain.setValueAtTime(vol,t); gn.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(gn); gn.connect(dest||LABAU.m); o.start(t); o.stop(t+dur+0.05); }
function labNoise(dur,f0,f1,vol,q){ const A=LABAU, t=AC.currentTime, s=AC.createBufferSource(); s.buffer=A.nb; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=q||3; bp.frequency.setValueAtTime(f0,t); bp.frequency.exponentialRampToValueAtTime(f1,t+dur); const gn=AC.createGain(); gn.gain.setValueAtTime(0.0001,t); gn.gain.linearRampToValueAtTime(vol,t+dur*0.3); gn.gain.exponentialRampToValueAtTime(0.0001,t+dur); s.connect(bp); bp.connect(gn); gn.connect(A.m); s.start(t,Math.random()); s.stop(t+dur+0.05); }
function labSfx(k){ if(!AC) return; if(!LABAU) labAudioStart(); if(!LABAU) return;
  if(k==='screech'){ labTone(700,1900,1.1,'sawtooth',0.22); labTone(1040,520,1.1,'square',0.12); labNoise(1.0,3000,1200,0.5,0.8); }
  else if(k==='roar'){ labTone(160,60,0.9,'sawtooth',0.12); labNoise(0.8,700,200,0.3,1); }
  else if(k==='alarm'){ for(let i=0;i<8;i++) setTimeout(()=>LABAU&&labTone(1250,1200,0.18,'square',0.06),i*190); } }
function labAudioTick(){ if(!AC) return; if(!LABAU) labAudioStart(); const A=LABAU; if(!A) return; A.last=performance.now(); const t=AC.currentTime, p=labProx(), hid=MCS.lab&&MCS.lab.hide;
  const br=Math.pow(0.5+0.5*Math.sin(t*2.1),2); A.bg.gain.setTargetAtTime(p*p*0.32*br*(hid?1.2:1),t,0.08);   // breathing
  if(dialog) return; const r=Math.random(), fr=1/60;
  if(r<p*0.55*fr) labTone(78,34,0.32,'sine',0.35*p);                          // thump
  else if(r<p*0.95*fr) labNoise(0.45,1300,380,0.25*p,4);                      // scrape
  if(p>0.45){ A.beat-=fr; if(A.beat<=0){ A.beat=0.95-p*0.5; labTone(58,40,0.12,'sine',0.25); setTimeout(()=>LABAU&&labTone(52,38,0.12,'sine',0.18),150); } }   // heartbeat
  if(t>A.nextNote){ A.nextNote=t+3+Math.random()*4; const f=[261.6,311.1,370,246.9,415.3][Math.floor(Math.random()*5)]*(Math.random()<0.4?2:1); const o=AC.createOscillator(), gn=AC.createGain(); o.type='sine'; o.frequency.value=f; o.detune.value=-30+Math.random()*60; gn.gain.setValueAtTime(0.035,t); gn.gain.exponentialRampToValueAtTime(0.0001,t+2.4); o.connect(gn); gn.connect(A.m); gn.connect(A.dl); o.start(t); o.stop(t+2.5); } }   // music-box notes
setInterval(()=>{ if(LABAU&&performance.now()-LABAU.last>600) labAudioStop(); },400);
// ---------- SECURITY CAM COMPUTER at the bottom of the bunker ladder (before the 3-D lab): cam feeds, OPEN FOLDER (creature data), OPEN VIDEO (pulls you into the lab) ----------
let LABCAM=null;
const LABCAM_FILES=[
 ['LAB_REPORT.TXT',['DEEP SEA LAB - REPORT #13','SUBJECT: "THE ABOMINATION"','','We found it frozen in the ice under','the reef. We thought it was a whale.','It is NOT a whale.','','Day 1: It woke up.','Day 2: It ate the lights.','Day 3: It learned to open doors.','Day 4: Nobody is answering the radio.']],
 ['SUBJECT_STATS.DAT',['SUBJECT: THE ABOMINATION','SIZE ......... TOO BIG','EYES ......... 11 (still counting)','LEGS ......... 8, bony','SPEED ........ faster than you','HEARING ...... VERY GOOD','SIGHT ........ bad in the dark','WEAKNESS ..... can\'t see inside lockers','DANGER ....... ##########']],
 ['NOTES.TXT',['- It moves around the WHOLE lab.','  It does not stay in one room.','- Breathing or STOMPING close by... HIDE.','- Lockers are safe. (It learns, though.)','- The EXIT is the MIDDLE ROOM: 5 locks.','- One key is in the GREEN ROOM.','- No keys in the middle room.','- If you are reading this...','  ...it already knows you are here.']],
];
function labCamOpen(){ LABCAM={t:0,mode:'cams',sel:1,fsel:0,file:-1,pt:0}; }
function labCamUpdate(dt){ const C=LABCAM; C.t+=dt;
  if(C.mode==='pull'){ C.pt+=dt; if(C.pt>1.3){ LABCAM=null; labStart(); } return; }
  if(C.mode==='cams'){ if(pressed.left||pressed.right){ C.sel=1-C.sel; SFX.sel(); } if(pressed.a){ if(C.sel===0){ C.mode='folder'; C.fsel=0; SFX.sel(); } else { C.mode='pull'; C.pt=0; if(AC) labStaticSnd(1.2); } } return; }
  if(C.mode==='folder'){ if(pressed.up){ C.fsel=(C.fsel+2)%3; SFX.sel(); } if(pressed.down){ C.fsel=(C.fsel+1)%3; SFX.sel(); } if(pressed.a){ C.mode='file'; C.file=C.fsel; SFX.sel(); } if(pressed.b){ C.mode='cams'; SFX.sel(); } return; }
  if(C.mode==='file'){ if(pressed.a||pressed.b){ C.mode='folder'; SFX.sel(); } } }
function labCamFeed(i,x,y,w,h){ const C=LABCAM, t=C.t; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  g.fillStyle='#0a140c'; g.fillRect(x,y,w,h); const cx=x+w/2+[0,-14,10,-6][i], cy=y+h/2;
  g.strokeStyle='#2c4a30'; g.lineWidth=1; for(const [a,b] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){ g.beginPath(); g.moveTo(a,b); g.lineTo(cx+(a-cx)*0.3,cy+(b-cy)*0.3); g.stroke(); }
  g.fillStyle='#14281a'; g.fillRect(cx-w*0.15,cy-h*0.15,w*0.3,h*0.3); g.fillStyle=['#1e3a22','#24502a','#1a2e20','#2a4a1c'][i]; g.fillRect(cx-w*0.13,cy-h*0.13,w*0.26,h*0.26);
  if(i===1){ g.fillStyle='#1c6a2a'; g.fillRect(cx-w*0.13,cy-h*0.13,w*0.26,h*0.26); }
  const show=(i===1&&Math.floor(t/2.5)%2===0)||(i===3&&Math.floor(t/2.5)%2===1)||(i===2&&Math.floor(t*0.7)%5===4);
  if(show&&IMG.lab_creature){ const f=Math.floor(t*4)%4, s=i===3?0.9:0.55, px=cx-32*s+Math.sin(t*0.8+i)*w*0.18; g.globalAlpha=0.85; g.drawImage(IMG.lab_creature,f*64,0,64,64,px,cy+h*0.32-64*s,64*s,64*s); g.globalAlpha=1; }
  g.fillStyle='rgba(120,255,140,.10)'; g.fillRect(x,y,w,h); for(let yy=y;yy<y+h;yy+=2){ g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(x,yy,w,1); }
  for(let k=0;k<40;k++){ g.fillStyle=`rgba(200,255,200,${Math.random()*0.35})`; g.fillRect(x+Math.random()*w,y+Math.random()*h,1,1); }
  if(Math.random()<0.04) { g.fillStyle='rgba(200,255,200,.25)'; g.fillRect(x,y+Math.random()*h,w,3); }
  txt('CAM 0'+(i+1),x+3,y+2,'#9f9',8); if(Math.floor(t*2)%2){ g.fillStyle='#f22'; g.fillRect(x+w-14,y+4,4,4); } txt('REC',x+w-9,y+2,'#f66',6);
  txt(['ENTRANCE','GREEN ROOM','MIDDLE ROOM','WINDOWS'][i],x+3,y+h-10,'#7c7',6); g.restore(); }
function labCamDraw(){ const C=LABCAM; g.fillStyle='#050508'; g.fillRect(0,0,VW,VH);
  let zx=0, zy=0, zs=1; if(C.mode==='pull'){ const k=Math.min(1,C.pt/1.0), e=k*k; zs=1+e*7; zx=-(276-VW/2)*0; }
  g.save(); if(zs!==1){ const fx=276, fy=118; g.translate(fx,fy); g.scale(zs,zs); g.translate(-fx,-fy); }
  g.fillStyle='#2a2a30'; g.fillRect(40,6,320,200); g.fillStyle='#3a3a42'; g.fillRect(44,10,312,192); g.fillStyle='#000'; g.fillRect(52,16,296,176);
  g.fillStyle='#1a1a20'; g.fillRect(170,206,60,10); g.fillRect(140,214,120,6);
  if(C.mode==='cams'||C.mode==='pull'){ txt('SECURITY CAMERAS  -  DEEP SEA LAB',200,20,'#9f9',8,'center');
    labCamFeed(0,58,32,140,74); labCamFeed(1,204,32,140,74); labCamFeed(2,58,110,140,58); labCamFeed(3,204,110,140,58);
    for(const [i,l] of [[0,'OPEN FOLDER'],[1,'OPEN VIDEO']]){ const x=80+i*130, on=C.sel===i&&C.mode==='cams'; g.fillStyle=on?'#9f9':'#244a2a'; g.fillRect(x,173,110,15); g.fillStyle='#000'; g.fillRect(x+1,174,108,13); txt((on?'> ':'')+l,x+55,176,on?'#cfc':'#6a6',8,'center'); } }
  else if(C.mode==='folder'){ txt('C:\\LAB\\SUBJECT_13\\',64,22,'#9f9',8); LABCAM_FILES.forEach(([n],i)=>{ const on=C.fsel===i; if(on){ g.fillStyle='#1c4a24'; g.fillRect(62,44+i*20,276,16); } g.fillStyle='#cc9'; g.fillRect(68,47+i*20,8,10); txt((on?'> ':'  ')+n,82,47+i*20,on?'#cfc':'#7a7',8); });
    txt('Z: open    X: back to cameras',200,176,'#6a6',8,'center'); }
  else if(C.mode==='file'){ const [n,lines]=LABCAM_FILES[C.file]; txt(n,64,22,'#9f9',8); g.fillStyle='#1c4a24'; g.fillRect(60,34,280,1); lines.forEach((l,i)=>txt(l,64,40+i*12,i===0?'#cfc':'#8c8',8)); if(Math.floor(C.t*2)%2) { g.fillStyle='#9f9'; g.fillRect(64+((lines[lines.length-1]||'').length)*5,40+(lines.length-1)*12,5,8); } txt('Z / X: back',200,178,'#6a6',8,'center'); }
  for(let yy=16;yy<192;yy+=3){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(52,yy,296,1); }
  g.restore();
  if(C.mode==='pull'){ const k=Math.min(1,C.pt/1.0); labStatic(Math.min(1,k*1.2)); if(C.pt>1.0){ g.fillStyle=`rgba(0,0,0,${Math.min(1,(C.pt-1.0)/0.3)})`; g.fillRect(0,0,VW,VH); } } }
