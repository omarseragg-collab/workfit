// Logging: live workout, exercise picker, custom exercises, finish summary, sports, body weight.
import {html,useState,useEffect,useRef,Icon,open,swap,close,topIs,toast,ask,Seg,Step,Bar,Num,BodyMap,Empty} from './ui.js';
import {get,mut,addWeight} from './store.js';
import {MUSCLES,MIDS,KIT,SPORTS,EFFORT,DAYS} from './data.js';
import * as C from './calc.js';

const pick0 = i => ({k:C.uid(),ex:i.ex,lo:i.lo,hi:i.hi,note:'',sets:Array.from({length:i.sets||3},() => ({w:null,r:null,done:false}))});
export const showLogger = () => { if (!topIs(Logger)) open(Logger,{label:'Workout'},true); };
export function begin(routine,exs = []) {
  if (get().active) { showLogger(); toast('You already have a workout open.'); return; }
  const items = routine ? routine.items.map(pick0) : exs.map(id => { const e = C.exOf(get(),id); return pick0({ex:id,lo:e.lo,hi:e.hi,sets:3}); });
  mut(S => { S.active = {id:C.uid(),name:routine?routine.name:'Freestyle',routine:routine?routine.id:null,date:C.today(),start:Date.now(),last:Date.now(),items,rest:null}; }); showLogger();
}
// A workout that already happened: the same screen without a clock or rest timer, on a day you can change.
export function beginPast(routine,date) {
  if (get().active) { showLogger(); toast('You already have a workout open.'); return; }
  const len = (routine && C.estMins(get(),routine.items)||45)*6e4, at = C.parse(date).getTime()+18*36e5;
  mut(S => { S.active = {id:C.uid(),past:true,name:routine?routine.name:'Freestyle',routine:routine?routine.id:null,...C.slot(date,at,at+len),last:Date.now(),items:routine?routine.items.map(pick0):[],rest:null}; }); showLogger();
}
export function editWorkout(w) {
  if (get().active) return toast('Finish the open workout first.');
  mut(S => { S.active = {...structuredClone(w),id:C.uid(),edit:w.id,rest:null,items:w.items.map(i => ({k:C.uid(),lo:8,hi:12,note:'',...structuredClone(i)}))}; }); swap(Logger,{label:'Edit workout'},true);
}

// What to show in empty boxes: this session's last set first, then the suggestion.
function ghost(S,it,i,sg) {
  const e = C.exOf(S,it.ex), s = it.sets[i]; let p = null; for (let k = i-1; k>=0; k--) if (it.sets[k].t!=='w' && (it.sets[k].done || it.sets[k].w!=null)) { p = it.sets[k]; break; }
  const w = p && p.w!=null ? p.w : sg ? sg.w : null;
  if (S.active.past && sg && s.t!=='w') { const l = sg.last.sets, q = l[Math.min(l.length-1,it.sets.slice(0,i).filter(x => x.t!=='w').length)]; return {w:p && p.w!=null ? p.w : q.w,r:q.r,mode:e.mode}; }
  if (s.t==='w') return {w:w?Math.round(w*.5/2.5)*2.5:w,r:10};
  return {w,r:sg ? sg.r : p ? p.r : null,mode:e.mode};
}
let audio = null;
const unlock = () => { try { audio = audio||new (window.AudioContext||window.webkitAudioContext)(); audio.resume(); } catch {} };
const beep = () => { if (navigator.vibrate) navigator.vibrate([180,90,180]); if (!audio || !get().profile.sound) return; [0,.22].forEach((t,i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = i?880:660; g.gain.setValueAtTime(.0001,audio.currentTime+t); g.gain.exponentialRampToValueAtTime(.25,audio.currentTime+t+.02); g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+t+.2); o.connect(g).connect(audio.destination); o.start(audio.currentTime+t); o.stop(audio.currentTime+t+.22); }); };
const clock = s => Math.floor(s/3600) ? Math.floor(s/3600)+':'+C.pad(Math.floor(s/60)%60)+':'+C.pad(s%60) : Math.floor(s/60)+':'+C.pad(s%60);
const useTick = on => { const [,f] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => f(n => n+1),500); return () => clearInterval(t); },[on]); };
export const Elapsed = ({from}) => { useTick(true); return html`<span class="tn">${clock(Math.max(0,Math.floor((Date.now()-from)/1000)))}</span>`; };

