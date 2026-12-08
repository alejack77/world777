// POI-25: keys are rolled ONCE per save (seeded and stored), then stay put.
// A new game / another player gets different spots. Also: Abomination stun visuals hook.
function ensureKeySeed(){ if(!MCS) return 1; if(!MCS.keySeed){ MCS.keySeed=((Math.random()*0xffffffff)|0)>>>0||1; if(typeof mcSave==='function') mcSave(); } return MCS.keySeed>>>0||1; }
function keyRng(salt){ let s=(ensureKeySeed()^(salt>>>0))>>>0||1; return function(){ s=(Math.imul(s,16807)>>>0)%2147483647; return s/2147483647; }; }
function keyMap(){ if(!MCS) return {}; MCS.keyMap=MCS.keyMap||{}; return MCS.keyMap; }
function rkAllSpots(){ const ch=MC_CH[3]; if(!ch) return []; const c=[];
  for(const r of [0,1,2,3]){ const m=ch.rooms[r]&&ch.rooms[r].map; if(!m) continue; for(let y=2;y<m.length-2;y++) for(let x=2;x<24;x++){ if(r===2&&x>=17) continue;
      const ok=(a,b)=>m[b]&&m[b][a]==='.'; if(ok(x,y)&&ok(x+1,y)&&ok(x-1,y)&&ok(x,y+1)&&ok(x,y-1)) c.push({r,x:x*16+8,y:y*16+12,tx:x,ty:y}); } }
  return c; }
// replace rkPick: stable per save
{ const _rk=rkPick;
  rkPick=function(force){ if(!force&&MCS&&MCS.keyMap&&MCS.keyMap.room) return (RKS=MCS.keyMap.room);
    const c=rkAllSpots(); if(!c.length) return _rk?_rk(force):null;
    const rnd=keyRng(0xA11);
    const p=c[Math.floor(rnd()*c.length)];
    const spot={r:p.r,x:p.x,y:p.y,n:c.length,tx:p.tx,ty:p.ty};
    RKS=spot; if(MCS){ keyMap().room=spot; if(typeof mcSave==='function') mcSave(); } return spot; }; }

const LEGACY_LAB_KEYS=[[20,5],[6,5],[9,14],[10,9],[17,12]]; // pre-v17 fixed spots, for mid-lab old saves
function labKeyCandidates(M,N){
  const fl=(x,y)=>M[y]&&M[y][x]==='.', mid=(x,y)=>x>=10&&x<=16&&y>=10&&y<=16, start=(x,y)=>x>=4&&x<=6&&y>=20&&y<=22;
  const c=[]; for(let y=4;y<23;y++) for(let x=4;x<23;x++) if(fl(x,y)&&!mid(x,y)&&!start(x,y)) c.push([x,y]);
  return c; }
function pickLabKeys(M,N,rnd,n){
  n=n||5;
  const c=labKeyCandidates(M,N), far=(x,y,list,m)=>list.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=m);
  const green=c.filter(([x,y])=>x>=17&&x<24&&y>=3&&y<9);
  const keys=[];
  if(green.length){ keys.push(green[Math.floor(rnd()*green.length)]); }
  const rest=c.slice().sort(()=>rnd()-0.5);
  for(const min of [6,4,3,2,1]){ for(const [x,y] of rest){ if(keys.length>=n) break; if(far(x,y,keys,min)) keys.push([x,y]); } }
  return keys.slice(0,n).map(([x,y],i)=>({i,x:x+0.5,y:y+0.5})); }

{ const _lg=labGen;
  labGen=function(){ const g=_lg();
    const midLab=MCS&&MCS.lab&&Array.isArray(MCS.lab.keys)&&MCS.lab.keys.length>0;
    const need=typeof labKeysNeed==='function'?labKeysNeed():5, run=typeof labRunN==='function'?labRunN():0;
    if(MCS&&MCS.keyMap&&Array.isArray(MCS.keyMap.lab)&&MCS.keyMap.lab.length===need&&MCS.keyMap.labRun===run){
      g.keys=MCS.keyMap.lab.map((k,i)=>({i,x:k.x,y:k.y}));
    } else if(midLab&&MCS&&MCS.keyMap&&MCS.keyMap.labRun===run&&Array.isArray(MCS.keyMap.lab)&&MCS.keyMap.lab.length){
      g.keys=MCS.keyMap.lab.map((k,i)=>({i,x:k.x,y:k.y}));
    } else if(midLab&&!(MCS&&MCS.keyMap&&MCS.keyMap.labRun!=null)){
      g.keys=LEGACY_LAB_KEYS.map(([x,y],i)=>({i,x:x+0.5,y:y+0.5}));
      if(MCS){ keyMap().lab=g.keys.map(k=>({x:k.x,y:k.y})); keyMap().labRun=run; if(typeof mcSave==='function') mcSave(); }
    } else {
      const keys=pickLabKeys(g.M,g.N,keyRng(0x1AB^(run*0x9E37)),need);
      g.keys=keys;
      if(MCS){ keyMap().lab=keys.map(k=>({x:k.x,y:k.y})); keyMap().labRun=run; if(typeof mcSave==='function') mcSave(); }
    }
    return g; }; }

