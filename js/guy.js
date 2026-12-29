// The guy on Me: a normal guy who grows with every session of the last seven days, and turns into a giant at the weekly goal.
// He is our own sculpture (tools/guy), stored in guy-model.js at four sizes. He is posed, painted and lit here with plain WebGL.
import {html,useEffect,useRef,useState} from './ui.js';
import {get} from './store.js';
import * as C from './calc.js';

let B, D; // guy-model.js is only loaded when Me is first opened
const lerp = (a,b,f) => a+(b-a)*f, clamp = (v,a = 0,b = 1) => Math.max(a,Math.min(b,v)), ease = f => f*f*(3-2*f);
// Unzips the model. Browsers older than 2023 have no built-in way to do this, so it is done by hand.
function unzip(src,size) {
  const out = new Uint8Array(size); let p = 0, o = 0, hold = 0, have = 0, last = 0;
  const bits = n => { while (have<n) { hold |= src[p++]<<have; have += 8; } const v = hold&((1<<n)-1); hold >>>= n; have -= n; return v; };
  const tree = lens => { const count = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(lens.length); for (const l of lens) count[l]++; count[0] = 0; for (let i = 1; i<16; i++) at[i] = at[i-1]+count[i-1]; lens.forEach((l,i) => { if (l) sym[at[l]++] = i; }); return {count,sym}; };
  const read = ({count,sym}) => { let code = 0, first = 0, at = 0; for (let l = 1; l<16; l++) { if (!have) { hold = src[p++]; have = 8; } code |= hold&1; hold >>>= 1; have--; const c = count[l]; if (code-c<first) return sym[at+code-first]; at += c; first = (first+c)<<1; code <<= 1; } throw Error('bad model'); };
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0], DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = DB.map((_,i) => Math.max(0,(i>>1)-1)), ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  while (!last) { last = bits(1); const type = bits(2); if (!type) { hold = have = 0; const n = src[p]|src[p+1]<<8; p += 4; out.set(src.subarray(p,p+n),o); p += n; o += n; continue; }
    let L, X; if (type===1) { L = tree(Array.from({length:288},(_,i) => i<144?8:i<256?9:i<280?7:8)); X = tree(Array(30).fill(5)); }
    else { const nl = bits(5)+257, nd = bits(5)+1, nc = bits(4)+4, cl = Array(19).fill(0); for (let i = 0; i<nc; i++) cl[ORDER[i]] = bits(3); const T = tree(cl), a = []; while (a.length<nl+nd) { const s = read(T); if (s<16) a.push(s); else { const v = s===16?a[a.length-1]:0; let n = s===16?3+bits(2):s===17?3+bits(3):11+bits(7); while (n--) a.push(v); } } L = tree(a.slice(0,nl)); X = tree(a.slice(nl)); }
    for (;;) { const s = read(L); if (s<256) { out[o++] = s; continue; } if (s===256) break; let n = LB[s-257]+bits(LX[s-257]); const d = read(X), b = DB[d]+bits(DX[d]); while (n--) { out[o] = out[o-b]; o++; } } }
  return out; }
let M = null; // unpacked once
function model() {
  if (M) return M; const s = atob(D), z = new Uint8Array(s.length), {n,t,l} = B; for (let i = 0; i<s.length; i++) z[i] = s.charCodeAt(i); const u = unzip(z,B.z);
  let o = 0; const take = k => u.subarray(o,o+=k), wide = k => { const a = take(k*2), r = new Int16Array(k); for (let i = 0; i<k; i++) r[i] = a[i]|a[k+i]<<8; return r; };
  const d = wide(l*3*n), nr = take(l*3*n), ao = take(l*n), bi = take(4*n), bw = take(4*n), mt = take(n), ex = take(n), ed = take(n), id = wide(t*3), P = [], N = [];
  for (let k = 0; k<l; k++) { const p = new Int16Array(n*4), q = new Int8Array(n*4), was = k?P[k-1]:p, wn = k?N[k-1]:q; for (let c = 0; c<3; c++) { let run = 0; for (let v = 0; v<n; v++) { const i = v*4+c, j = (k*3+c)*n+v; run += d[j]; p[i] = run+was[i]; q[i] = nr[j]+wn[i]; } } for (let v = 0; v<n; v++) { q[v*4+3] = ao[k*n+v]+wn[v*4+3]; p[v*4+3] = q[v*4+3]*258; } P.push(p); N.push(q); }
  const bones = new Uint8Array(n*4), wts = new Uint8Array(n*4), info = new Uint8Array(n*4), ix = new Uint16Array(t*3); for (let v = 0; v<n; v++) { for (let c = 0; c<4; c++) { bones[v*4+c] = bi[c*n+v]*3; wts[v*4+c] = bw[c*n+v]; } info[v*4] = mt[v]; info[v*4+1] = ex[v]; info[v*4+2] = ed[v]; } let r = 0; for (let i = 0; i<t*3; i++) ix[i] = r += id[i];
  D = null; return M = {P,N,bones,wts,info,ix}; }
