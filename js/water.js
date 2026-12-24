// Water: a glass that fills one step at a time. Plus pours, minus drinks, eight glasses fill it to the top.
// The surface is a row of springs, so it splashes and settles by itself. It stops drawing once it is still.
import {html,useEffect,useRef} from './ui.js';
import {get,mut} from './store.js';
import {today} from './calc.js';

export const GLASSES = 8;
const N = 36, CX = 60, TOP = 44, BASE = 164, FLOOR = 157, RT = 45, RB = 33, FULL = 54, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const rx = y => RB+(RT-RB)*(BASE-y)/(BASE-TOP), lerp = (a,b,f) => a+(b-a)*f, yOf = l => lerp(FLOOR,FULL,l);
let shown = 0; // where the water stood last time, so coming back to Home does not refill the glass

function glass(cv,start) {
  const c = cv.getContext('2d'), h = new Float32Array(N), v = new Float32Array(N), drops = [], bubbles = [];
  const Q = getComputedStyle(cv).getPropertyValue('--water').trim().split(/\s+/); // the theme's water colours
  let level = shown, target = start/GLASSES, raf = 0, last = 0, t = 0, awake = 0, pourAt = -9, pourEnd = -9, shine = -9, party = false, away = false;
  let D = 1; const size = () => { D = Math.min(devicePixelRatio||1,3)*cv.clientWidth/120; cv.width = 120*D; cv.height = 176*D; };
  const wave = (i,back) => { const u = i/(N-1), calm = Math.min(1,Math.max(0,(awake-t)/2)), a = back?h[N-1-i]*.55:h[i]; return Math.max(-9,Math.min(9,a))+calm*(Math.sin(u*5+t*2.3)*.75+Math.sin(u*9-t*3.1)*.4); };
  const kick = (at,f,w = 3) => { for (let i = 0; i<N; i++) v[i] += f*Math.exp(-(((i-at*(N-1))/w)**2)); };
  const hits = () => t>pourAt+.17 && t<pourEnd+.17;
  function step(dt) {
    t += dt; const y = yOf(level);
    if (hits()) { kick(.5+Math.sin(t*31)*.05,26*dt*(6+Math.sin(t*47)*5),2.4); if (Math.random()<dt*34 && level>.04) bubbles.push({x:CX+(Math.random()-.5)*16,y:y+8+Math.random()*Math.min(26,(FLOOR-y)*.7),r:.7+Math.random()*1.7,s:14+Math.random()*20,p:Math.random()*6}); if (Math.random()<dt*22) splash(1,70); }
    const go = t>pourAt+.17?target:Math.min(target,level); level += (go-level)*(1-Math.exp(-dt*4.6)); shown = level;
    for (let i = 0; i<N; i++) { const l = h[i?i-1:0], r = h[i<N-1?i+1:N-1]; v[i] += ((l+r-2*h[i])*900-h[i]*46)*dt; v[i] *= Math.exp(-dt*2.7); }
    let sum = 0; for (let i = 0; i<N; i++) { h[i] += v[i]*dt; sum += h[i]; } sum /= N; for (let i = 0; i<N; i++) h[i] -= sum;
    for (let i = drops.length; i--;) { const d = drops[i]; d.vy += 330*dt; d.x += d.vx*dt; d.y += d.vy*dt; if (d.vy>0 && d.y>y) { if (Math.abs(d.x-CX)<rx(y)) kick((d.x-CX)/rx(y)/2+.5,9,1.6); drops.splice(i,1); } else if (d.y>190) drops.splice(i,1); }
    for (let i = bubbles.length; i--;) { const b = bubbles[i]; b.y -= b.s*dt; b.x += Math.sin(t*5+b.p)*6*dt; if (b.y<y+2) bubbles.splice(i,1); }
    if (party && level>.985) { party = false; shine = t; splash(16,150); kick(.5,-46,5); }
  }
  function splash(n,f) { const y = yOf(level); for (let i = 0; i<n; i++) { const a = (Math.random()-.5)*(n>1?1.1:1.3); drops.push({x:CX+(Math.random()-.5)*(n>1?50:8),y:y-2,vx:Math.sin(a)*f*.42,vy:-Math.cos(a)*f*(.55+Math.random()*.45),r:.9+Math.random()*1.5}); } }
  function edge(back,rev) { const y = yOf(level), r = rx(y), e = r*.15*Math.min(1,level*14); for (let k = 0; k<N; k++) { const i = rev?N-1-k:k, s = i/(N-1)*2-1; c.lineTo(CX+s*r,y+wave(i,back)*Math.min(1,level*9)+(back?-1:1)*e*Math.sqrt(1-s*s)); } }
  const hull = () => { c.beginPath(); c.moveTo(CX-RT,TOP); c.lineTo(CX-RB-.6,BASE-3); c.quadraticCurveTo(CX-RB,BASE+4,CX,BASE+5); c.quadraticCurveTo(CX+RB,BASE+4,CX+RB+.6,BASE-3); c.lineTo(CX+RT,TOP); };
  const grad = (x0,y0,x1,y1,...s) => { const g = c.createLinearGradient(x0,y0,x1,y1); s.forEach(([o,k]) => g.addColorStop(o,k)); return g; };
  function draw() {
    c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,120,176); const y = yOf(level), wet = level>.004, glow = Math.max(0,1-(t-shine)/1.6);
    if (glow && shine>0) { c.save(); c.translate(CX,108); c.scale(1,1.12); const g = c.createRadialGradient(0,0,26,0,0,60); g.addColorStop(0,Q[12]+'bf'); g.addColorStop(.6,Q[12]+'4d'); g.addColorStop(1,Q[12]+'00'); c.globalAlpha = glow; c.fillStyle = g; c.fillRect(-60,-60,120,120); c.restore(); }
    hull(); c.fillStyle = grad(CX-RT,0,CX+RT,0,[0,'#ffffff24'],[.2,'#ffffff0a'],[.75,'#ffffff08'],[1,'#ffffff1f']); c.fill();
    c.beginPath(); c.ellipse(CX,TOP,RT,6.6,0,Math.PI,2*Math.PI); c.strokeStyle = '#dcecff66'; c.lineWidth = 1; c.stroke();
    // the stream falls behind the front of the glass
    const head = Math.min(1,(t-pourAt)/.17), tail = Math.max(0,(t-pourEnd)/.17);
    if (t>=pourAt && tail<1) { const a = lerp(-4,y+3,tail*tail), b = lerp(-4,y+3,head*head), s = k => Math.sin(k*.11-t*30)*.8, w = k => 3.6-1.3*(k+4)/(y+8); c.beginPath(); for (let k = a; k<=b; k += 3) c.lineTo(CX+s(k)-w(k),k); for (let k = b; k>=a; k -= 3) c.lineTo(CX+s(k+9)+w(k),k); c.closePath(); c.fillStyle = grad(CX-4,0,CX+4,0,[0,Q[7]],[.4,Q[8]],[1,Q[9]]); c.fill(); }
    if (wet) {
      c.save(); hull(); c.clip();
      c.beginPath(); edge(false,false); c.lineTo(CX+rx(FLOOR)-1,FLOOR-3); c.quadraticCurveTo(CX+RB-2,FLOOR+3,CX,FLOOR+3.5); c.quadraticCurveTo(CX-RB+2,FLOOR+3,CX-rx(FLOOR)+1,FLOOR-3); c.closePath();
      c.fillStyle = grad(CX-20,FULL,CX+20,FLOOR,[0,Q[0]],[.32,Q[1]],[.7,Q[2]],[1,Q[3]]); c.fill();
      c.save(); c.clip(); const g = c.createRadialGradient(CX+7,FLOOR-4,2,CX+7,FLOOR-4,40); g.addColorStop(0,Q[10]+'8c'); g.addColorStop(1,Q[10]+'00'); c.fillStyle = g; c.fillRect(0,y-12,120,140);
      c.fillStyle = grad(CX-RT,0,CX-RT+26,0,[0,'#ffffff00'],[.45,'#ffffff4d'],[1,'#ffffff00']); c.fillRect(CX-RT,y-12,26,140);
      for (const b of bubbles) { c.beginPath(); c.arc(b.x,b.y,b.r,0,7); c.fillStyle = '#ffffff59'; c.fill(); c.strokeStyle = '#ffffffb3'; c.lineWidth = .5; c.stroke(); } c.restore();
      c.beginPath(); edge(true,false); edge(false,true); c.closePath(); c.fillStyle = grad(CX-RT,0,CX+RT,0,[0,Q[4]],[.5,Q[5]],[1,Q[6]]); c.fill();
      c.beginPath(); edge(false,false); c.strokeStyle = '#f4fbffcc'; c.lineWidth = 1.1; c.stroke(); c.restore();
    }
    for (const d of drops) { c.beginPath(); c.arc(d.x,d.y,d.r,0,7); c.fillStyle = Q[11]; c.fill(); }
    hull(); c.strokeStyle = grad(0,TOP,0,BASE,[0,'#e8f3ffb3'],[.6,'#cfe3ff73'],[1,'#e8f3ffc2']); c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.ellipse(CX,TOP,RT,6.6,0,0,Math.PI); c.strokeStyle = '#f4faffcc'; c.lineWidth = 1.4; c.stroke();
    c.beginPath(); c.moveTo(CX-RT+8,TOP+15); c.lineTo(CX-RB+4.5,BASE-22); c.strokeStyle = '#ffffff73'; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.moveTo(CX+RT-7,TOP+22); c.lineTo(CX+RT-9.6,TOP+48); c.strokeStyle = '#ffffff4d'; c.lineWidth = 1.7; c.stroke();
    const p = (t-shine-.1)/.8; if (shine>0 && p>0 && p<1) { c.save(); hull(); c.clip(); c.translate(lerp(-30,150,p),0); c.transform(1,0,-.35,1,0,0); c.fillStyle = grad(0,0,34,0,[0,'#ffffff00'],[.5,'#ffffffa6'],[1,'#ffffff00']); c.fillRect(0,0,34,240); c.restore(); }
  }
  const busy = () => t<awake && level>.002 || t<pourEnd+.4 || Math.abs(target-level)>.001 || drops.length || bubbles.length;
  function loop(ms) { let dt = Math.min(.05,(ms-last)/1000||.016); last = ms; for (; dt>0; dt -= 1/120) step(Math.min(dt,1/120)); draw(); raf = busy() && !away?requestAnimationFrame(loop):0; }
  const wake = s => { awake = Math.max(awake,t+s); if (!raf && !away) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const eye = new IntersectionObserver(([e]) => { away = !e.isIntersecting; if (!away) wake(1.5); }); eye.observe(cv);
  const fit = () => { size(); draw(); }; fit(); addEventListener('resize',fit); cv.addEventListener('contextrestored',fit); if (still()) { level = shown = target; draw(); } else wake(3);
  return {
    to(n) { const next = n/GLASSES, up = next>target; target = next; party = up && n===GLASSES; if (still()) { level = shown = target; draw(); return; }
      if (up) { if (t>pourEnd) pourAt = t; pourEnd = t+.5; } else { pourEnd = Math.min(pourEnd,t); for (let i = 0; i<N; i++) v[i] += (i/(N-1)-.5)*95; } wake(5); },
    poke(x) { if (still()) return; kick(x,level>.02?-55:0,3); if (level>.02) splash(3,75); wake(4); },
    stop() { cancelAnimationFrame(raf); eye.disconnect(); removeEventListener('resize',fit); cv.removeEventListener('contextrestored',fit); }
  };
}