{ const _bg=brGen;
  brGen=function(){ const g=_bg();
    const OLD=typeof BR_OLD==='number'?BR_OLD:31;
    const inOld=p=>p&&p.x>=1&&p.x<OLD&&p.y>=1&&p.y<OLD;
    const tile=p=>{ const c=g.M[Math.floor(p.y)]&&g.M[Math.floor(p.y)][Math.floor(p.x)]; return c==='~'||c==='t'; };
    // keep a saved original-area key (v26 saves); re-roll if a later build parked it in the new wings
    if(MCS&&MCS.keyMap&&MCS.keyMap.pool&&inOld(MCS.keyMap.pool)&&tile(MCS.keyMap.pool)){ g.key={x:MCS.keyMap.pool.x,y:MCS.keyMap.pool.y}; return g; }
    // pick among the farther ORIGINAL 31x31 pool tiles so it still feels hidden, but varies per save
    const M=g.M, fl=(x,y)=>M[y]&&(M[y][x]==='~'||M[y][x]==='t');
    const d0=(()=>{ const d=new Array(OLD*OLD).fill(-1), q=[[16,15]]; d[15*OLD+16]=0;
      for(let h=0;h<q.length;h++){ const [x,y]=q[h]; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a,ny=y+b; if(nx>0&&ny>0&&nx<OLD-1&&ny<OLD-1&&fl(nx,ny)&&d[ny*OLD+nx]<0){ d[ny*OLD+nx]=d[y*OLD+x]+1; q.push([nx,ny]); } } }
      return d; })();
    let max=-1; for(let y=1;y<OLD-1;y++) for(let x=17;x<OLD-1;x++) if(M[y][x]==='~'&&d0[y*OLD+x]>max) max=d0[y*OLD+x];
    const far=[]; for(let y=1;y<OLD-1;y++) for(let x=17;x<OLD-1;x++) if(M[y][x]==='~'&&d0[y*OLD+x]>=max*0.7) far.push([x,y]);
    const rnd=keyRng(0xB001);
    const pick=far.length?far[Math.floor(rnd()*far.length)]:[Math.floor((g.key&&g.key.x)||17),Math.floor((g.key&&g.key.y)||15)];
    g.key={x:pick[0]+0.5,y:pick[1]+0.5};
    if(MCS){ keyMap().pool={x:g.key.x,y:g.key.y}; if(typeof mcSave==='function') mcSave(); }
    return g; }; }

function keyMapReport(){
  const rmNames=(MC_CH[3]&&MC_CH[3].rooms||[]).map(r=>r.name);
  const room=MCS&&MCS.keyMap&&MCS.keyMap.room, lab=MCS&&MCS.keyMap&&MCS.keyMap.lab, pool=MCS&&MCS.keyMap&&MCS.keyMap.pool;
  const lines=[];
  lines.push('Save key seed: '+(MCS&&MCS.keySeed?MCS.keySeed:'(not rolled yet)'));
  if(room) lines.push('ROOM KEY (this save): '+rmNames[room.r]+'  tile ('+room.tx+','+room.ty+')  px ('+room.x+','+room.y+')');
  else lines.push('ROOM KEY (this save): not rolled yet (appears once you start the Chapter 3 tape / search).');
  if(lab&&lab.length) lab.forEach((k,i)=>lines.push('LAB KEY '+(i+1)+' (this save): hall tile ('+Math.floor(k.x)+','+Math.floor(k.y)+')'+(k.x>=17&&k.x<24&&k.y>=3&&k.y<9?'  — GREEN ROOM':'')));
  else lines.push('LAB KEYS (this save): not rolled yet (rolled when you first enter the lab).');
  if(pool) lines.push('POOLROOMS KEY (this save): pool tile ('+Math.floor(pool.x)+','+Math.floor(pool.y)+')');
  else lines.push('POOLROOMS KEY (this save): not rolled yet (rolled when you first fall into the Backrooms).');
  return lines.join('\n');
}
if(typeof window!=='undefined') window.keyMapReport=keyMapReport;
