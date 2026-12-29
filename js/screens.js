// The four tabs: Home, Week, Progress and Me.
import {html,useState,useRef,useNarrow,Icon,open,swap,close,toast,ask,Seg,Step,Bar,Num,BodyMap,Scale,Empty,Ring,DotRings} from './ui.js';
import {get,mut,poke,wipe,replace,normalise,isDemo,leaveDemo,enterDemo} from './store.js';
import {MUSCLES,MIDS,LEVELS,SPORTS,DAYS,THEMES,TEMPLATES,KIT} from './data.js';
import {Columns,Line,Spark,DayGrid,Legend} from './charts.js';
import {begin,beginPast,Past,Activity,Weigh,WorkoutView,Picker,ExHistory} from './log.js';
import {parse,apply} from './quick.js';
import {Water} from './water.js';
import {Planet} from './planet.js';
import {Card} from './card.js';
import {Beast} from './guy.js';
import * as F from './fitbit.js';
import * as C from './calc.js';
const plural = (n,a,b = a+'s') => n+' '+(n===1?a:b);
const nm = m => MUSCLES[m].s||MUSCLES[m].n;

/* ---------- Home ---------- */
export function Home({go}) {
  const S = get(), t = C.today(), roll = S.mapDays!=='week', from = roll?C.add(t,-6):C.monday(t), cov = C.coverage(S,from,t), ok = C.covered(S,cov), [sel,setSel] = useState(null);
  const pick = m => { setSel(m); open(Muscle,{title:MUSCLES[m].n,m,from}); setTimeout(() => setSel(null),900); };
  const gaps = gapsOf(S,cov);
  const none = !S.workouts.length, name = S.profile.name.trim().split(/\s+/)[0], h = new Date().getHours(), phone = useNarrow();
  return html`<div class="home"><header class="greet"><div><small>${C.fmtDate(t,{weekday:'long',day:'numeric',month:'long'})}</small><h1>${h>=5 && h<12?'Good morning':h>=12 && h<18?'Good afternoon':'Good evening'}${name && html`, <b>${name}</b>`}</h1>
        <p class="note">${none ? 'Your map lights up as you log workouts.' : !gaps.length ? 'Every muscle is covered.' : `${gaps.slice(0,2).map((g,i) => i?nm(g.m).toLowerCase():nm(g.m)).join(' and ')} ${gaps.length===1 && !/s$/.test(nm(gaps[0].m))?'needs':'need'} sets next.`}</p></div>
      <${Ring} v=${ok.length} of=${MIDS.length} size=${74} label=${`${ok.length} of ${MIDS.length} muscles covered`}><b class="tn">${ok.length}/${MIDS.length}</b><small>covered</small><//></header>
    <section class="card hero"><${Strip} go=${go}/><${Next}/>
      <${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,cov)} sel=${sel} pick=${pick} say=${m => `${C.num(cov[m]||0)} of ${C.target(S,m)} sets`} label="Muscle coverage. Tap a muscle for details."/>
      <div class="under"><${Seg} label="Period" value=${roll?'roll':'week'} set=${k => mut(S => { S.mapDays = k; })} options=${[['roll','Last 7 days'],['week','This week']]}/><${Scale}/></div></section>
    <div class="side">${phone ? html`<${Missed}/><div class="ptiles"><${Water} small/><${WeekTile} go=${go}/></div><${Quick} small/><${Today}/>
        <div class="ptiles">${!none && gaps.length>0 && html`<button class="ptile" onClick=${() => open(Gaps,{title:'Needs work next',from,tall:gaps.length>7})}><span class="pt">Needs work<${Icon} n="right" s="16"/></span><span class="gl">${gaps.slice(0,3).map(g => html`<span key=${g.m}><span><i>${nm(g.m)}</i><small>${plural(Math.ceil(g.left),'set')}</small></span><${Bar} v=${cov[g.m]||0} of=${C.target(S,g.m)} label=${`${C.num(cov[g.m]||0)} of ${C.target(S,g.m)} sets`}/></span>`)}</span></button>`}${hasFit(S) && html`<${FitTile} go=${go}/>`}</div>${!hasFit(S) && html`<${FitTiles} go=${go}/>`}`
      : html`<${Missed}/><${Water}/><${Quick}/><${Today}/><${Goals7}/>
      ${!none && gaps.length>0 && html`<section class="card"><h2>Needs work next</h2><ul class="gaps">${gaps.slice(0,4).map(g => gapRow(S,cov,g,() => pick(g.m)))}</ul></section>`}
      <${FitTiles} go=${go}/>`}</div></div>`;
}
const gapsOf = (S,cov) => MIDS.map(m => ({m,left:C.target(S,m)-(cov[m]||0)})).filter(g => g.left>0).sort((a,b) => (cov[a.m]||0)/C.target(S,a.m)-(cov[b.m]||0)/C.target(S,b.m) || b.left-a.left);
const gapRow = (S,cov,g,on) => html`<li key=${g.m}><button onClick=${on}><span>${nm(g.m)}<small>${plural(Math.ceil(g.left),'set')} to go</small></span><${Bar} v=${cov[g.m]||0} of=${C.target(S,g.m)} label=${`${C.num(cov[g.m]||0)} of ${C.target(S,g.m)} sets`}/></button></li>`;
// Phone only: every muscle still short of its target.
function Gaps({from}) {
  const S = get(), cov = C.coverage(S,from,C.today()), gaps = gapsOf(S,cov);
  return html`<p class="note">${gaps.length?'Tap a muscle to see exercises for it.':'Every muscle is covered.'}</p><ul class="gaps">${gaps.map(g => gapRow(S,cov,g,() => open(Muscle,{title:MUSCLES[g.m].n,m:g.m,from})))}</ul>`;
}
const nameOf = (S,r) => r.kind==='gym' ? (r.done?r.done.name:(S.routines.find(x => x.id===r.p.ref)||{name:''}).name) : SPORTS[r.done?r.done.sport:r.p.ref].n;
function Strip({go}) {
  const S = get(), t = C.today(), mon = C.monday(t);
  return html`<div class="strip7">${DAYS.map((n,i) => { const d = C.add(mon,i), {rows,extra} = C.dayOf(S,d), all = [...rows,...extra].filter(r => nameOf(S,r)); return html`<button key=${d} class=${d===t?'now':''} aria-label=${`${n}: ${all.map(r => nameOf(S,r)+(r.done?', done':'')).join('; ')||'rest'}`} onClick=${() => go('week')}><small>${n[0]}</small><b class="tn">${C.parse(d).getDate()}</b><span>${all.slice(0,3).map((r,k) => html`<i key=${k} class=${r.kind+(r.done?' done':'')}></i>`)}</span></button>`; })}</div>`;
}
// The one thing to do next: today's open session, or the next planned day.
function Next() {
  const S = get(), t = C.today(), bar = (small,big,icon,act) => html`<button class="next" onClick=${act}><span><small>${small}</small><b>${big}</b></span><i class="orb"><${Icon} n=${icon}/></i></button>`; if (S.active) return null;
  const about = (p,r) => p.kind==='gym' ? `${r.name}, about ${C.estMins(S,r.items)} min` : `${SPORTS[p.ref].n}, ${C.dur(p.mins||60)}`, rt = p => p.kind==='gym' && S.routines.find(r => r.id===p.ref), ok = p => p.kind!=='gym' || rt(p);
  const now = C.dayOf(S,t).rows.find(r => !r.done && ok(r.p));
  if (now) { const p = now.p, [hh,mm] = (p.time||'').split(':').map(Number), left = p.time ? hh*60+mm-new Date().getHours()*60-new Date().getMinutes() : 0;
    return bar(left>0?`Next, in ${C.dur(left)}`:p.time?'Today, '+p.time:'Today',about(p,rt(p)),p.kind==='gym'?'play':'check',() => p.kind==='gym' ? begin(rt(p)) : open(Activity,{title:'Log an activity',tall:true,sport:p.ref,mins:p.mins})); }
  for (let i = 1; i<8; i++) { const d = C.add(t,i), p = C.planFor(S,d).find(ok); if (p) return bar((i===1?'Tomorrow':DAYS[C.wd(d)])+(p.time?', '+p.time:''),about(p,rt(p)),'right',() => open(PlanItem,{title:p.kind==='gym'?rt(p).name:SPORTS[p.ref].n,p,date:d})); }
  return bar('Nothing planned','Start a freestyle workout','play',() => begin(null));
}
// A planned gym day that was never logged: log it now, move it to today, or skip it.
function Missed() {
  const S = get(), t = C.today(), mon = C.monday(t), y = C.add(t,-1), today = C.dayOf(S,t); if (S.active) return null;
  const free = ![...today.rows,...today.extra].some(r => r.kind==='gym'), from = free && mon<y ? mon : y; // on a gym day only yesterday is worth asking about
  for (let d = y; d>=from; d = C.add(d,-1)) for (const {p,done} of C.dayOf(S,d).rows) { const r = !done && p.kind==='gym' && S.routines.find(x => x.id===p.ref); if (!r || C.inRange(S.workouts,d<mon?d:mon,t).some(w => w.routine===r.id)) continue;
    const act = (msg,put) => { const old = structuredClone(S.plan); mut(S => { skipPlan(S,p,d); if (put) S.plan.push({id:C.uid(),kind:'gym',ref:p.ref,date:t}); }); toast(msg,'Undo',() => mut(S => { S.plan = old; })); };
    return html`<section class="coach" aria-label="Missed workout"><i class="orb"><${Icon} n="undo" s="15"/></i><p><b>${r.name}</b> from ${DAYS[C.wd(d)]} is not logged.</p><button class="round" aria-label=${'Skip '+r.name+' this week'} onClick=${() => act('Skipped for this week.')}><${Icon} n="x"/></button>
      <div class="acts"><button class="btn lite small" onClick=${() => beginPast(r,d)}>I did it</button>${free && html`<button class="btn quiet small" onClick=${() => act(`${r.name} moved to today.`,true)}>Move to today</button>`}</div></section>`; }
  return null;
}
// Type it instead of tapping through menus.
function Quick({small}) {
  const S = get(), [t,setT] = useState(''), [bad,setBad] = useState(false), ref = useRef(), p = t.trim() ? parse(S,t) : null, lb = S.profile.unit==='lb';
  const sport = (S.plan.find(p => p.kind==='sport')||{ref:'padel'}).ref, cw = C.curWeight(S), eg = [`${SPORTS[sport].n.toLowerCase()} 90 min`,lb?'bench 3x8 at 135':'bench 3x8 at 60',`weight ${cw?C.wt(S,cw):lb?170:77}`];
  const send = e => { e.preventDefault(); if (!t.trim()) return ref.current.focus(); if (!p) return setBad(true);
    const old = structuredClone({weights:S.weights,activities:S.activities,workouts:S.workouts,active:S.active}); mut(S => apply(S,p)); setT(''); setBad(false); toast(p.text+' logged.','Undo',() => mut(S => Object.assign(S,old))); };
  return html`<section class=${'card quick'+(small?' slim':'')}>${!small && html`<h2>Tell me what you did</h2>`}<form onSubmit=${send}><input ref=${ref} id="quick" aria-label="Type what you did" autocomplete="off" autocapitalize="off" enterkeyhint="send" maxlength="120" placeholder=${small?'Tell me what you did':'Type it here'} value=${t} onInput=${e => { setT(e.target.value); setBad(false); }}/><button class="orb" aria-label="Log it"><${Icon} n="send"/></button></form>
    ${t.trim() ? html`<p class="said" role="status">${p ? html`<${Icon} n="check"/><span>${p.text}</span>` : html`<span class="note">${bad?'I could not read that. Try an exercise with weight and reps, a sport with minutes, or your weight.':'Keep typing. Add weight and reps, or minutes.'}</span>`}</p>` : html`<div class="chips">${eg.map(x => html`<button key=${x} class="chip" onClick=${() => { setT(x); ref.current.focus(); }}>${x}</button>`)}</div>`}</section>`;
}
function Today() {
  const S = get(), {rows,extra} = C.dayOf(S,C.today()), all = [...rows,...extra].filter(r => nameOf(S,r)); if (all.length<2 && !all.some(r => r.done)) return null;
  return html`<section class="card today"><h2>Your day</h2>${all.map(({p,done:d,kind}) => { const r = kind==='gym' && !d && S.routines.find(x => x.id===p.ref), k = d?d.sport:p.ref;
    return html`<button key=${d?d.id:p.id} class="tline" onClick=${() => d ? view(d,kind) : kind==='gym' ? begin(r) : open(Activity,{title:'Log an activity',tall:true,sport:k,mins:p.mins})}><${Icon} n=${kind==='gym'?'gym':k} s="20"/><span><b>${kind==='gym'?(d?d.name:r.name):SPORTS[k].n}</b><small>${d ? (kind==='gym'?plural(C.setCount(d.items),'set')+(d.quick?'':', '+C.dur(C.mins(d))):C.dur(d.mins)) : kind==='gym' ? `${plural(r.items.length,'exercise')}, about ${C.estMins(S,r.items)} min` : (p.time?p.time+', ':'')+C.dur(p.mins||60)}</small></span><i class=${'ck '+kind+(d?' on':'')}>${d && html`<${Icon} n="check"/>`}</i></button>`; })}</section>`;
}
const weekRows = S => { const t = C.today(), mon = C.monday(t), G = S.goals, d = S.fit.days[t]; return [{n:'Gym',v:C.sessions(S,mon,t),of:G.gym,c:'var(--m4)',u:'sessions'},...(G.sport?[{n:'Sport',v:C.inRange(S.activities,mon,t).length,of:G.sport,c:'var(--sport2)',u:'sessions'}]:[]),...(d?[{n:'Steps today',v:d.steps||0,of:G.steps,c:'var(--third)',u:''}]:[])]; };
const WeekTile = ({go}) => { const rows = weekRows(get()); return html`<button class="ptile wkt" onClick=${() => go('week')}><span class="pt">This week<${Icon} n="right" s="16"/></span><${DotRings} rows=${rows}/>${rows.map(r => html`<span key=${r.n} class="wr"><i style=${`background:${r.c}`}></i><span>${r.n.split(' ')[0]}</span><b class="tn">${r.u?`${r.v} of ${r.of}`:r.v.toLocaleString()}</b></span>`)}</button>`; };
function Goals7() {
  const rows = weekRows(get());
  return html`<section class="card"><h2>This week</h2><div class="rings"><${DotRings} rows=${rows}/><ul>${rows.map(r => html`<li key=${r.n}><i style=${`background:${r.c}`}></i><b>${r.n}</b><em class="tn">${Math.min(100,Math.round(r.v/r.of*100))}%</em><small>${r.v.toLocaleString()} of ${r.of.toLocaleString()} ${r.u}</small></li>`)}</ul></div></section>`;
}
const hasFit = S => Object.keys(S.fit.days).length>0;
const fitNow = S => { const f = S.fit, d = f.days[C.today()]||{}, y = f.days[C.add(C.today(),-1)]||{}, rhr = d.rhr||y.rhr, st = Array.from({length:7},(_,i) => (f.days[C.add(C.today(),-1-i)]||{}).steps).filter(Boolean), avg = st.length?Math.round(st.reduce((a,b) => a+b,0)/st.length/10)*10:0;
  return [['Sleep last night',d.sleep?C.dur(d.sleep):'–'],['Resting heart',rhr?rhr+' bpm':'–'],['Steps a day',avg?avg.toLocaleString():'–']]; };
