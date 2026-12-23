// Draws the app icons from js/logo.js. Usage: node tools/make-icons.cjs (needs Playwright)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const R=path.join(__dirname,'..');
(async()=>{const src=fs.readFileSync(R+'/js/logo.js','utf8').replace(/^import .*$/m,'const html=()=>null;');const {PIECES,defs}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
// w is how much of the square the mark fills. r is the corner radius.
const svg=(w,r)=>{const S=1456/w,x=802-S/2,y=692-S/2;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x,y,S,S].map(v=>Math.round(v)).join(' ')}"><defs>${defs()}<linearGradient id="wf-bg" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#24497A"/><stop offset=".5" stop-color="#15294A"/><stop offset="1" stop-color="#0C1523"/></linearGradient></defs><rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(S)}" height="${Math.round(S)}" rx="${Math.round(S*r)}" fill="url(#wf-bg)"/>${['l','r','m'].map(k=>`<path fill="url(#wf-${k==='m'?'a':'b'})" d="${PIECES[k]}"/>`).join('')}</svg>`;};
fs.writeFileSync(R+'/icons/icon.svg',svg(.8,.22));const b=await chromium.launch();
for(const [n,s,w,r] of [['icon-192',192,.8,.22],['icon-512',512,.8,.22],['icon-180',180,.76,0],['maskable-512',512,.6,0]]){const g=await b.newPage({viewport:{width:s,height:s}});await g.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>`+svg(w,r));await g.screenshot({path:`${R}/icons/${n}.png`,omitBackground:true});}
await b.close();})();
