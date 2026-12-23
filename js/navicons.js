// Menu icons that draw your own numbers, so the menu doubles as a tiny dashboard.
import {html} from './ui.js';
import {get} from './store.js';
import {MIDS} from './data.js';
import * as C from './calc.js';

// A flexing figure that fills from the feet up as you cover more muscles.
const Pose = () => html`<circle cx="16" cy="6" r="3.4"/><path d="M10.6 11.7Q16 9.9 21.4 11.7L22 14.4Q20.5 17.5 19.9 20.8H12.1Q11.5 17.5 10 14.4Z"/><path class="limb" d="M11.8 13.2L5.9 14.7 6.9 8.6M20.2 13.2L26.1 14.7 25.1 8.6M14.1 21.5L12.9 28.3M17.9 21.5L19.1 28.3"/>`;
function Home({S,t}) {
  const cov = C.coverage(S,S.mapDays==='week'?C.monday(t):C.add(t,-6),t), p = MIDS.reduce((a,m) => a+Math.min(1,(cov[m]||0)/C.target(S,m)),0)/MIDS.length, y = 30.5-p*28.5;
  return html`<g class="dim"><${Pose}/></g><clipPath id="navfill"><rect class="rise" x="0" y="0" width="32" height="34" style=${`transform:translateY(${y}px)`}/></clipPath><g class="lit" clip-path="url(#navfill)"><${Pose}/></g>`;
}
// Today's date inside seven beads, one per day. A bead lights up when you train.
function Week({S,t}) {
  const mon = C.monday(t);
  return html`${Array.from({length:7},(_,i) => { const d = C.add(mon,i), {rows,extra} = C.dayOf(S,d), done = [...rows,...extra].filter(r => r.done), a = (i/7)*2*Math.PI-Math.PI/2, x = 16+14*Math.cos(a), y = 16+14*Math.sin(a);
    return html`<circle key=${i} cx=${x.toFixed(2)} cy=${y.toFixed(2)} r=${done.length?2.6:d===t?2.3:rows.length?1.9:1.2} class=${done.length?(done.some(r => r.kind==='gym')?'lit':'lit2'):d===t?'here':'dim'}/>`; })}<text x="16" y="19.9" text-anchor="middle">${C.parse(t).getDate()}</text>`;
}
// Your last five weeks as plates on a barbell. Bigger plate, more sets.
function Progress({S,t}) {
  const n = [4,3,2,1,0].map(k => C.inRange(S.workouts,C.add(t,-6-7*k),C.add(t,-7*k)).reduce((a,w) => a+C.setCount(w.items),0)), top = Math.max(...n);
  return html`<path class="rod" d="M1.8 16H30.2"/>${n.map((v,i) => { const h = top ? 7+(v/top)**2*20 : 9+i*4; return html`<rect key=${i} class=${!top?'dim':i===4?'lit':'mid'} x=${4+i*5.2} y=${16-h/2} width="3.6" height=${h} rx="1.8"/>`; })}`;
}
// Your initial, ringed by this week's gym goal.
function Me({S,t}) {
  const p = Math.min(1,C.sessions(S,C.monday(t),t)/Math.max(1,S.goals.gym)), c = 2*Math.PI*13, n = S.profile.name.trim()[0];
  return html`<circle class="track" cx="16" cy="16" r="13"/><circle class="arc" cx="16" cy="16" r="13" stroke-dasharray=${c} stroke-dashoffset=${c*(1-p)} opacity=${p?1:0} transform="rotate(-90 16 16)"/>${n ? html`<text class="ini" x="16" y="21.2" text-anchor="middle">${n.toUpperCase()}</text>` : html`<g class="dim2"><circle cx="16" cy="12.8" r="3.5"/><path d="M9.5 22.5C10.2 18.9 12.8 17.5 16 17.5S21.8 18.9 22.5 22.5Q16 26.5 9.5 22.5Z"/></g>`}`;
}
const SET = {home:Home,week:Week,progress:Progress,me:Me};
export const NavIcon = ({n}) => { const S = get(), t = C.today(); return html`<svg class="nv" viewBox="0 0 32 32" aria-hidden="true"><${SET[n]} S=${S} t=${t}/></svg>`; };
// The log button is a kettlebell.
export const Kettle = () => html`<svg class="kb" viewBox="0 0 44 50" aria-hidden="true"><defs><radialGradient id="kb1" cx=".34" cy=".26" r=".85"><stop style="stop-color:var(--k1)"/><stop offset=".34" style="stop-color:var(--k2)"/><stop offset=".7" style="stop-color:var(--k3)"/><stop offset="1" style="stop-color:var(--k4)"/></radialGradient></defs>
  <path d="M13.5 20.5C8.5 9 12 3.5 22 3.5S35.5 9 30.5 20.5" fill="none" stroke="var(--k3)" stroke-width="5.2" stroke-linecap="round"/><path d="M22 14.5C32 14.5 38.5 21.5 38.5 30.5 38.5 36.5 35.8 41.5 32 45.2 31 46.2 29.9 46.5 28.5 46.5H15.5C14.1 46.5 13 46.2 12 45.2 8.2 41.5 5.5 36.5 5.5 30.5 5.5 21.5 12 14.5 22 14.5Z" fill="url(#kb1)"/><path d="M22 24V38M15 31H29" fill="none" stroke="var(--onorb)" stroke-width="3" stroke-linecap="round"/></svg>`;