const FitTile = ({go}) => html`<button class="ptile ft" onClick=${() => go('progress')}><span class="pt">Fitbit<${Icon} n="right" s="16"/></span>${fitNow(get()).map(([n,v]) => html`<span key=${n}><small>${n}</small><b>${v}</b></span>`)}</button>`;
function FitTiles({go}) {
  const S = get();
  if (!hasFit(S)) return html`<button class="card fitcta" onClick=${() => go('me')}><${Icon} n="watch"/><span><b>Connect your Fitbit</b><small>Steps, sleep, heart rate and sports</small></span><${Icon} n="right" s="20"/></button>`;
  return html`<section class="card fit"><h2>From your Fitbit</h2><div class="tiles">${fitNow(S).map(([n,v]) => html`<div key=${n}><small>${n}</small><b>${v}</b></div>`)}</div></section>`;
}
function Muscle({m,from}) {
  const S = get(), t = C.today(), cov = C.coverage(S,from,t), n = cov[m]||0, goal = C.target(S,m), hits = {}; let last = null;
  S.workouts.forEach(w => w.items.forEach(i => { const e = C.exOf(S,i.ex), k = e.p.includes(m)?1:e.s.includes(m)?.5:0, c = C.work(i).length; if (k && c) { last = w.date; if (w.date>=from) hits[i.ex] = (hits[i.ex]||0)+c*k; } }));
  const uses = {}; S.workouts.forEach(w => w.items.forEach(i => { uses[i.ex] = (uses[i.ex]||0)+1; })); const ago = last ? C.diff(last,t) : null;
  const ideas = C.allEx(S).filter(e => e.p.includes(m)).sort((a,b) => (uses[b.id]||0)-(uses[a.id]||0)).slice(0,4), add = id => { if (S.active) { const e = C.exOf(S,id); mut(S => { S.active.items.push({k:C.uid(),ex:id,lo:e.lo,hi:e.hi,note:'',sets:[0,0,0].map(() => ({w:null,r:null,done:false}))}); }); close(); toast(`${e.name} added to ${S.active.name}.`); } else { close(); begin(null,[id]); } };
  return html`<div class="mhead"><b class="big">${C.num(n)}<small> of ${goal} sets</small></b><span>${n>=goal*2 ? 'Well past target. Extra sets here add little.' : n>=goal ? 'Covered' : plural(Math.ceil(goal-n),'set')+' to go'}</span></div><${Bar} v=${n} of=${goal} label=${`${n} of ${goal}`}/>
    <p class="note">${ago==null?'Not trained yet.':ago===0?'Trained today.':ago===1?'Trained yesterday.':`Last trained ${ago} days ago.`} Helping muscles count as half a set.</p>
    ${Object.keys(hits).length>0 && html`<h3>What counted</h3><ul class="plain">${Object.entries(hits).sort((a,b) => b[1]-a[1]).map(([id,k]) => html`<li key=${id}><span>${C.exOf(S,id).name}</span><b class="tn">${C.num(k)}</b></li>`)}</ul>`}
    <h3>Train it now</h3><ul class="exlist">${ideas.map(e => html`<li key=${e.id}><button onClick=${() => add(e.id)}><span><b>${e.name}</b><small>${KIT[e.kit]}</small></span><i class="ck"><${Icon} n="plus"/></i></button></li>`)}</ul>
    <div class="field inline"><span>Weekly target</span><${Step} label="sets" value=${goal} min=${1} max=${40} set=${v => mut(S => { S.targets[m] = v; })}/></div>`;
}