export function Rest() {
  const a = get().active, r = a && a.rest; useTick(!!r); const left = r ? Math.ceil((r.end-Date.now())/1000) : 0;
  useEffect(() => { if (r && left<=0) { if (left>-3) beep(); mut(S => { if (S.active) S.active.rest = null; }); } });
  if (!r || left<=0) return null;
  const by = n => mut(S => { const x = S.active.rest; x.end += n*1000; x.total = Math.max(x.total+n,1); });
  return html`<div class="rest" role="timer" aria-label="Rest timer"><i style=${`transform:scaleX(${Math.min(1,left/r.total)})`}></i><button onClick=${() => by(-15)} aria-label="15 seconds less">−15</button><b class="tn">Rest ${clock(left)}</b><button onClick=${() => by(15)} aria-label="15 seconds more">+15</button><button onClick=${() => mut(S => { S.active.rest = null; })}>Skip</button></div>`;
}

function Logger() {
  const S = get(), a = S.active, [cur,setCur] = useState(() => { if (!a) return null; const i = a.items.find(i => i.sets.some(s => !s.done)); return a.edit ? null : i ? i.k : null; }), list = useRef();
  useEffect(() => { let l = null, dead = false; const on = () => { if (!document.hidden && navigator.wakeLock) navigator.wakeLock.request('screen').then(x => { if (dead) x.release(); else l = x; }).catch(() => {}); }; on(); document.addEventListener('visibilitychange',on); return () => { dead = true; document.removeEventListener('visibilitychange',on); l && l.release().catch(() => {}); }; },[]);
  if (!a) return null;
  const to = a.past ? a.date : C.today(), was = a.edit||a.past, cov = a.edit ? C.tally(S,a.items) : C.coverage(S,C.add(to,-6),to,a), ses = C.tally(S,a.items), hit = MIDS.filter(m => ses[m]).sort((x,y) => ses[y]-ses[x]);
  const addEx = m => open(Picker,{title:'Add exercises',tall:true,muscle:m,done:ids => { const its = ids.map(id => { const e = C.exOf(S,id); return pick0({ex:id,lo:e.lo,hi:e.hi,sets:3}); }); mut(S => { S.active.items.push(...its); }); setCur(its[0].k); }});
  const go = k => { setCur(k); setTimeout(() => { const el = list.current && list.current.querySelector(`[data-k="${k}"]`); el && el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); },60); };
  const next = k => { const at = a.items.findIndex(i => i.k===k), n = [...a.items.slice(at+1),...a.items.slice(0,at)].find(i => i.sets.some(s => !s.done)); setTimeout(() => n ? go(n.k) : setCur(null),380); };
  const done = C.setCount(a.items), all = a.items.reduce((x,i) => x+i.sets.filter(s => s.t!=='w').length,0);
  const drop = () => ask(a.edit?'Discard changes?':'Discard workout?',a.edit?'The saved workout stays as it was.':`${done} logged ${done===1?'set':'sets'} will be deleted.`,'Discard',() => { mut(S => { S.active = null; }); close(); });
  const finish = () => { const open0 = all-done; if (!done) return drop(); const save = () => { const id = store(); swap(Summary,{id,label:'Workout summary'},true); };
    open0 && !a.edit ? ask(a.past?'Save with sets left?':'Finish with sets left?',`${open0} unticked ${open0===1?'set':'sets'} will be left out.`,a.past?'Save':'Finish',() => save(),false) : save(); };
  return html`<div class="log"><header class="bar"><button class="round" aria-label=${a.edit?'Discard changes':'Minimise workout'} onClick=${a.edit?drop:close}><${Icon} n=${a.edit?'x':'down'}/></button>
      <div><input class="ttl" id="wname" aria-label="Workout name" value=${a.name} onInput=${e => mut(S => { S.active.name = e.target.value; })}/><small>${was ? C.fmtDate(a.date,{weekday:'long',day:'numeric',month:'long'}) : html`<${Elapsed} from=${a.start}/> · ${done} of ${all} sets`}</small></div>
      <button class="btn small" onClick=${finish}>${was?'Save':'Finish'}</button></header>
    <div class="logbody" ref=${list}>
      ${was && html`<${When} a=${a}/>`}
      <section class="strip"><${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,cov)} mini pick=${m => addEx(m)} say=${m => `${C.num(cov[m]||0)} of ${C.target(S,m)} sets. Add an exercise`} label="Muscle coverage including this workout"/>
        <div><h3>${hit.length?'Filling up':a.past?'Fill in what you did':'Your map fills as you lift'}</h3>${hit.length ? html`<ul>${hit.slice(0,5).map(m => html`<li key=${m}><span>${MUSCLES[m].s||MUSCLES[m].n}</span><b class="tn">${C.num(cov[m])}/${C.target(S,m)}</b><${Bar} v=${cov[m]} of=${C.target(S,m)} label=${MUSCLES[m].n}/></li>`)}</ul>` : html`<p>${a.past?'Enter the numbers and tick each set.':'Tick a set and its muscles light up.'} Tap a muscle to add an exercise for it.</p>`}</div></section>
      ${a.items.map((it,i) => html`<${Exercise} key=${it.k} it=${it} on=${cur===it.k} open=${() => cur===it.k ? setCur(null) : setCur(it.k)} next=${next} edit=${was}/>`)}
      <button class="btn quiet wide" onClick=${() => addEx()}><${Icon} n="plus"/>Add exercise</button>
      <button class="link bad" onClick=${drop}>${a.edit?'Discard changes':'Discard workout'}</button></div>
    <${Rest}/></div>`;
}

