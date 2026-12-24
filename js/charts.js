// Small chart set: stacked columns, one line, day grid. Hover, touch and keyboard all read values out.
import {html,useState,useRef,useLayoutEffect} from './ui.js';

const useWidth = () => { const r = useRef(), [w,set] = useState(0); useLayoutEffect(() => { const ro = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width))); ro.observe(r.current); return () => ro.disconnect(); },[]); return [r,w]; };
export function ticks(max,n = 3) { if (!(max>0)) return [0,1]; const raw = max/n, p = 10**Math.floor(Math.log10(raw)), s = [1,2,2.5,5,10].map(k => k*p).find(k => k>=raw); const out = []; for (let v = 0; v<max+s*.999; v += s) out.push(+v.toFixed(6)); return out; }
const range = (lo,hi) => { const pad = (hi-lo)*.15||Math.max(1,hi*.05), a = Math.max(0,lo-pad), b = hi+pad, raw = (b-a)/3, p = 10**Math.floor(Math.log10(raw)), s = [1,2,2.5,5,10].map(k => k*p).find(k => k>=raw), t = []; for (let v = Math.floor(a/s)*s; v<b+s*.5; v += s) t.push(+v.toFixed(6)); return t; };
const Tip = ({x,w,children}) => html`<div class="tip" style=${`left:${Math.max(70,Math.min(w-70,x))}px`}>${children}</div>`;
const useHover = (n,at) => { const [i,set] = useState(null);
  return [i!=null && i<n ? i : null,{onPointerMove:e => set(at(e.clientX-e.currentTarget.getBoundingClientRect().left)),onPointerDown:e => set(at(e.clientX-e.currentTarget.getBoundingClientRect().left)),onPointerLeave:() => set(null),onBlur:() => set(null),
    onKeyDown:e => { const d = e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0; if (d) { e.preventDefault(); set(v => Math.max(0,Math.min(n-1,(v??(d>0?-1:n))+d))); } }}]; };

// data: [{label, tip, v:[a,b]}], keys: [{n, c}]
export function Columns({data,keys,fmt = x => x,axis = fmt,H = 170,goal,title}) {
  const [r,w] = useWidth(), L = 38, B = 22, T = 10, sum = d => d.v.reduce((a,b) => a+b,0), t = ticks(Math.max(...data.map(sum),goal?goal.v:0)), top = t[t.length-1], y = v => T+(H-T-B)*(1-v/top), slot = (w-L)/data.length, bw = Math.min(24,Math.max(3,slot*.62));
  const [i,on] = useHover(data.length,x => Math.max(0,Math.min(data.length-1,Math.floor((x-L)/slot)))), every = Math.ceil(data.length/(w<420?5:8));
  return html`<div class="chart" ref=${r}>${w>0 && html`<svg width=${w} height=${H} tabindex="0" role="img" aria-label=${title+'. Use the arrow keys to read each value.'} ...${on}>
    ${t.map(v => html`<g key=${v}><line class="grid" x1=${L} x2=${w} y1=${y(v)} y2=${y(v)}/><text x=${L-7} y=${y(v)+4} text-anchor="end">${axis(v)}</text></g>`)}
    ${data.map((d,k) => { const x = L+slot*k+(slot-bw)/2; let base = 0; const last = d.v.reduce((a,v,j) => v>0?j:a,-1);
      return html`<g key=${k} opacity=${i==null||i===k?1:.45}>${d.v.map((v,j) => { if (!(v>0)) return null; const y1 = y(base), y0 = y(base+v); base += v; const h = Math.max(1.5,y1-y0-(j===last?0:2)), q = j===last?Math.min(4,h,bw/2):0, tp = y1-h; return html`<path key=${j} fill=${keys[j].c} d=${`M${x} ${y1}V${tp+q}Q${x} ${tp} ${x+q} ${tp}H${x+bw-q}Q${x+bw} ${tp} ${x+bw} ${tp+q}V${y1}Z`}/>`; })}
        ${(data.length-1-k)%every===0 && html`<text x=${x+bw/2} y=${H-5} text-anchor=${k===data.length-1 && data.length>8?'end':'middle'} dx=${k===data.length-1 && data.length>8?bw/2:0}>${d.label}</text>`}</g>`; })}
    ${goal && html`<line class="goal" x1=${L} x2=${w} y1=${y(goal.v)} y2=${y(goal.v)}/><text class="goalt" x=${w} y=${y(goal.v)-6} text-anchor="end">${goal.n}</text>`}</svg>
    ${i!=null && html`<${Tip} x=${L+slot*(i+.5)} w=${w}><small>${data[i].tip}</small>${keys.map((k,j) => html`<div key=${j}><i style=${`background:${k.c}`}></i><b>${fmt(data[i].v[j])}</b> ${k.n}</div>`)}<//>`}`}</div>`;
}
export const Legend = ({keys}) => html`<div class="legend">${keys.map(k => html`<span key=${k.n}><i style=${`background:${k.c}`}></i>${k.n}</span>`)}</div>`;

