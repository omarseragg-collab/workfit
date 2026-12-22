// Sample data for looking around. Kept in this browser tab only and never mixed with real data.
import {setup,blank} from './store.js';
import {LIB} from './data.js';
import * as C from './calc.js';
export function sample() {
  let q = 7; const rnd = () => (q = (q*16807)%2147483647)/2147483647, S = blank(), t = C.today(), W = 16, start = C.add(C.monday(t),-7*W);
  setup(S,{name:'Sam',figure:'m',unit:'kg',football:[1],padel:[5]}); S.since = start; S.plan.forEach(p => { p.since = start; });
  const base = {bench:62.5,row:55,ohp:37.5,pulldown:50,latraise:8,pushdown:22.5,curl:25,squat:80,rdl:70,legpress:130,legcurl:35,calfstand:60,legraise:0,incdb:22,pullup:0,cablerow:47.5,fly:12.5,facepull:20,cablelat:7.5,hammer:12,ohext:20,deadlift:100,split:14,legext:42.5,seatcurl:37.5,adduct:45,calfseat:40,crunch:32.5,woodchop:15};
  for (let d = start; d<=t; d = C.add(d,1)) { const wk = C.diff(start,d)/7, at = C.parse(d).getTime();
    for (const p of C.planFor(S,d)) { if (d===t) continue; const miss = wk<W-3 && rnd()<.1, late = p.kind==='gym' && C.diff(d,t)<7 && S.routines.find(x => x.id===p.ref).name==='Lower B'; if (miss || late) continue;
      if (p.kind==='gym') { const r = S.routines.find(x => x.id===p.ref), st = at+(17.6+rnd())*36e5;
        S.workouts.push({id:C.uid(),name:r.name,routine:r.id,date:d,start:st,end:st+(56+rnd()*20)*6e4,items:r.items.map(i => { const e = LIB.find(l => l.id===i.ex), inc = C.step(S,e), w0 = base[i.ex], cyc = (wk+rnd()*.6)*1.15, w = e.mode==='bw' ? 0 : w0+Math.floor(cyc/ (inc>=5?2.6:3.4))*inc, k = e.mode==='bw' ? Math.floor(cyc/2.4) : Math.round((cyc%3.4)/3.4*(i.hi-i.lo));
          return {ex:i.ex,lo:i.lo,hi:i.hi,note:'',sets:Array.from({length:i.sets},(_,n) => ({w,r:Math.max(3,Math.min(i.hi+(e.mode?6:0),i.lo+k-(n>1&&rnd()<.6?1:0))),done:true}))}; })}); }
      else { const win = rnd(); S.activities.push({id:C.uid(),date:d,sport:p.ref,mins:p.ref==='padel'?90:[75,90,90][Math.floor(rnd()*3)],level:rnd()<.35?2:1,result:win<.55?'W':win<.72&&p.ref==='football'?'D':'L',score:p.ref==='padel'?(win<.55?'6-4, 6-3':'4-6, 5-7'):(win<.55?'3-1':win<.72?'2-2':'1-2'),note:'',kcal:Math.round(560+rnd()*240),hr:Math.round(136+rnd()*16)}); } }
    if (C.wd(d)===0) S.weights.push({date:d,kg:Math.round((76+wk*.14+rnd()*.5)*10)/10});
    if (C.diff(d,t)<60) S.fit.days[d] = {steps:Math.round(d===t?6420:6200+rnd()*6500+(C.planFor(S,d).some(p => p.kind==='sport')?3200:0)),sleep:Math.round(390+rnd()*95),rhr:Math.round(59-wk*.2+rnd()*2.4),azm:Math.round(rnd()*60)}; }
  S.goals.weight = 80; S.goals.lifts = [{ex:'bench',from:75,kg:100},{ex:'squat',from:96,kg:140}]; S.fit.last = Date.now()-12*6e4; S.workouts.sort((a,b) => a.start-b.start); return S;
}
