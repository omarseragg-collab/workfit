// "Beast" on Me: a normal guy who grows with every session of the last seven days, and turns into a giant at the weekly goal.
// The body is our own sculpture, stored in guy-model.js at four sizes. It is posed, lit and drawn here with plain WebGL.
import {html,useEffect,useRef,useState} from './ui.js';
import {get} from './store.js';
import * as C from './calc.js';

let B, D; // guy-model.js is only loaded when Me is first opened
const lerp = (a,b,f) => a+(b-a)*f, clamp = (v,a = 0,b = 1) => Math.max(a,Math.min(b,v)), ease = f => f*f*(3-2*f);
let M = null; // unpacked once
function model() {
  if (M) return M; const s = atob(D), u = new Uint8Array(s.length); for (let i = 0; i<s.length; i++) u[i] = s.charCodeAt(i);
  let o = 0; const take = k => u.slice(o,o+=k), {n,t,l} = B, pos = new Int16Array(take(n*3*l*2).buffer), P = []; for (let k = 0; k<l; k++) { const a = new Float32Array(n*3); for (let i = 0; i<n*3; i++) a[i] = pos[k*n*3+i]*B.r/32767; P.push(a); }
  const ao = take(n*l), nn = new Int8Array(take(n*3*l).buffer), bi = take(n*4), bw = take(n*4), f = take(n*5), ix = new Uint16Array(take(t*3*2).buffer); return M = {P,ao,nn,bi,bw,f,ix}; }
// 3x4 matrices, column major by hand: [r00 r10 r20 r01 r11 r21 r02 r12 r22 tx ty tz]
const I = () => [1,0,0,0,1,0,0,0,1,0,0,0];
const mul = (a,b) => { const o = []; for (let c = 0; c<4; c++) for (let r = 0; r<3; r++) o.push(a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]+(c===3?a[9+r]:0)); return o; };
const rot = (x,y,z) => { const a = Math.cos(x),b = Math.sin(x),c = Math.cos(y),d = Math.sin(y),e = Math.cos(z),f = Math.sin(z); return [c*e,c*f,-d, b*d*e-a*f,b*d*f+a*e,b*c, a*d*e+b*f,a*d*f-b*e,a*c, 0,0,0]; }; // Rz Ry Rx
const about = (p,R) => { const m = R.slice(); m[9] = p[0]-(R[0]*p[0]+R[3]*p[1]+R[6]*p[2]); m[10] = p[1]-(R[1]*p[0]+R[4]*p[1]+R[7]*p[2]); m[11] = p[2]-(R[2]*p[0]+R[5]*p[1]+R[8]*p[2]); return m; };
const axis = (u,a) => { const l = Math.hypot(...u), [x,y,z] = u.map(v => v/l), c = Math.cos(a), s = Math.sin(a), t = 1-c; return [t*x*x+c,t*x*y+s*z,t*x*z-s*y, t*x*y-s*z,t*y*y+c,t*y*z+s*x, t*x*z+s*y,t*y*z-s*x,t*z*z+c, 0,0,0]; };
const flip = p => [-p[0],p[1],p[2]];
// m: 0 normal guy .. 1 giant. flex: 0 relaxed .. 1 power pose. br: breathing -1..1
function pose(m,flex,br,sway = 0,bis = 0) {
  const k = clamp(m)*(B.l-1), i = Math.min(B.l-2,Math.floor(k)), f = k-i, J = {}; for (const q in B.j[0]) J[q] = B.j[i][q].map((v,a) => lerp(v,B.j[i+1][q][a],f));
  const big = ease(clamp((m-.45)/.55)), X = [];
  const hunch = lerp(.0,.10,big)+flex*lerp(.16,.24,big), pel = about(J.H.map((v,a) => a?v:0),rot(-hunch*.25+flex*-.04,sway*.06,sway*.03)); pel[10] -= flex*.035*(1+big);
  X[0] = pel; X[1] = mul(pel,about(J.C,rot(hunch+br*.012,-sway*.10,-sway*.045))); X[2] = mul(X[1],about([J.N[0],J.N[1]-.02,J.N[2]],rot(-hunch*.75+flex*.12-br*.006,sway*.22,0)));
  for (const s of [0,1]) { const g = s?-1:1, S = s?flip(J.S):J.S, E = s?flip(J.E):J.E, W = s?flip(J.W):J.W, H = s?flip(J.H):J.H, K = s?flip(J.K):J.K, d = E.map((v,a) => v-S[a]), d2 = W.map((v,a) => v-E[a]);
    const hang = lerp(-.47,-.17,big)+br*.012, down = rot(0,0,g*lerp(lerp(hang,-.02,flex),.86,bis)), fwd = rot(lerp(lerp(.05,.10,big),-.34,flex)*(1-bis),0,0), twist = axis(d,g*lerp(lerp(lerp(.25,.60,big),1.05,flex),-1.42,bis));
    X[3+s] = mul(X[1],about(S,mul(fwd,mul(down,twist)))); const hinge = [d2[1]*1-0,-d2[0],0]; X[5+s] = mul(X[3+s],about(E,axis(hinge,lerp(lerp(lerp(.20,.50,big),1.20,flex),lerp(1.75,1.55,big),bis))));
    const st = lerp(.0,.05,big)+flex*.10; X[7+s] = mul(pel,about(H,rot(flex*-.16+hunch*.25,0,g*st))); X[9+s] = mul(X[7+s],about(K,rot(flex*.26,0,-g*st))); }
  // keep the feet on the floor
  const F = J.F, y = X[9][1]*F[0]+X[9][4]*F[1]+X[9][7]*F[2]+X[9][10]-F[1]; for (const x of X) x[10] -= y; return {X,J}; }