function When({a}) {
  const end = a.end||a.start+36e5, to = (date,e) => mut(S => { Object.assign(S.active,C.slot(date,a.start,e)); });
  return html`<div class="pair when"><label class="field" for="wday"><span>Day</span><input id="wday" type="date" max=${C.today()} value=${a.date} onInput=${e => { const d = e.target.value; if (d>'2000' && d<=C.today()) to(d,end); }}/></label><div class="field"><span>Duration</span><${Step} label="minutes" value=${Math.round((end-a.start)/6e4)} by=${5} min=${5} max=${300} fmt=${C.dur} set=${v => to(a.date,a.start+v*6e4)}/></div></div>`;
}

function Exercise({it,on,open:tog,next,edit}) {
  const S = get(), e = C.exOf(S,it.ex), past = S.active.past, sg = C.suggest(S,it.ex,it.lo,it.hi,S.active.edit||S.active.id,S.active.date), unit = S.profile.unit, ref = useRef();
  const set = fn => mut(S => { const x = S.active.items.find(x => x.k===it.k); x && fn(x,S); });
  const left = it.sets.findIndex(s => !s.done), n = it.sets.filter(s => s.done).length, full = left<0 && it.sets.length>0;
  const tick = i => { const s = it.sets[i]; if (s.done) return set(x => { x.sets[i].done = false; });
    const g = ghost(S,it,i,sg), w = s.w ?? g.w, r = s.r ?? g.r;
    if (!r) return ref.current.querySelector(`#r-${it.k}-${i}`).focus(); if (w==null && !e.mode) return ref.current.querySelector(`#w-${it.k}-${i}`).focus();
    unlock(); if (navigator.vibrate) navigator.vibrate(12);
    const prev = C.best(S,it.ex,x => x.id!==S.active.edit), now = {w:w??0,r}, sofar = Math.max(0,...C.work(it).map(q => C.score(e,q))), v = C.score(e,now);
    set((x,S) => { Object.assign(x.sets[i],now,{done:true}); S.active.last = Date.now(); if (S.profile.restOn && !edit && !(it.sets.length-n===1 && S.active.items.every(q => q.k===it.k || q.sets.every(z => z.done)))) S.active.rest = {end:Date.now()+(s.t==='w'?45:e.rest)*1000,total:s.t==='w'?45:e.rest}; });
    if (s.t!=='w' && prev && v>prev.v+.01 && v>sofar && !edit) toast(`New best on ${e.name}: ${C.setText(S,e,now)}`);
    if (it.sets.every((q,k) => k===i || q.done)) next(it.k); };
  const bump = (i,f,d) => { const g = ghost(S,it,i,sg); set(x => { const s = x.sets[i]; if (f==='w') { const v = C.toU(S,s.w ?? g.w ?? 0)+d; s.w = Math.max(0,C.fromU(S,Math.round(v*4)/4)); } else s.r = Math.max(0,(s.r ?? g.r ?? 0)+d); }); };
  const dw = unit==='lb' ? 5 : e.kit==='db' ? 1 : 2.5, dr = e.mode==='time' ? 5 : 1; let no = 0;
  const tip = past ? (sg ? `The time before, you did ${sg.last.sets.map(s => C.setText(S,e,s)).join(', ')}.` : 'Enter the weight and reps you did.') : !sg ? `First time here. Pick a weight you can lift for ${it.lo} to ${it.hi} good reps.` : e.mode==='time' ? `Last time ${sg.last.sets.map(s => s.r).join(', ')} s. Aim for ${sg.r} s.`
    : sg.why==='up' ? `You reached ${it.hi} reps last time. Go up to ${C.wt(S,sg.w)} ${unit}.` : `Last time ${sg.last.sets.map(s => C.setText(S,e,s)).join(', ')}. Aim for ${sg.r} reps.`;
  return html`<article class=${'ex'+(on?' on':'')+(full?' full':'')} data-k=${it.k} ref=${ref}><header><button class="exh" aria-expanded=${on} onClick=${tog}><i class="tickdot">${full?html`<${Icon} n="check" s="18"/>`:html`<b class="tn">${n}/${it.sets.length}</b>`}</i><span><b>${e.name}</b><small>${on||!n ? `${it.sets.filter(s => s.t!=='w').length} sets of ${it.lo} to ${it.hi}${e.mode==='time'?' s':''}` : C.work(it).map(s => C.setText(S,e,s)).join(', ')}</small></span></button>
      <button class="round" aria-label=${'Options for '+e.name} onClick=${() => open(ExMenu,{title:e.name,k:it.k})}><${Icon} n="more"/></button></header>
    ${on && html`<div class="exb"><p class=${'hint'+(!past && sg && sg.why==='up'?' up':'')}>${!past && sg && sg.why==='up' && html`<${Icon} n="up" s="18"/>`}${tip}</p>${it.note && html`<p class="hint">${it.note}</p>`}
      <div class="sets"><div class="sh"><span>Set</span><span>${e.mode==='bw'?'+ '+unit:e.mode==='time'?'':unit}</span><span>${e.mode==='time'?'Seconds':'Reps'}</span><span></span></div>
      ${it.sets.map((s,i) => { const g = ghost(S,it,i,sg); if (s.t!=='w') no++; const nm = s.t==='w'?'Warm-up':'Set '+no;
        return html`<div key=${i} class=${'sr'+(s.done?' done':'')+(i===left?' now':'')}><button class="sn" aria-label=${nm+'. Switch between warm-up and working set'} onClick=${() => set(x => { x.sets[i].t = s.t==='w'?undefined:'w'; })}>${s.t==='w'?'W':no}</button>
          ${e.mode==='time'?html`<span></span>`:html`<${Cell} id=${`w-${it.k}-${i}`} label=${nm+' weight in '+unit} v=${s.w==null?null:C.toU(S,s.w)} g=${g.w==null?null:C.toU(S,g.w)} set=${v => set(x => { x.sets[i].w = v==null?null:C.fromU(S,v); })}/>`}
          <${Cell} id=${`r-${it.k}-${i}`} label=${nm+(e.mode==='time'?' seconds':' reps')} v=${s.r} g=${g.r} int set=${v => set(x => { x.sets[i].r = v; })}/>
          <button class="tick" aria-pressed=${!!s.done} aria-label=${nm+' done'} onClick=${() => tick(i)}><${Icon} n="check"/></button>
          ${i===left && html`<div class="nudge">${e.mode==='time'?html`<span></span>`:html`<div><button aria-label=${dw+' '+unit+' less'} onClick=${() => bump(i,'w',-dw)}>−${dw}</button><button aria-label=${dw+' '+unit+' more'} onClick=${() => bump(i,'w',dw)}>+${dw}</button></div>`}<div><button aria-label=${dr+' fewer'} onClick=${() => bump(i,'r',-dr)}>−${dr}</button><button aria-label=${dr+' more'} onClick=${() => bump(i,'r',dr)}>+${dr}</button></div></div>`}</div>`; })}</div>
      <div class="row two"><button class="btn quiet" onClick=${() => set(x => { x.sets.push({w:null,r:null,done:false}); })}><${Icon} n="plus" s="18"/>Add set</button><button class="btn quiet" disabled=${it.sets.length<2} onClick=${() => set(x => { x.sets.pop(); })}>Remove last</button></div></div>`}</article>`;
}
const Cell = ({id,label,v,g,set,int}) => { const [t,setT] = useState(v==null?'':C.num(v,2)), ref = useRef(); useEffect(() => { if (document.activeElement!==ref.current || Math.abs((+t||0)-(v||0))>.02) setT(v==null?'':C.num(v,2)); },[v]);
  return html`<input ref=${ref} id=${id} class="cell tn" type="text" inputmode=${int?'numeric':'decimal'} autocomplete="off" aria-label=${label} placeholder=${g==null?'–':C.num(g,2)} value=${t} onFocus=${e => e.target.select()} onInput=${e => { const s = e.target.value.replace(',','.').replace(int?/\D/g:/[^\d.]/g,'').slice(0,6); e.target.value = s; setT(s); set(s===''||isNaN(+s)?null:+s); }}/>`; };