// 3x4 matrices: [r00 r10 r20 r01 r11 r21 r02 r12 r22 tx ty tz]
const mul = (a,b) => { const o = []; for (let c = 0; c<4; c++) for (let r = 0; r<3; r++) o.push(a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]+(c===3?a[9+r]:0)); return o; };
const rot = (x,y,z) => { const a = Math.cos(x),b = Math.sin(x),c = Math.cos(y),d = Math.sin(y),e = Math.cos(z),f = Math.sin(z); return [c*e,c*f,-d, b*d*e-a*f,b*d*f+a*e,b*c, a*d*e+b*f,a*d*f-b*e,a*c, 0,0,0]; };
const about = (p,R) => { const m = R.slice(); m[9] = p[0]-(R[0]*p[0]+R[3]*p[1]+R[6]*p[2]); m[10] = p[1]-(R[1]*p[0]+R[4]*p[1]+R[7]*p[2]); m[11] = p[2]-(R[2]*p[0]+R[5]*p[1]+R[8]*p[2]); return m; };
const axis = (u,a) => { const l = Math.hypot(...u), [x,y,z] = u.map(v => v/l), c = Math.cos(a), s = Math.sin(a), t = 1-c; return [t*x*x+c,t*x*y+s*z,t*x*z-s*y, t*x*y-s*z,t*y*y+c,t*y*z+s*x, t*x*z+s*y,t*y*z-s*x,t*z*z+c, 0,0,0]; };
const flip = p => [-p[0],p[1],p[2]];
// m: 0 normal guy .. 1 giant. flex: power pose. bis: arms up. br: breathing -1..1
function pose(m,flex,br,sway = 0,bis = 0) {
  const k = clamp(m)*(B.l-1), i = Math.min(B.l-2,Math.floor(k)), f = k-i, J = {}; for (const q in B.j[0]) J[q] = B.j[i][q].map((v,a) => lerp(v,B.j[i+1][q][a],f));
  const big = ease(clamp(m)), X = [], act = Math.max(flex,bis), hunch = flex*lerp(.14,.20,big)-.02*big, pel = about([0,J.H[1],J.H[2]],rot(-hunch*.25,sway*.06+.05*big*(1-act),sway*.02)); pel[10] -= flex*.03*(1+big);
  X[0] = pel; X[1] = mul(pel,about(J.C,rot(hunch+br*.010,-sway*.09-.02*big,-sway*.035))); X[2] = mul(X[1],about([J.N[0],J.N[1]-.02,J.N[2]],rot(-hunch*.75+flex*.10-br*.005+.02*big,sway*.18-lerp(.10,.24,big)*(1-act),0)));
  for (const s of [0,1]) { const g = s?-1:1, p = q => s?flip(J[q]):J[q], S = p('S'), E = p('E'), W = p('W'), H = p('H'), K = p('K'), d = E.map((v,a) => v-S[a]), d2 = W.map((v,a) => v-E[a]);
    const hang = lerp(-.58,-.17,big)+br*.010, down = rot(0,0,g*lerp(lerp(hang,-.10,flex),.80,bis)), fwd = rot(lerp(lerp(.04,.02,big)+(s?.05:-.03)*big,-.36,flex)*(1-bis),0,0), twist = axis(d,g*lerp(lerp(lerp(.30,.72,big),1.05,flex),-1.42,bis));
    X[3+s] = mul(X[1],about(S,mul(fwd,mul(down,twist)))); X[5+s] = mul(X[3+s],about(E,axis([d2[1],-d2[0],0],lerp(lerp(lerp(.20,.30,big),1.20,flex),lerp(1.75,1.60,big),bis))));
    const st = lerp(.015,.105,big)+flex*.08, step = (s?.10:-.12)*big*(1-act*.7); X[7+s] = mul(pel,about(H,mul(rot(step-flex*.14+hunch*.25,0,g*st),rot(0,g*.10*big,0)))); X[9+s] = mul(X[7+s],about(K,rot(Math.max(0,step)*.6+flex*.24+.02*big,0,-g*st*.75))); }
  let low = 9; for (const s of [0,1]) for (const z of [J.F[2]-.05,J.F[2]+.2]) { const x = X[9+s], a = s?-J.F[0]:J.F[0]; low = Math.min(low,x[1]*a+x[7]*z+x[10]); } for (const x of X) x[10] -= low; // feet on the floor
  return {X,J,i,f}; }