function skin(m,flex,br,out,sway,bis) {
  const {P,ao,nn,bi,bw,ix,f:f4} = model(), {X,J} = pose(m,flex,br,sway,bis), k = clamp(m)*(B.l-1), i = Math.min(B.l-2,Math.floor(k)), f = k-i, a = P[i], b = P[i+1], n = B.n, {p,nr,sn,dy} = out, bul = (flex*.45+bis)*(.010+.030*clamp(m)), H = J.H, KH = J.K.map((v,a) => v-H[a]), kl = Math.hypot(...KH), kd = KH.map(v => v/kl), hem = kl*.66, waist = lerp(1.0,1.035,clamp(m)), top = .105*(1+.32*clamp(m)), enc = v => v<0?0:v>255?255:v;
  for (let v = 0; v<n; v++) { let x = a[v*3]+(b[v*3]-a[v*3])*f, y = a[v*3+1]+(b[v*3+1]-a[v*3+1])*f, z = a[v*3+2]+(b[v*3+2]-a[v*3+2])*f, bc = (f4[v*5+4]-128)/127, ax = x<0?-x:x, q0 = 0,q1 = 0,q2 = 0,h0 = 0,h1 = 0,h2 = 0; const u = (i*n+v)*3, w3 = u+n*3, nx = nn[u]+(nn[w3]-nn[u])*f, ny = nn[u+1]+(nn[w3+1]-nn[u+1])*f, nz = nn[u+2]+(nn[w3+2]-nn[u+2])*f;
    dy[v*4+2] = bi[v*4]>2 && bi[v*4]<7 ? 0 : enc(128+Math.min(waist-y,hem-((ax-H[0])*kd[0]+(y-H[1])*kd[1]+(z-H[2])*kd[2]))/.12*127); dy[v*4+3] = enc(128+(top-y)/.12*127); z += bc*bul;
    for (let c = 0; c<4; c++) { const w = bw[v*4+c]; if (!w) continue; const t = X[bi[v*4+c]]; q0 += w*(t[0]*x+t[3]*y+t[6]*z+t[9]); q1 += w*(t[1]*x+t[4]*y+t[7]*z+t[10]); q2 += w*(t[2]*x+t[5]*y+t[8]*z+t[11]); h0 += w*(t[0]*nx+t[3]*ny+t[6]*nz); h1 += w*(t[1]*nx+t[4]*ny+t[7]*nz); h2 += w*(t[2]*nx+t[5]*ny+t[8]*nz); }
    p[v*3] = q0/255; p[v*3+1] = q1/255; p[v*3+2] = q2/255; const hl = 1/(Math.hypot(h0,h1,h2)||1); sn[v*3] = h0*hl; sn[v*3+1] = h1*hl; sn[v*3+2] = h2*hl; dy[v*4] = ao[i*n+v]+(ao[(i+1)*n+v]-ao[i*n+v])*f; }
  nr.fill(0); for (let t = 0; t<ix.length; t += 3) { const A = ix[t]*3,C = ix[t+1]*3,E = ix[t+2]*3, ux = p[C]-p[A],uy = p[C+1]-p[A+1],uz = p[C+2]-p[A+2],vx = p[E]-p[A],vy = p[E+1]-p[A+1],vz = p[E+2]-p[A+2], x = uy*vz-uz*vy,y = uz*vx-ux*vz,z = ux*vy-uy*vx; for (const q of [A,C,E]) { nr[q] += x; nr[q+1] += y; nr[q+2] += z; } }
  const gm = .12+.3*Math.max(flex,bis); for (let v = 0; v<n*3; v += 3) { const g = gm/(Math.hypot(nr[v],nr[v+1],nr[v+2])||1); nr[v] = nr[v]*g+sn[v]*(1-gm); nr[v+1] = nr[v+1]*g+sn[v+1]*(1-gm); nr[v+2] = nr[v+2]*g+sn[v+2]*(1-gm); }
  return J; }
