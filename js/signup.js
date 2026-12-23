// Sign-up: three questions, one at a time. Each answer locks a piece of the mark into place.
// It makes a profile on this device, so there is no email or password to ask for.
import {html,useState,useEffect,useRef,Icon} from './ui.js';
import {mut,setup,enterDemo,replace} from './store.js';
import {DAYS} from './data.js';
import {restore} from './screens.js';
import {placeGym} from './calc.js';
import {Logo} from './logo.js';
import {facets} from './facets.js';

const preview = !!window.WORKFIT_DEMO, look = () => preview ? import('./demo.js').then(m => replace(m.sample())) : enterDemo();
const LOW = 30, HIGH = 220, PX = 18, SPAN = (HIGH-LOW)*PX, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// A ruler you drag. Typing in the number moves it too.
function Ruler({value,set}) {
  const el = useRef(), hand = useRef(false), drag = useRef(null), snap = v => Math.max(LOW,Math.min(HIGH,Math.round(v*2)/2));
  useEffect(() => { if (!hand.current && value) el.current.scrollLeft = (Math.max(LOW,Math.min(HIGH,value))-LOW)*PX; },[value]);
  const nudge = v => { hand.current = false; set(snap(v)); }, grab = () => { hand.current = true; };
  const key = e => { const d = {ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5,PageUp:5,PageDown:-5}[e.key]; if (d) { e.preventDefault(); nudge((value||75)+d); } };
  return html`<div class="ruler"><div ref=${el} role="slider" tabindex="0" aria-label="Body weight, drag to change" aria-valuemin=${LOW} aria-valuemax=${HIGH} aria-valuenow=${value||LOW} aria-valuetext=${`${value||0} kg`} onKeyDown=${key} onTouchStart=${grab} onWheel=${grab}
    onScroll=${e => { if (hand.current) set(snap(LOW+e.currentTarget.scrollLeft/PX)); }}
    onPointerDown=${e => { if (e.pointerType!=='mouse') return; grab(); drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
    onPointerMove=${e => { if (drag.current==null) return; e.currentTarget.scrollLeft -= e.clientX-drag.current; drag.current = e.clientX; }}
    onPointerUp=${() => { drag.current = null; }} onPointerCancel=${() => { drag.current = null; }}>
    <div class="tape" style=${`width:calc(100% + ${SPAN}px)`}><i style=${`width:${SPAN+2}px;left:calc(50% - ${SPAN/2}px)`}/>${Array.from({length:(HIGH-LOW)/10+1},(_,i) => html`<b key=${i} style=${`left:calc(50% + ${i*10*PX-SPAN/2}px)`}>${LOW+i*10}</b>`)}</div></div></div>`;
}

export function SignUp() {
  const [f,set] = useState({name:'',football:[],padel:[]}), [kg,setKg] = useState(75), [txt,setTxt] = useState('75'), [skip,setSkip] = useState(false), [step,go] = useState(0), [end,finish] = useState(false);
  const cv = useRef(), bg = useRef(), top = useRef(), file = useRef(), mark = useRef();
  const up = o => set(x => ({...x,...o})), tog = (k,i) => up({[k]:f[k].includes(i)?f[k].filter(x => x!==i):[...f[k],i]});
  const n = f.name.trim(), odd = !(kg>=25 && kg<=400), gym = placeGym(f.football,f.padel).map(g => g.wd);
  useEffect(() => { bg.current = facets(cv.current); return () => bg.current.stop(); },[]);
  const wave = () => { const r = mark.current.getBoundingClientRect(); bg.current.pulse(r.left+r.width/2,r.top+r.height/2); };
  const turn = k => { go(k); wave(); scrollTo(0,0); setTimeout(() => top.current && top.current.focus({preventScroll:true}),40); };
  const done = () => { if (end) return; finish(true); wave(); setTimeout(() => { mut(S => setup(S,{name:n,figure:'m',unit:'kg',kg:skip?null:kg,football:f.football,padel:f.padel})); navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); scrollTo(0,0); },calm()?0:900); };
  const next = () => { if (step===0) turn(1); else if (step===1) { if (!odd) { setSkip(false); turn(2); } } else done(); };
  const row = (k,l) => html`<div class="wk"><span><${Icon} n=${k} s="17"/>${l}</span>${DAYS.map((d,i) => html`<button type="button" key=${d} aria-label=${l+' on '+d} aria-pressed=${f[k].includes(i)} onClick=${() => tog(k,i)}><i/></button>`)}</div>`;
  return html`<main class=${'su'+(end?' end':'')}><canvas ref=${cv} aria-hidden="true"/>
    <form onSubmit=${e => { e.preventDefault(); next(); }}><div class="mark" ref=${mark}><${Logo} on=${end?3:step}/></div><p class="word">Workfit</p>
    <div class="ask" key=${step}>${step===0 ? html`<h1 ref=${top} tabindex="-1">What should we call you?</h1>
      <input id="hname" class="big" maxlength="40" autocomplete="given-name" enterkeyhint="next" aria-label="Your name" placeholder="Your name" value=${f.name} onInput=${e => up({name:e.target.value})}/>`
    : step===1 ? html`<h1 ref=${top} tabindex="-1">${n?`${n}, what do you weigh?`:'What do you weigh?'}</h1>
      <label class="kg"><input id="hweight" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-label="Body weight in kg" style=${`width:${Math.max(1,txt.length-(txt.includes('.')?.55:0))}ch`} value=${txt} onFocus=${e => e.target.select()} onInput=${e => { const s = e.target.value.replace(',','.').replace(/[^\d.]/g,'').slice(0,5); e.target.value = s; setTxt(s); setKg(+s||0); }}/><span>kg</span></label>
      <${Ruler} value=${kg} set=${v => { setKg(v); setTxt(String(v)); }}/>${odd && html`<p class="err" role="alert">Enter a weight between 25 and 400 kg.</p>`}`
    : html`<h1 ref=${top} tabindex="-1">Which days do you play?</h1><p>Your four gym days move around them.</p>
      <div class="wks"><div class="wk hd" aria-hidden="true"><span/>${DAYS.map(d => html`<b key=${d}>${d[0]}</b>`)}</div>${row('football','Football')}${row('padel','Padel')}
        <div class="wk gym" role="img" aria-label=${'Gym on '+gym.map(i => DAYS[i]).join(', ')}><span><${Icon} n="gym" s="17"/>Gym</span>${DAYS.map((d,i) => html`<em key=${d} class=${gym.includes(i)?'on':''}><i/></em>`)}</div></div>`}</div>
    <div class="go">${step>0 ? html`<button type="button" class="link" onClick=${() => turn(step-1)}>Back</button>` : html`<span/>`}<button class=${'orb'+(step===2?' wide':'')} aria-label=${step===2?undefined:'Next'} disabled=${step===1 && odd}>${step===2?'Create profile':html`<${Icon} n="right" s="24"/>`}</button>${step===1 ? html`<button type="button" class="link" onClick=${() => { setSkip(true); turn(2); }}>Skip</button>` : html`<span/>`}</div></form>
    <footer>${step===0 && html`<p>No email or password. Everything stays on this device.</p><div><button class="link" onClick=${look}>See sample data</button>${!preview && html`<button class="link" onClick=${() => file.current.click()}>Restore a backup</button><input ref=${file} id="hfile" type="file" accept=".json,application/json" aria-label="Backup file" hidden onChange=${restore}/>`}</div>`}</footer></main>`;
}
