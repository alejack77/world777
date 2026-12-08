// ======================= v117: THE ABOMINATION - PHASE 2 THEME "Empress of Light"-style (ORIGINAL composition) =======================
// Soaring, epic, intense: bell + choir lead over fast driving drums and bass. D minor, 176 BPM, 24-bar loop
// (A = 8-bar verse, B = 8-bar soaring chorus, C = 8-bar dramatic bridge with a drum-roll build back into A).
// Procedural Web Audio (no files). The melody, chords and drum patterns are written for this game; nothing is copied from any real track.
// abom116.js calls ABOM117_THEME.make(AC,out) when phase 2 music starts and ABOM117_THEME.sched(step,time,ctx) for every 16th note.
// The v116 theme (E minor chiptune-rock) is kept as the fallback inside abom116.js and archived in notes/archive_abom116_v116_theme.js.
const ABOM117_THEME=(function(){
const BPM=176, S16=60/BPM/4, BARS=24;
const mf=n=>440*Math.pow(2,(n-69)/12);
const PC={D:2,Bb:10,C:0,F:5,A:9,G:7};
const bassMidi=pc=>{ let n=pc+24; while(n<34) n+=12; return n; };
const TRI={Dm:[62,65,69],Bb:[62,65,70],C:[64,67,72],F:[65,69,72],A:[64,69,73],Gm:[62,67,70]};
const ROOT={Dm:'D',Bb:'Bb',C:'C',F:'F',A:'A',Gm:'G'};
const CH=['Dm','Dm','Bb','C','Dm','Dm','Bb','A',   'Bb','F','C','Dm','Bb','F','C','A',   'Gm','Dm','Bb','F','Gm','Dm','A','A'];
const LEAD=[
 [74,1,1,1,1,1,1,1,77,1,1,1,76,1,74,1],[72,1,1,1,1,1,1,1,69,1,1,1,1,1,1,1],[70,1,1,1,74,1,1,1,77,1,1,1,74,1,70,1],[72,1,1,1,76,1,1,1,79,1,1,1,76,1,72,1],
 [81,1,1,1,1,1,1,1,79,1,77,1,76,1,74,1],[77,1,1,1,76,1,74,1,72,1,1,1,74,1,76,1],[77,1,1,1,1,1,74,1,70,1,72,1,74,1,77,1],[76,1,1,1,1,1,1,1,73,1,76,1,81,1,1,1],
 [82,1,1,1,81,1,79,1,77,1,1,1,79,1,81,1],[84,1,1,1,1,1,81,1,84,1,1,1,86,1,84,1],[84,1,81,1,79,1,1,1,76,1,79,1,84,1,1,1],[86,1,1,1,1,1,1,1,81,1,1,1,77,1,1,1],
 [82,1,1,1,86,1,1,1,89,1,1,1,86,1,82,1],[84,1,1,1,1,1,81,1,77,1,81,1,84,1,89,1],[88,1,1,1,86,1,84,1,83,1,1,1,84,1,86,1],[85,1,1,1,88,1,1,1,93,1,1,1,1,1,1,1],
 [79,1,1,1,77,1,74,1,70,1,74,1,77,1,79,1],[81,1,1,1,77,1,74,1,69,1,74,1,77,1,81,1],[82,1,1,1,79,1,77,1,74,1,77,1,79,1,82,1],[81,1,1,1,77,1,72,1,69,1,72,1,77,1,81,1],
 [86,86,0,86,86,0,84,0,82,0,79,0,82,1,84,1],[86,86,0,86,86,0,89,0,88,0,86,0,84,1,81,1],[85,0,88,0,93,1,1,1,91,1,89,1,88,1,85,1],[81,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0]];
function make(AC,out){
  const nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate), d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  // cathedral reverb: generated impulse response (decaying noise, stereo)
  const len=Math.floor(AC.sampleRate*2.4), ir=AC.createBuffer(2,len,AC.sampleRate);
  for(let ch=0;ch<2;ch++){ const a=ir.getChannelData(ch); for(let i=0;i<len;i++) a[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6); }
  const cv=AC.createConvolver(); cv.buffer=ir; const wet=AC.createGain(); wet.gain.value=0.42; const wi=AC.createGain(); wi.gain.value=1; wi.connect(cv); cv.connect(wet); wet.connect(out);
  const dry=AC.createGain(); dry.gain.value=1; dry.connect(out);
  return {AC,nb,o:dry,w:wi}; }
function env(c,type,f,t,dur,vol,dest,det,att,wetSend){ const AC=c.AC, o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(det) o.detune.value=det;
  const a=att||0.008; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+a); g.gain.setValueAtTime(vol,t+Math.max(a+0.01,dur*0.72)); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(dest||c.o); if(wetSend){ const ws=AC.createGain(); ws.gain.value=wetSend; g.connect(ws); ws.connect(c.w); } o.start(t); o.stop(t+dur+0.03); }