/* ---------- Week ---------- */
export function Week() {
  const S = get(), t = C.today(), [off,setOff] = useState(0), mon = C.add(C.monday(t),off*7), days = Array.from({length:7},(_,i) => C.add(mon,i)), end = days[6];
  const gym = C.sessions(S,mon,end), sport = C.inRange(S.activities,mon,end).length;
  const plan = [...S.plan.filter(p => !p.date && p.kind==='gym')], items = plan.flatMap(p => (S.routines.find(r => r.id===p.ref)||{items:[]}).items), pc = C.tally(S,items,i => i.sets), gaps = MIDS.filter(m => (pc[m]||0)<C.target(S,m));
  return html`<div class="week"><header class="ph"><div><h1>${off===0?'This week':off===1?'Next week':off===-1?'Last week':C.fmtDate(mon)+' to '+C.fmtDate(end)}</h1><p class="note">${gym} of ${S.goals.gym} gym sessions, ${sport} of ${S.goals.sport} sport sessions</p></div><div class="nav2"><button class="round" aria-label="Previous week" onClick=${() => setOff(off-1)}><${Icon} n="left"/></button>${off!==0 && html`<button class="link" onClick=${() => setOff(0)}>Today</button>`}<button class="round" aria-label="Next week" onClick=${() => setOff(off+1)}><${Icon} n="right"/></button></div></header>
    <div class="wk2"><ol class="days">${days.map((d,i) => { const {rows,extra} = C.dayOf(S,d); return html`<li key=${d} class=${d===t?'now':d<t?'past':''}><div class="dl"><b>${DAYS[i].slice(0,3)}</b><small>${C.parse(d).getDate()}</small></div><div class="di">
      ${rows.map(({p,done}) => { const r = p.kind==='gym' && S.routines.find(x => x.id===p.ref); if (p.kind==='gym' && !r) return null;
        return html`<button key=${p.id} class=${'pill '+p.kind+(done?' done':d<t?' missed':'')} onClick=${() => done ? view(done,p.kind) : open(PlanItem,{title:p.kind==='gym'?r.name:SPORTS[p.ref].n,p,date:d})}><${Icon} n=${done?'check':p.kind==='gym'?'gym':p.ref} s="20"/><span>${p.kind==='gym'?(done?done.name:r.name):SPORTS[p.ref].n}</span>${done?html`<small>${p.kind==='gym'?C.dur(C.mins(done)):C.dur(done.mins)}</small>`:p.time?html`<small>${p.time}</small>`:''}</button>`; })}
      ${extra.map(({done,kind}) => html`<button key=${done.id} class=${'pill done '+kind} onClick=${() => view(done,kind)}><${Icon} n="check" s="20"/><span>${kind==='gym'?done.name:SPORTS[done.sport].n}</span><small>${kind==='gym'?C.dur(C.mins(done)):C.dur(done.mins)}</small></button>`)}
      ${!rows.length && !extra.length && html`<span class="restday">Rest</span>`}<button class="round add" aria-label=${'Add to '+DAYS[i]} onClick=${() => open(AddTo,{title:'Add to '+DAYS[i],tall:true,date:d})}><${Icon} n="plus" s="20"/></button></div></li>`; })}</ol>
    <div><section class="sec"><div class="sh2"><h2>Routines</h2><button class="btn quiet small" onClick=${() => open(NewRoutine,{title:'New routine',tall:true})}><${Icon} n="plus" s="18"/>New</button></div>
      ${S.routines.length ? html`<div class="rgrid">${S.routines.map(r => html`<button key=${r.id} class="card rcard" onClick=${() => open(Routine,{title:r.name,tall:true,id:r.id})}><${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,C.tally(S,r.items,i => i.sets),.45)} mini label=${'Muscles in '+r.name}/><span><b>${r.name}</b><small>${plural(r.items.length,'exercise')}, about ${C.estMins(S,r.items)} min</small></span></button>`)}</div>` : html`<${Empty} title="No routines yet" text="Start from a ready-made plan or build one exercise at a time."/>`}</section>
    ${plan.length>0 && html`<section class="card planc" style="margin-top:12px"><${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,pc)} mini label="Coverage of your full weekly plan"/><div><h2>${gaps.length?'Your plan leaves gaps':'Your plan covers everything'}</h2><p>${gaps.length ? `If you finish every planned session, these still fall short: ${gaps.map(m => nm(m).toLowerCase()).join(', ')}.` : `Finish every planned session and all ${MIDS.length} muscle groups reach their weekly target.`}</p></div></section>`}</div></div></div>`;
}
const view = (d,kind) => kind==='gym' ? open(WorkoutView,{title:d.name,id:d.id}) : open(Activity,{title:SPORTS[d.sport].n,tall:true,act:d});
const skipPlan = (S,p,date) => { const q = S.plan.find(x => x.id===p.id); if (!q) return; if (q.date) S.plan = S.plan.filter(x => x.id!==p.id); else q.skip = [...(q.skip||[]),date]; };
function PlanItem({p,date}) {
  const S = get(), t = C.today(), r = p.kind==='gym' && S.routines.find(x => x.id===p.ref), [mv,setMv] = useState(false), mon = C.monday(date);
  const skip = S => skipPlan(S,p,date), did = () => { close(); beginPast(r,date); }, start = () => { close(); begin(r); };
  const undo = (msg,fn) => { const old = structuredClone(S.plan); mut(fn); close(); toast(msg,'Undo',() => mut(S => { S.plan = old; })); };
  return html`<p class="note">${C.fmtDate(date,{weekday:'long',day:'numeric',month:'long'})}${p.time?', '+p.time:''}. ${p.date?'One time only.':'Every '+DAYS[p.wd]+'.'}</p>
    ${r ? (date<t ? html`<button class="btn wide" onClick=${did}>I did this</button>` : html`<button class="btn wide" onClick=${start}>Start ${r.name}</button>`) : date<=t ? html`<button class="btn wide" onClick=${() => swap(Activity,{title:'Log an activity',tall:true,sport:p.ref,mins:p.mins,date})}>Log ${SPORTS[p.ref].n.toLowerCase()}</button>` : ''}
    <div class="menu">${r && date<t && html`<button onClick=${start}><${Icon} n="play"/>Start it now instead</button>`}${r && date===t && html`<button onClick=${did}><${Icon} n="check"/>I already did this</button>`}<button aria-expanded=${mv} onClick=${() => setMv(!mv)}><${Icon} n="move"/>Move to another day this week</button>
      ${mv && html`<div class="dayrow">${DAYS.map((n,i) => { const d = C.add(mon,i); return html`<button key=${n} disabled=${d===date} aria-label=${n} onClick=${() => undo(`Moved to ${n}.`,S => { skip(S); S.plan.push({id:C.uid(),kind:p.kind,ref:p.ref,date:d,time:p.time,mins:p.mins}); })}>${n.slice(0,3)}</button>`; })}</div>`}
      <button onClick=${() => undo('Removed for this week.',skip)}><${Icon} n="x"/>Skip this time</button>${!p.date && html`<button class="bad" onClick=${() => undo(`Removed from every ${DAYS[p.wd]}.`,S => { S.plan = S.plan.filter(x => x.id!==p.id); })}><${Icon} n="trash"/>Remove from every ${DAYS[p.wd]}</button>`}</div>`;
}
function AddTo({date}) {
  const S = get(), [every,setE] = useState(true), [time,setT] = useState('19:00'), [sp,setSp] = useState(null), [mins,setM] = useState(90), w = C.wd(date), put = (kind,ref,o = {}) => { mut(S => { S.plan.push({id:C.uid(),kind,ref,...o,...(every?{wd:w,since:date<C.today()?date:C.monday(date)}:{date})}); }); close(); toast(every?`Added to every ${DAYS[w]}.`:'Added to '+C.fmtDate(date)+'.'); };
  return html`${date<C.today() && html`<button class="btn wide logpast" onClick=${() => swap(Past,{title:'Log a past workout',tall:true,date})}>Log a workout you did</button><h3>Or add to your plan</h3>`}<${Seg} label="Repeat" value=${every} set=${setE} options=${[[true,'Every '+DAYS[w]],[false,'Just '+C.fmtDate(date)]]}/>
    <h3>Gym</h3><ul class="exlist">${S.routines.map(r => html`<li key=${r.id}><button onClick=${() => put('gym',r.id)}><span><b>${r.name}</b><small>${plural(r.items.length,'exercise')}</small></span><i class="ck"><${Icon} n="plus"/></i></button></li>`)}</ul>
    <h3>Sport</h3><div class="sports">${Object.entries(SPORTS).map(([k,s]) => html`<button key=${k} aria-pressed=${sp===k} onClick=${() => { setSp(k); setM(s.mins); }}><${Icon} n=${k}/><span>${s.n}</span></button>`)}</div>
    ${sp && html`<div class="pair"><label class="field" for="pltime"><span>Starts</span><input id="pltime" type="time" value=${time} onInput=${e => setT(e.target.value)}/></label><div class="field"><span>Duration</span><${Step} label="minutes" value=${mins} by=${5} min=${5} max=${600} fmt=${C.dur} set=${setM}/></div></div><button class="btn wide" onClick=${() => put('sport',sp,{time,mins})}>Add ${SPORTS[sp].n.toLowerCase()}</button>`}`;
}
function NewRoutine() {
  const S = get(), make = t => { const id = C.uid(); mut(S => { S.routines.push({id,name:t?t.name:'New routine',items:t?t.items.map(i => ({...i})):[]}); }); swap(Routine,{title:t?t.name:'New routine',tall:true,id}); };
  return html`<button class="btn wide" onClick=${() => make(null)}>Build from scratch</button><h3>Or start from a ready-made one</h3><ul class="exlist">${TEMPLATES.map(t => html`<li key=${t.k}><button onClick=${() => make(t)}><span><b>${t.name}</b><small>${t.d}. ${plural(t.items.length,'exercise')}</small></span><i class="ck"><${Icon} n="plus"/></i></button></li>`)}</ul>`;
}
function Routine({id}) {
  const S = get(), r = S.routines.find(x => x.id===id), [ed,setEd] = useState(r && !r.items.length); if (!r) return null; const up = fn => mut(S => fn(S.routines.find(x => x.id===id),S)), c = C.tally(S,r.items,i => i.sets);
  const more = () => open(Picker,{title:'Add exercises',tall:true,done:ids => up((r,S) => ids.forEach(x => { const e = C.exOf(S,x); r.items.push({ex:x,sets:3,lo:e.lo,hi:e.hi}); }))});
  return html`<div class="rhead"><${BodyMap} figure=${S.profile.figure} bands=${C.bands(S,c,.45)} mini label="Muscles in this routine"/><p>${r.items.length ? `${r.items.reduce((a,i) => a+i.sets,0)} sets, about ${C.estMins(S,r.items)} min. Mostly ${MIDS.filter(m => c[m]).sort((a,b) => c[b]-c[a]).slice(0,3).map(m => nm(m).toLowerCase()).join(', ')}.` : 'Add exercises and see which muscles they cover.'}</p></div>
    ${ed && html`<label class="field" for="rname"><span>Name</span><input id="rname" maxlength="40" value=${r.name} onInput=${e => up(r => { r.name = e.target.value; })}/></label>`}
    <ul class=${'rlist'+(ed?' ed':'')}>${r.items.map((i,k) => { const e = C.exOf(S,i.ex); return html`<li key=${i.ex+k}><div class="rl"><button class="rn" onClick=${() => open(ExHistory,{title:e.name,id:i.ex})}><b>${e.name}</b><small>${i.sets} × ${i.lo} to ${i.hi}${e.mode==='time'?' s':''}</small></button>${ed && html`<div class="ord"><button class="round" disabled=${!k} aria-label=${'Move '+e.name+' up'} onClick=${() => up(r => { const [x] = r.items.splice(k,1); r.items.splice(k-1,0,x); })}><${Icon} n="up" s="20"/></button><button class="round" aria-label=${'Remove '+e.name} onClick=${() => { up(r => { r.items.splice(k,1); }); toast(`${e.name} removed.`,'Undo',() => up(r => { r.items.splice(k,0,i); })); }}><${Icon} n="trash" s="20"/></button></div>`}</div>
        ${ed && html`<div class="re"><${Step} label="sets" value=${i.sets} min=${1} max=${12} fmt=${v => plural(v,'set')} set=${v => up(r => { r.items[k].sets = v; })}/><${Step} label="lowest reps" value=${i.lo} by=${e.mode==='time'?5:1} min=${1} max=${i.hi} fmt=${v => 'from '+v} set=${v => up(r => { r.items[k].lo = v; })}/><${Step} label="highest reps" value=${i.hi} by=${e.mode==='time'?5:1} min=${i.lo} max=${300} fmt=${v => 'to '+v} set=${v => up(r => { r.items[k].hi = v; })}/></div>`}</li>`; })}</ul>
    ${ed ? html`<button class="btn quiet wide" onClick=${more}><${Icon} n="plus"/>Add exercises</button><button class="btn wide" onClick=${() => setEd(false)}>Done editing</button><button class="link bad" onClick=${() => { const old = [structuredClone(S.routines),structuredClone(S.plan)]; mut(S => { S.routines = S.routines.filter(x => x.id!==id); S.plan = S.plan.filter(p => p.ref!==id); }); close(); toast('Routine deleted.','Undo',() => mut(S => { [S.routines,S.plan] = old; })); }}>Delete routine</button>`
      : html`<div class="row two"><button class="btn quiet" onClick=${() => setEd(true)}>Edit</button><button class="btn" disabled=${!r.items.length} onClick=${() => { close(); begin(r); }}>Start</button></div>`}`;
}