function ExMenu({k}) {
  const S = get(), a = S.active, i = a ? a.items.findIndex(x => x.k===k) : -1; if (i<0) return null; const it = a.items[i];
  const move = d => { mut(S => { const l = S.active.items, [x] = l.splice(i,1); l.splice(i+d,0,x); }); };
  return html`<label class="field" for="exnote"><span>Note</span><textarea id="exnote" rows="2" placeholder="Seat height, grip, how it felt" onInput=${e => mut(S => { S.active.items[i].note = e.target.value; })}>${it.note}</textarea></label>
    <div class="menu"><button onClick=${() => mut(S => { S.active.items[i].sets.unshift({w:null,r:null,done:false,t:'w'}); }) || close()}><${Icon} n="flame"/>Add a warm-up set</button>
      <button onClick=${() => swap(Picker,{title:'Swap exercise',tall:true,one:true,muscle:C.exOf(S,it.ex).p[0],done:([id]) => mut(S => { const e = C.exOf(S,id), x = S.active.items[i]; x.ex = id; x.lo = e.lo; x.hi = e.hi; x.sets.forEach(s => { if (!s.done) s.w = s.r = null; }); })})}><${Icon} n="undo"/>Swap for another exercise</button>
      <button disabled=${i===0} onClick=${() => move(-1)}><${Icon} n="up"/>Move up</button><button disabled=${i===a.items.length-1} onClick=${() => move(1)}><${Icon} n="down"/>Move down</button>
      <button class="bad" onClick=${() => { const x = a.items[i]; mut(S => { S.active.items.splice(i,1); }); close(); toast('Exercise removed.','Undo',() => mut(S => { S.active && S.active.items.splice(i,0,x); })); }}><${Icon} n="trash"/>Remove from workout</button></div><${ExHistory} id=${it.ex}/>`;
}
export function ExHistory({id}) {
  const S = get(), e = C.exOf(S,id), b = C.best(S,id), l = S.workouts.filter(w => w.items.some(i => i.ex===id && C.work(i).length)).slice(-5).reverse(), bands = Object.fromEntries([...e.s.map(m => [m,2]),...e.p.map(m => [m,4])]);
  return html`<div class="exinfo"><${BodyMap} figure=${S.profile.figure} bands=${bands} mini label=${'Works '+[...e.p,...e.s].map(m => MUSCLES[m].n).join(', ')}/><div><p><b>${e.p.map(m => MUSCLES[m].n).join(', ')||'No muscles set'}</b>${e.s.length ? html`<br/><small>Helped by ${e.s.map(m => (MUSCLES[m].s||MUSCLES[m].n).toLowerCase()).join(', ')}</small>`:''}</p>${b && html`<p>Best set<br/><b>${C.setText(S,e,b.s)}</b> <small>${C.fmtDate(b.date)}</small></p>`}</div></div>
    ${l.length ? html`<h3>Last sessions</h3><ul class="plain">${l.map(w => html`<li key=${w.id}><span>${C.fmtDate(w.date)}</span><b class="tn">${w.items.filter(i => i.ex===id).flatMap(C.work).map(s => C.setText(S,e,s)).join(', ')}</b></li>`)}</ul>` : ''}`;
}