function nz(c,t,dur,vol,f,type,wetSend,q){ const AC=c.AC, s=AC.createBufferSource(); s.buffer=c.nb; const bf=AC.createBiquadFilter(); bf.type=type; bf.frequency.value=f; if(q) bf.Q.value=q; const g=AC.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(bf); bf.connect(g); g.connect(c.o); if(wetSend){ const ws=AC.createGain(); ws.gain.value=wetSend; g.connect(ws); ws.connect(c.w); } s.start(t,Math.random()*0.5); s.stop(t+dur+0.02); }
function bell(c,f,t,dur,vol){ const P=[[1,1,dur+0.5],[2,0.42,0.7],[2.76,0.2,0.3],[4.07,0.1,0.18],[0.5,0.3,dur+0.2]]; for(const [m,v,dc] of P) env(c,'sine',f*m,t,dc,vol*v,c.o,0,0.004,0.55); env(c,'triangle',f,t,dur*0.8,vol*0.35,c.o,0,0.01,0.3); }
function choir(c,notes,t,dur,vol){ const AC=c.AC; for(const n of notes){ for(const det of [-11,11]){ const o=AC.createOscillator(), lp=AC.createBiquadFilter(), pk=AC.createBiquadFilter(), g=AC.createGain(); o.type='sawtooth'; o.frequency.value=mf(n); o.detune.value=det;
      lp.type='lowpass'; lp.frequency.value=1500; pk.type='peaking'; pk.frequency.value=820; pk.gain.value=9; pk.Q.value=1.4;
      g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+0.28); g.gain.setValueAtTime(vol,t+dur*0.8); g.gain.linearRampToValueAtTime(0.0001,t+dur+0.35);
      o.connect(lp); lp.connect(pk); pk.connect(g); g.connect(c.o); const ws=AC.createGain(); ws.gain.value=0.9; g.connect(ws); ws.connect(c.w); o.start(t); o.stop(t+dur+0.4); } } }
function kick(c,t,v){ const AC=c.AC, o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(165,t); o.frequency.exponentialRampToValueAtTime(42,t+0.11); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.17); o.connect(g); g.connect(c.o); o.start(t); o.stop(t+0.2); nz(c,t,0.02,v*0.25,3000,'highpass'); }
function snare(c,t,v){ nz(c,t,0.2,v,1900,'bandpass',0.3,0.8); env(c,'triangle',200,t,0.1,v*0.4,c.o); nz(c,t,0.05,v*0.35,5000,'highpass'); }
function tom(c,t,f,v){ const AC=c.AC, o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*0.5,t+0.18); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.22); o.connect(g); g.connect(c.o); o.start(t); o.stop(t+0.25); }
function sched(step,t,c){ const bar=Math.floor(step/16)%BARS, s=step%16, sec=bar<8?0:bar<16?1:2, ch=CH[bar], tri=TRI[ch], root=bassMidi(PC[ROOT[ch]]);
  // ---- bass: driving 8ths (A) / 16th gallop (B, C), sub underneath ----
  if(sec===0?(s%2===0):true){ const oct=(s%8===6||(sec>0&&s%4===3))?12:0; env(c,'sawtooth',mf(root+oct),t,S16*0.95,0.15,c.o); if(s%4===0) env(c,'sine',mf(root-12),t,S16*3.2,0.22,c.o); }
  // ---- choir pad: one big chord per bar (the "voices") ----
  if(s===0) choir(c,tri.concat(sec===1?[tri[0]+12]:[]),t,S16*16*0.98,sec===1?0.026:0.022);
  // ---- bell lead (the soaring line) ----
  const ln=LEAD[bar][s]; if(ln>1){ let len=1; while(len<16-s&&LEAD[bar][s+len]===1) len++; const dur=S16*len*1.02; bell(c,mf(ln),t,Math.min(dur,2.2),sec===1?0.15:0.13); if(sec===1&&len>=4) env(c,'triangle',mf(ln-12),t,dur*0.95,0.05,c.o,0,0.02,0.4); }
  // ---- sparkle arpeggio (B + C, and the second half of A) ----
  if(sec>0||bar>=4){ const idx=[0,1,2,1,2,1,0,1][s%8]; if(s%1===0&&(sec>0||s%2===0)) env(c,'triangle',mf(tri[idx]+24),t,S16*1.3,0.026,c.o,0,0.004,0.6); }
  // ---- drums ----
  const kd=sec===0?[0,4,8,12,10]:sec===1?[0,3,6,8,11,12,14]:[0,2,4,6,8,10,12,14];
  if(kd.includes(s)) kick(c,t,0.55);
  if(s===4||s===12) snare(c,t,0.3); if(sec>0&&s===15&&bar%2===1) snare(c,t,0.15);
  if(sec===0?(s%2===0):true){ nz(c,t,0.035,(s%4===2)?0.075:0.05,7500,'highpass'); }
  if(sec>0&&s%4===2) nz(c,t,0.16,0.05,6500,'highpass',0.2);                                    // open hat
  if(s===0&&bar%8===0) nz(c,t,1.6,0.14,4800,'highpass',0.7);                                    // crash on every section start
  if(bar%8===7&&s>=8){ tom(c,t,[220,196,174,155,140,124,110,98][s-8],0.4); }                       // tom roll into the next section
  if(bar===23&&s>=8) snare(c,t,0.1+0.03*(s-8)); }
return {BPM,S16,BARS,make,sched,LEAD,CH}; })();