/* ---------- Progress ---------- */
const RANGES = {4:'4 weeks',12:'12 weeks',52:'1 year'};
export function Progress({go}) {
  const S = get(), t = C.today(), [wk,setWk] = useState(12), mon = C.monday(t), from = C.add(mon,-7*(wk-1)), pf = C.add(from,-7*wk), W = C.inRange(S.workouts,from,t), A = C.inRange(S.activities,from,t), PW = C.inRange(S.workouts,pf,C.add(from,-1)), PA = C.inRange(S.activities,pf,C.add(from,-1));
  if (!S.workouts.length && !S.activities.length && !S.weights.length) return html`<div class="prog"><header class="ph"><h1>Progress</h1></header><${Empty} title="Your trends will grow here" text="Log a workout or a sport and this page fills with your strength, balance and training time."><button class="btn" onClick=${() => begin(null)}>Start a workout</button>${!isDemo && html`<button class="link" onClick=${enterDemo}>See it with sample data</button>`}<//></div>`;
  const first = [S.workouts[0],S.activities[0]].filter(Boolean).map(x => x.date).sort()[0]||t, had = first<=pf, delta = (a,b) => !had ? '' : a===b ? 'same as before' : `${C.num(Math.abs(a-b),0)} ${a>b?'more':'fewer'} than before`;
  const weeks = Array.from({length:wk},(_,i) => C.add(from,i*7)), hrs = m => { const g = C.inRange(S.workouts,m,C.add(m,6)).reduce((a,w) => a+C.mins(w),0)/60, s = C.inRange(S.activities,m,C.add(m,6)).reduce((a,x) => a+x.mins,0)/60; return {label:C.fmtDate(m),tip:'Week of '+C.fmtDate(m),v:[g,s]}; }, time = weeks.map(hrs);
  const span = Math.max(1,Math.min(wk,Math.floor(C.diff(C.monday(first),mon)/7)+1)), keys = [{n:'Gym',c:'var(--g)'},{n:'Sport',c:'var(--sport)'}], hf = v => C.dur(v*60);
  const prs = W.flatMap(w => C.records(S,w).map(p => ({...p,date:w.date}))).reverse(), better = new Set(prs.map(p => p.ex)).size, sk = C.streak(S), sportH = A.reduce((a,x) => a+x.mins,0), pSport = PA.reduce((a,x) => a+x.mins,0);
  const gridFrom = C.add(mon,-7*25), cells = Array.from({length:26*7},(_,i) => { const d = C.add(gridFrom,i); if (d>t) return null; const w = S.workouts.filter(x => x.date===d), a = S.activities.filter(x => x.date===d); return {k:(w.length?1:0)+(a.length?2:0),tip:[C.fmtDate(d,{weekday:'short',day:'numeric',month:'short'}),[...w.map(x => x.name),...a.map(x => SPORTS[x.sport].n)].join(', ')||'Rest']}; }).filter(Boolean), months = []; for (let c = 0; c<26; c++) { const d = C.parse(C.add(gridFrom,c*7)); if (d.getDate()<=7 && c<25) months.push({c,n:d.toLocaleDateString(undefined,{month:'short'})}); }
  const hist = [...S.workouts.map(w => ({d:w.date,kind:'gym',x:w})),...S.activities.map(a => ({d:a.date,kind:'sport',x:a}))]
    .sort((a,b) => b.d.localeCompare(a.d) || (b.x.start||0)-(a.x.start||0)), [more,setShow] = useState(0), phone = useNarrow(), show = more||(phone?3:8);
  return html`<div class="prog"><header class="ph"><div><h1>${sk>1?`${sk} weeks in a row on goal`:better?`${plural(better,'lift')} improved in ${RANGES[wk]}`:'Progress'}</h1></div><${Seg} label="Period" value=${wk} set=${setWk} options=${[[4,'4 weeks'],[12,'12 weeks'],[52,'1 year']]}/></header>
    <dl class="stats four"><div><dt>Workouts</dt><dd>${W.length}</dd><dd class="sub">${delta(W.length,PW.length)}</dd></div><div><dt>Working sets</dt><dd>${W.reduce((a,w) => a+C.setCount(w.items),0)}</dd><dd class="sub">${delta(W.reduce((a,w) => a+C.setCount(w.items),0),PW.reduce((a,w) => a+C.setCount(w.items),0))}</dd></div><div><dt>Lifts improved</dt><dd>${better}</dd><dd class="sub">${prs[0]?'Latest: '+C.exOf(S,prs[0].ex).name:'New bests show here'}</dd></div><div><dt>Sport</dt><dd>${C.dur(sportH)}</dd><dd class="sub">${had?(sportH===pSport?'same as before':`${C.dur(Math.abs(sportH-pSport))} ${sportH>pSport?'more':'less'} than before`):plural(A.length,'session')}</dd></div></dl>
    <div class="cols"><section class="card"><h2>Training time each week</h2><${Legend} keys=${keys}/><${Columns} title="Training time each week" data=${time} keys=${keys} fmt=${hf} axis=${v => C.num(v)+'h'}/><${Table} head=${['Week of','Gym','Sport']} rows=${time.map(d => [d.label,hf(d.v[0]),hf(d.v[1])])}/></section>
      ${phone ? html`<${Tiles} from=${from} span=${span} go=${go}/>` : html`<${Strength} from=${from}/><${Balance} from=${from} span=${span}/>`}
      <section class="card"><h2>Last six months</h2><${Legend} keys=${keys}/><${DayGrid} title="Training days in the last six months" cells=${cells} months=${months}/></section>
      ${!phone && html`<${Weight} from=${from}/><${FitTrends} from=${from} go=${go}/>`}</div>
    <section class="sec"><h2>History</h2><ul class="hist">${hist.slice(0,show).map(({d,kind,x}) => html`<li key=${x.id}><button onClick=${() => view(x,kind)}><i class=${kind}><${Icon} n=${kind==='gym'?'gym':x.sport} s="20"/></i><span><b>${kind==='gym'?x.name:SPORTS[x.sport].n}</b><small>${C.fmtDate(d,{weekday:'short',day:'numeric',month:'short'})}</small></span><em>${kind==='gym'?plural(C.setCount(x.items),'set'):C.dur(x.mins)}</em></button></li>`)}</ul>${hist.length>show && html`<button class="btn quiet wide" onClick=${() => setShow(show+20)}>Show more</button>`}</section></div>`;
}
const Table = ({head,rows}) => html`<details class="tbl"><summary>Show the numbers</summary><div class="scroll" tabindex="0" role="region" aria-label="Numbers"><table><thead><tr>${head.map(h => html`<th key=${h}>${h}</th>`)}</tr></thead><tbody>${[...rows].reverse().map((r,i) => html`<tr key=${i}>${r.map((c,k) => html`<td key=${k}>${c}</td>`)}</tr>`)}</tbody></table></div></details>`;
// What each part of Progress shows, shared by the full charts and the small boxes on phones.
let lift = null;
function strength(S,from) {
  const n = {}; S.workouts.forEach(w => new Set(w.items.map(i => i.ex)).forEach(x => { n[x] = (n[x]||0)+1; })); const ids = Object.keys(n).sort((a,b) => n[b]-n[a] || C.exOf(S,a).name.localeCompare(C.exOf(S,b).name)), id = lift && n[lift] ? lift : (S.goals.lifts.find(l => n[l.ex])||{}).ex||ids.find(x => C.exOf(S,x).kit==='bar')||ids[0]; if (!id) return null;
  const e = C.exOf(S,id), data = S.workouts.filter(w => w.date>=from).map(w => { let b = null; w.items.filter(i => i.ex===id).forEach(i => C.work(i).forEach(s => { const v = C.score(e,s); if (v && (!b || v>b.v)) b = {v,s}; })); return b && {x:C.diff(from,w.date),v:e.mode?+b.s.r:C.toU(S,b.v),tip:C.fmtDate(w.date),more:e.mode==='time'?'':'Best set '+C.setText(S,e,b.s)}; }).filter(Boolean), g = S.goals.lifts.find(l => l.ex===id), d = data.length>1 ? data[data.length-1].v-data[0].v : 0, u = e.mode==='time'?'s':e.mode?'reps':S.profile.unit;
  return {ids,id,e,data,g,d,u};
}
const balance = (S,from,span) => { const cov = C.tally(S,C.inRange(S.workouts,from,C.today()).flatMap(w => w.items)); return MIDS.map(m => ({m,v:(cov[m]||0)/span,t:C.target(S,m)})).sort((a,b) => b.v/b.t-a.v/a.t); };
const change = (S,l) => { const d = C.toU(S,l[l.length-1].kg)-C.toU(S,l[0].kg); return Math.abs(d)<.05 ? 'No change' : `${d>0?'Up':'Down'} ${C.num(Math.abs(d))} ${S.profile.unit}`; };
const average = l => l.length ? l.reduce((a,b) => a+b,0)/l.length : 0;
const FIT = {steps:{n:'Steps',f:v => Math.round(v).toLocaleString(),q:1,axis:v => v>=1000?C.num(v/1000)+'K':v},sleep:{n:'Sleep',f:v => C.dur(v*60),q:60,axis:v => C.num(v)+'h'},rhr:{n:'Resting heart rate',f:v => Math.round(v)+' bpm',q:1,axis:v => C.num(v)}};
const fitDays = (S,k,from) => Object.keys(S.fit.days).filter(d => d>=from && d<=C.today() && S.fit.days[d][k]).sort().map(d => ({x:C.diff(from,d),v:S.fit.days[d][k]/FIT[k].q,tip:C.fmtDate(d)}));

