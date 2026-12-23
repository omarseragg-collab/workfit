// The Workfit mark: three pieces. The colours were measured from the owner's artwork.
import {html} from '../vendor/preact-htm.js';
export const PIECES = {
  m:'M538 165 594 285 802 389 1010 285 1066 165 1418 325 1530 673 1210 565 886 781 802 1165 718 781 394 565 74 673 186 325Z',
  l:'M362 625 670 813 778 1261 546 1037Z',
  r:'M1242 625 934 813 826 1261 1058 1037Z',
};
export const FILLS = {a:[174,341,622,1220,['#D7F0FD','#C4E3FC','#B2D7FB','#A0C9F9','#90BBF8','#80AFF7','#73A0F6']],b:[317,679,625,1340,['#A4CAFA','#92BBF7','#7FA9F6','#6F9BF4','#6490F3','#5985F1','#537CF1']]};
export const defs = () => Object.entries(FILLS).map(([k,[x1,y1,x2,y2,c]]) => `<linearGradient id="wf-${k}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${c.map((h,i) => `<stop offset="${+(i/6).toFixed(3)}" stop-color="${h}"/>`).join('')}</linearGradient>`).join('');
// `on` counts how many pieces have locked into place, from 0 to 3.
export const Logo = ({on = 3}) => html`<svg class="logo" viewBox="-60 40 1724 1360" aria-hidden="true"><defs dangerouslySetInnerHTML=${{__html:defs()}}/>${['l','r','m'].map((k,i) => html`<g key=${k} class=${'pc '+k+(on>i?' in':'')}><g><path fill=${`url(#wf-${k==='m'?'a':'b'})`} d=${PIECES[k]}/></g></g>`)}</svg>`;
