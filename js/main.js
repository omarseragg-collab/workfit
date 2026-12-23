import {html,render,useState,useEffect,Icon,Overlays,Toast,open,Seg,BodyMap,toast,ask} from './ui.js';
import {get,mut,useS,setup,isDemo,leaveDemo,enterDemo,replace,onSaveError} from './store.js';
import {DAYS} from './data.js';
import {Home,Week,Progress,Me} from './screens.js';
import {Plus,showLogger,Elapsed,Rest} from './log.js';
import {placeGym} from './calc.js';
import {NavIcon,Kettle,Exit,Bat} from './navicons.js';
import * as F from './fitbit.js';

const TABS = {home:['Home',Home],week:['Week',Week],progress:['Progress',Progress],me:['Me',Me]};
const paint = t => { const r = document.documentElement; if (r.dataset.theme===t) return; r.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t==='forest'?'#0E2219':'#132030'; };

function Welcome() {
  const [f,set] = useState({name:'',figure:'m',unit:'kg',football:[],padel:[]}), [step,go] = useState(0), up = o => set(x => ({...x,...o})), tog = (k,i) => up({[k]:f[k].includes(i)?f[k].filter(x => x!==i):[...f[k],i]});
  const gym = placeGym(f.football,f.padel).map(g => g.wd), lit = {chest:4,delts:3,biceps:2,abs:3,quads:4,calves:2,lats:4,traps:3,glutes:3,hams:2,triceps:3,upback:2};
  return html`<main class="hello"><div class="hi"><${BodyMap} figure=${f.figure} bands=${lit} label="Body map preview"/></div><div class="hform">${step===0 ? html`<h1>See what you have trained, and what you have missed</h1><p>Two quick questions, then your body map is ready.</p>
      <label class="field" for="hname"><span>What should we call you?</span><input id="hname" maxlength="40" autocomplete="given-name" placeholder="Optional" value=${f.name} onInput=${e => up({name:e.target.value})}/></label>
      <div class="pair"><div class="field"><span>Body map figure</span><${Seg} label="Figure" value=${f.figure} set=${figure => up({figure})} options=${[['m','Male'],['f','Female']]}/></div><div class="field"><span>Weights in</span><${Seg} label="Units" value=${f.unit} set=${unit => up({unit})} options=${[['kg','kg'],['lb','lb']]}/></div></div>
      <button class="btn wide" onClick=${() => go(1)}>Next</button><button class="link" onClick=${enterDemo}>Look around with sample data first</button>`
    : html`<h1>When do you usually play?</h1><p>Your four gym days are placed around your matches, with leg days kept clear of the day before football.</p>
      ${[['football','Football'],['padel','Padel']].map(([k,n]) => html`<div key=${k} class="field"><span><${Icon} n=${k} s="20"/> ${n}</span><div class="dayrow">${DAYS.map((d,i) => html`<button key=${d} aria-label=${n+' on '+d} aria-pressed=${f[k].includes(i)} onClick=${() => tog(k,i)}>${d.slice(0,3)}</button>`)}</div></div>`)}
      <div class="field"><span><${Icon} n="gym" s="20"/> Gym</span><div class="dayrow show" aria-label=${'Gym on '+gym.map(i => DAYS[i]).join(', ')}>${DAYS.map((d,i) => html`<i key=${d} class=${gym.includes(i)?'on':''}>${d.slice(0,3)}</i>`)}</div></div>
      <div class="row two"><button class="btn quiet" onClick=${() => go(0)}>Back</button><button class="btn" onClick=${() => { mut(S => setup(S,{...f,name:f.name.trim()})); navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); scrollTo(0,0); }}>Open my app</button></div>`}</div></main>`;
}

// There are no accounts, so logging out closes the app on this device and signs out of Fitbit. Nothing is deleted.
const logOut = () => ask('Log out?',`${get().active?'Your open workout and everything else stays':'Your workouts stay'} saved on this device. There is no password, so anyone using it can open the app again.`,'Log out',() => { F.signOut(); mut(S => { S.out = true; }); scrollTo(0,0); },false);
function LoggedOut({back}) {
  const n = get().profile.name.trim();
  return html`<main class="bye"><svg class="nv" viewBox="0 0 32 32" aria-hidden="true"><${Bat} id="batbye"/></svg><h1>You are logged out</h1><p>Your workouts are saved on this device.</p><button class="btn" onClick=${() => { mut(S => { S.out = false; }); back(); }}>${n?`Continue as ${n}`:'Continue'}</button></main>`;
}

function App() {
  const S = useS(), read = () => TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'home', [tab,setTab] = useState(read); paint(S.theme);
  useEffect(() => { const f = () => setTab(read()); addEventListener('hashchange',f); return () => removeEventListener('hashchange',f); },[]);
  const go = k => { if (k===tab) return scrollTo({top:0,behavior:'smooth'}); history.replaceState(history.state,'','#'+k); setTab(k); scrollTo(0,0); };
  if (!S.ready) return html`<${Welcome}/><${Overlays}/><${Toast}/>`;
  if (S.out) return html`<${LoggedOut} back=${() => { history.replaceState(history.state,'','#home'); setTab('home'); }}/><${Overlays}/><${Toast}/>`;
  const Tab = TABS[tab][1], btn = k => html`<button key=${k} class="tab" aria-current=${tab===k?'page':undefined} onClick=${() => go(k)}><${NavIcon} n=${k}/><span>${TABS[k][0]}</span></button>`;
  return html`${isDemo && html`<div class="demo"><span>Sample data</span>${!window.REPMAP_DEMO && html`<button onClick=${leaveDemo}>Leave</button>`}</div>`}
    <main class="page" key=${tab}><${Tab} go=${go}/></main>
    ${S.active && html`<div class="dock"><button onClick=${showLogger}><${Icon} n="bar"/><b>${S.active.name}</b><${Elapsed} from=${S.active.start}/><span class="res">Resume</span></button><${Rest}/></div>`}
    <nav class="tabs" aria-label="Main"><div class="brand" aria-hidden="true"><img src="icons/icon.svg" alt="" width="34" height="34"/><b>Repmap</b></div><div class="tabset">${['home','week','progress','me'].map(btn)}</div><button class="plus" aria-label="Log something" onClick=${() => open(Plus,{title:'Log'})}><${Kettle}/><span>Log</span></button><button class="exit" aria-label="Log out" onClick=${logOut}><${Exit}/><span>Log out</span></button></nav><${Overlays}/><${Toast}/>`;
}
if (isDemo && !get().ready) { const {sample} = await import('./demo.js'); replace(sample()); }
if (!isDemo) onSaveError(() => toast('Could not save. This browser is out of space or blocks storage.'));
if (!F.boot() && !get().out) F.auto(); render(html`<${App}/>`,document.getElementById('app')); document.body.classList.add('on');

if ('serviceWorker' in navigator && location.protocol==='https:' && !window.REPMAP_DEMO || ['localhost','127.0.0.1'].includes(location.hostname) && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange',() => { if (had && !once) { once = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { const offer = w => toast('A new version is ready.','Update',() => w.postMessage('go')); if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound',() => { const w = reg.installing; w && w.addEventListener('statechange',() => { if (w.state==='installed' && navigator.serviceWorker.controller) offer(w); }); }); }).catch(() => {});
}
