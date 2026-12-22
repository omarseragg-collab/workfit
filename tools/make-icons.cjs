// Draws the app icons from the body artwork. Usage: node tools/make-icons.cjs (needs Playwright)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const R=path.join(__dirname,'..');
(async()=>{const {BODY}=await import('file://'+R+'/js/body.js');const f=BODY.m.front,c={chest:'#61A8FF',delts:'#8FD3FF',abs:'#3D8BFF',biceps:'#3D8BFF',obliques:'#2F6FD0',traps:'#3D8BFF',triceps:'#2F6FD0'};
const art=Object.keys(c).map(k=>f[k].map(d=>`<path fill="${c[k]}" d="${d}"/>`).join('')).join('');
const svg=(pad,r)=>{const w=440+pad*2;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${362-w/2} ${483-w/2} ${w} ${w}"><rect x="${362-w/2}" y="${483-w/2}" width="${w}" height="${w}" rx="${w*r}" fill="#1C2632"/>${art}</svg>`;};
fs.writeFileSync(R+'/icons/icon.svg',svg(30,.22));const b=await chromium.launch();
for(const [n,s,p,r] of [['icon-192',192,30,.22],['icon-512',512,30,.22],['icon-180',180,40,0],['maskable-512',512,120,0]]){const g=await b.newPage({viewport:{width:s,height:s}});await g.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>`+svg(p,r));await g.screenshot({path:`${R}/icons/${n}.png`,omitBackground:true});}
await b.close();})();
