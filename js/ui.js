// Shared interface pieces: overlays with working back button, body map, controls, icons.
import {html,render,useState,useEffect,useRef,useLayoutEffect} from '../vendor/preact-htm.js';
import {BODY,BOX} from './body.js';
import {MUSCLES,MIDS} from './data.js';
import {poke} from './store.js';
export {html,render,useState,useEffect,useRef,useLayoutEffect};

const P = {goal:'M20.5 12a8.5 8.5 0 1 1-8.5-8.5M16.3 12a4.3 4.3 0 1 1-4.3-4.3M12 12l7.5-7.5M16.5 7.5V4.5l2.5-2 .5 2.5 2.5.5-2 2.5z',safe:'M12 3.5 19 6v5.5c0 4.3-2.9 7.5-7 9-4.1-1.5-7-4.7-7-9V6zM9 12l2.2 2.2L15.2 10',
  body:'M12 4.5m-2.3 0a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0M6 9.5c2-1 4-1.3 6-1.3s4 .3 6 1.3M9 8.6l.6 6.4L8.500 21M15 8.600l-.6 6.400L15.500 21M9.600 15h4.800',
  week:'M4 6.500h16v13.500H4zM4 10.500h16M8.500 4v4M15.500 4v4', plus:'M12 5v14M5 12h14', chart:'M4.500 19.500V13M9.500 19.500V8M14.500 19.500v-8M19.500 19.500V4.500',
  me:'M12 8m-3.700 0a3.700 3.700 0 1 0 7.400 0a3.700 3.700 0 1 0-7.400 0M4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6', check:'M5 12.500l4.500 4.500L19 7.500', x:'M6 6l12 12M18 6L6 18',
  left:'M14.500 5.500L8 12l6.500 6.500', right:'M9.500 5.500L16 12l-6.500 6.500', down:'M5.500 9.500L12 16l6.500-6.500', up:'M5.500 14.500L12 8l6.500 6.500', search:'M10.500 10.500m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5',
  more:'M5 12h.01M12 12h.01M19 12h.01', trash:'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7', edit:'M5 19l1-4L16 5l3 3L9 18z', flame:'M12 21c-4 0-6.500-2.600-6.500-6.200 0-4.300 4.200-5.800 4.800-11.300 3.400 1.700 4 4.400 3.800 6.600 1-.4 1.600-1.300 1.800-2.300 1.900 2 2.600 4.400 2.600 6.800C18.500 18.400 16 21 12 21z',
  watch:'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M9 7.500l.7-4h4.600l.7 4M9 16.500l.7 4h4.600l.7-4M12 9.800V12l1.500 1', scale:'M4.500 5h15v14.500h-15zM8.500 9.500a5 5 0 0 1 7 0L12 13z', trophy:'M8 4.500h8v5a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.500 4.500 3.700 4.600M16 6h3.500c0 3-1.500 4.500-3.700 4.600M12 13.500V17M8.500 19.500h7',
  play:'M8.500 5.500l10 6.500-10 6.500z', send:'M12 19V5.500M6 11l6-6 6 6',
  bar:'M1.5 12H3M21 12h1.5M9 12h6M5.5 6h3.5v12H5.5zM15 6h3.5v12H15zM3 9h2.5v6H3zM18.5 9H21v6h-2.5z', clock:'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 7.500V12l3 2', move:'M4 12h15M14 7l5 5-5 5', undo:'M5 9h9a5 5 0 0 1 0 10H9M5 9l4-4M5 9l4 4', info:'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 11v5M12 8h.01',
  football:'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 8.300l3.600 2.600-1.400 4.200H9.800l-1.400-4.200zM12 8.300V3.600M15.600 10.900l4.600-1.400M14.200 15.100l2.700 3.900M9.800 15.100L7.100 19M8.400 10.900L3.800 9.500',
  padel:'M10 9m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12.800 14.300L16.500 20.500M8 7.500h.01M12 7.500h.01M10 10h.01M8 12h.01M12 12h.01M19 6.500m-1.700 0a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0-3.400 0',
  running:'M15 4.500m-1.800 0a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0M6 10.500l3.500-3 4 1.500-3 5 3.500 2.500-1 5M10.500 14l-2 3H4.500M13.500 9l2.500 3h3.500', walking:'M12.500 4.500m-1.800 0a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0M9 11l3-2.500 1.500 6L16 21M12 14.500L9 21M13 9.500l1.800 2.500 2.700 1',
  cycling:'M6 16m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M18 16m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M6 16l3.500-7h6L18 16M9.500 9l4 7M8 9h3M15.500 9V6.500H18', swimming:'M3 18c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0M5 14l6-3.500L8.500 7l5-2M11 10.500l4.500 3.500M18 9.500m-1.800 0a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0',
  basketball:'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 3.500v17M3.500 12h17M6 6c3.200 3.500 3.200 8.500 0 12M18 6c-3.200 3.500-3.200 8.500 0 12', tennis:'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M5.500 6.500c4.500 1.500 6 6.500 4 13M18.500 17.500c-4.500-1.500-6-6.500-4-13',
  volleyball:'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 12c0-4 1-6.500 3.500-8M12 12c3.500 2 6 2.500 8.500 1M12 12c-3.500 2-5 4-5.500 6.500', boxing:'M7 14V8.500C7 6 9 4.500 12 4.500s5.500 1.500 5.500 4.500c0 2-1 3.500-1.500 5zM7 10H5.500a2 2 0 0 0 0 4H7M7.500 14h8.500v5H7.500z', yoga:'M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 8v6M5 13l7-4 7 4M4.500 19c3 0 5-1.500 7.500-4.500 2.500 3 4.500 4.500 7.500 4.500z',
  other:'M13 3.500L5.500 13.500H11L10 20.500l8-10.500h-5.500z', gym:'M1.5 12H3M21 12h1.5M9 12h6M5.5 6h3.5v12H5.5zM15 6h3.5v12H15zM3 9h2.5v6H3zM18.5 9H21v6h-2.5z',
};
// Second layer for each icon: soft fills (A) and solid details (B).
const ring = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0-${2*r} 0`;
const A = {gym:'M5.5 6h3.5v12H5.5zM15 6h3.5v12H15z',bar:'M5.5 6h3.5v12H5.5zM15 6h3.5v12H15z',football:ring(12,12,8.5),padel:ring(10,9,6),running:'M9.5 7.5l4 1.5-3 5-2.500-2z',cycling:ring(6,16,3.5)+ring(18,16,3.5),swimming:'M3 18c1.5-1.3 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0v3H3z',
  basketball:'M12 3.500a8.500 8.500 0 0 0 0 17z',tennis:'M5.500 6.500c4.500 1.500 6 6.500 4 13C13 21 16.500 20 18.500 17.500c-4.500-1.500-6-6.500-4-13C11 3 7.500 4 5.500 6.500z',volleyball:'M12 12c0-4 1-6.500 3.500-8A8.500 8.500 0 0 1 20.500 13C18 14.500 15.500 14 12 12z',boxing:'M7 14V8.500C7 6 9 4.500 12 4.500s5.500 1.500 5.500 4.500c0 2-1 3.500-1.500 5z',yoga:'M4.500 19c3 0 5-1.500 7.500-4.500 2.500 3 4.500 4.500 7.500 4.500z',other:'M13 3.500L5.500 13.500H11L10 20.500l8-10.500h-5.500z',
  flame:'M12 21c-4 0-6.500-2.600-6.500-6.200 0-4.300 4.200-5.800 4.800-11.300 3.400 1.700 4 4.400 3.800 6.600 1-.4 1.600-1.300 1.800-2.300 1.900 2 2.600 4.400 2.600 6.800C18.500 18.400 16 21 12 21z',watch:ring(12,12,5),scale:'M4.500 5h15v14.500h-15z',trophy:'M8 4.500h8v5a4 4 0 0 1-8 0z',trash:'M7 7l.8 12.500h8.400L17 7z',clock:ring(12,12,8),play:'M8.500 5.500l10 6.500-10 6.500z'};
const B = {football:'M12 8.300l3.600 2.600-1.400 4.200H9.800l-1.400-4.200z',padel:ring(19,6.5,1.7),running:ring(15,4.5,1.8),walking:ring(12.5,4.5,1.8),swimming:ring(18,9.5,1.8),boxing:'M7.500 16h8.500v3H7.500z',yoga:ring(12,5,2),flame:'M12 19c-1.800 0-2.900-1.100-2.900-2.700 0-1.700 1.800-2.500 2.600-4.300 1.900 1 3.200 2.700 3.200 4.400C14.900 18 13.800 19 12 19z',scale:'M8.500 9.500a5 5 0 0 1 7 0L12 13z',play:'M8.500 5.500l10 6.500-10 6.500z'};
const T = {gym:'rotate(-38 12 12)',bar:'rotate(-38 12 12)'};
export const Icon = ({n,s = 24}) => html`<svg class="ic" width=${s} height=${s} viewBox="0 0 24 24" aria-hidden="true"><g transform=${T[n]}>${A[n] && html`<path class="ia" d=${A[n]}/>`}${B[n] && html`<path class="ib" d=${B[n]}/>`}<path d=${P[n]||P.other}/></g></svg>`;

// Overlays. Each open one owns a history entry, so the phone's back gesture closes it.
// The history depth is reconciled after every change, which keeps quick close-then-open sequences safe.
const stack = []; let seq = 0, depth = (history.state && history.state.o)||0, busy = 0;
const live = () => stack.filter(o => !o.out);
const drop = o => { o.out = true; poke(); setTimeout(() => { const i = stack.indexOf(o); if (i>=0) stack.splice(i,1); poke(); },matchMedia('(prefers-reduced-motion:reduce)').matches?0:210); };
const settle = () => { if (busy) return; const want = live().length;
  if (want>depth) while (depth<want) history.pushState({o:++depth},''); else if (want<depth) { const d = want-depth; depth = want; busy = setTimeout(() => { busy = 0; settle(); },500); history.go(d); } };
const later = () => setTimeout(settle,0); later();
export function open(comp,props = {},full) { stack.push({id:++seq,comp,props,full}); poke(); later(); }
export function swap(comp,props = {},full) { const t = live().pop(); if (!t) return open(comp,props,full); stack.splice(stack.indexOf(t),1,{id:++seq,comp,props,full}); poke(); later(); }
export function close() { const t = live().pop(); if (t) { drop(t); later(); } }
export const useNarrow = () => { const q = '(max-width:699px)', [n,set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener('change',f); return () => m.removeEventListener('change',f); },[]); return n; };
export const topIs = c => { const t = live().pop(); return !!t && t.comp===c; };
addEventListener('popstate',e => { depth = (e.state && e.state.o)||0; if (busy) { clearTimeout(busy); busy = 0; return later(); } while (live().length>depth) drop(live().pop()); later(); });
addEventListener('keydown',e => { if (e.key==='Escape' && live().length) { e.preventDefault(); close(); } });

export function Overlays() {
  const n = live().length; useEffect(() => { document.documentElement.classList.toggle('lock',n>0); },[n]);
  return stack.map(o => html`<${o.full?Full:Layer} key=${o.id} o=${o}/>`);
}
const useTrap = ref => useEffect(() => { const back = document.activeElement, el = ref.current; el.focus({preventScroll:true});
  const k = e => { if (e.key!=='Tab') return; const f = [...el.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => !x.disabled && x.getClientRects().length); if (!f.length) return;
    const a = f[0], z = f[f.length-1]; if (e.shiftKey && (document.activeElement===a || document.activeElement===el)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement===z) { e.preventDefault(); a.focus(); } };
  el.addEventListener('keydown',k); return () => { el.removeEventListener('keydown',k); back && back.isConnected && back.focus && back.focus({preventScroll:true}); }; },[]);
const Full = ({o}) => { const r = useRef(); useTrap(r); return html`<div ref=${r} tabindex="-1" role="dialog" aria-modal="true" aria-label=${o.props.label||'Workout'} class=${'full'+(o.out?' out':'')}><${o.comp} ...${o.props}/></div>`; };
const Layer = ({o}) => { const r = useRef(), g = useRef(null); useTrap(r);
  const down = e => { if (e.target.closest('button,input')) return; g.current = {y:e.clientY,d:0,t:Date.now()}; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { if (!g.current) return; g.current.d = Math.max(0,e.clientY-g.current.y); r.current.style.transition = 'none'; r.current.style.transform = `translateY(${g.current.d}px)`; };
  const up = () => { const s = g.current; if (!s) return; g.current = null; r.current.style.transition = ''; if (s.d>110 || (s.d>30 && s.d/(Date.now()-s.t)>.6)) { r.current.style.transform = 'translateY(100%)'; close(); } else r.current.style.transform = ''; };
  return html`<div class=${'layer'+(o.out?' out':'')}><div class="shade" onClick=${close}></div>
    <section ref=${r} class=${'sheet'+(o.props.tall?' tall':'')} tabindex="-1" role="dialog" aria-modal="true" aria-label=${o.props.title||'Details'}>
      <header onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}><i class="grab"></i><h2>${o.props.title}</h2><button class="round" aria-label="Close" onClick=${close}><${Icon} n="x"/></button></header>
      <div class="inside"><${o.comp} ...${o.props}/></div></section></div>`; };

let note = null, noteT = 0;
export function toast(text,label,fn) { clearTimeout(noteT); note = {text,label,fn,k:++seq}; noteT = setTimeout(() => { note = null; poke(); },label?6500:3200); poke(); }
export const Toast = () => html`<div class="toastbox" role="status" aria-live="polite">${note && html`<div class="toast" key=${note.k}><span>${note.text}</span>${note.label && html`<button onClick=${() => { const f = note.fn; note = null; f(); poke(); }}>${note.label}</button>`}</div>`}</div>`;

const Confirm = ({text,yes,fn,bad}) => html`<p>${text}</p><div class="row two"><button class="btn quiet" onClick=${close}>Cancel</button><button class=${'btn'+(bad?' bad':'')} onClick=${() => { close(); fn(); }}>${yes}</button></div>`;
export const ask = (title,text,yes,fn,bad = true) => open(Confirm,{title,text,yes,fn,bad});

export const Seg = ({value,options,set,label}) => html`<div class="seg" role="group" aria-label=${label}>${options.map(([k,n]) => html`<button type="button" key=${k} aria-pressed=${k===value} onClick=${() => set(k)}>${n}</button>`)}</div>`;
export const Step = ({value,set,by = 1,min = 0,max = 999,fmt = x => x,label}) => html`<div class="step" role="group" aria-label=${label}><button aria-label=${'Less '+label} disabled=${value<=min} onClick=${() => set(Math.max(min,value-by))}>−</button><b aria-live="polite">${fmt(value)}</b><button aria-label=${'More '+label} disabled=${value>=max} onClick=${() => set(Math.min(max,value+by))}>+</button></div>`;
export const Bar = ({v,of,label,kind = ''}) => html`<div class=${'meter '+kind} role="img" aria-label=${label}><i style=${`width:${Math.max(0,Math.min(100,of?v/of*100:0))}%`}></i></div>`;
export const Num = ({id,value,set,label,unit,ph,dec = true}) => { const [t,setT] = useState(value??''); const ref = useRef();
  useEffect(() => { if (document.activeElement!==ref.current) setT(value??''); },[value]);
  return html`<label class="field" for=${id}><span>${label}</span><div class="inp"><input ref=${ref} id=${id} type="text" inputmode=${dec?'decimal':'numeric'} autocomplete="off" placeholder=${ph||''} value=${t} onInput=${e => { const s = e.target.value.replace(',','.').replace(/[^\d.]/g,''); e.target.value = s; setT(s); set(s==='' || isNaN(+s) ? null : +s); }}/>${unit && html`<em>${unit}</em>`}</div></label>`; };

// The body map. bands: muscle -> 0..4. Every muscle is a real button for touch, mouse and keyboard.
const near = (e,cb) => { const hit = e.target.closest && e.target.closest('[data-m]'); if (hit) return cb(hit.dataset.m);
  for (const r of [7,13,19]) for (let a = 0; a<8; a++) { const x = document.elementFromPoint(e.clientX+r*Math.cos(a*Math.PI/4),e.clientY+r*Math.sin(a*Math.PI/4)); const g = x && x.closest && x.closest('[data-m]'); if (g && e.currentTarget.contains(g)) return cb(g.dataset.m); } };
export function BodyMap({figure = 'm',bands = {},sel,pick,say = () => '',mini,sides = ['front','back'],label}) {
  return html`<div class=${'map'+(mini?' mini':'')+(sel?' has':'')} role=${pick?'group':'img'} aria-label=${label||'Body map'}>${sides.map(side => { const parts = BODY[figure][side];
    return html`<svg key=${side+figure} viewBox=${BOX[figure][side]} aria-hidden=${pick?undefined:'true'} onClick=${pick && (e => near(e,pick))}>
      ${['_','_hair'].map(k => parts[k] && html`<g class=${k==='_'?'skin':'hair'}>${parts[k].map((d,i) => html`<path key=${i} d=${d}/>`)}</g>`)}
      ${MIDS.filter(m => parts[m]).map(m => html`<g key=${m} data-m=${m} class=${'mu b'+(bands[m]||0)+(sel===m?' on':'')} role=${pick?'button':undefined} tabindex=${pick?0:undefined} aria-label=${pick?MUSCLES[m].n+' '+say(m):undefined}
        onKeyDown=${pick && (e => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); pick(m); } })}>${parts[m].map((d,i) => html`<path key=${i} d=${d}/>`)}</g>`)}</svg>`; })}</div>`;
}
// Thin progress ring, and concentric dotted rings for the weekly goals.
export const Ring = ({v,of,size = 72,w = 5,children,label}) => { const r = (size-w)/2, c = 2*Math.PI*r, p = Math.max(0,Math.min(1,of?v/of:0)); return html`<div class="ring0" style=${`width:${size}px;height:${size}px`} role="img" aria-label=${label}><svg width=${size} height=${size} aria-hidden="true"><circle cx=${size/2} cy=${size/2} r=${r} fill="none" stroke="var(--m0)" stroke-width=${w}/><circle class="arc" cx=${size/2} cy=${size/2} r=${r} fill="none" stroke="var(--m4)" stroke-width=${w} stroke-linecap="round" stroke-dasharray=${c} stroke-dashoffset=${c*(1-p)} opacity=${p?1:0} transform=${`rotate(-90 ${size/2} ${size/2})`}/></svg><div>${children}</div></div>`; };
export const DotRings = ({rows}) => html`<svg class="dots" viewBox="-60 -60 120 120" aria-hidden="true">${rows.map((x,k) => { const R = 54-k*14, n = 42-k*10, on = Math.round(Math.min(1,x.of?x.v/x.of:0)*n); return Array.from({length:n},(_,i) => { const a = i/n*2*Math.PI-Math.PI/2; return html`<circle key=${k+'-'+i} cx=${(R*Math.cos(a)).toFixed(2)} cy=${(R*Math.sin(a)).toFixed(2)} r="2.7" fill=${i<on?x.c:'var(--m0)'} style=${`transition-delay:${i*9}ms`}/>`; }); })}</svg>`;
export const Scale = () => html`<div class="scale" aria-hidden="true"><span>Untrained</span><i class="b0"></i><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i><span>Covered</span></div>`;
export const Empty = ({title,text,children}) => html`<div class="empty"><h3>${title}</h3><p>${text}</p>${children}</div>`;
