import {html,render,useState,useEffect,useRef,Icon,Overlays,Toast,open,Seg,Num,BodyMap,toast} from './ui.js';
import {get,mut,useS,setup,isDemo,leaveDemo,enterDemo,replace,wipe,onSaveError} from './store.js';
import {DAYS,LEVELS} from './data.js';
import {Home,Week,Progress,Me,restore} from './screens.js';
import {Plus,showLogger,Elapsed,Rest} from './log.js';
import {placeGym,LB} from './calc.js';
import {NavIcon,Plus as PlusIcon} from './navicons.js';
import * as F from './fitbit.js';

const TABS = {home:['Home',Home],week:['Week',Week],progress:['Progress',Progress],me:['Me',Me]};
const paint = t => { const r = document.documentElement; if (r.dataset.theme===t) return; r.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t==='forest'?'#0E2219':'#132030'; };

// Sign-up. It makes a profile on this device, so there is no email or password to ask for.
const preview = !!window.WORKFIT_DEMO, look = () => preview ? import('./demo.js').then(m => replace(m.sample())) : enterDemo();
function SignUp() {
  const [f,set] = useState({name:'',figure:'m',unit:'kg',weight:null,level:1,football:[],padel:[]}), [step,go] = useState(0), file = useRef(), top = useRef(), up = o => set(x => ({...x,...o})), tog = (k,i) => up({[k]:f[k].includes(i)?f[k].filter(x => x!==i):[...f[k],i]});
  const kg = f.weight ? (f.unit==='lb'?f.weight/LB:f.weight) : null, odd = kg!=null && !(kg>=25 && kg<=400), gym = placeGym(f.football,f.padel).map(g => g.wd), n = f.name.trim();
  const lit = step ? {chest:4,delts:4,biceps:4,abs:3,quads:4,calves:3,lats:4,traps:3,glutes:4,hams:3,triceps:4,upback:4,obliques:3,forearms:2,rear:3,lowback:2,add:3} : {chest:4,delts:3,biceps:2,abs:3,quads:4,calves:2,lats:4,traps:3,glutes:3,hams:2,triceps:3,upback:2};
  const turn = k => { go(k); scrollTo(0,0); setTimeout(() => top.current && top.current.focus({preventScroll:true}),30); };
  const done = () => { mut(S => setup(S,{...f,name:n,kg})); navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); scrollTo(0,0); toast(n?`Welcome, ${n}.`:'Your profile is ready.'); };
  return html`<main class="hello"><div class="hi"><${BodyMap} figure=${f.figure} bands=${lit} label="Body map preview"/></div>
    <form class="card hform" onSubmit=${e => { e.preventDefault(); step ? done() : !odd && turn(1); }}><header><img src="icons/icon.svg" alt="" width="34" height="34"/><b>Workfit</b><small>Step ${step+1} of 2</small></header><div class="steps" aria-hidden="true"><i class="on"></i><i class=${step?'on':''}></i></div>
    ${step===0 ? html`<h1 ref=${top} tabindex="-1">Sign up</h1><p>See what you have trained, and what you have missed.</p>
      <label class="field" for="hname"><span>Your name</span><input id="hname" maxlength="40" autocomplete="given-name" placeholder="Optional" value=${f.name} onInput=${e => up({name:e.target.value})}/></label>
      <div class="pair"><${Num} id="hweight" label="Body weight" unit=${f.unit} ph="Optional" value=${f.weight} set=${weight => up({weight})}/><div class="field"><span>Units</span><${Seg} label="Units" value=${f.unit} set=${unit => up({unit})} options=${[['kg','kg'],['lb','lb']]}/></div></div>${odd && html`<p class="err" role="alert">That weight does not look right. Check the number and the unit.</p>`}
      <div class="field"><span>Body map figure</span><${Seg} label="Figure" value=${f.figure} set=${figure => up({figure})} options=${[['m','Male'],['f','Female']]}/></div>
      <button class="btn wide" disabled=${odd}>Next</button><p class="fine">No email or password. Your profile stays on this device.</p>`
    : html`<h1 ref=${top} tabindex="-1">${n?`${n}, set your week`:'Set your week'}</h1><p>You get four gym days, placed around the days you play.</p>
      <div class="field"><span>Weekly training</span><${Seg} label="Weekly training" value=${f.level} set=${level => up({level})} options=${LEVELS.map(l => [l.k,l.n])}/><small>${LEVELS.find(l => l.k===f.level).d}</small></div>
      ${[['football','Football'],['padel','Padel']].map(([k,l]) => html`<div key=${k} class="field"><span><${Icon} n=${k} s="20"/> ${l}</span><div class="dayrow">${DAYS.map((d,i) => html`<button type="button" key=${d} aria-label=${l+' on '+d} aria-pressed=${f[k].includes(i)} onClick=${() => tog(k,i)}>${d.slice(0,3)}</button>`)}</div></div>`)}
      <div class="field"><span><${Icon} n="gym" s="20"/> Your gym days</span><div class="dayrow show" role="img" aria-label=${'Gym on '+gym.map(i => DAYS[i]).join(', ')}>${DAYS.map((d,i) => html`<i key=${d} class=${gym.includes(i)?'on':''}>${d.slice(0,3)}</i>`)}</div></div>
      <div class="row two"><button type="button" class="btn quiet" onClick=${() => turn(0)}>Back</button><button class="btn">Create my profile</button></div>`}</form>
    ${step===0 && html`<div class="other"><button class="link" onClick=${look}>Look around with sample data</button>${!preview && html`<button class="link" onClick=${() => file.current.click()}>Restore a backup</button><input ref=${file} id="hfile" type="file" accept=".json,application/json" aria-label="Backup file" hidden onChange=${restore}/>`}</div>`}</main>`;
}