const VS = `precision highp float;attribute vec4 a0,a1,n0,n1,bi,bw,it;uniform mat4 V;uniform vec4 Y,X[33];uniform float f,r,bul;varying vec3 vP,vN,vB;varying vec4 vI;
vec3 t(vec3 v){return vec3(v.x*Y.x+v.z*Y.y,v.y,v.z*Y.x-v.x*Y.y);}
void main(){vec3 b=mix(a0.xyz,a1.xyz,f)*r,n=mix(n0.xyz,n1.xyz,f),p=vec3(0.),q=vec3(0.);vB=b;b.z+=(it.y-128.)/127.*bul;
for(int k=0;k<4;k++){float w=k==0?bw.x:k==1?bw.y:k==2?bw.z:bw.w;int i=int((k==0?bi.x:k==1?bi.y:k==2?bi.z:bi.w)+.5);vec4 A=X[i],C=X[i+1],E=X[i+2];p+=w*vec3(dot(A,vec4(b,1.)),dot(C,vec4(b,1.)),dot(E,vec4(b,1.)));q+=w*vec3(dot(A.xyz,n),dot(C.xyz,n),dot(E.xyz,n));}
vP=t(p);vN=t(normalize(q));vI=vec4(it.x,mix(a0.w,a1.w,f)*1.004,it.z/255.*40.,0.);gl_Position=V*vec4(vP,1.);}`;
const FS = `#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 vP,vN,vB;varying vec4 vI;
uniform vec3 eye,sL,sM,sD,cT,cU,cN,cP,cB,cS,cO,cG,cH,cI,cR,cK,jHd,jS,jE,jW,jH,jK,jF,jT,sc;uniform vec4 q;uniform float heat;
float ed(float d){return clamp(d/max(fwidth(d),1e-6)+.5,0.,1.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;p-=a;return length(p-d*clamp(dot(p,d)/dot(d,d),0.,1.));}
float bolt(vec2 p){vec2 v[6];v[0]=vec2(.98,1.);v[1]=vec2(-1.04,.30);v[2]=vec2(0.,.05);v[3]=vec2(-.93,-1.02);v[4]=vec2(.98,.17);v[5]=vec2(.33,.47);float d=9.,s=1.;vec2 b=v[5];for(int i=0;i<6;i++){vec2 a=v[i],e=b-a,w=p-a,g=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(g,g));bool c1=p.y>=a.y,c2=p.y<b.y,c3=e.x*w.y>e.y*w.x;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s;b=a;}return s*sqrt(d);}
void main(){vec3 N=normalize(vN),W=normalize(eye-vP);if(dot(N,W)<0.)N=normalize(N-1.02*dot(N,W)*W);
float mt=vI.x,ao=vI.y,e=vI.z,m=q.w,ax=abs(vB.x),cav=smoothstep(.10,.92,ao);vec3 L=normalize(vec3(-.52,.72,.56));
float nl=dot(N,L),wr=clamp(nl*.70+.30,0.,1.),fr=1.-max(dot(N,W),0.),glow=0.,rimk=1.,spec=0.;vec3 c;vec3 H=normalize(L+W);float nh=max(dot(N,H),0.);
if(mt<.5){ // skin
  vec3 p=(vB-jHd)/q.x*1000.;float hdz=smoothstep(.06,.02,abs(p.y)-110.);cav=mix(cav,1.,.45*hdz);float t=wr*mix(.40,1.,cav),big=smoothstep(.45,1.,m);
  vec3 u=normalize(jW-jE),r=vB;r.x=ax;float la=dot(r-jE,u)/length(jW-jE);vec3 o=r-jE-u*dot(r-jE,u);float an=atan(o.z,o.x);
  if(la>-.05&&la<.85&&big>0.){float v1=abs(an-.55-.55*la-.10*sin(la*11.)),v2=abs(an-1.25+.50*la-.08*sin(la*9.+2.));float vn=max(1.-v1/.055,(1.-v2/.05)*step(.12,la));t+=big*.13*clamp(vn,0.,1.)*smoothstep(.85,.6,la);}
  t*=mix(.72,1.,smoothstep(.1,1.35,vP.y));c=mix(mix(sD,sM,smoothstep(.02,.50,t)),sL,smoothstep(.46,1.05,t));c=mix(c*.34,c,mix(.22,1.,cav));c*=1.-.46*smoothstep(.20,.74,fr);spec=.05*pow(nh,18.)+.05*pow(nh,5.);
  if(p.y>-135.&&p.y<140.&&ax<.125*q.x){float a=smoothstep(.35,1.,m),x=abs(p.x)-31.,y=p.y+1.,front=step(40.,p.z);
    float fd=smoothstep(52.,24.,p.z)*smoothstep(-8.,42.,p.y-max(0.,-p.z)*-.32)*(1.-front*0.);fd*=1.-smoothstep(.0,3.,72.-abs(p.x))*0.;c=mix(c,cH*(.7+.6*wr),fd*.86);
    float lid=5.4-a*2.6+x*(.08+.26*a),eyeo=min(min(1.-x*x/175.-y*y/44.,(lid-y)*.2),(y+5.2-a*1.8-x*.05*a)*.2),ey=ed(eyeo)*front;
    float bl=17.-a*4.6+x*(.05+.34*a)-x*x*.012,bt=(2.6+a*2.6)*(1.-smoothstep(7.,17.,x))*(1.-smoothstep(9.,17.,-x)*.55),br=ed(bt-abs(y-bl))*front*step(abs(x),17.5);
    c*=1.-.45*front*smoothstep(.55,.0,abs(eyeo))*(1.-ey);c=mix(c,cH*(.8+.5*wr),br);
    float mx=abs(p.x)/25.,ml=abs(p.y+61.5+a*mx*mx*3.2-.5),mo=ed(1.15*(1.-mx*mx)-ml+.25)*front*step(mx,1.05);c=mix(c,sD*.30,mo*.9);c*=1.-.30*front*smoothstep(9.,0.,length(vec2(p.x*.45,p.y+78.)));
    float pu=ed(4.4-length(vec2(x+.6,y-.1))),gl=smoothstep(.40,.80,m);vec3 ew=mix(vec3(.86,.90,.95)*(.55+.45*wr),cH*.5,pu);c=mix(c,mix(ew,cK*1.15,gl),ey);glow=ey*gl;c+=cK*gl*front*(1.-ey)*.20*exp(-max(0.,-eyeo)*2.2);}
}else if(mt<1.5){ // hair
  c=mix(cH,cI,smoothstep(.40,1.,wr)*.75)*mix(.35,1.,cav);spec=.14*pow(nh,12.);
}else if(mt<2.5){ // training top
  float k=(jS.y-q.y+.08)/.617;vec2 p=vec2(ax,vB.y-q.y)/k;float back=step(vB.z,-.004),ln=9.,pan=0.;
  if(back<.5){vec2 a=vec2(.245,.450),b=vec2(.045,.352);float s1=seg(p,a,b)+(1.-smoothstep(.04,.20,p.x))*.0145,s2=min(seg(p,vec2(.25,.335),vec2(.150,.235)),seg(p,vec2(.150,.235),vec2(.112,-.05))),s3=min(seg(p,vec2(.25,.270),vec2(.180,.195)),seg(p,vec2(.180,.195),vec2(.165,-.05)));
    pan=max(ed(.0190-s1),ed(.0135-s2))*ed(e-9.5);ln=min(min(abs(s1-.0195),abs(s2-.0140)),min(s3,seg(p,vec2(0.,.322),vec2(.050,.350))));}
  else ln=min(seg(p,vec2(0.,.40),vec2(.25,.49)),min(seg(p,vec2(0.,.40),vec2(0.,.55)),seg(p,vec2(.13,.30),vec2(.10,-.05))));
  c=mix(cT,cU,pan*.70);float lit=wr*mix(.35,1.,cav);c*=.42+1.05*lit;float li=ed(.0011-ln);c=mix(c,cN*(.35+.9*lit),li*.42);
  float he=(vB.y-q.y-.018*cos(2.*atan(vB.x,vB.z)))*1000.,hem=ed(9.-e);c=mix(c,c*1.28+cN*.05,hem*.6);c=mix(c,cN*(.3+.8*lit),max(ed(.8-abs(e-9.5)),ed(.8-abs(he-14.)))*.5);
  float bo=back<.5?ed(-bolt((vec2(vB.x,vB.y-q.y-.468*k))/(.046*k))):0.;c=mix(c,cG*(.80+.35*lit),bo);glow=bo*.35;spec=.10*pow(nh,10.)*(1.-bo);
}else if(mt<3.5){ // shorts
  vec3 v=jK-jH;float ln=length(v);v/=ln;vec3 r=vB;r.x=ax;float l=dot(r-jH,v)/ln;vec3 o=r-jH-v*dot(r-jH,v);float an=atan(o.z,o.x),lit=wr*mix(.35,1.,cav);
  float ce=l<.26?mix(1.32,.42,clamp((l+.24)/.50,0.,1.)):mix(.42,.80,(l-.26)/.38),hw=l<.26?mix(.09,.20,clamp((l+.10)/.36,0.,1.)):mix(.24,.34,(l-.26)/.38),d=abs(an-ce)-hw,tr=abs(an-ce-hw-.17)-.085;
  float cutl=min(abs(l-.03-(an-.9)*.16),abs(l-.27+(an-.42)*.10));c=cP;c=mix(c,cU,ed(-tr)*.55*step(l,.40+an*.05));c=mix(c,cB,ed(-d));c=mix(c,cP*.7,ed(.008-cutl)*ed(-d));
  c*=.40+1.10*lit;c=mix(c,cN*(.3+.8*lit),max(ed(.010-abs(d)),ed(.0010-abs(vB.x))*step(0.,vB.z)*step(-.35,l)*step(l,.12))*.40);
  c=mix(c,cN*(.3+.8*lit),ed(.9-abs((q.z-l)*ln*1000.-14.))*.45);spec=.05*pow(nh,8.);
}else if(mt<4.5){ // wristbands
  vec3 u=normalize(jW-jE),r=vB;r.x=ax;float a=dot(r-jE,u)/length(jW-jE);vec3 o=r-jE-u*dot(r-jE,u);float an=atan(o.z,o.x),lit=wr*mix(.4,1.,cav),R=length(o);
  c=cS*(.45+1.1*lit);c=mix(c,cN*(.3+.8*lit),max(ed(.006-abs(a-.865)),ed(.006-abs(a-.952)))*.5);float w=length(jW-jE);
  float bo=ed(-bolt(vec2((an-.95)*R,(.908-a)*w)/(R*.40)));c=mix(c,cG*(.75+.4*lit),bo);glow=bo*.3;spec=.12*pow(nh,12.);
}else{ // high-tops
  vec3 r=vB;r.x=ax;r-=vec3(jF.x,0.,jF.z);vec3 T=jT,Xx=vec3(T.z,0.,-T.x);vec3 s=vec3(dot(r,Xx),r.y,dot(r,T))/sc;float lit=wr*mix(.35,1.,cav);
  float top=.027+.007*smoothstep(.10,.17,s.z)+.004*sin(s.z*60.)+.006*smoothstep(-.02,-.06,s.z),so=ed(top-s.y);c=cS;
  float pn=min(min(abs(s.y-.060-.25*max(0.,.10-s.z)+abs(s.x)*.2),abs(s.z-.098+s.y*.35)),abs(s.y-.118+.5*(s.z)));c*=.45+1.15*lit;c=mix(c,cN*(.3+.8*lit),ed(.0010-pn)*.5);
  float th=step(.030,s.z)*step(s.z,.112)*step(s.y,.150)*ed(.019-abs(s.x));float lz=fract((s.z*.8-s.y*.6)*62.+abs(s.x)*16.);c=mix(c,c*.55,th*.8);c=mix(c,cN*(.45+.8*lit),th*smoothstep(.40,.50,lz)*smoothstep(.95,.85,lz)*.75);
  float bo=ed(-bolt(vec2(s.x*sc.x,(s.y-.178)*sc.y)/(.0185*sc.x)))*step(.020,s.z)*step(.13,s.y);c=mix(c,cG*(.8+.35*lit),bo);
  float seg_=smoothstep(.0,.003,abs(fract(s.z*9.+s.y*7.+.2)-.5)*.11-.004*step(s.y,.021));vec3 sl=mix(cS*1.5,cO,seg_);sl=mix(sl,cS*1.4,ed(.0085-s.y)*.8);c=mix(c,sl*(.66+.62*lit),so);glow=bo*.3+so*seg_*.06;spec=.08*pow(nh,14.);}
c+=spec*mix(vec3(1.),cR,.55)*cav;
float sd=smoothstep(-.15,.75,abs(N.x)),up=smoothstep(-.6,.5,N.y);float rim=smoothstep(.60,.92,fr)*sd*up;c+=cR*rim*(mt<.5?1.05:mt<1.5?.75:.55)*(.55+.45*m)*mix(.4,1.,cav);c+=cR*.05*fr*(1.+m)*cav;
c+=cR*heat*(.05+.35*pow(fr,2.))*(1.-glow)*(mt<.5?1.:.45);c+=cG*glow*heat*.4;
c*=mix(.62,1.,smoothstep(0.,.55,vP.y));gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
function engine(cv) {
  const gl = cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}); if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
  const S = (t,s) => { const x = gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if (!gl.getShaderParameter(x,gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr,S(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,S(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const {P,N,bones,wts,info,ix} = model(), U = {}, u = s => U[s]??(U[s] = gl.getUniformLocation(pr,s)), T = gl.ARRAY_BUFFER, buf = (d,t = T) => { const b = gl.createBuffer(); gl.bindBuffer(t,b); gl.bufferData(t,d,gl.STATIC_DRAW); return b; };
  const at = (b,s,t,z) => { const l = gl.getAttribLocation(pr,s); gl.bindBuffer(T,b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,4,t,z,0,0); }, bp = P.map(x => buf(x)), bn = N.map(x => buf(x)); at(buf(bones),'bi',gl.UNSIGNED_BYTE,false); at(buf(wts),'bw',gl.UNSIGNED_BYTE,true); at(buf(info),'it',gl.UNSIGNED_BYTE,false); buf(ix,gl.ELEMENT_ARRAY_BUFFER);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); const X4 = new Float32Array(33*4);
  return {draw({m,flex,br,yaw,tilt,heat,cam,sway,bis,col}) {
    const W = cv.width, H = cv.height, {X,J,i,f} = pose(m,flex,br,sway,bis); X.forEach((x,k) => { for (let r = 0; r<3; r++) for (let c = 0; c<4; c++) X4[(k*3+r)*4+c] = x[c*3+r]; });
    gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const {fov,d:dist,y:cy} = cam, t = 1/Math.tan(fov/2), ct = Math.cos(tilt), st = Math.sin(tilt), nr = 1, fr = 14, z1 = -(fr+nr)/(fr-nr), z2 = -2*fr*nr/(fr-nr);
    gl.uniformMatrix4fv(u('V'),false,[t*H/W,0,0,0, 0,t*ct,z1*st,-st, 0,-t*st,z1*ct,-ct, 0,-t*ct*cy,z1*(-st*cy-dist)+z2,st*cy+dist]);
    at(bp[i],'a0',gl.SHORT,true); at(bp[i+1],'a1',gl.SHORT,true); at(bn[i],'n0',gl.BYTE,true); at(bn[i+1],'n1',gl.BYTE,true); gl.uniform1f(u('f'),f); gl.uniform1f(u('r'),B.r*32767/8191); gl.uniform1f(u('bul'),(flex*.45+bis)*(.010+.026*clamp(m)));
    gl.uniform4fv(u('X'),X4); gl.uniform4f(u('Y'),Math.cos(yaw),Math.sin(yaw),0,0); gl.uniform3f(u('eye'),0,cy+st*dist,ct*dist); for (const k of ['Hd','S','E','W','H','K','F','T']) gl.uniform3f(u('j'+k),...J[k]); gl.uniform3f(u('sc'),...J.sc); gl.uniform4f(u('q'),...J.q,clamp(m)); gl.uniform1f(u('heat'),heat);
    for (const k in col) gl.uniform3f(u(k),...(typeof col[k]==='function'?col[k](clamp(m)):col[k])); gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0); }}; }

const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16)/255), blend = (a,b,f) => a.map((v,i) => lerp(v,b[i],f)), TAU = Math.PI*2, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, REST = 26;
// Colours in each theme. lo and hi: skin in the light, middle and shadow, for the normal guy and the giant. Then top, panels, seams, shorts, stripe, shoes, soles, bolts, hair, hair shine, edge light, eyes.
const LOOKS = {
  slate:{lo:'#C6CEDB #8B96A9 #3F4A60',hi:'#8CB2EE #4C71C2 #1A2C66',cT:'#161F3B',cU:'#2B3860',cN:'#6C86BC',cP:'#171D2B',cB:'#2F55D4',cS:'#171E31',cO:'#8CC8F5',cG:'#7CC8FF',cH:'#0F1524',cI:'#41537C',cR:'#9CCBFF',cK:'#F2FBFF',halo:'#5B93DE',ring:'#C4F3FF',glow:'#3F9BFF',disc:'#1A2338 #0D1424',wall:'#1D2840 #0A101E',edge:'#5C7FB5',dim:'#ffffff1f',line:'#8FC4FF'},
  orbit:{lo:'#CFCCD8 #928F9F #45424F',hi:'#BBA0F6 #7A54D0 #33206F',cT:'#1B1724',cU:'#352C49',cN:'#8A78B5',cP:'#17151D',cB:'#7D3CFB',cS:'#1C1826',cO:'#CDB4FF',cG:'#C09BFF',cH:'#121018',cI:'#4C4266',cR:'#C9AEFF',cK:'#FBF6FF',halo:'#7D4BE0',ring:'#E2D0FF',glow:'#8E4DFF',disc:'#211E2C #100E16',wall:'#2A2538 #0C0A11',edge:'#75659E',dim:'#ffffff1f',line:'#C4A2FF'},
  volt:{lo:'#A09E99 #6A6864 #33322F',hi:'#8C8C96 #4F4F58 #1B1B20',cT:'#ACABA5',cU:'#85837C',cN:'#4E4C48',cP:'#17161B',cB:'#7DBB12',cS:'#1B1A20',cO:'#B7FE26',cG:'#9BE010',cH:'#0F0E13',cI:'#3C3B45',cR:'#C9FF5A',cK:'#F4FFD6',halo:'#B2F03A',ring:'#C8FF4A',glow:'#A6EE1E',disc:'#2A2932 #17161B',wall:'#23222A #0B0A0E',edge:'#55535F',dim:'#ffffff2b',line:'#1B1A20'}};
const paint = L => { const out = {}, two = s => s.split(' ').map(hex), a = two(L.lo), b = two(L.hi); ['sL','sM','sD'].forEach((k,i) => { out[k] = m => blend(a[i],b[i],Math.min(1,m*1.2)); }); for (const k in L) if (/^c[A-Z]$/.test(k)) out[k] = hex(L[k]); return out; };
const CAM = {fov:.42,d:6.3,y:.90}, TILT = .18, RING = .73, DISC = .86, DEEP = .075, FACE = .38;
function stage(box,goal,got,theme) {
  const [bg,fg] = box.querySelectorAll('canvas'), Q = LOOKS[theme]||LOOKS.slate, disc = Q.disc.split(' '), wall = Q.wall.split(' '), calm = still(), col = paint(Q);
  const ground = bg.getContext('2d'); let c = ground, E = fg.E ??= engine(fg), W = 0,H = 0,R = 1,raf = 0,last = 0,t = 0,touched = 0,seen = true,drag = null,yaw = calm?FACE:-.7,vy = 0,held = -9,show = calm?got:0,want = calm?got:0,m = show/goal,vm = 0,flex = 0,bis = 0,act = null,which = 0,heat = 0,shake = 0,skip = false;
  const bits = [], waves = [], bolts = [], shapes = Array.from({length:9},(_,i) => ({x:(i%2?1:-1)*(.60+(i*37%10)/22),y:.22+(i*53%10)/6.2,z:-.25-(i%3)*.12,s:.026+(i*29%10)/330,p:i*1.7})), dots = Array.from({length:12},(_,i) => ({x:(i%2?-1:1)*(.45+(i*31%11)/17),y:.12+(i*47%13)/7,p:i*2.3,s:.006+(i%3)*.003}));
  const size = () => { R = Math.min(devicePixelRatio||1,2.5); W = box.clientWidth; H = box.clientHeight; for (const x of [bg,fg]) { x.width = W*R; x.height = H*R; } kept = {}; };
  const at = (x,y,z) => { const f = 1/Math.tan(CAM.fov/2), ct = Math.cos(TILT), st = Math.sin(TILT), v = y-CAM.y, q = CAM.d-(z*ct+v*st); return [W/2+x*f/q*H/2,H/2-(v*ct-z*st)*f/q*H/2,f/q*H/2]; };
  const arc = (r,a,b,y = 0,on = false,back = false) => { const n = b-a>5?72:24; for (let i = 0; i<=n; i++) { const g = back?b+(a-b)*i/n:a+(b-a)*i/n, p = at(Math.sin(g)*r,y,Math.cos(g)*r); i||on?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]); } }, loop = (r,a,b,y) => { c.beginPath(); arc(r,a,b,y); };
  const boom = k => { waves.push({t:0,k}); heat = Math.max(heat,.4+k*.6); if (k>.5) shake = k; const n = Math.round(8+k*22); for (let i = 0; i<n; i++) { const a = Math.random()*TAU; bits.push({a,r:.45+Math.random()*.4,y:0,v:.5+Math.random()*(1+k),l:0,e:.7+Math.random()*.9,s:.006+Math.random()*.010}); } };
  const flexNow = k => { act = {t:0,k:k??(which = 1-which),d:1.9}; }, clear = (h,a) => h+Math.round(clamp(a)*255).toString(16).padStart(2,'0');
  // The soft parts are drawn once and kept: light behind him, platform, and the ring for every number of sessions. A frame then only stacks these pictures.
  let kept = {}; const keep = (name,make,q = R) => { if (kept[name]) return kept[name]; const x = document.createElement('canvas'); x.width = W*q; x.height = H*q; c = x.getContext('2d'); c.setTransform(q,0,0,q,0,0); make(); c = ground; return kept[name] = x; };
  const segs = Math.max(1,goal), gap = segs>1?.075:0, half = .030, from = i => -Math.PI/2+TAU*i/segs+gap, piece = i => { const a = from(i), b = a+TAU/segs-gap*2; c.beginPath(); arc(RING+half,a,b); arc(RING-half,a,b,0,true,true); c.closePath(); };
  const light = () => { const o = at(0,1.1,0), l = at(-DISC,0,0), r = at(DISC,0,0), f = at(0,-DEEP,DISC), g = c.createRadialGradient(o[0],o[1],0,o[0],o[1],H*.60); for (const [k,v] of [[0,1],[.35,.66],[.7,.20],[1,0]]) g.addColorStop(k,clear(Q.halo,v)); c.fillStyle = g; c.fillRect(0,0,W,H);
    c.translate(W/2,f[1]-H*.012); c.scale(1,.16); const u = c.createRadialGradient(0,0,(r[0]-l[0])*.36,0,0,(r[0]-l[0])*.60); u.addColorStop(0,clear(Q.glow,.66)); u.addColorStop(1,Q.glow+'00'); c.fillStyle = u; c.beginPath(); c.arc(0,0,(r[0]-l[0])*.60,0,TAU); c.fill(); };
  const base = () => { const l = at(-DISC,0,0), r = at(DISC,0,0), f = at(0,-DEEP,DISC), b = at(0,0,-DISC), side = c.createLinearGradient(l[0],0,r[0],0); side.addColorStop(0,wall[1]); side.addColorStop(.5,wall[0]); side.addColorStop(1,wall[1]); c.beginPath(); arc(DISC,-Math.PI/2,Math.PI/2,0); arc(DISC,-Math.PI/2,Math.PI/2,-DEEP,true,true); c.closePath(); c.fillStyle = side; c.fill();
    loop(DISC,0,TAU); const top = c.createLinearGradient(0,b[1],0,f[1]); top.addColorStop(0,disc[1]); top.addColorStop(1,disc[0]); c.fillStyle = top; c.fill(); c.strokeStyle = Q.edge; c.globalAlpha = .7; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; c.fillStyle = Q.dim; for (let i = 0; i<segs; i++) { piece(i); c.fill(); } };
  const ring = k => () => { c.lineJoin = 'round'; c.lineWidth = 2; c.fillStyle = c.strokeStyle = Q.ring; c.shadowColor = Q.glow; for (let i = 0; i<k; i++) { piece(i); for (const blur of [26,26,9,9]) { c.shadowBlur = blur*R*H/460; c.fill(); } } c.shadowBlur = 0; for (let i = 0; i<k; i++) { piece(i); c.stroke(); } };
  function floor(p) {
    const put = (x,a) => { c.globalAlpha = clamp(a); c.drawImage(x,0,0,W,H); c.globalAlpha = 1; }; put(keep('light',light,1),.26+.40*p+.25*heat); put(keep('base',base),1);
    // fine cracks, brighter as he gets heavier
    c.strokeStyle = Q.edge; c.lineCap = 'round'; c.globalAlpha = .16+.42*p; c.lineWidth = 1; c.beginPath(); for (let i = 0; i<7; i++) { let g = i*.93+.35, r = .10; for (let k = 0; k<6; k++) { const q = at(Math.sin(g)*r,0,Math.cos(g)*r); k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); g += ((i*7+k*5)%5-2)*.085; r += .08+((i+k)%3)*.018; } } c.stroke(); c.globalAlpha = 1;
    const done = Math.floor(show), part = show-done; if (show>0) { const lit = keep('ring'+(part?segs:done),ring(part?segs:done)); c.save(); if (part) { const o = at(0,0,0); c.beginPath(); c.moveTo(o[0],o[1]); arc(1.25,-Math.PI/2,from(done)+(TAU/segs-gap*2)*part,0,true); c.closePath(); c.clip(); } put(lit,1); if (heat>.03) { c.globalCompositeOperation = 'lighter'; put(lit,heat*.6); } c.restore(); }
    const s = at(0,0,.02); for (const k of [1,.7]) { c.fillStyle = '#00000055'; c.beginPath(); c.ellipse(s[0],s[1],s[2]*(.30+.14*p)*k,s[2]*(.085+.03*p)*k,0,0,TAU); c.fill(); } }
  function air(p,dt) {
    for (let i = waves.length; i--;) { const w = waves[i]; w.t += dt*1.5; if (w.t>1) { waves.splice(i,1); continue; } loop(DISC*(1+w.t*(.10+.18*w.k)),0,TAU); c.globalAlpha = (1-w.t)**1.5; c.strokeStyle = Q.line; c.lineWidth = 1+4*(1-w.t); c.stroke(); } c.globalAlpha = 1;
    if (!calm && Math.random()<dt*(.5+p*5)) bits.push({a:Math.random()*TAU,r:.3+Math.random()*.55,y:0,v:.2+Math.random()*.4,l:0,e:1.6+Math.random()*1.8,s:.004+Math.random()*.007});
    c.fillStyle = Q.line; for (let i = bits.length; i--;) { const b = bits[i]; b.l += dt; b.y += b.v*dt; b.a += dt*.35; if (b.l>b.e) { bits.splice(i,1); continue; } const q = at(Math.sin(b.a)*b.r,b.y,Math.cos(b.a)*b.r), k = b.l/b.e; c.globalAlpha = Math.min(1,k*6)*(1-k); c.beginPath(); c.arc(q[0],q[1],b.s*q[2],0,TAU); c.fill(); }
    dots.forEach((d,i) => { const q = at(d.x+Math.sin(t*.3+d.p)*.02,d.y+Math.sin(t*.5+d.p)*.03,-.3); c.globalAlpha = clamp(p*13-i)*(.55+.3*Math.sin(t*1.3+d.p)); c.beginPath(); c.arc(q[0],q[1],d.s*q[2],0,TAU); c.fill(); });
    c.strokeStyle = Q.line; c.lineWidth = 1.5; c.lineJoin = 'round'; shapes.forEach((d,i) => { const q = at(d.x,d.y+Math.sin(t*.7+d.p)*.035,d.z), s = d.s*q[2]; c.globalAlpha = clamp(p*10-i)*.85; if (!c.globalAlpha) return; c.beginPath(); for (let k = 0; k<5; k++) { const g = k*TAU/5+t*.18*(i%2?1:-1)+d.p; c.lineTo(q[0]+Math.cos(g)*s,q[1]+Math.sin(g)*s); } c.closePath(); c.stroke(); }); c.globalAlpha = 1;
    if (!calm && p>.84 && heat>.12 && Math.random()<dt*heat*11) { const s = Math.random()<.5?-1:1, pts = []; let x = s*(.25+Math.random()*.45), y = .25+Math.random()*1.3; for (let k = 0; k<7; k++) { pts.push([x,y]); x += s*(.03+Math.random()*.07); y += (Math.random()-.42)*.2; } bolts.push({pts,l:0}); }
    for (let i = bolts.length; i--;) { const b = bolts[i]; b.l += dt; if (b.l>.2) { bolts.splice(i,1); continue; } c.globalAlpha = (1-b.l/.2); for (const [w,k] of [[5,'44'],[1.7,'']]) { c.strokeStyle = Q.line+k; c.lineWidth = w; c.beginPath(); b.pts.forEach(([x,y],j) => { const q = at(x,y,.1); j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); c.stroke(); } } c.globalAlpha = 1; }
  const smooth = (a,b,v) => ease(clamp((v-a)/(b-a)));
  function draw(dt) {
    const p = clamp(m), br = calm?0:Math.sin(t*1.9)*(t-touched>REST-3?clamp((REST-(t-touched))/3):1); c.setTransform(R,0,0,R,0,0); c.clearRect(0,0,W,H); floor(p); air(p,dt);
    if (E) E.draw({m:p,flex,bis,br,yaw,tilt:TILT,heat:clamp(heat*.8+smooth(.72,1,p)*.10),cam:CAM,sway:calm?0:Math.sin(t*.7)*.5,col});
    const s = shake*shake*7; box.firstElementChild.style.transform = s>.05?`translate(${Math.sin(t*71)*s}px,${Math.cos(t*83)*s}px)`:''; }
  function frame(now) { raf = 0; const raw = (now-(last||now))/1000, idle = t-touched>4 && !act && Math.abs(want-show)<.01; if (idle && !skip && raw<.03) { skip = true; raf = requestAnimationFrame(frame); return; } skip = false; const dt = Math.min(.05,raw); last = now; t += dt;
    if (show!==want) { const s = Math.sign(want-show), was = show; show += s*dt*2.1; if ((want-show)*s<=0) show = want; if (s>0 && Math.floor(show)>Math.floor(was)) { const all = show>=goal; boom(all?1:.28); if (all) flexNow(1); else if (show===want) flexNow(0); } }
    const goalM = show/goal; vm += ((goalM-m)*95-vm*13)*dt; m += vm*dt; heat *= Math.exp(-dt*2.2); shake *= Math.exp(-dt*5);
    let f = 0,b = 0; if (act) { act.t += dt; const k = smooth(0,.28,act.t)*(1-smooth(act.d-.45,act.d,act.t)), e = k*(1+.05*Math.sin(act.t*34)*(act.t<1?1:0)); act.k ? f = e : b = e; if (act.t>act.d) act = null; } flex += (f-flex)*(1-Math.exp(-dt*24)); bis += (b-bis)*(1-Math.exp(-dt*24));
    if (!drag) { yaw += vy*dt; vy *= Math.exp(-dt*2.4); if (t-held>2.2) { const home = Math.round(yaw/TAU)*TAU+(act?.10:calm?FACE:FACE+.10*Math.sin(t*.5+1)); yaw += (home-yaw)*(1-Math.exp(-dt*2.6)); } }
    draw(dt); if (seen && !document.hidden && !(t-touched>REST) && !(calm && !drag && !act && Math.abs(vm)<.003 && Math.abs(goalM-m)<.003 && show===want && t-held>4)) raf = requestAnimationFrame(frame); else last = 0; }
  const wake = () => { touched = t; if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const down = e => { drag = {x:e.clientX,y:e.clientY,yaw,px:e.clientX,at:performance.now(),far:0}; vy = 0; fg.setPointerCapture && fg.setPointerCapture(e.pointerId); wake(); };
  const move = e => { if (!drag) return; const now = performance.now(), dx = e.clientX-drag.x, dt = Math.max(8,now-drag.at)/1000; drag.far = Math.max(drag.far,Math.hypot(dx,e.clientY-drag.y)); yaw = drag.yaw+dx/W*4.2; vy = vy*.6+((e.clientX-drag.px)/W*4.2/dt)*.4; drag.px = e.clientX; drag.at = now; held = t; wake(); };
  const up = () => { if (!drag) return; const d = drag; drag = null; vy = calm?0:Math.max(-12,Math.min(12,vy)); if (d.far<8) { vy = 0; held = -9; flexNow(); boom(clamp(m)>.95?.8:.15+.3*clamp(m)); } wake(); }, lost = () => { drag = null; held = t; wake(); };
  const gone = e => { e.preventDefault(); E = fg.E = null; }, back = () => { E = fg.E = engine(fg); wake(); }, resize = () => { size(); wake(); }; size();
  const io = new IntersectionObserver(x => { seen = x[0].isIntersecting; wake(); }); io.observe(box); const ls = [[document,'visibilitychange',wake],[window,'resize',resize],[fg,'pointerdown',down],[fg,'pointermove',move],[fg,'pointerup',up],[fg,'pointercancel',lost],[fg,'webglcontextlost',gone],[fg,'webglcontextrestored',back]]; for (const [o,n,f] of ls) o.addEventListener(n,f); draw(0); wake();
  if (!calm) setTimeout(() => { want = got; wake(); },550);
  return {to(n) { want = n; if (calm) { show = n; m = n/goal; vm = 0; } wake(); },end() { cancelAnimationFrame(raf); raf = 0; seen = false; io.disconnect(); for (const [o,n,f] of ls) o.removeEventListener(n,f); }}; }

const many = (n,a) => n+' '+a+(n===1?'':'s');
export function Beast() {
  const S = get(), to = C.today(), from = C.add(to,-6), n = C.inRange(S.workouts,from,to).length+C.inRange(S.activities,from,to).length, goal = Math.max(1,Math.min(7,+S.goals.gym||4)), got = Math.min(n,goal), box = useRef(), st = useRef(null), [peek,look] = useState(null), [ready,setReady] = useState(!!B), v = peek===null?got:peek, p = v/goal;
  useEffect(() => { const cv = box.current.querySelector('canvas+canvas'); if (!B) import('./guy-model.js').then(x => { B = x.B; D = x.D; setReady(true); }).catch(() => {}); return () => { if (!cv.E) return; cv.E = null; const x = cv.getContext('webgl').getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }; },[]); // hands the graphics memory back when Me closes
  useEffect(() => { if (!ready) return; const s = st.current = stage(box.current,goal,got,S.theme); return () => { st.current = null; s.end(); }; },[ready,S.theme,goal,got]);
  useEffect(() => { if (st.current) st.current.to(v); if (peek===null) return; const id = setTimeout(() => look(null),6000); return () => clearTimeout(id); },[peek]);
  const left = goal-v, name = !v?'Just a normal guy':p<.5?'Warming up':p<1?(left===1?'Almost a beast':'Getting strong'):'Beast mode';
  return html`<div class="guy" ref=${box}><div><canvas aria-hidden="true"></canvas><canvas role="img" aria-label=${`${name}. ${many(n,'session')} in the last 7 days, ${goal} for beast mode.`}></canvas></div></div>
    <div class="grow" role="group" aria-label="See him at every size">${Array.from({length:goal+1},(_,i) => html`<button key=${i} class=${i<=got?'on':''} aria-pressed=${i===v} aria-label=${'After '+many(i,'session')} onClick=${() => look(i===got?null:i)}><i style=${`--s:${(8+14*i/goal).toFixed(1)}px`}></i></button>`)}</div>
    <div class="pcap" role="status"><p class="pbig" key=${name+v}><b>${name}</b></p><p>${peek!==null ? peek ? `This is him after ${many(peek,'session')} in 7 days` : 'This is him after a week off' : left ? (n?`${many(n,'session')} in 7 days, ${left} more for beast mode`:'One workout and he starts to grow') : `${many(n,'session')} in 7 days. Skip a week and he shrinks`}</p></div>`;
}
