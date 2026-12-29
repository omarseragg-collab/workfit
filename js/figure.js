// "Your figure" on Me: the body drawing reshaped from height and weight, plus the two boxes under it.
// The shape is a friendly sketch, not a health score. Never show BMI or judge a body here: messages talk about progress only.
import {html,useState,useEffect,useRef,Icon,Seg,Step,open,close,toast} from './ui.js';
import {get,mut} from './store.js';
import {BODY} from './body.js';
import * as C from './calc.js';

// Landmarks of the front artwork: middle line, crown, soles, half shoulder width, arm line, heights of shoulder, waist and hip, and the build it was drawn with.
const ART = {m:{cx:364,top:96,sole:1335,sh:128,ax:236,ay:350,as:.323,y:[250,330,430,590,720,950,1080,1250],b:23.5},f:{cx:320,top:28,sole:1388,sh:122,ax:198,ay:330,as:.37,y:[235,310,410,540,660,960,1130,1310],b:21.5}};
const NUMS = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi, TAKE = {m:2,l:2,h:1,v:1,c:6,q:4,a:7,z:0};
const numbers = (c,s) => { if (c.toLowerCase()!=='a') return (s.match(NUMS)||[]).map(Number);   // arc flags may be glued to the next number
  const out = []; let r = s; const eat = re => { const m = r.match(re); r = r.slice(m[0].length); out.push(+m[1]); }, n = /^[\s,]*([+-]?(?:\d+\.?\d*|\.\d+))/, f = /^[\s,]*([01])/;
  while (/\d/.test(r)) [n,n,n,f,f,n,n].forEach(eat); return out; };
// Path text to absolute segments: [command, numbers]. Only x moves later, so h becomes a plain line.
function read(d) {
  const out = []; let x = 0, y = 0, sx = 0, sy = 0;
  for (const [,c0,s] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) { let c = c0.toLowerCase(); const rel = c===c0, v = numbers(c,s), n = TAKE[c];
    if (c==='z') { out.push(['Z',[]]); x = sx; y = sy; continue; }
    for (let i = 0; i<v.length; i += n) { const a = v.slice(i,i+n), ox = rel?x:0, oy = rel?y:0;
      if (c==='h') { x = a[0]+ox; out.push(['L',[x,y]]); continue; } if (c==='v') { y = a[0]+oy; out.push(['L',[x,y]]); continue; }
      if (c==='a') { x = a[5]+ox; y = a[6]+oy; out.push(['A',[a[0],a[1],a[2],a[3],a[4],x,y]]); continue; }
      for (let k = 0; k<n; k += 2) { a[k] += ox; a[k+1] += oy; } x = a[n-2]; y = a[n-1]; out.push([c.toUpperCase(),a]); if (c==='m') { sx = x; sy = y; c = 'l'; } } }
  return out; }
const ARM = new Set(['biceps','triceps','forearms']), cache = {};
function parts(fig) {
  if (cache[fig]) return cache[fig]; const A = ART[fig], o = {mu:[],skin:[],hair:[]};
  for (const [k,list] of Object.entries(BODY[fig].front)) for (const d of list) { const seg = read(d), p = seg.filter(s => s[1].length).map(s => s[1].slice(-2)), mx = p.reduce((a,b) => a+b[0],0)/p.length, my = p.reduce((a,b) => a+b[1],0)/p.length;
    const arm = ARM.has(k) || k==='_' && Math.abs(mx-A.cx)>A.sh*1.05 && my>A.y[2] && my<A.y[5]; o[k==='_'?'skin':k==='_hair'?'hair':'mu'].push({seg,arm:arm?(k==='_'?2:1):k==='delts'?.5:0}); }
  return cache[fig] = o; }