export function Picker({muscle,one,done}) {
  const S = get(), [q,setQ] = useState(''), [m,setM] = useState(muscle||null), [sel,setSel] = useState([]), to = S.active && S.active.past ? S.active.date : C.today(), cov = C.coverage(S,C.add(to,-6),to,S.active && !S.active.edit ? S.active : null);
  const uses = {}; S.workouts.slice(-40).forEach(w => w.items.forEach(i => { uses[i.ex] = (uses[i.ex]||0)+1; }));
  const t = q.trim().toLowerCase(), list = C.allEx(S).filter(e => (!m || e.p.includes(m) || e.s.includes(m)) && (!t || t.split(/\s+/).every(k => (e.name+' '+KIT[e.kit]).toLowerCase().includes(k)))).sort((a,b) => (m ? b.p.includes(m)-a.p.includes(m) : 0) || (uses[b.id]||0)-(uses[a.id]||0));
  const tap = id => { if (one) { close(); done([id]); } else setSel(s => s.includes(id) ? s.filter(x => x!==id) : [...s,id]); };
  return html`<div class="pick"><label class="search" for="exq"><${Icon} n="search"/><input id="exq" type="search" placeholder="Search exercises" aria-label="Search exercises" value=${q} onInput=${e => setQ(e.target.value)}/></label>
    ${!t && html`<${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,cov)} sel=${m} pick=${x => setM(m===x?null:x)} say=${x => `${C.num(cov[x]||0)} of ${C.target(S,x)} sets this week`} mini label="Tap a muscle to filter"/>`}
    <div class="filt"><b>${m ? MUSCLES[m].n : t ? 'Results' : 'All exercises'}</b>${m ? html`<button class="link" onClick=${() => setM(null)}>Show all</button>` : !t && html`<small>Tap a muscle to filter</small>`}</div>
    <ul class="exlist">${list.map(e => html`<li key=${e.id}><button aria-pressed=${sel.includes(e.id)} onClick=${() => tap(e.id)}><span><b>${e.name}</b><small>${KIT[e.kit]}, ${e.p.map(x => (MUSCLES[x].s||MUSCLES[x].n).toLowerCase()).join(' and ')||'custom'}</small></span><i class="ck"><${Icon} n=${sel.includes(e.id)?'check':'plus'}/></i></button></li>`)}</ul>
    <button class="btn quiet wide" onClick=${() => open(NewExercise,{title:'New exercise',name:q,made:id => tap(id)})}>${list.length?'Create your own exercise':`Create "${q||'new exercise'}"`}</button>
    ${sel.length>0 && html`<div class="stick"><button class="btn wide" onClick=${() => { close(); done(sel); }}>Add ${sel.length} ${sel.length===1?'exercise':'exercises'}</button></div>`}</div>`;
}
function NewExercise({name,made}) {
  const [f,set] = useState({name:name||'',kit:'mach',mode:'',p:[],s:[]}), up = o => set(x => ({...x,...o})), S = get();
  const tap = m => f.p.includes(m) ? up({p:f.p.filter(x => x!==m),s:[...f.s,m]}) : f.s.includes(m) ? up({s:f.s.filter(x => x!==m)}) : up({p:[...f.p,m]});
  const ok = f.name.trim() && f.p.length;
  return html`<label class="field" for="nxname"><span>Name</span><input id="nxname" value=${f.name} maxlength="60" onInput=${e => up({name:e.target.value})}/></label>
    <div class="field"><span>Equipment</span><div class="chips">${Object.entries(KIT).map(([k,n]) => html`<button key=${k} class="chip" aria-pressed=${f.kit===k} onClick=${() => up({kit:k})}>${n}</button>`)}</div></div>
    <div class="field"><span>How you log it</span><${Seg} label="How you log it" value=${f.mode} set=${mode => up({mode})} options=${[['','Weight'],['bw','Bodyweight'],['time','Time']]}/></div>
    <div class="field"><span>Muscles: tap once for main, twice for helping</span><${BodyMap} figure=${S.profile.figure} mini bands=${Object.fromEntries([...f.p.map(m => [m,4]),...f.s.map(m => [m,2])])} pick=${tap} say=${m => f.p.includes(m)?'main':f.s.includes(m)?'helping':'not used'}/><small>${f.p.length ? 'Main: '+f.p.map(m => MUSCLES[m].n).join(', ')+(f.s.length?'. Helping: '+f.s.map(m => MUSCLES[m].n).join(', '):'') : 'Pick at least one main muscle.'}</small></div>
    <button class="btn wide" disabled=${!ok} onClick=${() => { const id = 'c'+C.uid(); mut(S => { S.custom.push({id,name:f.name.trim(),kit:f.kit,mode:f.mode,p:f.p,s:f.s,lo:f.mode==='time'?30:8,hi:f.mode==='time'?60:12,rest:90}); }); close(); made(id); }}>Save exercise</button>`;
}

