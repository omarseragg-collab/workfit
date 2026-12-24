// Pure training maths. No DOM and no storage in here, so it can be unit tested.
import {LIB,MUSCLES,MIDS,SPORTS} from './data.js';

export const pad = n => String(n).padStart(2,'0');
export const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };
export const today = () => iso(new Date());
export const add = (s,n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
export const wd = s => (parse(s).getDay()+6)%7;                       // Monday = 0
export const monday = s => add(s,-wd(s));
export const diff = (a,b) => Math.round((parse(b)-parse(a))/864e5);
export const fmtDate = (s,o={day:'numeric',month:'short'}) => parse(s).toLocaleDateString(undefined,o);
export const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);

const byId = new Map(LIB.map(e => [e.id,e]));
export const exOf = (S,id) => byId.get(id) || S.custom.find(e => e.id===id) || {id,name:'Deleted exercise',kit:'bw',p:[],s:[],lo:8,hi:12,rest:90,mode:''};
export const allEx = S => [...S.custom,...LIB];
export const work = it => it.sets.filter(s => s.done && s.t!=='w');  // warm-ups never count

// Sets per muscle: main muscles get a full set, helping muscles half a set.
export function tally(S,items,count = i => work(i).length) {
  const c = {}; for (const i of items) { const n = count(i); if (!n) continue; const e = exOf(S,i.ex);
    for (const m of e.p) c[m] = (c[m]||0)+n; for (const m of e.s) c[m] = (c[m]||0)+n/2; }
  return c;
}
export const inRange = (list,from,to) => list.filter(x => x.date>=from && x.date<=to);
export const coverage = (S,from,to,extra) => {
  const items = inRange(S.workouts,from,to).filter(w => !extra || w.id!==extra.edit).flatMap(w => w.items); if (extra) items.push(...extra.items); return tally(S,items); };
export const target = (S,m) => S.targets[m] || Math.max(2,Math.round(MUSCLES[m].base*S.goals.level));
export const band = (n,t) => !n ? 0 : n>=t ? 4 : n>=t*2/3 ? 3 : n>=t/3 ? 2 : 1;
export const bands = (S,c,scale = 1) => Object.fromEntries(MIDS.map(m => [m,band((c[m]||0)/scale,target(S,m))]));
export const covered = (S,c,scale = 1) => MIDS.filter(m => (c[m]||0)/scale>=target(S,m));

// Epley estimate. Sets above 12 reps say little about a one-rep max, so they are capped.
export const e1rm = s => !s.w || !s.r ? 0 : s.r===1 ? s.w : s.w*(1+Math.min(s.r,12)/30);
export const score = (e,s) => e.mode==='time' ? (+s.r||0) : e.mode==='bw' ? (+s.r||0)+(+s.w||0)/2.5 : e1rm(s);
export const best = (S,ex,filter = () => true) => { const e = exOf(S,ex); let b = null;
  for (const w of S.workouts) if (filter(w)) for (const i of w.items) if (i.ex===ex) for (const s of work(i)) { const v = score(e,s); if (v && (!b || v>b.v)) b = {v,s,date:w.date}; }
  return b; };
export const lastOf = (S,ex,not,upto) => { for (let k = S.workouts.length-1; k>=0; k--) { const w = S.workouts[k]; if (w.id===not || upto && w.date>upto) continue;
  const i = w.items.find(i => i.ex===ex && work(i).length); if (i) return {date:w.date,sets:work(i)}; } return null; };

export const step = (S,e) => { const lb = S.profile.unit==='lb', big = e.kit==='bar' && e.p.some(m => ['quads','hams','glutes'].includes(m));
  return lb ? (big?10:5)/2.2046226218 : big ? 5 : e.kit==='db' ? 2 : 2.5; };
// Double progression: fill the rep range first, then add weight.
export function suggest(S,ex,lo,hi,not,upto) {
  const e = exOf(S,ex), last = lastOf(S,ex,not,upto); if (!last) return null;
  const w = Math.max(...last.sets.map(s => +s.w||0)), top = last.sets.filter(s => (+s.w||0)===w), min = Math.min(...top.map(s => +s.r||0));
  if (e.mode==='time') return {last,w,r:min>=hi?min+5:Math.min(hi,min+5),why:'more'};
  const full = min>=hi && top.length>=Math.min(2,last.sets.length);
  if (e.mode==='bw' && !w) return {last,w:0,r:min+1,why:'more'};
  return full ? {last,w:w+step(S,e),r:lo,why:'up'} : {last,w,r:Math.max(lo,Math.min(hi,min+1)),why:'more'};
}
// Records set in a workout, judged only against earlier ones. The first time you do a lift is a baseline.
export function records(S,w) {
  const out = [], seen = new Set();
  for (const i of w.items) { if (seen.has(i.ex)) continue; seen.add(i.ex);
    const e = exOf(S,i.ex), old = best(S,i.ex,x => x.id!==w.id && x.id!==w.edit && (x.date<w.date || (x.date===w.date && x.start<w.start))); if (!old) continue;
    let top = null; for (const j of w.items) if (j.ex===i.ex) for (const s of work(j)) { const v = score(e,s); if (v>old.v+.01 && (!top || v>top.v)) top = {v,s}; }
    if (top) out.push({ex:i.ex,s:top.s,v:top.v,was:old.v}); }
  return out;
}
export const volume = items => items.reduce((a,i) => a+work(i).reduce((b,s) => b+(+s.w||0)*(+s.r||0),0),0);
export const setCount = items => items.reduce((a,i) => a+work(i).length,0);
export const mins = w => w.end ? Math.max(1,Math.round((w.end-w.start)/6e4)) : 0;
// Moves a workout to a day at the same clock time and length. It never ends in the future.
export const slot = (date,from,to,now = Date.now()) => { const d = parse(date), o = new Date(from), len = to-from; d.setHours(o.getHours(),o.getMinutes(),o.getSeconds(),0); const start = Math.min(+d,now-len); return {date,start,end:start+len}; };
export const estMins = (S,items) => Math.round(items.reduce((a,i) => a+i.sets*(exOf(S,i.ex).rest+40),0)/60/5)*5;

