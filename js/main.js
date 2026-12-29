import {html,render,useState,useEffect,Icon,Overlays,Toast,open,toast} from './ui.js';
import {get,mut,poke,useS,isDemo,leaveDemo,replace,wipe,onSaveError} from './store.js';
import {Home,Week,Progress,Me} from './screens.js';
import {SignUp} from './signup.js';
import {THEMES} from './data.js';
import {fmtDate} from './calc.js';
import {Plus,showLogger,Elapsed,Rest} from './log.js';
import {NavIcon,Plus as PlusIcon} from './navicons.js';
import * as F from './fitbit.js';

let fresh = null, asked = false; // a downloaded newer version, waiting for the Update button
const TABS = {home:['Home',Home],week:['Week',Week],progress:['Progress',Progress],me:['Me',Me]};
const paint = t => { const r = document.documentElement; if (r.dataset.theme===t) return; r.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = THEMES[t].bar; };

const preview = !!window.WORKFIT_DEMO;

function App() {
  const S = useS(), read = () => TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'home', [tab,setTab] = useState(read); paint(S.theme);
  useEffect(() => { const f = () => setTab(read()); addEventListener('hashchange',f); return () => removeEventListener('hashchange',f); },[]);
  const go = k => { if (k===tab) return scrollTo({top:0,behavior:'smooth'}); history.replaceState(history.state,'','#'+k); setTab(k); scrollTo(0,0); };
  if (!S.ready) return html`<${SignUp}/><${Overlays}/><${Toast}/>`;
  const Tab = TABS[tab][1], btn = k => html`<button key=${k} class="tab" aria-current=${tab===k?'page':undefined} onClick=${() => go(k)}><${NavIcon} n=${k}/><span>${TABS[k][0]}</span></button>`;
  return html`${isDemo && html`<div class="demo"><span>${preview?'Preview, nothing is kept':'Sample data'}</span><button onClick=${preview?() => { wipe(); scrollTo(0,0); }:leaveDemo}>${preview?'Start again':'Leave'}</button></div>`}
    <main class="page" key=${tab}>${fresh && html`<div class="upd" role="status"><span>A new version is ready.</span><button class="btn small" onClick=${() => { asked = true; fresh.postMessage('go'); }}>Update</button></div>`}<${Tab} go=${go}/></main>
    ${S.active && html`<div class="dock"><button onClick=${showLogger}><${Icon} n="bar"/><b>${S.active.name}</b>${S.active.past||S.active.edit ? html`<span>${fmtDate(S.active.date)}</span>` : html`<${Elapsed} from=${S.active.start}/>`}<span class="res">Resume</span></button><${Rest}/></div>`}
    <nav class="tabs" aria-label="Main"><div class="brand" aria-hidden="true"><img src="icons/icon.svg" alt="" width="34" height="34"/><b>Workfit</b></div><div class="tabset">${['home','week','progress','me'].map(btn)}</div><button class="plus" aria-label="Log something" onClick=${() => open(Plus,{title:'Log'})}><${PlusIcon}/><span>Log</span></button></nav><${Overlays}/><${Toast}/>`;
}
if (isDemo && !preview && !get().ready) { const {sample} = await import('./demo.js'); replace(sample()); }
if (!isDemo) onSaveError(() => toast('Could not save. This browser is out of space or blocks storage.'));
if (!F.boot()) F.auto(); render(html`<${App}/>`,document.getElementById('app')); document.body.classList.add('on');

if ('serviceWorker' in navigator && location.protocol==='https:' && !window.WORKFIT_DEMO || ['localhost','127.0.0.1'].includes(location.hostname) && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange',() => { if ((had || asked) && !once) { once = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { const offer = w => { fresh = w; poke(); }; if (reg.waiting && had) offer(reg.waiting);
    // Phones keep the app paused for days, so look again each time it comes back to the front.
    document.addEventListener('visibilitychange',() => { if (!document.hidden) reg.update().catch(() => {}); });
    reg.addEventListener('updatefound',() => { const w = reg.installing; w && w.addEventListener('statechange',() => { if (w.state==='installed' && navigator.serviceWorker.controller) offer(w); }); }); }).catch(() => {});
}