function store() { const S = get(), a = S.active, id = a.edit||a.id, now = Date.now(), end = a.edit||a.past ? a.end : now-a.last>18e5 ? a.last+6e4 : now;
  const w = {...a,id,end,name:a.name.trim()||'Workout',items:a.items.map(i => ({ex:i.ex,lo:i.lo,hi:i.hi,note:i.note||'',sets:i.sets.filter(s => s.done).map(s => ({w:+s.w||0,r:+s.r||0,done:true,...(s.t?{t:s.t}:{})}))})).filter(i => i.sets.length)}; delete w.edit; delete w.past; delete w.rest; delete w.last;
  mut(S => { S.workouts = S.workouts.filter(x => x.id!==id); S.workouts.push(w); S.workouts.sort((x,y) => x.date.localeCompare(y.date) || x.start-y.start); S.active = null; }); return id; }

export function Summary({id}) {
  const S = get(), w = S.workouts.find(x => x.id===id); if (!w) return null;
  const from = C.add(w.date,-6), cov = C.coverage(S,from,w.date), ses = C.tally(S,w.items), before = {...cov}; for (const m in ses) before[m] -= ses[m];
  const fresh = MIDS.filter(m => ses[m] && cov[m]>=C.target(S,m) && before[m]<C.target(S,m)), pr = C.records(S,w), vol = C.volume(w.items), last = [...S.workouts].reverse().find(x => x.id!==id && x.routine && x.routine===w.routine && x.date<=w.date), dv = last ? vol-C.volume(last.items) : null;
  return html`<div class="log sum"><header class="bar"><span></span><div><b>${w.name}</b><small>${C.fmtDate(w.date,{weekday:'long',day:'numeric',month:'long'})}</small></div><button class="btn small" onClick=${close}>Done</button></header><div class="logbody">
    <h1>${pr.length ? `${pr.length} new ${pr.length===1?'best':'bests'}` : fresh.length ? `${fresh.length} more ${fresh.length===1?'muscle':'muscles'} covered` : 'Good work'}</h1>
    <${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,cov)} label="Coverage after this workout"/>
    <dl class="stats"><div><dt>Time</dt><dd>${C.dur(C.mins(w))}</dd></div><div><dt>Sets</dt><dd>${C.setCount(w.items)}</dd></div><div><dt>Lifted</dt><dd>${Math.round(C.toU(S,vol)).toLocaleString()}<small> ${S.profile.unit}</small></dd></div></dl>
    ${dv!=null && Math.abs(dv)>1 && html`<p class="note">${Math.round(C.toU(S,Math.abs(dv))).toLocaleString()} ${S.profile.unit} ${dv>0?'more':'less'} than your last ${w.name}.</p>`}
    ${pr.length>0 && html`<h2>New bests</h2><ul class="plain">${pr.map(p => { const e = C.exOf(S,p.ex); return html`<li key=${p.ex}><span><${Icon} n="trophy" s="20"/>${e.name}</span><b class="tn">${C.setText(S,e,p.s)}</b></li>`; })}</ul>`}
    ${fresh.length>0 && html`<h2>Now covered</h2><p>${fresh.map(m => MUSCLES[m].n).join(', ')}</p>`}
    ${!w.routine && html`<button class="btn quiet wide" onClick=${() => { const rid = C.uid(); mut(S => { S.routines.push({id:rid,name:w.name,items:w.items.map(i => ({ex:i.ex,sets:Math.max(1,C.work(i).length),lo:i.lo||8,hi:i.hi||12}))}); S.workouts.find(x => x.id===id).routine = rid; }); toast('Saved to your routines.'); }}>Save as a routine</button>`}</div></div>`;
}

