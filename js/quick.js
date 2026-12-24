// Turns a typed line such as "bench 60x8, 60x7" or "padel 90 min yesterday" into something to log. Pure, so it can be tested.
import {LIB,SPORTS,EFFORT} from './data.js';
import * as C from './calc.js';
const WORDS = {football:/\b(foot ?ball|soccer|futsal|5 ?a ?side)\b/,padel:/\b(padel|paddle)\b/,running:/\b(run|runs|running|ran|jog\w*)\b/,walking:/\b(walk\w*|hik\w*)\b/,cycling:/\b(cycl\w*|bik\w*|spinning)\b/,swimming:/\b(swim\w*|swam)\b/,basketball:/\bbasketball\b/,tennis:/\b(tennis|squash court|badminton)\b/,volleyball:/\bvolley ?ball\b/,boxing:/\b(box(ing|ed)|kickboxing)\b/,yoga:/\b(yoga|mobility|stretching|pilates)\b/};
const N = '(\\d+(?:\\.\\d+)?)', U = '(kgs?|lbs?)', f = s => parseFloat(s);

function findExercise(S,t) {
  const w = t.replace(/\d+(\.\d+)?/g,' ').replace(/\b(kgs?|lbs?|sets?|reps?|of|at|for|with|and|x|did|i|the|my|s|sec|secs|seconds?|yesterday|today)\b/g,' ').replace(/[^a-z' -]/g,' ').split(/\s+/).filter(k => k.length>1); if (!w.length) return null;
  const id = w.join(''), direct = LIB.find(e => e.id===id || e.id===id.replace(/s$/,'')); if (direct) return direct;
  const uses = {}; S.workouts.slice(-40).forEach(x => x.items.forEach(i => { uses[i.ex] = (uses[i.ex]||0)+1; }));
  return C.allEx(S).filter(e => { const n = e.name.toLowerCase().split(/[\s-]+/); return w.every(k => n.some(p => p.startsWith(k) || p===k.replace(/s$/,''))); }).sort((a,b) => (uses[b.id]||0)-(uses[a.id]||0) || a.name.length-b.name.length)[0]||null;
}
export function parse(S,raw) {
  const t = raw.toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/×/g,'x').trim(); if (!t) return null;
  const date = /\byesterday\b/.test(t) ? C.add(C.today(),-1) : C.today(), when = date===C.today() ? '' : ', yesterday';
  let m = t.match(new RegExp('^(?:i )?(?:weigh(?:ed|t|s)?|body ?weight)(?: in)?(?: at| is)?:? *'+N+' *'+U+'?\\b')); 
  if (m) { const lb = m[2] ? m[2][0]==='l' : S.profile.unit==='lb', kg = lb ? f(m[1])/C.LB : f(m[1]); return kg>=25 && kg<=400 ? {kind:'weight',kg,date,text:`Body weight, ${C.wt(S,kg)} ${S.profile.unit}${when}`} : null; }
  const e = findExercise(S,t), reps = /\d *x *\d/.test(t);
  if (!reps || !e) { const sport = Object.keys(WORDS).find(k => WORDS[k].test(t));
    if (sport) { const h = t.match(/(\d+(?:\.\d+)?) *(?:h|hrs?|hours?)\b/), n = t.match(/(\d+) *(?:m|mins?|minutes?)\b/), bare = t.match(/\b(\d{2,3})\b(?! *(?:km|k|mi))/), mins = Math.round((h?f(h[1])*60:0)+(n?+n[1]:0)) || (bare?+bare[1]:0) || SPORTS[sport].mins, level = /\b(easy|light|gentle)\b/.test(t)?0:/\b(hard|intense|tough)\b/.test(t)?2:1;
      return mins>=5 && mins<=600 ? {kind:'sport',sport,mins,level,date,text:`${SPORTS[sport].n}, ${C.dur(mins)}, ${EFFORT[level].toLowerCase()}${when}`} : null; } }
  if (!e) return null;
  const last = C.lastOf(S,e.id), own = last ? Math.max(...last.sets.map(s => +s.w||0)) : null, from = (v,u) => u ? (u[0]==='l' ? v/C.LB : v) : C.fromU(S,v), rep = (n,w,r) => Array.from({length:Math.min(12,n)},() => ({w,r})); let sets = null;
  if (e.mode==='time') { const s = [...t.matchAll(/(\d+) *(?:s|secs?|seconds?)?\b/g)].map(x => +x[1]), q = t.match(/(\d+) *x *(\d+)/); sets = q ? rep(+q[1],0,+q[2]) : s.length ? s.map(r => ({w:0,r})) : null; }
  else if (m = t.match(new RegExp('(\\d+) *x *(\\d+) *(?:reps? *)?(?:@|at|with)? *'+N+' *'+U)) || t.match(new RegExp('(\\d+) *x *(\\d+) *(?:reps? *)?(?:@|at|with) *'+N))) sets = rep(+m[1],from(f(m[3]),m[4]),+m[2]);
  else if (m = t.match(new RegExp(N+' *'+U+' *(?:for *)?(\\d+) *x *(\\d+)'))) sets = rep(+m[3],from(f(m[1]),m[2]),+m[4]);
  else if (m = t.match(new RegExp(N+' *'+U+'? *x *(\\d+) *x *(\\d+)'))) sets = rep(+m[4],from(f(m[1]),m[2]),+m[3]);
  else { const p = [...t.matchAll(new RegExp(N+' *'+U+'? *x *(\\d+)','g'))]; if (p.length===1 && !p[0][2] && f(p[0][1])<=6 && f(p[0][1])%1===0 && (e.mode==='bw' || own!=null)) sets = rep(+p[0][1],e.mode==='bw'?0:own,+p[0][3]); else if (p.length) sets = p.map(x => ({w:from(f(x[1]),x[2]),r:+x[3]})); else if (e.mode==='bw' && (m = t.match(/\b(\d+)\b/))) sets = [{w:0,r:+m[1]}]; }
  if (!sets || !sets.length || sets.some(s => !(s.r>0 && s.r<=600 && s.w>=0 && s.w<700))) return null;
  const same = sets.every(s => s.w===sets[0].w && s.r===sets[0].r), u = S.profile.unit, show = s => e.mode ? C.setText(S,e,s) : `${C.wt(S,s.w)} ${u} × ${s.r}`;
  return {kind:'sets',ex:e.id,sets,date,text:`${e.name}, ${same ? `${sets.length} ${sets.length===1?'set':'sets'} of ${show(sets[0])}` : sets.map(show).join(', ')}${when}`};
}
// Applies a parsed line. Quick sets join the open workout, or a "Quick log" that never ticks off a planned session.
export function apply(S,p) {
  if (p.kind==='weight') { S.weights = S.weights.filter(w => w.date!==p.date); S.weights.push({date:p.date,kg:p.kg}); S.weights.sort((a,b) => a.date.localeCompare(b.date)); }
  if (p.kind==='sport') { S.activities.push({id:C.uid(),date:p.date,sport:p.sport,mins:p.mins,level:p.level,note:''}); S.activities.sort((a,b) => a.date.localeCompare(b.date)); }
  if (p.kind==='sets') { const e = C.exOf(S,p.ex), done = p.sets.map(s => ({...s,done:true})), a = S.active && !S.active.edit && !S.active.past && p.date===C.today() ? S.active : null;
    if (a) { let i = a.items.find(x => x.ex===p.ex); if (!i) a.items.push(i = {k:C.uid(),ex:p.ex,lo:e.lo,hi:e.hi,note:'',sets:[]}); const at = i.sets.findIndex(s => !s.done); i.sets.splice(at<0?i.sets.length:at,at<0?0:Math.min(done.length,i.sets.length-at),...done); a.last = Date.now(); return; }
    let w = S.workouts.find(x => x.quick && x.date===p.date); const len = done.length*15e4;
    if (!w) { const now = p.date===C.today() ? Date.now() : C.parse(p.date).getTime()+18*36e5; S.workouts.push(w = {id:C.uid(),name:'Quick log',quick:true,routine:null,date:p.date,start:now-len,end:now,items:[]}); } else w.end += len;
    let i = w.items.find(x => x.ex===p.ex); if (!i) w.items.push(i = {ex:p.ex,lo:e.lo,hi:e.hi,note:'',sets:[]}); i.sets.push(...done); S.workouts.sort((x,y) => x.date.localeCompare(y.date) || x.start-y.start); }
}