function Tiles({from,span,go}) {
  const S = get(), T = [], add = (n,big,sub,on,pic) => T.push({n,big,sub,on,pic}), st = strength(S,from), wd = S.weights.filter(w => w.date>=from), last = S.weights[S.weights.length-1], bal = balance(S,from,span), low = bal[bal.length-1], fit = k => { const l = fitDays(S,k,from); return l.length>1 && l; };
  const line = (l,c) => l.length>1 && html`<${Spark} data=${l} color=${c||'var(--g)'}/>`, sheet = (comp,title,more) => () => open(comp,{title,from,solo:true,...more});
  if (st) add('Strength',st.data.length?C.num(st.data[st.data.length-1].v)+' '+st.u:'None yet',[st.e.name,!st.data.length?'in this period':Math.abs(st.d)>=.5?`${st.d>0?'up':'down'} ${C.num(Math.abs(st.d))} ${st.u}`:st.data.length<2?'1 session':'holding steady'],sheet(Strength,'Strength'),line(st.data));
  add('Body weight',last?C.wt(S,last.kg)+' '+S.profile.unit:'Not set',!last?['Tap to add it']:[wd.length>1?change(S,wd).toLowerCase():'Logged '+C.fmtDate(last.date),S.goals.weight?'goal '+C.wt(S,S.goals.weight)+' '+S.profile.unit:''],last?sheet(Weight,'Body weight'):() => open(Weigh,{title:'Log body weight'}),line(wd.map(w => ({x:C.diff(from,w.date),v:w.kg}))));
  add('Muscle balance',html`${bal.filter(b => b.v>=b.t).length}<i> of ${bal.length}</i>`,['on target',low.v<low.t?nm(low.m)+' furthest behind':''],sheet(Balance,'Muscle balance',{span,tall:true}),html`<span class="mb" aria-hidden="true">${bal.map(b => html`<i key=${b.m} class=${b.v>=b.t?'ok':''} style=${`height:${Math.max(8,Math.min(100,b.v/b.t*66.67))}%`}></i>`)}</span>`);
  const H = fit('rhr'), P = fit('steps'), Z = fit('sleep'), av = l => average(l.map(x => x.v));
  if (H) add('Resting heart',FIT.rhr.f(H[H.length-1].v),['latest','average '+FIT.rhr.f(av(H))],sheet(FitChart,FIT.rhr.n,{k:'rhr'}),line(H));
  if (P) add('Steps',FIT.steps.f(av(P)),['a day on average'],sheet(FitChart,FIT.steps.n,{k:'steps'}),line(P));
  if (Z) add('Sleep',FIT.sleep.f(av(Z)),['a night on average'],sheet(FitChart,FIT.sleep.n,{k:'sleep'}),line(Z));
  return html`<div class="ptiles">${T.map(t => html`<button key=${t.n} class="ptile" onClick=${t.on}><span class="pt">${t.n}<${Icon} n="right" s="16"/></span><b class="tn">${t.big}</b>${t.sub.filter(Boolean).map(x => html`<small key=${x}>${x}</small>`)}${t.pic}</button>`)}</div>${!H && !P && !Z && html`<${FitTrends} from=${from} go=${go}/>`}`;
}
function Strength({from,solo}) {
  const S = get(), st = strength(S,from); if (!st) return null; const {ids,id,e,data,g,d,u} = st;
  return html`<section class="card"><div class="sh2">${!solo && html`<h2>Strength</h2>`}<select id="strex" aria-label="Exercise" value=${id} onChange=${x => { lift = x.target.value; poke(); }}>${ids.map(x => html`<option key=${x} value=${x} selected=${x===id}>${C.exOf(S,x).name}</option>`)}</select></div><p class="note">${e.mode?'Best set each session':'Estimated one-rep max'}${Math.abs(d)>=.5?`, ${d>0?'up':'down'} ${C.num(Math.abs(d))} ${u}`:''}</p>
    ${data.length ? html`<${Line} title=${'Strength on '+e.name} H=${solo?240:180} data=${data} fmt=${v => C.num(v)+' '+u} axis=${v => C.num(v)} goal=${g && !e.mode?{v:C.toU(S,g.kg),n:'Goal '+C.wt(S,g.kg)}:null}/><${Table} head=${['Day','Best','Set']} rows=${data.map(x => [x.tip,C.num(x.v)+' '+u,x.more.replace('Best set ','')])}/>` : html`<p class="note">No sessions with this exercise in the period.</p>`}</section>`;
}
function Balance({from,span,solo}) {
  const S = get();
  return html`<section class="card">${!solo && html`<h2>Muscle balance</h2>`}<p class="note">Average weekly sets against your target, over ${plural(span,'week')}.</p><ul class="bal">${balance(S,from,span).map(({m,v,t}) => html`<li key=${m}><button onClick=${() => open(Muscle,{title:MUSCLES[m].n,m,from:C.add(C.today(),-6)})}><span>${nm(m)}</span><div class="btrack"><i style=${`width:${Math.min(100,v/t*66.67)}%`} class=${v>=t?'ok':''}></i><u></u></div><b class="tn">${C.num(v)}<small>/${t}</small></b></button></li>`)}</ul><p class="note">The upright line marks each target.</p></section>`;
}
function Weight({from,solo}) {
  const S = get(), wd = S.weights.filter(w => w.date>=from);
  return html`<section class="card"><div class="sh2">${solo ? html`<p class="note">${wd.length>1?change(S,wd):'Your trend shows after two entries.'}</p>` : html`<h2>Body weight</h2>`}<button class="btn quiet small" onClick=${() => open(Weigh,{title:'Log body weight'})}>Log</button></div>${wd.length ? html`<${Line} title="Body weight" H=${solo?240:180} color="var(--g)" data=${wd.map(w => ({x:C.diff(from,w.date),v:C.toU(S,w.kg),tip:C.fmtDate(w.date)}))} fmt=${v => C.num(v)+' '+S.profile.unit} axis=${v => C.num(v)} goal=${S.goals.weight?{v:C.toU(S,S.goals.weight),n:'Goal '+C.wt(S,S.goals.weight)}:null}/><${Table} head=${['Day','Weight']} rows=${wd.map(w => [C.fmtDate(w.date),C.wt(S,w.kg)+' '+S.profile.unit])}/>` : html`<p class="note">Log your weight now and then to see the trend.</p>`}</section>`;
}
function FitChart({k,from}) {
  const l = fitDays(get(),k,from), {n,f,axis} = FIT[k]; if (!l.length) return null;
  return html`<section class="card"><p class="note">Latest ${f(l[l.length-1].v)}, average ${f(average(l.map(x => x.v)))}</p><${Line} title=${n} plain H=${240} data=${l} fmt=${f} axis=${axis}/></section>`;
}
function FitTrends({from,go}) {
  const S = get(), t = C.today();
  if (!Object.keys(S.fit.days).some(d => d>=from && d<=t)) return html`<section class="card"><h2>Fitbit trends</h2><p class="note">Connect your Fitbit to see steps, sleep and resting heart rate next to your training.</p><button class="btn quiet" onClick=${() => go('me')}>Connect Fitbit</button></section>`;
  return html`<section class="card"><h2>Fitbit trends</h2>${Object.keys(FIT).map(k => { const l = fitDays(S,k,from), {n,f,axis} = FIT[k]; return l.length>1 && html`<div key=${k}><h3>${n}</h3><small>Latest ${f(l[l.length-1].v)}, average ${f(average(l.map(x => x.v)))}</small><${Line} title=${n} plain H=${124} data=${l} fmt=${f} axis=${axis}/></div>`; })}</section>`;
}