export function WorkoutView({id}) {
  const S = get(), w = S.workouts.find(x => x.id===id); if (!w) return null; const pr = new Set(C.records(S,w).map(p => p.ex));
  return html`<p class="note">${C.fmtDate(w.date,{weekday:'long',day:'numeric',month:'long'})}, ${C.dur(C.mins(w))}, ${C.setCount(w.items)} sets${w.kcal?`, ${w.kcal} kcal`:''}${w.hr?`, ${w.hr} bpm average`:''}</p><${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,C.tally(S,w.items),.4)} mini label="Muscles worked"/>
    <ul class="plain tall2">${w.items.map((i,k) => { const e = C.exOf(S,i.ex); return html`<li key=${k}><span>${e.name}${pr.has(i.ex)?html` <em class="tag">Best</em>`:''}${i.note?html`<small>${i.note}</small>`:''}</span><b class="tn">${C.work(i).map(s => C.setText(S,e,s)).join(', ')}</b></li>`; })}</ul>
    <div class="row two"><button class="btn quiet" onClick=${() => editWorkout(w)}>Edit</button><button class="btn quiet bad" onClick=${() => { mut(S => { S.workouts = S.workouts.filter(x => x.id!==id); }); close(); toast('Workout deleted.','Undo',() => mut(S => { S.workouts.push(w); S.workouts.sort((x,y) => x.date.localeCompare(y.date) || x.start-y.start); })); }}>Delete</button></div>`;
}