function App() {
  const S = useS(), read = () => TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'home', [tab,setTab] = useState(read); paint(S.theme);
  useEffect(() => { const f = () => setTab(read()); addEventListener('hashchange',f); return () => removeEventListener('hashchange',f); },[]);
  const go = k => { if (k===tab) return scrollTo({top:0,behavior:'smooth'}); history.replaceState(history.state,'','#'+k); setTab(k); scrollTo(0,0); };
  if (!S.ready) return html`<${SignUp}/><${Overlays}/><${Toast}/>`;
  const Tab = TABS[tab][1], btn = k => html`<button key=${k} class="tab" aria-current=${tab===k?'page':undefined} onClick=${() => go(k)}><${NavIcon} n=${k}/><span>${TABS[k][0]}</span></button>`;
  return html`${isDemo && html`<div class="demo"><span>${preview?'Preview, nothing is kept':'Sample data'}</span><button onClick=${preview?() => { wipe(); scrollTo(0,0); }:leaveDemo}>${preview?'Start again':'Leave'}</button></div>`}
    <main class="page" key=${tab}><${Tab} go=${go}/></main>
    ${S.active && html`<div class="dock"><button onClick=${showLogger}><${Icon} n="bar"/><b>${S.active.name}</b><${Elapsed} from=${S.active.start}/><span class="res">Resume</span></button><${Rest}/></div>`}
    <nav class="tabs" aria-label="Main"><div class="brand" aria-hidden="true"><img src="icons/icon.svg" alt="" width="34" height="34"/><b>Workfit</b></div><div class="tabset">${['home','week','progress','me'].map(btn)}</div><button class="plus" aria-label="Log something" onClick=${() => open(Plus,{title:'Log'})}><${PlusIcon}/><span>Log</span></button></nav><${Overlays}/><${Toast}/>`;
}
if (isDemo && !preview && !get().ready) { const {sample} = await import('./demo.js'); replace(sample()); }
if (!isDemo) onSaveError(() => toast('Could not save. This browser is out of space or blocks storage.'));
if (!F.boot()) F.auto(); render(html`<${App}/>`,document.getElementById('app')); document.body.classList.add('on');

if ('serviceWorker' in navigator && location.protocol==='https:' && !window.WORKFIT_DEMO || ['localhost','127.0.0.1'].includes(location.hostname) && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange',() => { if (had && !once) { once = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { const offer = w => toast('A new version is ready.','Update',() => w.postMessage('go')); if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound',() => { const w = reg.installing; w && w.addEventListener('statechange',() => { if (w.state==='installed' && navigator.serviceWorker.controller) offer(w); }); }); }).catch(() => {});
}
