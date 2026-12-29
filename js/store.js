// One plain object holds everything. It lives in this browser only.
import {useState,useEffect} from '../vendor/preact-htm.js';
import {TEMPLATES,THEMES} from './data.js';
import {uid,today,placeGym} from './calc.js';

const KEY = 'workfit.v1', q = new URLSearchParams(location.search);
const box = (kind,fn,fb) => { try { return fn(window[kind]); } catch { return fb; } };
export const isDemo = !!window.WORKFIT_DEMO || q.has('demo') || box('sessionStorage',s => s.getItem('workfit.demo'),null)==='1';
const area = isDemo ? 'sessionStorage' : 'localStorage', key = isDemo ? KEY+'.demo' : KEY;

export const blank = () => ({v:1,ready:false,since:today(),theme:'slate',mapDays:'roll',
  profile:{name:'',figure:'m',unit:'kg',height:null,restOn:true,sound:true},
  goals:{level:1,gym:4,sport:2,steps:8000,weight:null,lifts:[]},targets:{},custom:[],routines:[],plan:[],workouts:[],activities:[],weights:[],water:{},
  active:null,fit:{clientId:'',last:0,full:0,days:{},gone:[]}});

const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v==='object' && !Array.isArray(v) ? v : {};
const DATE = /^\d{4}-\d\d-\d\d$/;
export function normalise(x) {
  const b = blank(); x = obj(x);
  const o = {...b,...x,profile:{...b.profile,...obj(x.profile)},goals:{...b.goals,...obj(x.goals)},targets:obj(x.targets),fit:{...b.fit,...obj(x.fit)}};
  if (!THEMES[o.theme]) o.theme = 'slate'; o.fit.days = obj(o.fit.days); o.fit.gone = arr(o.fit.gone); o.goals.lifts = arr(o.goals.lifts);
  o.custom = arr(x.custom).filter(e => e && e.id && e.name).map(e => ({rest:90,lo:8,hi:12,mode:'',kit:'bw',...e,p:arr(e.p),s:arr(e.s)}));
  o.routines = arr(x.routines).filter(r => r && r.id).map(r => ({...r,items:arr(r.items)}));
  o.plan = arr(x.plan).filter(p => p && p.id && p.kind);
  const items = l => arr(l).filter(i => i && i.ex).map(i => ({...i,sets:arr(i.sets)}));
  o.workouts = arr(x.workouts).filter(w => w && w.id && DATE.test(w.date)).map(w => ({...w,items:items(w.items)})).sort((a,c) => a.date.localeCompare(c.date) || a.start-c.start);
  o.activities = arr(x.activities).filter(a => a && a.id && DATE.test(a.date));
  o.weights = arr(x.weights).filter(w => w && DATE.test(w.date) && w.kg>0).sort((a,c) => a.date.localeCompare(c.date));
  o.water = Object.fromEntries(Object.entries(obj(x.water)).filter(([d,n]) => DATE.test(d) && n>0).map(([d,n]) => [d,Math.min(8,Math.round(n))]));
  o.active = x.active && arr(x.active.items) ? {...x.active,items:items(x.active.items)} : null;
  return o;
}
const load = () => box(area,s => { const t = s.getItem(key); return t ? normalise(JSON.parse(t)) : null; },null);
let S = load() || blank(), timer = 0, warn = null;
const subs = new Set();
export const get = () => S;
export const onSaveError = f => { warn = f; };
const flush = () => { if (!timer) return; clearTimeout(timer); timer = 0; try { window[area].setItem(key,JSON.stringify(S)); } catch (e) { warn && warn(e); } };
let rev = 0;
export const poke = () => { rev++; subs.forEach(f => f()); };
export function mut(fn) { fn(S); if (!timer) timer = setTimeout(flush,120); poke(); }
export function replace(x) { S = normalise(x); if (!timer) timer = setTimeout(flush,0); poke(); }
export function wipe() { clearTimeout(timer); timer = 0; box(area,s => s.removeItem(key)); S = blank(); poke(); }
export function useS() { const [,f] = useState(0), was = rev; useEffect(() => { const g = () => f(n => n+1); subs.add(g); if (was!==rev) g(); /* changed before we were listening */ return () => subs.delete(g); },[]); return S; }
addEventListener('pagehide',flush); addEventListener('visibilitychange',() => document.hidden && flush());
addEventListener('storage',e => { if (!isDemo && e.key===key && e.newValue && !timer) { try { S = normalise(JSON.parse(e.newValue)); poke(); } catch {} } });

export function setup(S,{name,figure,unit,football,padel,level = 1,kg = null}) {
  Object.assign(S.profile,{name,figure,unit}); S.goals.sport = Math.max(1,football.length+padel.length); S.goals.level = level; S.ready = true; S.since = today(); if (kg) addWeight(S,S.since,kg);
  const ids = {}; S.routines = TEMPLATES.slice(0,4).map(t => { const id = ids[t.k] = uid(); return {id,name:t.name,items:t.items.map(i => ({...i}))}; });
  S.plan = [...placeGym(football,padel).map(g => ({id:uid(),kind:'gym',ref:ids[g.k],wd:g.wd,since:S.since})),
    ...football.map(d => ({id:uid(),kind:'sport',ref:'football',wd:d,time:'19:00',mins:90,since:S.since})),
    ...padel.map(d => ({id:uid(),kind:'sport',ref:'padel',wd:d,time:'19:00',mins:90,since:S.since}))];
}
export function addWeight(S,date,kg,src) { S.weights = S.weights.filter(w => w.date!==date); S.weights.push({date,kg,...(src?{src}:{})}); S.weights.sort((a,b) => a.date.localeCompare(b.date)); }
export const enterDemo = () => { box('sessionStorage',s => s.setItem('workfit.demo','1')); location.reload(); };
export const leaveDemo = () => { box('sessionStorage',s => { s.removeItem('workfit.demo'); s.removeItem(KEY+'.demo'); }); location.href = location.pathname; };