/* ---------- Me ---------- */
export const restore = async (e,solo) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const x = JSON.parse(await f.text()); if (!x || !Array.isArray(x.workouts)) throw 0; const n = normalise(x); ask('Replace everything?',`The backup holds ${plural(n.workouts.length,'workout')} and ${plural(n.activities.length,'activity','activities')}. It replaces what is on this device.`,'Restore backup',() => { n.active = null; replace(n); if (solo===true) close(); toast('Backup restored.'); }); } catch { toast('That file is not a Workfit backup.'); } };
function goalList(S,edit) {
  const t = C.today(), mon = C.monday(t), u = S.profile.unit, cw = C.curWeight(S), G = S.goals, week = C.sessions(S,mon,t), sp = C.inRange(S.activities,mon,t).length, fd = S.fit.days[t], phone = true;
  const goalRow = (n,v,of,txt,act,brief) => html`<li key=${n}><button onClick=${act}><span><b>${n}</b><small>${phone && brief || txt}</small></span><${Bar} v=${v} of=${of} label=${txt}/></button></li>`;
  const start = S.weights.length?S.weights[0].kg:null, wp = G.weight && cw && start!==G.weight ? Math.max(0,Math.min(1,(start-cw)/(start-G.weight))) : cw && cw===G.weight ? 1 : 0;
  return html`${goalRow('Gym this week',week,G.gym,`${week} of ${G.gym} sessions`,edit)}${goalRow('Sport this week',sp,G.sport,`${sp} of ${G.sport} sessions`,edit)}
        ${fd && goalRow('Steps today',fd.steps||0,G.steps,`${(fd.steps||0).toLocaleString()} of ${G.steps.toLocaleString()}`,edit)}
        ${G.weight && goalRow('Body weight',wp,1,cw?`${C.wt(S,cw)} ${u} now, goal ${C.wt(S,G.weight)} ${u}`:'Log your weight to start',() => open(Weigh,{title:'Log body weight'}),cw && `${C.wt(S,cw)}, goal ${C.wt(S,G.weight)} ${u}`)}
        ${G.lifts.map(l => { const b = C.best(S,l.ex), v = b?b.v:0; return goalRow(C.exOf(S,l.ex).name,v-l.from*.9,l.kg-l.from*.9,`${C.wt(S,v)} of ${C.wt(S,l.kg)} ${u} estimated max`,() => open(ExHistory,{title:C.exOf(S,l.ex).name,id:l.ex}),`${C.wt(S,v)} of ${C.wt(S,l.kg)} ${u}`); })}`;
}
let idea = 'beast';
function Looks() { return html`<${Themes}/>`; }
function AllGoals({edit}) { return html`<ul class="goals">${goalList(get(),edit)}</ul><button class="btn quiet wide" onClick=${edit}>Edit goals</button>`; }
export function Me() {
  const S = get(), p = S.profile, t = C.today(), mon = C.monday(t), u = p.unit, cw = C.curWeight(S), G = S.goals, week = C.sessions(S,mon,t), sp = C.inRange(S.activities,mon,t).length, fd = S.fit.days[t], phone = useNarrow(), edit = () => open(Goals,{title:'Your goals',tall:true});
  const start = S.weights.length?S.weights[0].kg:null, wp = G.weight && cw && start!==G.weight ? Math.max(0,Math.min(1,(start-cw)/(start-G.weight))) : cw && cw===G.weight ? 1 : 0, rows = goalList(S,edit);
  const mini = [['Gym',week,G.gym,`${week}/${G.gym}`],['Sport',sp,G.sport,`${sp}/${G.sport}`],fd ? ['Steps',fd.steps||0,G.steps,fd.steps>=1e4?Math.round(fd.steps/1e3)+'k':C.num((fd.steps||0)/1e3)+'k'] : ['Weight',wp,1,cw?C.wt(S,cw):'–'],G.lifts.length ? (l => { const b = C.best(S,l.ex), v = b?b.v:0; return [C.exOf(S,l.ex).name.split(' ')[0],v-l.from*.9,l.kg-l.from*.9,C.wt(S,v,0)]; })(G.lifts[0]) : null].filter(Boolean);
  const T = THEMES[S.theme]||THEMES.slate, st = F.status(), dock = [idea==='beast' && ['Goals','goal',() => open(AllGoals,{title:'Goals',edit})],['Fitbit','watch',() => open(Fit,{title:'Fitbit',solo:true}),st.err?'bad':S.fit.last?'ok':''],['Theme',null,() => open(Looks,{title:'Theme'})],['Training','bar',() => open(Training,{title:'Training',solo:true})],['Data','safe',() => open(Data,{title:'Your data',solo:true})]].filter(Boolean);
  return html`<div class="me two"><div class="idea"><${Seg} label="Idea to preview" value=${idea} set=${k => { idea = k; poke(); }} options=${[['beast','Beast'],['planet','Planet'],['card','Player card']]}/></div>
    <div class="mhero">${idea!=='card' ? html`<${idea==='planet'?Planet:Beast}/><input id="pname" class="ttl mid" aria-label="Your name" maxlength="40" placeholder="Your name" value=${p.name} onInput=${e => mut(S => { S.profile.name = e.target.value; })}/>
      ${idea==='planet' && html`<button class="mini4" aria-label="Goals" onClick=${() => open(AllGoals,{title:'Goals',edit})}>${mini.map(([n,v,of,t]) => html`<span key=${n}><b>${t}</b><${Bar} v=${v} of=${of} label=""/><small>${n}</small></span>`)}</button>`}`
      : html`<${Card} goals=${rows} edit=${edit}/>`}</div>
    <div class="dock4">${dock.map(([n,ic,on,k]) => html`<button key=${n} onClick=${on}><i class=${k||''}>${ic ? html`<${Icon} n=${ic}/>` : html`<span class="tri" style=${`background:radial-gradient(circle 30px at 20% 72%,${T.c[0]} 53.6%,${T.c[1]} 54.6% 74.7%,${T.c[2]} 75.8%)`}></span>`}</i><small>${n}</small></button>`)}</div><${Install}/></div>`;
}
function Themes({small}) {
  const S = get();
  return html`<div class=${'themes'+(small?' tiny':'')} role="group" aria-label="Colour theme">${Object.entries(THEMES).map(([k,x]) => html`<button key=${k} aria-pressed=${S.theme===k} onClick=${() => mut(S => { S.theme = k; })}><i style=${`background:radial-gradient(${small?'ellipse 100% 100%':'circle 52px'} at 20% 72%,${x.c[0]} 53.6%,${x.c[1]} 54.6% 74.7%,${x.c[2]} 75.8%)`}></i><span>${x.n}</span></button>`)}</div>${small && html`<small>${(THEMES[S.theme]||THEMES.slate).n}</small>`}`;
}
function Training({solo}) {
  const S = get(), p = S.profile, u = p.unit;
  return html`<section class="card">${!solo && html`<h2>Training</h2>`}<div class="field inline"><span>Body map figure</span><${Seg} label="Body map figure" value=${p.figure} set=${k => mut(S => { S.profile.figure = k; })} options=${[['m','Male'],['f','Female']]}/></div><div class="field inline"><span>Units</span><${Seg} label="Units" value=${u} set=${k => mut(S => { S.profile.unit = k; })} options=${[['kg','kg'],['lb','lb']]}/></div>
        <div class="field inline"><span>Rest timer after each set</span><${Seg} label="Rest timer" value=${p.restOn} set=${k => mut(S => { S.profile.restOn = k; })} options=${[[true,'On'],[false,'Off']]}/></div><div class="field inline"><span>Rest timer sound</span><${Seg} label="Sound" value=${p.sound} set=${k => mut(S => { S.profile.sound = k; })} options=${[[true,'On'],[false,'Off']]}/></div></section>`;
}
function Data({solo}) {
  const S = get(), t = C.today(), file = useRef();
  if (window.WORKFIT_DEMO) return html`<section class="card"><p class="note">In the real app this is where you save a backup, restore one, export your sets or erase everything. It is switched off in this preview.</p></section>`;
  return html`<section class="card">${!solo && html`<h2>Your data</h2>`}<p class="note">Everything stays on this device. Save a backup now and then, and use it to move to a new phone.</p><div class="row two"><button class="btn quiet" onClick=${() => save('workfit-backup-'+t+'.json',JSON.stringify({...S,active:null}),'application/json')}>Save backup</button><button class="btn quiet" onClick=${() => file.current.click()}>Restore</button></div><button class="btn quiet wide" onClick=${() => save('workfit-sets-'+t+'.csv',csv(S),'text/csv')}>Export sets as a spreadsheet file</button><input ref=${file} id="impfile" type="file" accept=".json,application/json" hidden onChange=${e => restore(e,solo)}/>
        ${isDemo ? html`<button class="link" onClick=${leaveDemo}>Leave sample data</button>` : html`<button class="link" onClick=${enterDemo}>Look around with sample data</button><button class="link bad" onClick=${() => ask('Erase everything?','All workouts, sports, goals and settings on this device will be deleted. Save a backup first if you may want them back.','Erase',() => { if (solo) close(); wipe(); })}>Erase all data</button>`}</section>`;
}
const synced = f => f.last ? (m => m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' h ago':C.fmtDate(C.iso(new Date(f.last))))(Math.floor((Date.now()-f.last)/6e4)) : null;
// Phone only: Fitbit at a glance with its sync button. The rest opens in a sheet.
function FitBox() {
  const f = get().fit, st = F.status(), ago = synced(f), see = setup => open(Fit,{title:'Fitbit',solo:true,setup});
  return html`<section class="ptile fb"><button class="pt" onClick=${() => see(false)}>Fitbit<${Icon} n="right" s="16"/></button><small class=${st.err?'bad':''} role="status">${st.busy?'Syncing':st.err?'Sync problem, tap for details':ago?'Synced '+ago:f.clientId?'Ready to connect':'Not set up yet'}</small>
    <button class="btn" disabled=${!!st.busy||isDemo} onClick=${() => f.clientId ? F.sync() : see(true)}>${f.clientId||isDemo?(ago?'Sync now':'Connect'):'Set up'}</button></section>`;
}
let promptEv = null; addEventListener('beforeinstallprompt',e => { e.preventDefault(); promptEv = e; });
function Install() { if (window.WORKFIT_DEMO || matchMedia('(display-mode:standalone)').matches || navigator.standalone) return null; const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  return html`<section class="card"><h2>Put it on your home screen</h2><p class="note">${ios?'In Safari, tap Share, then Add to Home Screen.':'Open your browser menu and choose Install app or Add to home screen.'} It opens full screen and works without a connection.</p>${promptEv && html`<button class="btn" onClick=${() => { promptEv.prompt(); promptEv = null; }}>Install Workfit</button>`}</section>`; }
function save(name,text,type) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text],{type})); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),4000); }
export function csv(S) { const q = v => { v = String(v??''); if (/^[=+\-@\t]/.test(v) && isNaN(+v)) v = "'"+v; return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }, rows = [['date','workout','exercise','set','type','weight_'+S.profile.unit,'reps_or_seconds','note']];
  S.workouts.forEach(w => w.items.forEach(i => i.sets.forEach((s,k) => rows.push([w.date,w.name,C.exOf(S,i.ex).name,k+1,s.t==='w'?'warm-up':'working',C.wt(S,+s.w||0,2),s.r,i.note||''])))); return '\ufeff'+rows.map(r => r.map(q).join(',')).join('\r\n'); }