// data: [{x:number, v, tip}]
export function Line({data,color = 'var(--g)',fmt = x => x,axis = fmt,H = 180,goal,title,plain}) {
  const [r,w] = useWidth(), L = 40, R = 14, B = 22, T = 28, vs = data.map(d => d.v).concat(goal?[goal.v]:[]), t = range(Math.min(...vs),Math.max(...vs)), lo = t[0], hi = t[t.length-1], x0 = data[0].x, x1 = data[data.length-1].x;
  const X = v => data.length<2 ? (L+w-R)/2 : L+(w-L-R)*(v-x0)/((x1-x0)||1), y = v => T+(H-T-B)*(1-(v-lo)/((hi-lo)||1)), pts = data.map(d => [X(d.x),y(d.v)]), z = pts[pts.length-1];
  const [i,on] = useHover(data.length,px => pts.reduce((b,p,k) => Math.abs(p[0]-px)<Math.abs(pts[b][0]-px)?k:b,0)), path = pts.map((p,k) => (k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  return html`<div class="chart" ref=${r}>${w>0 && html`<svg width=${w} height=${H} tabindex="0" role="img" aria-label=${title+'. Use the arrow keys to read each value.'} ...${on}>
    ${t.map(v => html`<g key=${v}><line class="grid" x1=${L} x2=${w} y1=${y(v)} y2=${y(v)}/><text x=${L-7} y=${y(v)+4} text-anchor="end">${axis(v)}</text></g>`)}
    ${goal && html`<line class="goal" x1=${L} x2=${w} y1=${y(goal.v)} y2=${y(goal.v)}/><text class="goalt" x=${L+4} y=${y(goal.v)-6}>${goal.n}</text>`}
    ${data.length>1 && html`<path d=${path+`L${z[0]} ${H-B}L${pts[0][0]} ${H-B}Z`} fill=${color} opacity=".1"/><path d=${path} fill="none" stroke=${color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`}
    ${i!=null && html`<line class="cross" x1=${pts[i][0]} x2=${pts[i][0]} y1=${T} y2=${H-B}/>`}
    ${(i!=null?[i]:[pts.length-1]).map(k => html`<circle key=${k} cx=${pts[k][0]} cy=${pts[k][1]} r="5" fill=${color} class="ring"/>`)}
    ${i==null && !plain && html`<text class="end" x=${Math.min(z[0]+6,w)} y=${z[1]-11} text-anchor="end">${fmt(data[data.length-1].v)}</text>`}
    <text x=${L} y=${H-5}>${data[0].tip}</text>${data.length>1 && html`<text x=${w-2} y=${H-5} text-anchor="end">${data[data.length-1].tip}</text>`}</svg>
    ${i!=null && html`<${Tip} x=${pts[i][0]} w=${w}><small>${data[i].tip}</small><div><b>${fmt(data[i].v)}</b></div>${data[i].more && html`<div>${data[i].more}</div>`}<//>`}`}</div>`;
}

// A small trend line with no axes. Long runs are averaged into 14 steps so the direction is easy to see.
export function Spark({data,color}) {
  const n = 14, l = data.length<=n ? data : Array.from({length:n},(_,i) => data.slice(Math.floor(i*data.length/n),Math.floor((i+1)*data.length/n))).map(g => ({x:g.reduce((a,d) => a+d.x,0)/g.length,v:g.reduce((a,d) => a+d.v,0)/g.length}));
  const vs = l.map(d => d.v), lo = Math.min(...vs), hi = Math.max(...vs), x0 = l[0].x, x1 = l[l.length-1].x, pts = l.map(d => [100*(d.x-x0)/((x1-x0)||1),hi===lo?50:90-80*(d.v-lo)/(hi-lo)]), path = pts.map((p,i) => (i?'L':'M')+p.map(v => v.toFixed(1)).join(' ')).join('');
  return html`<span class="spark" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d=${path+'L100 100L0 100Z'} fill=${color} opacity=".12"/><path d=${path} fill="none" stroke=${color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><i style=${`top:${pts[pts.length-1][1]}%;background:${color}`}></i></span>`;
}

// cells: [{date, k:0 rest | 1 gym | 2 sport | 3 both, tip}] starting on a Monday
export function DayGrid({cells,months,title}) {
  const [r,w] = useWidth(), cols = Math.ceil(cells.length/7), s = Math.min(20,(w-26)/cols), [i,set] = useState(null);
  const at = e => { const b = e.currentTarget.getBoundingClientRect(), c = Math.floor((e.clientX-b.left-26)/s), d = Math.floor((e.clientY-b.top-18)/s), k = c*7+d; set(c>=0 && d>=0 && d<7 && cells[k] ? k : null); };
  const key = e => { const d = {ArrowRight:7,ArrowLeft:-7,ArrowDown:1,ArrowUp:-1}[e.key]; if (d) { e.preventDefault(); set(v => Math.max(0,Math.min(cells.length-1,(v??cells.length-1-d)+d))); } };
  return html`<div class="chart" ref=${r}>${w>0 && html`<svg width=${w} height=${s*7+20} tabindex="0" role="img" aria-label=${title+'. Use the arrow keys to read each day.'} onPointerMove=${at} onPointerDown=${at} onPointerLeave=${() => set(null)} onBlur=${() => set(null)} onKeyDown=${key}>
    ${['M','','W','','F','',''].map((d,k) => d && html`<text key=${k} x="0" y=${18+s*k+s/2+4}>${d}</text>`)}${months.map(m => html`<text key=${m.c} x=${26+m.c*s} y="11">${m.n}</text>`)}
    ${cells.map((c,k) => { const x = 26+Math.floor(k/7)*s+1, y = 18+(k%7)*s+1, z = s-2, q = Math.min(4,z/4);
      return html`<g key=${k} class=${i===k?'lit':''}><rect x=${x} y=${y} width=${z} height=${z} rx=${q} fill=${c.k===0?'var(--m0)':c.k===2?'var(--sport)':'var(--g)'} opacity=${c.k===0?.55:1}/>${c.k===3 && html`<path d=${`M${x+z} ${y+q}V${y+z-q}Q${x+z} ${y+z} ${x+z-q} ${y+z}H${x+q}Z`} fill="var(--sport)" stroke="var(--solid)" stroke-width="1"/>`}</g>`; })}</svg>
    ${i!=null && html`<${Tip} x=${26+Math.floor(i/7)*s+s/2} w=${w}><small>${cells[i].tip[0]}</small><div>${cells[i].tip[1]}</div><//>`}`}</div>`;
}
