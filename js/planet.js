// "Your planet" on Me: a globe you can spin. Every light is one workout or sport session, in the order they happened.
// It slows down and stops drawing by itself when nobody touches it, so it does not drain the battery.
import {html,useEffect,useRef,useState} from './ui.js';
import {get} from './store.js';
import {SPORTS} from './data.js';
import * as C from './calc.js';

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, TAU = Math.PI*2, REST = 24;
export const sessionsOf = S => [...S.workouts.map(w => ({g:1,date:w.date,at:w.start||0,n:w.name,m:C.mins(w)})),...S.activities.map(a => ({g:0,date:a.date,at:C.parse(a.date).getTime()+72e6,n:(SPORTS[a.sport]||SPORTS.other||{n:'Sport'}).n,m:a.mins}))].sort((a,b) => a.date.localeCompare(b.date) || a.at-b.at);
const gcd = (a,b) => b?gcd(b,a%b):a;
function globe(cv,list,pick,count) {
  const c = cv.getContext('2d'), Q = getComputedStyle(cv).getPropertyValue('--planet').trim().split(/\s+/), n = Math.max(560,Math.ceil(list.length*1.6)); let hop = Math.round(n*.381966); while (gcd(hop,n)!==1) hop++;
  const P = Array.from({length:n},(_,i) => { const y = 1-2*(i+.5)/n, r = Math.sqrt(1-y*y), a = i*2.399963; return [Math.cos(a)*r,y,Math.sin(a)*r]; }), spot = k => ((k+3)*hop)%n, lit = new Map(list.map((s,k) => [spot(k),k]));
  const stars = Array.from({length:34},(_,i) => [(i*.61803)%1,(i*.7548)%1,.5+(i*7%5)/5,i]);
  const dot = (col,soft) => { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32); if (soft) { g.addColorStop(0,'#fff'); g.addColorStop(.16,col); g.addColorStop(.3,col+'88'); g.addColorStop(1,col+'00'); } else { g.addColorStop(0,col); g.addColorStop(.7,col); g.addColorStop(1,col+'00'); } x.fillStyle = g; x.fillRect(0,0,64,64); return s; };
  const faint = dot(Q[3]), glow = [dot(Q[5],1),dot(Q[4],1)], calm = still();
  let W = 0,H = 0,D = 1,R = 0,raf = 0,last = 0,t = 0,touched = 0,yaw = -.6,pitch = .34,vel = calm?0:3.2,shown = calm?list.length:0,drag = null,ball = null,sel = -1,seen = true,flat = [];
  const size = () => { D = Math.min(devicePixelRatio||1,2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W*D; cv.height = H*D; R = Math.min(W*.385,H*.385); bake(); };
  const spin = p => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), x = p[0]*cy+p[2]*sy, z = p[2]*cy-p[0]*sy; return [x,p[1]*cp-z*sp,z*cp+p[1]*sp]; };
  const arc = (a,b,u) => { const d = Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))), s = Math.sin(d)||1, k1 = Math.sin((1-u)*d)/s, k2 = Math.sin(u*d)/s, h = 1+Math.min(.27,d*.17)*Math.sin(Math.PI*u); return [(a[0]*k1+b[0]*k2)*h,(a[1]*k1+b[1]*k2)*h,(a[2]*k1+b[2]*k2)*h]; };
  // The ball itself never changes, so it is painted once and reused for every frame.
  function bake() { ball = document.createElement('canvas'); ball.width = cv.width; ball.height = cv.height; const c = ball.getContext('2d'), X = W/2, Y = H*.5; c.setTransform(D,0,0,D,0,0);
    let g = c.createRadialGradient(X,Y,R*.94,X,Y,R*1.28); g.addColorStop(0,Q[2]+'8c'); g.addColorStop(.28,Q[2]+'38'); g.addColorStop(1,Q[2]+'00'); c.fillStyle = g; c.beginPath(); c.arc(X,Y,R*1.28,0,TAU); c.fill();
    g = c.createRadialGradient(X+R*.42,Y-R*.5,R*.05,X,Y,R*1.02); g.addColorStop(0,Q[0]); g.addColorStop(.75,Q[1]); g.addColorStop(1,Q[1]); c.fillStyle = g; c.beginPath(); c.arc(X,Y,R,0,TAU); c.fill();
    g = c.createRadialGradient(X-R*.09,Y+R*.11,R*.8,X,Y,R); g.addColorStop(0,Q[2]+'00'); g.addColorStop(.6,Q[2]+'26'); g.addColorStop(1,Q[2]+'d8'); c.fillStyle = g; c.beginPath(); c.arc(X,Y,R,0,TAU); c.fill(); }
  function draw() {
    const X = W/2, Y = H*.5; c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,W,H);
    for (const [x,y,s,i] of stars) { const dx = x*W-X, dy = y*H-Y; if (dx*dx+dy*dy<R*R*1.25) continue; c.globalAlpha = .25+.35*(1+Math.sin(t*1.3+i*2))/2; c.drawImage(faint,x*W,y*H,s*2.4,s*2.4); } c.globalAlpha = 1;
    c.drawImage(ball,0,0,W,H);
    flat = []; const front = [];
    for (let i = 0; i<n; i++) { const p = spin(P[i]); if (p[2]<.02) continue; const k = lit.get(i), on = k!==undefined && k<shown; if (on) { front.push([p,k]); continue; } const s = 1.5+p[2]*1.7; c.globalAlpha = .1+p[2]*.5; c.drawImage(faint,X+p[0]*R-s/2,Y+p[1]*R-s/2,s,s); }
    c.globalCompositeOperation = 'lighter';
    const m = Math.floor(shown), from = Math.max(1,m-9); c.lineCap = 'round';
    for (let k = from; k<m; k++) { const a = P[spot(k-1)], b = P[spot(k)], o = (k-from+1)/(m-from), run = (t*.42+k*.37)%1.6; let q = null;
      for (let j = 0; j<=20; j++) { const u = j/20, p = spin(arc(a,b,u)), hid = p[2]<0 && p[0]*p[0]+p[1]*p[1]<1; if (q && !hid) { const near = Math.max(0,1-Math.abs(u-run)*5); c.strokeStyle = Q[6]; c.globalAlpha = (.12+.3*o)*(p[2]<0?.4:1)+near*.55; c.lineWidth = 1+near*1.6; c.beginPath(); c.moveTo(X+q[0]*R,Y+q[1]*R); c.lineTo(X+p[0]*R,Y+p[1]*R); c.stroke(); } q = hid?null:p; } }
    for (const [p,k] of front) { const pop = Math.min(1,Math.max(0,(shown-k)/6)), tw = .88+.12*Math.sin(t*2.1+k*1.7), s = (8+p[2]*17)*(1+(1-pop)*1.6)*(k===sel?1.7:1)*tw; c.globalAlpha = Math.min(1,.25+p[2]*1.1); c.drawImage(glow[list[k].g],X+p[0]*R-s/2,Y+p[1]*R-s/2,s,s); flat.push([X+p[0]*R,Y+p[1]*R,k]); }
    const star = sel>=0?sel:list.length-1; if (star>=0 && shown>=list.length) { const p = spin(P[spot(star)]); if (p[2]>.05) for (const o of [0,.5]) { const f = (t*.6+o)%1; c.globalAlpha = (1-f)*.8; c.strokeStyle = Q[list[star].g?4:5]; c.lineWidth = 1.4; c.beginPath(); c.arc(X+p[0]*R,Y+p[1]*R,4+f*17,0,TAU); c.stroke(); } }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  function frame(now) { raf = 0; const dt = Math.min(.05,(now-(last||now))/1000); last = now; t += dt; const idle = t-touched>REST, cruise = calm||idle?0:.16;
    if (!drag) { vel += (cruise-vel)*(1-Math.exp(-dt*(Math.abs(vel)>.5?1.9:1.1))); yaw += vel*dt; }
    if (shown<list.length && t>.15) { shown = Math.min(list.length,shown+dt*Math.max(14,list.length/1.5)); count && count(Math.round(shown)); } draw();
    if (seen && !document.hidden && !(idle && Math.abs(vel)<.004) && !(calm && !drag && Math.abs(vel)<.004)) raf = requestAnimationFrame(frame); else last = 0; }
  const wake = () => { touched = t; if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const down = e => { drag = {x:e.clientX,y:e.clientY,yaw,pitch,px:e.clientX,at:performance.now(),far:0}; vel = 0; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); wake(); };
  const move = e => { if (!drag) return; const dx = e.clientX-drag.x, dy = e.clientY-drag.y, now = performance.now(), dt = Math.max(8,now-drag.at)/1000; drag.far = Math.max(drag.far,Math.hypot(dx,dy)); yaw = drag.yaw+dx/R; if (e.pointerType==='mouse') pitch = Math.max(-.9,Math.min(.9,drag.pitch+dy/R)); vel = vel*.6+((e.clientX-drag.px)/R/dt)*.4; drag.px = e.clientX; drag.at = now; wake(); };
  const up = e => { if (!drag) return; const d = drag; drag = null; vel = calm?0:Math.max(-9,Math.min(9,vel)); if (d.far<7) { vel = 0; const b = cv.getBoundingClientRect(), x = e.clientX-b.left, y = e.clientY-b.top; let hit = null, best = 30; for (const [a,q,k] of flat) { const r = Math.hypot(a-x,q-y); if (r<best) { best = r; hit = k; } } sel = hit===null?-1:hit; pick(hit===null?null:list[hit]); } wake(); };
  const lost = () => { drag = null; wake(); }, resize = () => { size(); wake(); }; size(); count && count(Math.round(shown));
  const io = new IntersectionObserver(x => { seen = x[0].isIntersecting; wake(); }); io.observe(cv); document.addEventListener('visibilitychange',wake); addEventListener('resize',resize); cv.addEventListener('pointerdown',down); cv.addEventListener('pointermove',move); cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',lost); wake();
  return () => { cancelAnimationFrame(raf); raf = 0; seen = false; io.disconnect(); document.removeEventListener('visibilitychange',wake); removeEventListener('resize',resize); };
}
const plural = (n,a) => n+' '+a+(n===1?'':'s');
export function Planet() {
  const S = get(), list = sessionsOf(S), gym = list.filter(x => x.g).length, cv = useRef(), num = useRef(), [s,pick] = useState(null);
  useEffect(() => globe(cv.current,list,pick,v => { if (num.current) num.current.textContent = v; }),[S.theme,list.length]);
  return html`<div class="planet"><canvas ref=${cv} role="img" aria-label=${`A globe with ${plural(list.length,'light')}, one for each session. ${plural(gym,'workout')} and ${plural(list.length-gym,'sport session')}.`}></canvas></div>
    <div class="pcap" role="status">${s ? html`<p class="pbig" key="s"><b>${s.n}</b></p><p>${C.fmtDate(s.date,{weekday:'long',day:'numeric',month:'long'})}${s.m?', '+C.dur(s.m):''}</p>` : list.length ? html`<p class="pbig" key="n"><b ref=${num}>${list.length}</b> ${list.length===1?'session':'sessions'} so far</p><p class="pkey"><span><i class="kg"></i>${gym} gym</span><span><i class="ks"></i>${list.length-gym} sport</span></p>` : html`<p class="pbig" key="e"><b>Your planet is waiting</b></p><p>Your first workout switches on the first light.</p>`}</div>`;
}