export function Water({small}) {
  const t = today(), n = get().water[t]||0, cv = useRef(), g = useRef(), full = n>=GLASSES;
  useEffect(() => { g.current = glass(cv.current,n); return () => g.current.stop(); },[]);
  useEffect(() => { g.current.to(n); },[n]);
  const add = d => { const x = Math.max(0,Math.min(GLASSES,n+d)); if (x===n) return d>0 && g.current.poke(.5); if (navigator.vibrate) navigator.vibrate(x===GLASSES?[14,60,24]:8); mut(S => { S.water[t] = x; }); };
  return html`<section class=${'card water'+(small?' mini':'')} aria-label="Water today"><canvas ref=${cv} aria-hidden="true" onClick=${e => g.current.poke(e.offsetX/e.currentTarget.clientWidth)}/>
    <div class="wt"><p class="wn" aria-live="polite"><b key=${n}>${n}</b><span> of ${GLASSES}${small?'':' glasses'}</span></p>${!small && html`<p class="note">${full?'Target reached.':n?`${GLASSES-n} more to fill it.`:'Your glass is empty.'}</p>`}
      <div class="wb"><button class="dec" aria-label="Remove a glass" disabled=${!n} onClick=${() => add(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12H18"/></svg></button><button class="orb" aria-label="Add a glass" aria-disabled=${full} onClick=${() => add(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500V18.500M5.500 12H18.500"/></svg></button></div></div></section>`;
}