export const curWeight = S => S.weights.length ? S.weights[S.weights.length-1].kg : null;
export const burn = (S,a) => a.kcal || (curWeight(S) ? Math.round(SPORTS[a.sport].met[a.level]*curWeight(S)*a.mins/60/10)*10 : null);

// Weekly plan. Repeating items hold a weekday; one-offs hold a date.
export function planFor(S,date) {
  const d = wd(date), order = p => (p.time||(p.kind==='gym'?'12:00':'18:00'));
  return S.plan.filter(p => p.date ? p.date===date : p.wd===d && !(p.skip||[]).includes(date) && (!p.since || p.since<=date))
    .sort((a,b) => order(a).localeCompare(order(b)));
}
export function dayOf(S,date) {
  const w = S.workouts.filter(x => x.date===date), a = S.activities.filter(x => x.date===date), usedW = new Set(), usedA = new Set();
  const plan = planFor(S,date);
  const match = (exact) => plan.forEach(p => { if (p._d) return; const hit = p.kind==='gym' ? w.find(x => !usedW.has(x.id) && (exact ? x.routine===p.ref : !x.quick)) : a.find(x => !usedA.has(x.id) && x.sport===p.ref);
    if (hit) { (p.kind==='gym'?usedW:usedA).add(hit.id); p._d = hit; } });
  plan.forEach(p => delete p._d); match(true); match(false);
  const rows = plan.map(p => { const done = p._d; delete p._d; return {p,done,kind:p.kind}; });
  return {rows, extra:[...w.filter(x => !usedW.has(x.id)).map(done => ({done,kind:'gym'})),...a.filter(x => !usedA.has(x.id)).map(done => ({done,kind:'sport'}))]};
}
export const sessions = (S,from,to) => inRange(S.workouts,from,to).filter(w => !w.quick).length;
export function streak(S) {
  const t = monday(today()), n = m => sessions(S,m,add(m,6)), goal = Math.max(1,S.goals.gym);
  let k = n(t)>=goal ? 1 : 0, m = add(t,-7); while (n(m)>=goal) { k++; m = add(m,-7); } return k;
}
// Picks gym days around your matches: avoid match days, keep leg days off the day before football, space repeats out.
export function placeGym(football,padel,names = ['upA','loA','upB','loB']) {
  const busy = new Set([...football,...padel]), foot = new Set(football), leg = k => k[0]==='l', n = names.length; let bestS = -1e9, bestP = null;
  const go = (i,from,days) => { if (i===n) { let s = 0; const set = new Set(days);
      days.forEach((d,j) => { if (busy.has(d)) s -= 10; if (leg(names[j]) && foot.has((d+1)%7)) s -= 6; if (leg(names[j]) && foot.has((d+6)%7)) s -= 3;
        const o = days[names.findIndex((x,k) => k!==j && x[0]===names[j][0])]; if (o!=null) { const gap = Math.min((o-d+7)%7,(d-o+7)%7); if (gap<3) s -= 1.2*(3-gap); } if (d>4) s -= .6;
        if (set.has((d+1)%7) && set.has((d+2)%7)) s -= 1.5; });
      if (s>bestS) { bestS = s; bestP = [...days]; } return; }
    for (let d = from; d<7; d++) go(i+1,d+1,[...days,d]); };
  const [a,b,c,e] = names, orders = n===4 ? [names,[b,a,e,c],[a,c,b,e],[b,a,c,e],[a,b,e,c]] : [names]; let out = null, top = -1e9;
  for (const o of orders) { names = o; bestS = -1e9; go(0,0,[]); if (bestS>top) { top = bestS; out = bestP.map((d,i) => ({wd:d,k:o[i]})); } }
  return out;
}
export const LB = 2.2046226218;
export const toU = (S,kg) => S.profile.unit==='lb' ? kg*LB : kg;
export const fromU = (S,v) => S.profile.unit==='lb' ? v/LB : v;
export const num = (v,d = 1) => { const f = 10**d; return String(Math.round(v*f)/f); };
export const wt = (S,kg,d = 1) => num(toU(S,kg),d);
export const setText = (S,e,s) => e.mode==='time' ? s.r+' s' : e.mode==='bw' ? (s.w ? '+'+wt(S,s.w)+' × ' : '')+s.r : wt(S,+s.w||0)+' × '+s.r;
export const dur = m => m<60 ? Math.round(m)+' min' : Math.floor(m/60)+' h'+(Math.round(m%60) ? ' '+Math.round(m%60)+' min' : '');