const VS = `attribute vec3 p,n;attribute vec4 f;attribute vec4 g;uniform mat4 V;uniform vec4 Y;varying vec3 vP,vN;varying vec4 vF;varying vec4 vG;
vec3 r(vec3 v){return vec3(v.x*Y.x+v.z*Y.y,v.y,v.z*Y.x-v.x*Y.y);}
void main(){vec3 w=r(p);vP=w;vN=r(normalize(n));vF=f;vG=g;gl_Position=V*vec4(w,1.);}`;
const FS = `#extension GL_OES_standard_derivatives:enable
precision highp float;uniform float hm;varying vec3 vP,vN;varying vec4 vF;varying vec4 vG;uniform vec3 E,sA,sB,cH,cS,cT,cR,cK;uniform float m,fc,heat;
float ed(float d){return smoothstep(-.5,.5,d/max(fwidth(d),1e-5));}
void main(){vec3 F=normalize(cross(dFdx(vP),dFdy(vP))),N0=normalize(vN);if(dot(F,N0)<0.)F=-F;vec3 N=normalize(mix(N0,F,fc)),Vw=normalize(E-vP);
float hair=ed(vF.x-.502),sf=vG.z-.502-(vG.y-.5)*.30*smoothstep(.6,1.,m),sh=ed(sf),sho=ed(vG.w-.502),ang=smoothstep(.35,1.,m),trim=sh*(1.-ed(sf-.045)),sole=1.-ed(vP.y-.024);
vec2 e=(vF.yz*255.-128.)/127.*50.;float lid=5.6-ang*3.0+e.x*(.10+.28*ang),eye=ed(min(min(1.-e.x*e.x/169.-e.y*e.y/42.,(lid-e.y)*.2),(e.y+5.5)*.2)),pup=ed(4.6-length(e-vec2(-.6,.2))),bl=11.5-ang*3.2+e.x*(.06+.34*ang)-e.x*e.x*.011,brow=ed((2.0+ang*.9)*(1.-smoothstep(9.,17.,abs(e.x-1.)))-abs(e.y-bl)-.2);hair=max(hair,brow);
float ao=vG.x;float cav=smoothstep(.25,.95,ao);
vec3 base=mix(sA,sB,clamp(vP.y*.42+.05,0.,1.));base=mix(base,cH,hair);base=mix(base,cS,sh);base=mix(base,cR*.8,trim);base=mix(base,mix(cS*1.6,cT,sole),sho);
vec3 L=normalize(vec3(-.45,.75,.62));float d=max(dot(N,L),0.),w=.5+.5*dot(N,L);vec3 L2=normalize(vec3(.9,.15,-.25)),L3=normalize(vec3(-.9,.35,-.45));
float body=1.-max(max(hair,sh),sho);
vec3 c=base*(.10+1.12*d*mix(.6,1.,cav)+.20*w)*mix(.22,1.,cav);
vec3 H=normalize(L+Vw);float sp=pow(max(dot(N,H),0.),mix(18.,34.,m));c+=(.10+.30*m)*sp*mix(vec3(1.),cR,.4)*mix(.35,1.,body)*cav;
float fr=pow(1.-max(dot(N,Vw),0.),2.6);c+=cR*(max(dot(N,L2),0.)*.9+max(dot(N,L3),0.)*.75)*(.25+1.5*fr)*mix(.55,1.15,m)*mix(.6,1.,cav);c+=cR*fr*.22*(1.+m);
c+=cR*heat*hm*body*(.05+.9*pow(1.-smoothstep(.2,.8,ao),1.6));
float gl=smoothstep(.45,.85,m);vec3 ew=mix(vec3(.86,.90,.95)*(.62+.4*w),cH*.5,pup);c=mix(c,mix(ew,cK*1.3,gl),eye);
c*=mix(.72,1.,smoothstep(0.,.45,vP.y));gl_FragColor=vec4(pow(c,vec3(.92)),1.);}`;
function engine(cv,col,hm) {
  const gl = cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}); if (!gl || !gl.getExtension('OES_standard_derivatives')) return null; 
  const S = (t,s) => { const x = gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if (!gl.getShaderParameter(x,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr,S(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,S(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const {f,ix} = model(), n = B.n, out = {p:new Float32Array(n*3),nr:new Float32Array(n*3),sn:new Float32Array(n*3),dy:new Uint8Array(n*4)}, a = s => gl.getAttribLocation(pr,s), u = s => gl.getUniformLocation(pr,s);
  const stat = new Uint8Array(n*4), dyn = out.dy; for (let i = 0; i<n; i++) { for (let k = 0; k<3; k++) stat[i*4+k] = f[i*5+k]; dyn[i*4+1] = f[i*5+3]; }
  const buf = (d,t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t,b); gl.bufferData(t,d,gl.DYNAMIC_DRAW); return b; }, bp = buf(out.p), bn = buf(out.nr), bf = buf(stat), bg = buf(dyn); buf(ix,gl.ELEMENT_ARRAY_BUFFER);
  const at = (b,nm,s,t,nz) => { gl.bindBuffer(gl.ARRAY_BUFFER,b); const l = a(nm); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,s,t,nz,0,0); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  return {draw({m,flex = 0,br = 0,yaw = 0,tilt = .06,heat = 0,facet = .35,cam,sway = 0,bis = 0}) {
    const W = cv.width, H = cv.height, J = skin(m,flex,br,out,sway,bis);
    gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const {fov,d:dist,y:cy} = cam, t = 1/Math.tan(fov/2), ct = Math.cos(tilt), st = Math.sin(tilt), nr = 1, fr = 14, ey = [0,cy+Math.sin(tilt)*dist,Math.cos(tilt)*dist], z1 = -(fr+nr)/(fr-nr), z2 = -2*fr*nr/(fr-nr), as = W/H;
    // view = rotate x by tilt, then move back
    const V = [t/as,0,0,0, 0,t*ct,z1*st,-st, 0,-t*st,z1*ct,-ct, 0,-t*ct*cy,z1*(-st*cy-dist)+z2,st*cy+dist];
    gl.bindBuffer(gl.ARRAY_BUFFER,bp); gl.bufferSubData(gl.ARRAY_BUFFER,0,out.p); at(bp,'p',3,gl.FLOAT,false); gl.bindBuffer(gl.ARRAY_BUFFER,bn); gl.bufferSubData(gl.ARRAY_BUFFER,0,out.nr); at(bn,'n',3,gl.FLOAT,false); at(bf,'f',4,gl.UNSIGNED_BYTE,true); gl.bindBuffer(gl.ARRAY_BUFFER,bg); gl.bufferSubData(gl.ARRAY_BUFFER,0,dyn); at(bg,'g',4,gl.UNSIGNED_BYTE,true);
    gl.uniformMatrix4fv(u('V'),false,V); gl.uniform4f(u('Y'),Math.cos(yaw),Math.sin(yaw),0,0); gl.uniform3f(u('E'),...ey); for (const k in col) gl.uniform3f(u(k),...(typeof col[k]==='function'?col[k](m):col[k])); gl.uniform1f(u('m'),m); gl.uniform1f(u('hm'),hm); gl.uniform1f(u('fc'),facet); gl.uniform1f(u('heat'),heat);
    gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0); return J; }}; }

const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16)/255), blend = (a,b,f) => a.map((v,i) => lerp(v,b[i],f)), TAU = Math.PI*2, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, REST = 26;
const CAM = {fov:.42,d:6.05,y:.985}, TILT = .15, RING = .86;
function stage(box,goal,got) {
  const [bg,fg] = box.querySelectorAll('canvas'), c = bg.getContext('2d'), css = getComputedStyle(box), Q = css.getPropertyValue('--guy').trim().split(/\s+/), glow = css.getPropertyValue('--ring').trim().split(/\s+/), hm = +css.getPropertyValue('--heat')||1, calm = still();
  const lo = [hex(Q[0]),hex(Q[1])], hi = [hex(Q[2]),hex(Q[3])], tone = k => m => blend(lo[k],hi[k],Math.min(1,m*1.15)), col = {sA:tone(0),sB:tone(1),cH:hex(Q[4]),cS:hex(Q[5]),cT:hex(Q[6]),cR:hex(Q[7]),cK:hex(Q[8])};
  let E = engine(fg,col,hm), W = 0,H = 0,R = 1,raf = 0,last = 0,t = 0,touched = 0,seen = true,drag = null,yaw = calm?.28:-.5,vy = 0,held = -9,show = calm?got:0,want = calm?got:0,m = show/goal,vm = 0,flex = 0,bis = 0,act = null,which = 0,heat = 0,shake = 0,skip = false;
  const bits = [], waves = [], bolts = [], rocks = Array.from({length:9},(_,i) => ({a:i*2.4+.3,r:.62+(i*37%10)/22,h:.15+(i*53%10)/9,s:.016+(i*29%10)/420,p:i*1.7}));
  const size = () => { R = Math.min(devicePixelRatio||1,2.5); W = box.clientWidth; H = box.clientHeight; for (const x of [bg,fg]) { x.width = W*R; x.height = H*R; } };
  const at = (x,y,z) => { const f = 1/Math.tan(CAM.fov/2), ct = Math.cos(TILT), st = Math.sin(TILT), v = y-CAM.y, q = CAM.d-(z*ct+v*st); return [W/2+x*f/q*H/2,H/2-(v*ct-z*st)*f/q*H/2,f/q*H/2]; };
  const loop = (r,a,b,y = 0) => { c.beginPath(); const n = b-a>5?72:24; for (let i = 0; i<=n; i++) { const g = a+(b-a)*i/n, p = at(Math.sin(g)*r,y,Math.cos(g)*r); i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]); } };
  const boom = k => { waves.push({t:0,k}); heat = Math.max(heat,.5+k*.7); if (k>.5) shake = k; const n = Math.round(10+k*26); for (let i = 0; i<n; i++) { const a = Math.random()*TAU; bits.push({a,r:.45+Math.random()*.5,y:0,v:.5+Math.random()*(1+k),l:0,e:.7+Math.random()*.9,s:.008+Math.random()*.014}); } };
  const flexNow = k => { act = {t:0,k:k??(which = 1-which),d:1.9}; };
  function floor(p) {
    const o = at(0,0,0), g = c.createRadialGradient(W/2,at(0,1.15,0)[1],0,W/2,at(0,1.15,0)[1],H*.56), a = (.16+.5*p+.25*heat).toFixed(3); g.addColorStop(0,glow[0]+Math.round(Math.min(1,a)*255).toString(16).padStart(2,'0')); g.addColorStop(1,glow[0]+'00'); c.fillStyle = g; c.fillRect(0,0,W,H);
    // beam of light from the ring
    if (p>.02) { const u = at(0,1.9,0), l = at(-RING,0,0), r = at(RING,0,0), b = c.createLinearGradient(0,o[1],0,u[1]); b.addColorStop(0,glow[1]+Math.round((.03+.085*p+.06*heat)*255).toString(16).padStart(2,'0')); b.addColorStop(1,glow[1]+'00'); c.fillStyle = b; for (const k of [1,.95,.89,.82]) { const x = (r[0]-l[0])/2*k; c.beginPath(); c.moveTo(W/2-x,l[1]); c.lineTo(W/2-x*1.07,u[1]); c.lineTo(W/2+x*1.07,u[1]); c.lineTo(W/2+x,r[1]); c.fill(); } }
    loop(RING*1.13,0,TAU); c.fillStyle = glow[2]; c.fill(); loop(RING*.86,0,TAU); c.fillStyle = glow[3]; c.fill();
    if (p>.8) { c.strokeStyle = glow[1]; c.lineCap = 'round'; for (let i = 0; i<9; i++) { let g = i*.72+.2, r = .16; c.globalAlpha = (p-.8)*3.4*(.6+.3*Math.sin(t*3+i)); c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k<5; k++) { const q = at(Math.sin(g)*r,0,Math.cos(g)*r); k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); g += ((i*7+k*5)%5-2)*.09; r += .10+((i+k)%3)*.025; } c.stroke(); } c.globalAlpha = 1; }
    const n = Math.max(1,goal), gap = n>1?.075:0; c.lineCap = 'round'; for (let i = 0; i<n; i++) { const a0 = -Math.PI/2+Math.PI*0+TAU*i/n+gap+.0, a1 = a0+TAU/n-gap*2, on = clamp(show-i); loop(RING,a0,a1); c.strokeStyle = glow[4]; c.lineWidth = H*.0155; c.stroke(); if (on>0) { loop(RING,a0,a0+(a1-a0)*on); c.strokeStyle = glow[1]+'55'; c.lineWidth = H*(.034+.012*heat); c.stroke(); c.strokeStyle = glow[1]; c.lineWidth = H*.0155; c.stroke(); } }
    const s = at(0,0,.02); c.fillStyle = '#00000066'; c.beginPath(); c.ellipse(s[0],s[1],s[2]*(.30+.16*p),s[2]*.075,0,0,TAU); c.fill(); }
  function air(p,dt) {
    for (let i = waves.length; i--;) { const w = waves[i]; w.t += dt*1.5; if (w.t>1) { waves.splice(i,1); continue; } loop(RING*(1+w.t*(.25+.3*w.k)),0,TAU); c.globalAlpha = (1-w.t)**1.5; c.strokeStyle = glow[1]; c.lineWidth = 1+5*(1-w.t); c.stroke(); } c.globalAlpha = 1;
    if (!calm && Math.random()<dt*(1+p*16)) bits.push({a:Math.random()*TAU,r:.3+Math.random()*.62,y:0,v:.25+Math.random()*.55,l:0,e:1.4+Math.random()*1.6,s:.005+Math.random()*.009});
    c.fillStyle = glow[1]; for (let i = bits.length; i--;) { const b = bits[i]; b.l += dt; b.y += b.v*dt; b.a += dt*.35; if (b.l>b.e) { bits.splice(i,1); continue; } const q = at(Math.sin(b.a)*b.r,b.y,Math.cos(b.a)*b.r), k = b.l/b.e; c.globalAlpha = Math.min(1,k*6)*(1-k); c.beginPath(); c.arc(q[0],q[1],b.s*q[2],0,TAU); c.fill(); }
    if (p>.84) { c.globalAlpha = Math.min(1,(p-.84)*8); for (const r of rocks) { const y = r.h+Math.sin(t*1.1+r.p)*.05, q = at(Math.sin(r.a)*r.r*1.18,y,Math.cos(r.a)*r.r*.7), s = r.s*q[2]*1.5; c.fillStyle = glow[5]; c.beginPath(); for (let i = 0; i<5; i++) { const g = i*TAU/5+t*.4+r.p, l = s*(.75+((i*3)%4)*.13); c.lineTo(q[0]+Math.cos(g)*l,q[1]+Math.sin(g)*l); } c.closePath(); c.fill(); c.strokeStyle = glow[1]; c.lineWidth = 1; c.stroke(); }
      if (!calm && Math.random()<dt*(1.1+heat*9)) { const s = Math.random()<.5?-1:1, pts = []; let x = s*(.25+Math.random()*.45), y = .25+Math.random()*1.3; for (let k = 0; k<7; k++) { pts.push([x,y]); x += s*(.03+Math.random()*.07); y += (Math.random()-.42)*.2; } bolts.push({pts,l:0}); } }
    for (let i = bolts.length; i--;) { const b = bolts[i]; b.l += dt; if (b.l>.2) { bolts.splice(i,1); continue; } c.globalAlpha = (1-b.l/.2); for (const [w,k] of [[5,'44'],[1.7,'']]) { c.strokeStyle = glow[1]+k; c.lineWidth = w; c.beginPath(); b.pts.forEach(([x,y],j) => { const q = at(x,y,.1); j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); c.stroke(); } } c.globalAlpha = 1; }
  function draw(dt) {
    const p = clamp(m), br = calm?0:Math.sin(t*1.9)*(t-touched>REST-3?clamp((REST-(t-touched))/3):1); c.setTransform(R,0,0,R,0,0); c.clearRect(0,0,W,H); floor(p); air(p,dt);
    if (E) E.draw({m:p,flex,bis,br,yaw,tilt:TILT,heat:clamp(heat*.8+smooth(.72,1,p)*(.42+.12*Math.sin(t*2.6)),0,1.4),facet:.03,cam:CAM,sway:calm?0:Math.sin(t*.7)*.5});
    const s = shake*shake*7; box.firstElementChild.style.transform = s>.05?`translate(${Math.sin(t*71)*s}px,${Math.cos(t*83)*s}px)`:''; }
  const smooth = (a,b,v) => ease(clamp((v-a)/(b-a)));
  function frame(now) { raf = 0; const raw = (now-(last||now))/1000, idle = t-touched>4 && !act && Math.abs(want-show)<.01; if (idle && !skip && raw<.03) { skip = true; raf = requestAnimationFrame(frame); return; } skip = false; const dt = Math.min(.05,raw); last = now; t += dt;
    if (show!==want) { const s = Math.sign(want-show), was = show; show += s*dt*2.1; if ((want-show)*s<=0) show = want; if (s>0 && Math.floor(show)>Math.floor(was)) { const all = show>=goal; boom(all?1:.28); if (all) flexNow(1); else if (show===want) flexNow(0); } }
    const goalM = show/goal; vm += ((goalM-m)*95-vm*13)*dt; m += vm*dt; heat *= Math.exp(-dt*2.2); shake *= Math.exp(-dt*5);
    let f = 0,b = 0; if (act) { act.t += dt; const k = smooth(0,.28,act.t)*(1-smooth(act.d-.45,act.d,act.t)), e = k*(1+.05*Math.sin(act.t*34)*(act.t<1?1:0)); act.k ? f = e : b = e; if (act.t>act.d) act = null; } flex += (f-flex)*(1-Math.exp(-dt*24)); bis += (b-bis)*(1-Math.exp(-dt*24));
    if (!drag) { yaw += vy*dt; vy *= Math.exp(-dt*2.4); if (t-held>2.2) { const home = Math.round(yaw/TAU)*TAU+(act?0:calm?.28:.26*Math.sin(t*.5+1)); yaw += (home-yaw)*(1-Math.exp(-dt*2.6)); } }
    draw(dt); if (seen && !document.hidden && !(t-touched>REST) && !(calm && !drag && !act && Math.abs(vm)<.003 && Math.abs(goalM-m)<.003 && show===want && t-held>4)) raf = requestAnimationFrame(frame); else last = 0; }
  const wake = () => { touched = t; if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const down = e => { drag = {x:e.clientX,y:e.clientY,yaw,px:e.clientX,at:performance.now(),far:0}; vy = 0; fg.setPointerCapture && fg.setPointerCapture(e.pointerId); wake(); };
  const move = e => { if (!drag) return; const now = performance.now(), dx = e.clientX-drag.x, dt = Math.max(8,now-drag.at)/1000; drag.far = Math.max(drag.far,Math.hypot(dx,e.clientY-drag.y)); yaw = drag.yaw+dx/W*4.2; vy = vy*.6+((e.clientX-drag.px)/W*4.2/dt)*.4; drag.px = e.clientX; drag.at = now; held = t; wake(); };
  const up = () => { if (!drag) return; const d = drag; drag = null; vy = calm?0:Math.max(-12,Math.min(12,vy)); if (d.far<8) { vy = 0; held = -9; flexNow(); boom(clamp(m)>.95?.8:.15+.3*clamp(m)); } wake(); }, lost = () => { drag = null; held = t; wake(); };
  const gone = e => { e.preventDefault(); E = null; }, back = () => { E = engine(fg,col,hm); wake(); }, resize = () => { size(); wake(); }; size();
  const io = new IntersectionObserver(x => { seen = x[0].isIntersecting; wake(); }); io.observe(box); const ls = [[document,'visibilitychange',wake],[window,'resize',resize],[fg,'pointerdown',down],[fg,'pointermove',move],[fg,'pointerup',up],[fg,'pointercancel',lost],[fg,'webglcontextlost',gone],[fg,'webglcontextrestored',back]]; for (const [o,n,f] of ls) o.addEventListener(n,f); draw(0); wake();
  if (!calm) setTimeout(() => { want = got; wake(); },550);
  return {to(n) { want = n; if (calm) { show = n; m = n/goal; vm = 0; } wake(); },end() { cancelAnimationFrame(raf); raf = 0; seen = false; io.disconnect(); for (const [o,n,f] of ls) o.removeEventListener(n,f); }}; }

const many = (n,a) => n+' '+a+(n===1?'':'s');
export function Beast() {
  const S = get(), to = C.today(), from = C.add(to,-6), n = C.inRange(S.workouts,from,to).length+C.inRange(S.activities,from,to).length, goal = Math.max(1,Math.min(7,+S.goals.gym||4)), got = Math.min(n,goal), box = useRef(), st = useRef(null), [peek,look] = useState(null), [ready,setReady] = useState(!!B), v = peek===null?got:peek, p = v/goal;
  useEffect(() => { if (!B) import('./guy-model.js').then(x => { B = x.B; D = x.D; setReady(true); }).catch(() => {}); },[]);
  useEffect(() => { if (!ready) return; const s = st.current = stage(box.current,goal,got); return () => { st.current = null; s.end(); }; },[ready,S.theme,goal,got]);
  useEffect(() => { if (st.current) st.current.to(v); if (peek===null) return; const id = setTimeout(() => look(null),6000); return () => clearTimeout(id); },[peek]);
  const left = goal-v, name = !v?'Just a normal guy':p<.5?'Warming up':p<1?(left===1?'Almost a beast':'Getting strong'):'Beast mode';
  return html`<div class="guy" ref=${box}><div><canvas aria-hidden="true"></canvas><canvas role="img" aria-label=${`${name}. ${many(n,'session')} in the last 7 days, ${goal} for beast mode.`}></canvas></div></div>
    <div class="grow" role="group" aria-label="See him at every size">${Array.from({length:goal+1},(_,i) => html`<button key=${i} class=${i<=got?'on':''} aria-pressed=${i===v} aria-label=${'After '+many(i,'session')} onClick=${() => look(i===got?null:i)}><i style=${`--s:${(8+14*i/goal).toFixed(1)}px`}></i></button>`)}</div>
    <div class="pcap" role="status"><p class="pbig" key=${name+v}><b>${name}</b></p><p>${peek!==null ? peek ? `This is him after ${many(peek,'session')} in 7 days` : 'This is him after a week off' : left ? (n?`${many(n,'session')} in 7 days, ${left} more for beast mode`:'One workout and he starts to grow') : `${many(n,'session')} in 7 days. Skip a week and he shrinks`}</p></div>`;
}
