// "Your player card" on Me: tilts under your finger, flips to show your goals. The level grows with every session.
import {html,useEffect,useRef,useState,Icon,Bar} from './ui.js';
import {get,mut} from './store.js';
import * as C from './calc.js';

const RANK = [[3,'Rookie'],[5,'Regular'],[8,'Contender'],[11,'Athlete'],[15,'Elite'],[1e9,'Legend']];
export const levelOf = n => { const l = Math.max(1,Math.floor(Math.sqrt(n))); return {l,next:(l+1)**2,from:l>1?l*l:0,rank:RANK.find(r => l<r[0])[1]}; };
const short = v => v>=1e6 ? C.num(v/1e6,1)+'M' : v>=1e4 ? Math.round(v/1e3)+'k' : v>=1e3 ? C.num(v/1e3,1)+'k' : String(Math.round(v));
// Low-poly foil, the same look as the sign-up background.
const FOIL = (() => { let q = 11; const r = () => (q = q*16807%2147483647)/2147483647, nx = 5, ny = 8, p = []; for (let y = 0; y<=ny; y++) for (let x = 0; x<=nx; x++) p.push([(x+(x%nx?(r()-.5)*.75:0))*60,(y+(y%ny?(r()-.5)*.75:0))*55]);
  const out = []; for (let y = 0; y<ny; y++) for (let x = 0; x<nx; x++) { const a = p[y*(nx+1)+x], b = p[y*(nx+1)+x+1], c = p[(y+1)*(nx+1)+x], d = p[(y+1)*(nx+1)+x+1]; for (const t of (x+y)%2?[[a,b,c],[b,d,c]]:[[a,b,d],[a,d,c]]) out.push([t.map(v => v.map(n => n.toFixed(0)).join()).join(' '),(.015+r()*r()*.2).toFixed(3)]); } return out; })();
const hex = (r,k) => Array.from({length:6},(_,i) => { const a = Math.PI/3*i-Math.PI/2+(k||0); return [Math.cos(a)*r,Math.sin(a)*r]; }), pt = l => l.map(v => v.map(n => n.toFixed(1)).join()).join(' ');
const Gem = ({n}) => { const o = hex(98), m = hex(66,Math.PI/6), f = []; for (let i = 0; i<6; i++) { const j = (i+1)%6, h = (i+5)%6; f.push([o[i],o[j],m[i]],[o[i],m[i],m[h]]); } return html`<svg class="gem" viewBox="-104 -104 208 208" aria-hidden="true">${f.map((t,i) => html`<polygon key=${i} class=${'g'+i%4} points=${pt(t)}/>`)}<polygon class="gc" points=${pt(m)}/><text y="29">${n}</text></svg>`; };

export function Card({goals,edit}) {
  const S = get(), p = S.profile, gym = S.workouts.length, sport = S.activities.length, n = gym+sport, L = levelOf(n), kg = S.workouts.reduce((a,w) => a+C.volume(w.items),0), run = C.streak(S), days = Object.values(S.fit.days), steps = days.map(d => d.steps).filter(Boolean), fit = steps.length?Math.round(steps.reduce((a,b) => a+b,0)/steps.length):0, best = S.goals.lifts.map(l => ({n:C.exOf(S,l.ex).name.split(' ')[0],v:(C.best(S,l.ex)||{v:0}).v})).filter(x => x.v)[0], mins = S.activities.reduce((a,x) => a+(+x.mins||0),0);
  const box = useRef(), [back,setBack] = useState(false), drag = useRef(null);
  const tilt = (x,y) => { const b = box.current; b.style.setProperty('--x',x.toFixed(3)); b.style.setProperty('--y',y.toFixed(3)); };
  const at = e => { const r = box.current.getBoundingClientRect(); return [Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1))]; };
  const move = e => { if (e.pointerType!=='mouse' && !drag.current) return; if (drag.current) drag.current.far = Math.max(drag.current.far,Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)); box.current.classList.add('held'); tilt(...at(e)); }, rest = () => { drag.current = null; box.current.classList.remove('held'); tilt(0,0); };
  const stats = [[gym,'Workouts'],[sport,'Sport'],run ? [run+(run===1?' wk':' wks'),'Streak'] : best ? [C.wt(S,best.v,0)+' '+p.unit,best.n] : ['0 wks','Streak'],[short(C.toU(S,kg))+' '+p.unit,'Lifted'],[Math.round(mins/60)+' h','Played'],fit?[short(fit),'Steps a day']:[S.weights.length,'Weigh-ins']];
  return html`<div class="cardbox" ref=${box} onPointerDown=${e => { if (e.target.closest('button.in,input')) return; drag.current = {x:e.clientX,y:e.clientY,far:0}; move(e); }} onPointerMove=${move} onPointerUp=${e => { const d = drag.current; if (e.pointerType!=='mouse') rest(); else drag.current = null; if (d && d.far<8) setBack(!back); }} onPointerLeave=${rest} onPointerCancel=${rest}>
    <div class="sway"><div class=${'pcard'+(back?' back':'')}>
      <div class="face front" inert=${back}><svg class="foil" viewBox="0 0 300 440" preserveAspectRatio="none" aria-hidden="true">${FOIL.map(([d,o],i) => html`<polygon key=${i} points=${d} opacity=${o}/>`)}</svg><i class="holo"></i><i class="shine"></i>
        <div class="ctop"><b>Level ${L.l}</b><img src="icons/icon.svg" alt="" width="30" height="30"/></div><${Gem} n=${L.l}/>
        <h2>${p.name.trim()||'You'}</h2><p class="crank">${L.rank}</p>
        <div class="xp" role="img" aria-label=${`${L.next-n} sessions to level ${L.l+1}`}><i style=${`width:${(n-L.from)/(L.next-L.from)*100}%`}></i></div><small>${plural(L.next-n,'session')} to level ${L.l+1}</small>
        <dl>${stats.map(([v,k]) => html`<div key=${k}><dd>${v}</dd><dt>${k}</dt></div>`)}</dl></div>
      <div class="face rear" inert=${!back}><i class="holo"></i><i class="shine"></i><div class="ctop"><input class="cname" aria-label="Your name" maxlength="40" placeholder="Your name" value=${p.name} onInput=${e => mut(S => { S.profile.name = e.target.value; })}/><button class="btn quiet small in" onClick=${edit}>Edit goals</button></div><ul class="goals">${goals}</ul></div>
    </div></div></div>
    <button class="flip" aria-pressed=${back} onClick=${() => setBack(!back)}><${Icon} n="undo" s="16"/>${back?'Show the front':'Flip to see your goals'}</button>`;
}
const plural = (n,a) => n+' '+a+(n===1?'':'s');