export function Activity({act,date,sport,mins}) {
  const S = get(), [f,set] = useState(() => act ? {...act} : {sport:sport||'football',date:date||C.today(),mins:mins||SPORTS[sport||'football'].mins,level:1,note:''}), up = o => set(x => ({...x,...o})), sp = SPORTS[f.sport], kcal = C.burn(S,{...f,kcal:f.src?f.kcal:null});
  const save = () => { const a = {...f,id:f.id||C.uid()}; mut(S => { S.activities = S.activities.filter(x => x.id!==a.id); S.activities.push(a); S.activities.sort((x,y) => x.date.localeCompare(y.date)); }); close(); if (!act) toast(`${sp.n} logged.`); };
  return html`<div class="sports" role="group" aria-label="Activity">${Object.entries(SPORTS).map(([k,s]) => html`<button key=${k} aria-pressed=${f.sport===k} onClick=${() => up({sport:k,...(act?{}:{mins:s.mins})})}><${Icon} n=${k}/><span>${s.n}</span></button>`)}</div>
    <div class="pair"><label class="field" for="acdate"><span>Day</span><input id="acdate" type="date" max=${C.today()} value=${f.date} onInput=${e => e.target.value && up({date:e.target.value})}/></label><div class="field"><span>Duration</span><${Step} label="minutes" value=${f.mins} by=${5} min=${5} max=${600} fmt=${C.dur} set=${mins => up({mins})}/></div></div>
    <div class="field"><span>Effort</span><${Seg} label="Effort" value=${f.level} set=${level => up({level})} options=${EFFORT.map((n,i) => [i,n])}/></div>
    <label class="field" for="acnote"><span>Note</span><input id="acnote" maxlength="200" placeholder="Optional" value=${f.note||''} onInput=${e => up({note:e.target.value})}/></label>
    <p class="note">${kcal ? `${f.src && f.kcal ? '' : 'About '}${kcal} kcal${f.src && f.kcal ? ' from your Fitbit' : ', estimated from your weight and effort'}.` : 'Add your body weight in your profile to see an energy estimate.'}</p>
    <button class="btn wide" onClick=${save}>${act?'Save changes':'Log '+sp.n.toLowerCase()}</button>
    ${act && html`<button class="link bad" onClick=${() => { mut(S => { S.activities = S.activities.filter(x => x.id!==act.id); if (act.src) S.fit.gone.push(act.ext); }); close(); toast('Activity deleted.','Undo',() => mut(S => { S.activities.push(act); S.fit.gone = S.fit.gone.filter(x => x!==act.ext); })); }}>Delete activity</button>`}`;
}
export function Weigh() {
  const S = get(), cur = C.curWeight(S), [v,set] = useState(cur?+C.wt(S,cur):null), [d,setD] = useState(C.today()), lb = S.profile.unit==='lb', ok = v>=(lb?55:25) && v<=(lb?880:400);
  return html`<div class="pair"><${Num} id="wgt" label="Weight" unit=${S.profile.unit} value=${v} set=${set}/><label class="field" for="wgd"><span>Day</span><input id="wgd" type="date" max=${C.today()} value=${d} onInput=${e => e.target.value && setD(e.target.value)}/></label></div>
    <button class="btn wide" disabled=${!ok} onClick=${() => { mut(S => addWeight(S,d,C.fromU(S,v))); close(); toast('Weight saved.'); }}>Save weight</button>`;
}
export function Past({date:on}) {
  const S = get(), t = C.today(), [date,setD] = useState(on||C.add(t,-1)), due = C.dayOf(S,date).rows.filter(r => r.kind==='gym' && !r.done).map(r => r.p.ref), go = r => { close(); beginPast(r,date); };
  return html`<label class="field" for="pastday"><span>Which day?</span><input id="pastday" type="date" max=${t} value=${date} onInput=${e => { const d = e.target.value; if (d>'2000' && d<=t) setD(d); }}/></label><h3>What did you do?</h3>
    <ul class="exlist">${[...S.routines].sort((a,b) => due.includes(b.id)-due.includes(a.id)).map(r => html`<li key=${r.id}><button onClick=${() => go(r)}><span><b>${r.name}</b><small>${due.includes(r.id) ? 'Planned for '+DAYS[C.wd(date)] : r.items.length+(r.items.length===1?' exercise':' exercises')}</small></span><${Icon} n="right"/></button></li>`)}
      <li><button onClick=${() => go(null)}><span><b>Something else</b><small>Pick the exercises yourself</small></span><${Icon} n="right"/></button></li></ul>`;
}
export function Plus() {
  const S = get(), day = C.dayOf(S,C.today()).rows.find(r => r.kind==='gym' && !r.done), r = day && S.routines.find(x => x.id===day.p.ref);
  const go = fn => () => { close(); fn(); };
  return html`<div class="menu big">${S.active ? html`<button class="main" onClick=${go(showLogger)}><${Icon} n="bar"/><span><b>Back to ${S.active.name}</b><small>${S.active.past ? 'Not saved yet, '+C.fmtDate(S.active.date) : 'Workout in progress'}</small></span></button>` : html`${r && html`<button class="main" onClick=${go(() => begin(r))}><${Icon} n="bar"/><span><b>Start ${r.name}</b><small>Planned for today, about ${C.estMins(S,r.items)} min</small></span></button>`}
      <button onClick=${go(() => begin(null))}><${Icon} n="flame"/><span><b>Freestyle workout</b><small>Pick exercises as you go</small></span></button>
      <button onClick=${() => swap(Past,{title:'Log a past workout',tall:true})}><${Icon} n="clock"/><span><b>Log a past workout</b><small>One you did but forgot to log</small></span></button>`}
    <button onClick=${() => swap(Activity,{title:'Log an activity',tall:true})}><${Icon} n="football"/><span><b>Log football, padel or another sport</b><small>Any sport, run or swim</small></span></button>
    <button onClick=${() => swap(Weigh,{title:'Log body weight'})}><${Icon} n="scale"/><span><b>Log body weight</b><small>${C.curWeight(S) ? 'Last '+C.wt(S,C.curWeight(S))+' '+S.profile.unit : 'Used for energy estimates and your trend'}</small></span></button></div>`;
}