function Goals() {
  const S = get(), G = S.goals, up = fn => mut(S => fn(S.goals)), u = S.profile.unit, k = kg => +C.wt(S,kg);
  const add = () => open(Picker,{title:'Pick a lift',tall:true,one:true,done:([id]) => { if (C.exOf(S,id).mode) return toast('Pick a lift you load with weight.'); const b = C.best(S,id), v = b?b.v:0; up(g => { if (!g.lifts.some(l => l.ex===id)) g.lifts.push({ex:id,from:v,kg:v?Math.ceil(v*1.1/2.5)*2.5:60}); }); }});
  return html`<div class="field inline"><span>Gym sessions a week</span><${Step} label="gym sessions" value=${G.gym} min=${1} max=${7} set=${v => up(g => { g.gym = v; })}/></div><div class="field inline"><span>Sport sessions a week</span><${Step} label="sport sessions" value=${G.sport} min=${0} max=${10} set=${v => up(g => { g.sport = v; })}/></div><div class="field inline"><span>Daily steps</span><${Step} label="steps" value=${G.steps} by=${500} min=${1000} max=${40000} fmt=${v => v.toLocaleString()} set=${v => up(g => { g.steps = v; })}/></div>
    <${Num} id="gwt" label="Body weight goal" unit=${u} ph="Optional" value=${G.weight?k(G.weight):null} set=${v => up(g => { g.weight = v?C.fromU(S,v):null; })}/>
    <h3>Lift goals</h3><p class="note">Measured by estimated one-rep max, so you never have to test a true max.</p><ul class="plain tall2">${G.lifts.map((l,i) => html`<li key=${l.ex}><span>${C.exOf(S,l.ex).name}</span><div class="liftg"><${Step} label=${'goal for '+C.exOf(S,l.ex).name} value=${k(l.kg)} by=${u==='lb'?5:2.5} min=${2.5} max=${1500} fmt=${v => v+' '+u} set=${v => up(g => { g.lifts[i].kg = C.fromU(S,v); })}/><button class="round" aria-label="Remove goal" onClick=${() => up(g => { g.lifts.splice(i,1); })}><${Icon} n="trash" s="20"/></button></div></li>`)}</ul><button class="btn quiet wide" onClick=${add}><${Icon} n="plus"/>Add a lift goal</button>
    <h3>Weekly sets per muscle</h3><div class="levels">${LEVELS.map(l => html`<button key=${l.k} aria-pressed=${G.level===l.k} onClick=${() => mut(S => { S.goals.level = l.k; S.targets = {}; })}><b>${l.n}</b><small>${l.d}</small></button>`)}</div><p class="note">${Object.keys(S.targets).length?`You set your own target for ${plural(Object.keys(S.targets).length,'muscle')}. Picking a level resets them.`:'Tap any muscle on the map to give it its own target.'}</p>`;
}
function Fit({solo,setup}) {
  const S = get(), f = S.fit, [,re] = useState(0), st = F.status(), [guide,setG] = useState(!!setup), uri = F.redirectUri();
  const ago = synced(f);
  const copy = () => navigator.clipboard.writeText(uri).then(() => toast('Address copied.'),() => toast('Select the address and copy it.'));
  return html`<section class="card fitc" id="fitbit"><div class="sh2">${!solo && html`<h2>Fitbit</h2>`}${ago && html`<small>Synced ${ago}</small>`}</div>
    ${isDemo && html`<p class="note">You are looking at sample data. Leave it to connect your own Fitbit.</p>`}
    ${st.err && html`<p class="err" role="alert">${st.err}</p>`}
    ${f.clientId ? html`<p class="note">${st.busy?st.busy:ago?`Brings in steps, sleep, resting heart rate, weight and recorded sports. ${st.last||''}`:'Ready. Tap to sign in with the Google account your Fitbit uses.'}</p><div class="row two"><button class="btn" disabled=${!!st.busy||isDemo} onClick=${() => F.sync()}>${st.busy?'Syncing':ago?'Sync now':'Connect Fitbit'}</button><button class="btn quiet" onClick=${() => setG(!guide)}>${guide?'Hide setup':'Setup'}</button></div>`
      : html`<p>Bring in steps, sleep, resting heart rate, weight, and football or padel you record on your watch.</p>${!isDemo && html`<button class="btn" onClick=${() => setG(!guide)}>${guide?'Hide setup':'Set up Fitbit'}</button>`}`}
    ${guide && html`<div class="guide"><p>Google only shares Fitbit data with a project that you own, so you set one up once. A computer is easiest. If a name below differs slightly, Google has renamed it.</p><ol>
        <li>Open <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud</a> and create a project. Any name works.</li>
        <li>Search for <b>Google Health API</b> in the top bar, open it and press <b>Enable</b>.</li>
        <li>Open <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener">Google Auth Platform</a>, press <b>Get started</b>, choose <b>External</b>, and fill in an app name and your email.</li>
        <li>Under <b>Audience</b>, keep the status on <b>Testing</b> and add the Google account your Fitbit uses as a <b>test user</b>.</li>
        <li>Under <b>Data access</b>, add these three Google Health scopes: activity and fitness, health metrics and measurements, and sleep, all <b>read only</b>.</li>
        <li>Under <b>Clients</b>, create a client of type <b>Web application</b>. Add this address under <b>Authorised redirect URIs</b>:<div class="copy"><code>${uri}</code><button class="btn quiet small" onClick=${copy}>Copy</button></div></li>
        <li>Paste the client ID it gives you here:</li></ol>
      <label class="field" for="cid"><span>Client ID</span><input id="cid" autocomplete="off" spellcheck="false" placeholder="….apps.googleusercontent.com" value=${f.clientId} onChange=${e => { const v = e.target.value.trim(); if (v && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return toast('A client ID ends in .apps.googleusercontent.com'); mut(S => { S.fit.clientId = v; }); v && toast('Saved. Now tap Connect Fitbit.'); }}/></label>
      <p class="note">Google will say the app is not verified. That is expected, because it is your own. Choose Continue. Leave the client secret in Google: Workfit never needs it.</p></div>`}
    ${f.last>0 && !isDemo && html`<button class="link bad" onClick=${() => ask('Disconnect Fitbit?','Synced steps, sleep and heart rate are removed from this device. Workouts and sports stay.','Disconnect',() => { F.forget(); mut(S => { S.fit = {clientId:S.fit.clientId,last:0,full:0,days:{},gone:S.fit.gone}; }); })}>Disconnect</button>`}</section>`;
}