const lerp = (ys,ks,y) => { if (y<=ys[0]) return ks[0]; for (let i = 1; i<ys.length; i++) if (y<=ys[i]) { const t = (y-ys[i-1])/(ys[i]-ys[i-1]), e = t*t*(3-2*t); return ks[i-1]+(ks[i]-ks[i-1])*e; } return ks[ks.length-1]; };
export const buildOf = (cm,kg) => cm && kg ? kg/(cm/100)**2 : null;
const ratio = (fig,b) => b ? Math.max(.76,Math.min(1.42,b/ART[fig].b)) : 1;
function shape(fig,f) {
  const A = ART[fig], lean = f<1, S = f**(lean?1.05:.8), W = f**(lean?1.15:1.05), L = f**(lean?1.2:.95), M = f**(lean?1.65:1.45), ks = [1,S,S,W,L,(1+L)/2,f**.8,1], out = {};
  const move = (x,y,arm) => { const K = lerp(A.y,ks,y); if (!arm) return A.cx+(x-A.cx)*K; const s = x<A.cx?-1:1, line = A.cx+s*(A.cx-A.ax+(y-A.ay)*A.as), k = arm===2?f**.6:arm===1?M:(S+M)/2; return x+s*A.sh*(S-1)*1.02+(x-line)*(k-1); };
  for (const [k,list] of Object.entries(parts(fig))) out[k] = list.map(p => p.seg.map(([c,v]) => { if (c==='Z') return 'Z'; if (c==='A') return 'A'+[v[0],v[1],v[2],v[3],v[4],move(v[5],v[6],p.arm).toFixed(1),v[6].toFixed(1)].join(' ');
    let s = c; for (let i = 0; i<v.length; i += 2) s += (i?' ':'')+move(v[i],v[i+1],p.arm).toFixed(1)+' '+v[i+1].toFixed(1); return s; }).join('')).join('');
  return out; }
