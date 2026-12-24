// Moving background for the sign-up page: a sheet of facets that ripples like cloth and catches a light.
// The light follows the pointer, and pulse() sends a wave out from a point.
const STOPS = [[0,8,17,31],[.3,15,33,60],[.55,26,62,112],[.78,48,108,190],[1,132,188,250]];
const RAMP = Array.from({length:97},(_,i) => { const s = i/96, k = Math.max(1,STOPS.findIndex(q => q[0]>=s)), a = STOPS[k-1], b = STOPS[k], f = (s-a[0])/(b[0]-a[0]); return `rgb(${[1,2,3].map(j => Math.round(a[j]+(b[j]-a[j])*f)).join()})`; });
const rnd = n => { const x = Math.sin(n*127.1)*43758.5453; return x-Math.floor(x); };

export function facets(cv) {
  const c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)'), waves = [], to = {x:.72,y:.12}, at = {x:.72,y:.12};
  let W = 0, H = 0, D = 1, g = 60, cols = 0, rows = 0, P = [], raf = 0, touched = -1e9;
  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight; D = Math.min(devicePixelRatio||1,1.5); cv.width = W*D; cv.height = H*D;
    g = Math.max(58,Math.min(118,Math.sqrt(W*H/105))); cols = Math.ceil(W/g)+3; rows = Math.ceil(H/g)+3; P = [];
    for (let j = 0; j<rows; j++) for (let i = 0; i<cols; i++) P.push({bx:(i-1+(j%2)*.5+(rnd(i*7+j*31)-.5)*.62)*g,by:(j-1+(rnd(i*13+j*17+5)-.5)*.62)*g,f:rnd(i+j*57)*6.28,x:0,y:0,z:0});
    draw(performance.now());
  };
  const tri = (a,b,d,lx,ly) => {
    const ux = b.x-a.x, uy = b.y-a.y, uz = b.z-a.z, vx = d.x-a.x, vy = d.y-a.y, vz = d.z-a.z, nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = Math.abs(ux*vy-uy*vx), cx = (a.x+b.x+d.x)/3, cy = (a.y+b.y+d.y)/3;
    const sg = ux*vy-uy*vx<0?-1:1, dx = lx-cx, dy = ly-cy, dz = g*4.2, n = Math.hypot(nx,ny,nz)||1, l = Math.hypot(dx,dy,dz), lit = Math.max(0,(nx*sg*dx+ny*sg*dy+nz*dz)/(n*l));
    const near = Math.exp(-(dx*dx+dy*dy)/(2*(Math.min(W,H)*.62)**2)); let s = .1+.3*lit*lit+.75*near*lit**3+(a.w+b.w+d.w)*.12;
    // Keep the middle calm, so the words over it stay easy to read.
    const calm = Math.exp(-(((cx-W/2)/Math.max(300,W*.3))**4))*Math.min(1,Math.max(0,(cy/H-.2)/.16))*Math.min(1,Math.max(0,(1.02-cy/H)/.08)); s = Math.min(1,s)*(1-.46*calm);
    c.fillStyle = c.strokeStyle = RAMP[Math.max(0,Math.min(96,Math.round(s*96)))]; c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.lineTo(d.x,d.y); c.closePath(); c.fill(); c.stroke();
  };
  function draw(ms) {
    // The browser can reset the canvas at any time (graphics driver restart), which drops the scale. So set it on every frame.
    c.setTransform(D,0,0,D,0,0);
    const t = ms/1000, idle = ms-touched>2600; if (idle) { to.x = .5+.46*Math.sin(t*.23+1); to.y = .3+.3*Math.sin(t*.31+4); }
    at.x += (to.x-at.x)*.035; at.y += (to.y-at.y)*.035;
    while (waves.length && t-waves[0].t>3) waves.shift();
    for (const p of P) {
      p.x = p.bx+Math.sin(t*.42+p.f)*g*.17; p.y = p.by+Math.cos(t*.36+p.f*1.7)*g*.17; p.w = 0;
      let z = Math.sin(p.bx*.0085+t*.55)+Math.sin(p.by*.0105-t*.47+p.bx*.004)*.9+Math.sin((p.bx-p.by)*.006+t*.33+p.f*.35)*.8;
      for (const w of waves) { const e = t-w.t, q = (Math.hypot(p.bx-w.x,p.by-w.y)-e*Math.max(W,H)*.62)/(g*1.15), k = Math.exp(-q*q)*Math.max(0,1-e/2.4); z += k*2.4; p.w += k; }
      p.z = z*g*.36;
    }
    c.lineWidth = .8; c.lineJoin = 'round'; const lx = at.x*W, ly = at.y*H;
    for (let j = 0; j<rows-1; j++) for (let i = 0; i<cols-1; i++) { const a = P[j*cols+i], b = P[j*cols+i+1], d = P[(j+1)*cols+i], e = P[(j+1)*cols+i+1]; if (j%2) { tri(a,b,e,lx,ly); tri(a,e,d,lx,ly); } else { tri(a,b,d,lx,ly); tri(b,e,d,lx,ly); } }
  }
  const loop = ms => { draw(ms); raf = requestAnimationFrame(loop); }, start = () => { cancelAnimationFrame(raf); still.matches ? draw(4000) : raf = requestAnimationFrame(loop); };
  const move = e => { to.x = e.clientX/Math.max(1,W); to.y = e.clientY/Math.max(1,H); touched = performance.now(); };
  size(); start(); cv.addEventListener('contextrestored',start); addEventListener('resize',size); addEventListener('pointermove',move,{passive:true}); addEventListener('pointerdown',move,{passive:true}); still.addEventListener('change',start);
  return {pulse:(x,y) => { if (!still.matches) waves.push({x,y,t:performance.now()/1000}); },stop:() => { cancelAnimationFrame(raf); cv.removeEventListener('contextrestored',start); removeEventListener('resize',size); removeEventListener('pointermove',move); removeEventListener('pointerdown',move); still.removeEventListener('change',start); }};
}
