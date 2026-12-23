// Menu icons that draw your own numbers, so the menu doubles as a tiny dashboard.
import {html} from './ui.js';
import {get} from './store.js';
import {MIDS} from './data.js';
import * as C from './calc.js';

// A bat that fills from the bottom up as you cover more muscles.
const BAT = 'M7.02 5.5A4 4.58 0 0 0 11.01 10.08H11.6V5.5A4.62 4.62 0 0 0 20.4 5.5V10.08H20.99A4 4.58 0 0 0 24.98 5.5 5.97 5.97 0 0 1 30.97 11.5V12.4L30.32 13.07A4.17 4.58 0 0 0 26.16 17.65H25.4A4.87 4.87 0 0 0 20.52 22.5C20.52 23.7 19.9 24.1 19.4 24.46L16 26.46 12.6 24.46C12.1 24.1 11.48 23.7 11.48 22.5A4.87 4.87 0 0 0 6.6 17.65H5.84A4.17 4.58 0 0 0 1.68 13.07L1.03 12.4V11.5A5.97 5.97 0 0 1 7.02 5.5Z';
export const Bat = ({p = 1,id = 'batfill'}) => html`<path class="dim" d=${BAT}/><clipPath id=${id}><rect class="rise" x="0" y="0" width="32" height="34" style=${`transform:translateY(${26.5-p*21}px)`}/></clipPath><path class="lit" clip-path=${`url(#${id})`} d=${BAT}/>`;
function Home({S,t}) {
  const cov = C.coverage(S,S.mapDays==='week'?C.monday(t):C.add(t,-6),t); return html`<${Bat} p=${MIDS.reduce((a,m) => a+Math.min(1,(cov[m]||0)/C.target(S,m)),0)/MIDS.length}/>`;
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
// A lifter whose bar lights up from the middle as you reach this week's gym goal.
const BAR = 'M2.7 18.05H29.3M2.7 15.44V20.55M29.3 15.44V20.55';
function Me({S,t}) {
  const p = Math.min(1,C.sessions(S,C.monday(t),t)/Math.max(1,S.goals.gym));
  return html`<circle class="head" cx="16" cy="4.9" r="3.9"/><path class="line" d="M6.23 17.2A9.77 6.84 0 0 1 25.77 17.2M13.83 10.8V18C13.83 23 13.3 26 12.47 29.8H9.6M18.17 10.8V18C18.17 23 18.7 26 19.53 29.8H22.4"/><path class="line" d=${BAR}/><clipPath id="barfill"><rect class="wide" x="0" y="12" width="32" height="12" style=${`transform:scaleX(${p})`}/></clipPath><path class="line on" clip-path="url(#barfill)" d=${BAR}/>`;
}
export const Exit = () => html`<svg class="nv" viewBox="0 0 32 32" aria-hidden="true"><path class="door" d="M2 2.65H16.67V14.86H11.07V17.39H16.67V29.4H2Z"/><path class="way" d="M16.67 16.12H28M23.6 11.3L28.4 16.12 23.6 20.95"/></svg>`;
const SET = {home:Home,week:Week,progress:Progress,me:Me};
export const NavIcon = ({n}) => { const S = get(), t = C.today(); return html`<svg class="nv" viewBox="0 0 32 32" aria-hidden="true"><${SET[n]} S=${S} t=${t}/></svg>`; };
// The log button is a kettlebell.
export const Kettle = () => html`<svg class="kb" viewBox="0 0 44 50" aria-hidden="true"><defs><radialGradient id="kb1" cx=".34" cy=".26" r=".85"><stop style="stop-color:var(--k1)"/><stop offset=".34" style="stop-color:var(--k2)"/><stop offset=".7" style="stop-color:var(--k3)"/><stop offset="1" style="stop-color:var(--k4)"/></radialGradient></defs>
  <path d="M13.5 20.5C8.5 9 12 3.5 22 3.5S35.5 9 30.5 20.5" fill="none" stroke="var(--k3)" stroke-width="5.2" stroke-linecap="round"/><path d="M22 14.5C32 14.5 38.5 21.5 38.5 30.5 38.5 36.5 35.8 41.5 32 45.2 31 46.2 29.9 46.5 28.5 46.5H15.5C14.1 46.5 13 46.2 12 45.2 8.2 41.5 5.5 36.5 5.5 30.5 5.5 21.5 12 14.5 22 14.5Z" fill="url(#kb1)"/><path d="M22 24V38M15 31H29" fill="none" stroke="var(--onorb)" stroke-width="3" stroke-linecap="round"/></svg>`;