const kept = new Map(), shapeOf = (fig,f) => { const k = fig+f; if (!kept.has(k)) { if (kept.size>6) kept.clear(); const s = shape(fig,f); kept.set(k,s.mu+s.skin+s.hair); } return kept.get(k); };
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// The stage is measured in centimetres times five, so the ruler and the figure always agree.
const U = 5, FLOOR = 1030; let made = 0;
function Stage({fig,cm,kg,ghost,label}) {
  const [id] = useState(() => ++made), root = useRef(), at = useRef(null), A = ART[fig], h = cm||175, tall = Math.max(200,Math.ceil((h+6)/10)*10), want = {f:ratio(fig,buildOf(cm,kg)),h};
  const draw = ({f,h}) => { const r = root.current; if (!r) return; const s = shape(fig,f), k = h*U/(A.sole-A.top); for (const n of ['mu','skin','hair']) r.querySelector('.f-'+n).setAttribute('d',s[n]);
    r.querySelector('.f-body').setAttribute('transform',`translate(330 ${FLOOR}) scale(${k.toFixed(4)}) translate(${-A.cx} ${-A.sole})`); r.querySelector('.f-mark').setAttribute('transform',`translate(0 ${(FLOOR-h*U).toFixed(1)})`); };
  useEffect(() => { const from = at.current || {f:.8,h:want.h*.3,fig}; if (from.fig!==fig || still()) { draw(want); at.current = {...want,fig}; return; }
    let id; const t0 = performance.now(), a = {...from}, tick = t => { const p = Math.min(1,(t-t0)/750), e = 1-(1-p)**3, now = {f:a.f+(want.f-a.f)*e,h:a.h+(want.h-a.h)*e,fig}; draw(now); at.current = now; if (p<1) id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); },[fig,want.f,want.h]);
  const g = ghost && shapeOf(fig,ratio(fig,buildOf(cm,ghost))), k = h*U/(A.sole-A.top);
  return html`<svg ref=${root} class="stage" viewBox=${`0 ${FLOOR-tall*U-14} 590 ${tall*U+74}`} role="img" aria-label=${label}>
    <defs><linearGradient id=${"fg"+id} gradientUnits="userSpaceOnUse" x1=${A.cx-200} y1=${A.top} x2=${A.cx+160} y2=${A.sole}><stop offset="0" class="s1"/><stop offset=".45" class="s2"/><stop offset="1" class="s3"/></linearGradient>
      ${g && html`<mask id=${"fm"+id} maskUnits="userSpaceOnUse" x="-200" y="-100" width="1200" height="1600"><path d=${g} fill="#fff" stroke="#fff" stroke-width="30" stroke-linejoin="round"/><path d=${g} fill="#000" stroke="#000" stroke-width="20" stroke-linejoin="round"/></mask>`}</defs>
    <g class="ruler">${Array.from({length:tall/10+1},(_,i) => { const y = FLOOR-i*10*U, big = i%5===0; return html`<g key=${i}><path d=${`M0 ${y}h${big?34:18}`}/>${big && i>0 && html`<text x="44" y=${y+14}>${i*10}</text>`}</g>`; })}</g>
    <ellipse class="pad" cx="330" cy=${FLOOR+4} rx="205" ry="34"/><ellipse class="pad in" cx="330" cy=${FLOOR+1} rx="150" ry="22"/>
    ${g && html`<g transform=${`translate(330 ${FLOOR}) scale(${k.toFixed(4)}) translate(${-A.cx} ${-A.sole})`}><rect class="ghost" mask=${`url(#fm${id})`} x="-200" y="-100" width="1200" height="1600"/></g>`}
    <g class="f-body"><path class="f-skin" fill=${`url(#fg${id})`}/><path class="f-hair" fill=${`url(#fg${id})`}/><path class="f-mu" fill=${`url(#fg${id})`}/></g>
    <g class="f-mark"><path d="M0 0H330"/><circle r="9"/></g></svg>`;
}

// Side views on a 120 by 80 board, all drawn as one shape so they can fill from the ground up.
export const THINGS = [
  ['a grand piano',500,'M10 34h78q22 0 22 13v7H10zM30 30 88 4q5-1 4 4l-7 22zM4 40h8v9H4zM18 54h7l-2 22h-4zM92 54h7l-2 22h-4zM56 54h6l-1 22h-4z'],
  ['a small car',1200,'M6 54q0-10 11-12l13-3 14-15q5-5 13-5h17q8 0 13 5l13 14 9 2q7 2 7 10v12h-9a13 13 0 0 0-26 0H45a13 13 0 0 0-26 0H6zM49 38h15V26h-6q-4 0-7 3zM70 26v12h18l-9-9q-3-3-7-3zM32 53a10 10 0 1 0 .1 0zM94 53a10 10 0 1 0 .1 0z'],
  ['an elephant',5000,'M35 22q14-12 36-10 24 1 33 14 8 12 7 30l3 9h-4l-3-8v19H92V60q-12 4-27 1v15H49V56q-6-3-9-8-9 6-12 4-3 9-3 15 0 5 5 4 2 5-3 6-9 0-9-11 0-9 2-18-6-9-3-19 5-11 18-7z'],
  ['a city bus',12000,'M6 18q0-6 6-6h96q6 0 6 6v44h-13a12 12 0 0 0-24 0H45a12 12 0 0 0-24 0H6zM12 20v18h17V20zM34 20v18h17V20zM56 20v18h17V20zM78 20v18h12V20zM95 20v18h13V20zM33 54a9 9 0 1 0 .1 0zM89 54a9 9 0 1 0 .1 0z'],
  ['an airliner',41000,'M2 14h10l13 20h62q20 0 30 10 1 3-4 5-9 4-26 4H70L48 74h-9l12-21H26Q12 52 9 42zM84 40a2.500 2.500 0 1 0 .1 0zM74 40a2.500 2.500 0 1 0 .1 0zM64 40a2.500 2.500 0 1 0 .1 0zM54 40a2.500 2.500 0 1 0 .1 0zM44 40a2.500 2.500 0 1 0 .1 0z'],
  ['a blue whale',130000,'M4 46Q8 24 44 22q30-1 46 14 8 7 13-3Q92 26 94 14q9 0 14 10 5-8 12-7 1 13-9 19-3 24-32 28-8 14-19 13 3-7 3-12Q8 66 4 46zM22 42a2.500 2.500 0 1 0 .1 0z'],
  ['the space station',420000,'M2 14h13v52H2zM18 14h13v52H18zM89 14h13v52H89zM105 14h13v52h-13zM31 37h12v-7h9V18h16v12h9v7h12v6H77v7h-9v12H52V50h-9v-7H31z'],
  ['a moon rocket',2900000,'M60 0q9 9 9 20v8q4 3 4 9v26l9 9v6H70v2H50v-2H38v-6l9-9V37q0-6 4-9v-8q0-11 9-20zM60 14a4 4 0 1 0 .1 0z'],
  ['the Eiffel Tower',10100000,'M58 0h4l2 20h3v4h-2q2 14 7 24h4v5h-1q5 12 14 23h-16q-2-13-13-13T47 76H31q9-11 14-23h-1v-5h4q5-10 7-24h-2v-4h3z']];
export const lifted = S => S.workouts.reduce((a,w) => a+C.volume(w.items),0);

const plural = (n,a) => n+' '+a+(n===1?'':'s'), say = (S,kg) => C.wt(S,kg)+' '+S.profile.unit;
export const tall = (S,cm) => { if (S.profile.unit!=='lb') return Math.round(cm)+' cm'; const i = Math.round(cm/2.54); return `${Math.floor(i/12)}′ ${i%12}″`; };
// A goal that would drop someone below a usual adult weight is never drawn or cheered.
const goalOf = S => { const g = S.goals.weight, h = S.profile.height, w = C.curWeight(S); return g && h && w && !(g<w && buildOf(h,g)<18.5) ? g : null; };
const NAMES = [[20,'Light build'],[23,'Lean build'],[26,'Athletic build'],[30,'Solid build'],[1e9,'Powerful build']];
export function status(S) {
  const t = C.today(), W = S.weights, w = C.curWeight(S), h = S.profile.height, from = C.add(t,-27), gym = C.sessions(S,from,t), sport = C.inRange(S.activities,from,t).length, goal = goalOf(S), run = C.streak(S);
  if (!h || !w) return ['Make it yours',`Add your ${h?'weight':w?'height':'height and weight'} and this figure takes your shape.`];
  const did = [gym && plural(gym,'workout'),sport && plural(sport,'sport session')].filter(Boolean).join(' and ');
  if (goal) { const left = goal-w, dir = Math.sign(goal-W[0].kg), old = [...W].reverse().find(x => x.date<=from) || W[0], d = w-old.kg, wk = Math.max(1,Math.round(C.diff(old.date,W[W.length-1].date)/7)), k = v => say(S,Math.abs(v));
    if (Math.abs(left)<.25 || dir && Math.sign(left)!==dir && Math.abs(left)<goal*.02) return ['Goal reached',`You set out for ${say(S,goal)} and got there. Time to pick the next one.`];
    if (wk<=5 && Math.abs(d)>old.kg*.04) return ['A quick change',`${k(d)} in ${plural(wk,'week')}. Slow and steady is easier to keep.`];
    if (Math.sign(d)===Math.sign(left) && Math.abs(d)>=.2) return ['On the right track',`${k(d)} closer in ${plural(wk,'week')}, ${k(left)} to go.`];
    if (Math.abs(d)>=.5) return ['A small detour',`${k(d)} the other way lately. One steady week turns it around.`];
    return [gym+sport>=4?'Good start':'Goal set',`${k(left)} to go. Weigh in once a week to see your figure move.`]; }
  if (run>1) return [run+' weeks strong','You keep hitting your gym goal, week after week.'];
  return did ? ['On the move',`${did} in the last 4 weeks.`] : ['Ready when you are','Your first workout starts the story.'];
}
export function Figure({weigh,goals}) {
  const S = get(), p = S.profile, dp = p.unit==='lb'?0:1, w = C.curWeight(S), h = p.height, first = S.weights[0], goal = goalOf(S), [pick,setV] = useState('now'), began = first && w && Math.abs(first.kg-w)>=.3, views = [began && ['start','Start '+C.wt(S,first.kg,dp)],w && ['now','Now '+C.wt(S,w,dp)],goal && ['goal','Goal '+C.wt(S,goal,dp)]].filter(Boolean), v = views.some(x => x[0]===pick)?pick:'now';
  const kg = h && (v==='start'?first.kg:v==='goal'?goal:w), gap = x => say(S,Math.abs(x)), size = () => open(Shape,{title:'Your figure'}), b = h && w && NAMES.find(n => buildOf(h,kg)<n[0])[1];
  const [title,text] = v==='start' ? ['Where you began',`${say(S,first.kg)} on ${C.fmtDate(first.date)}. That is ${gap(w-first.kg)} from today.`] : v==='goal' ? ['Where you are heading',`${say(S,goal)}. That is ${gap(goal-w)} from today.`] : status(S);
  return html`<section class="card fig"><${Stage} fig=${p.figure} cm=${h} kg=${kg} ghost=${v==='now' && goal && Math.abs(goal-w)>=.3?goal:null} label=${h && w?`A figure drawn for ${tall(S,h)} and ${say(S,kg)}`:'A figure waiting for your height and weight'}/>
    <div class="fg"><input id="pname" class="ttl" aria-label="Your name" maxlength="40" placeholder="Your name" value=${p.name} onInput=${e => mut(S => { S.profile.name = e.target.value; })}/>${b && html`<span class="build">${b}</span>`}
      <div class="fsay" key=${v+title} role="status"><h2>${title}</h2><p>${text}</p></div>
      <div class="fnum"><button onClick=${size}><small>Height</small><b>${h?tall(S,h):'Add'}</b></button><button onClick=${weigh}><small>Weight</small><b>${w?say(S,w):'Add'}</b></button></div></div>
    ${h && w && html`<div class="fview">${views.length>1 && html`<${Seg} label="Which figure to show" value=${v} set=${setV} options=${views}/>`}${!S.goals.weight && html`<button class="btn quiet wide" onClick=${goals}>See your goal figure</button>`}</div>`}</section>`;
}
function Shape() {
  const S = get(), p = S.profile, w = C.curWeight(S), [cm,set] = useState(Math.round(p.height||172)), lb = p.unit==='lb';
  return html`<div class="shape"><${Stage} fig=${p.figure} cm=${cm} kg=${w} label=${'Preview at '+tall(S,cm)}/><div><b class="big">${tall(S,cm)}</b><${Step} label="height" value=${cm} by=${lb?2.54:1} min=${120} max=${220} fmt=${v => tall(S,v)} set=${v => set(Math.min(220,Math.max(120,v)))}/>
      <${Seg} label="Figure" value=${p.figure} set=${k => mut(S => { S.profile.figure = k; })} options=${[['m','Male'],['f','Female']]}/></div></div>
    <input class="slide" type="range" aria-label="Height" aria-valuetext=${tall(S,cm)} min="120" max="220" step="1" value=${cm} style=${`--p:${cm-120}%`} onInput=${e => set(+e.target.value)}/>
    <p class="note">The figure is a friendly sketch from your height and weight. It can't see muscle, so it is not a health score.</p>
    <button class="btn wide" onClick=${() => { mut(S => { S.profile.height = Math.round(cm*10)/10; }); close(); toast('Height saved.'); }}>Save height</button>`;
}

const cap = s => s[0].toUpperCase()+s.slice(1), bare = s => s.replace(/^(an?|the) /,'');
const Thing = ({d,p}) => { const [id] = useState(() => 'th'+(++made)), y = 80-76*Math.max(0,Math.min(1,p)); return html`<svg class="thing" viewBox="0 0 120 80" aria-hidden="true"><clipPath id=${id}><rect x="0" y=${y} width="120" height="80"/></clipPath><path class="t0" fill-rule="evenodd" d=${d}/><path class="t1" fill-rule="evenodd" d=${d} clip-path=${`url(#${id})`}/></svg>`; };
const big = (S,kg) => Math.round(C.toU(S,kg)).toLocaleString()+' '+S.profile.unit;
export function LiftTile() {
  const S = get(), t = lifted(S), [n,k,d] = THINGS.find(x => x[1]>t) || THINGS[THINGS.length-1], pc = Math.min(100,Math.floor(t/k*100));
  return html`<button class="ptile lt" onClick=${() => open(Ladder,{title:'Lifted so far',tall:true})}><span class="pt">Lifted so far<${Icon} n="right" s="16"/></span><${Thing} d=${d} p=${t/k}/><b>${big(S,t)}</b><small>${pc}% of ${n}</small></button>`;
}
function Ladder() {
  const S = get(), t = lifted(S), next = THINGS.findIndex(x => x[1]>t);
  return html`<p class="note">Every weight times every rep, from all your workouts: <b>${big(S,t)}</b>.</p><ul class="ladder">${THINGS.map(([n,k,d],i) => html`<li key=${n} class=${i===next?'next1':t>=k?'got':''}><${Thing} d=${d} p=${t/k}/><span><b>${cap(bare(n))}</b><small>${i===next?big(S,k-t)+' to go':'About '+big(S,k)}</small></span>${t>=k && html`<${Icon} n="check" s="20"/>`}</li>`)}</ul>`;
}

let memo = ['',null];
const history = S => { const last = S.workouts[S.workouts.length-1], key = [S.workouts.length,last && last.id,last && C.setCount(last.items),S.goals.gym,S.goals.level,JSON.stringify(S.targets),C.today()].join(); if (memo[0]===key) return memo[1];
  let run = 0, best = 0, full = 0; if (S.workouts.length) for (let m = C.monday(S.workouts[0].date), t = C.today(); m<=t; m = C.add(m,7)) { const e = C.add(m,6); run = C.sessions(S,m,e)>=S.goals.gym?run+1:0; best = Math.max(best,run); if (!full && C.covered(S,C.coverage(S,m,e)).length>=17) full = 1; }
  memo = [key,{best,full}]; return memo[1]; };
export function badges(S) {
  const {best,full} = history(S), gym = S.workouts.filter(w => !w.quick).length, water = Object.values(S.water).filter(n => n>=8).length, row = (k,icon,v,list,name) => list.map(of => ({k:k+of,g:k,icon,v,of,n:name(of)}));
  return [...row('gym','bar',gym,[1,10,25,50,100,200],n => n===1?'First workout':n+' workouts'),...row('sport','football',S.activities.length,[1,25,50,100,250],n => n===1?'First sport session':n+' sport sessions'),
    ...row('run','flame',best,[2,4,8,12],n => n+'-week gym streak'),...row('full','body',full,[1],() => 'Whole body in a week'),...row('water','drop',water,[1,7,30],n => n===1?'First full water day':n+' full water days')]; }
const Medal = ({b,s}) => html`<span class=${'medal'+(b.v>=b.of?' on':'')+(s?' s':'')} style=${`--p:${Math.min(1,b.v/b.of)*360}deg`} aria-hidden="true"><i><${Icon} n=${b.icon} s=${s?16:20}/><em>${b.of}</em></i></span>`;
export function BadgeTile() {
  const all = badges(get()), got = all.filter(b => b.v>=b.of), next = all.filter(b => b.v<b.of).sort((a,b) => b.v/b.of-a.v/a.of)[0], top = Object.values(Object.fromEntries(got.map(b => [b.g,b]))).slice(0,next?2:3);
  return html`<button class="ptile bt" onClick=${() => open(Badges,{title:'Milestones',tall:true})}><span class="pt">Milestones<${Icon} n="right" s="16"/></span><span class="medals">${[...top,next].filter(Boolean).map(b => html`<${Medal} key=${b.k} b=${b} s/>`)}</span><b>${got.length}<i> of ${all.length}</i></b><small>${next?`Next one: ${next.of-next.v} to go`:'You have them all'}</small></button>`;
}
function Badges() {
  return html`<ul class="badges">${badges(get()).map(b => html`<li key=${b.k}><${Medal} b=${b}/><b>${b.n}</b><small>${b.v>=b.of?'Done':`${b.v} of ${b.of}`}</small></li>`)}</ul>`;
}
