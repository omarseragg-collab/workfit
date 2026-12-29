# Turns body.py into guy-model.js (copy it to js/). Needs numpy, scipy, scikit-image and fast-simplification: python build.py
# Change one part only: ONLY=shoe python build.py. Finished parts are kept in parts.pkl.
import numpy as np,time,sys,json,base64,zlib
from body import *
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from multiprocessing import get_context
TM=.6;LV=[0,1/3,2/3,1];NAMES=['skin','hair','top','shorts','band','shoe'];Z=float(sys.argv[1]) if len(sys.argv)>1 else 1
TRIS=dict(skin=17000,hair=3400,top=6400,shorts=3600,band=900,shoe=4600);VOX=dict(skin=.0050,hair=.0030,top=.0055,shorts=.0055,band=.0030,shoe=.0034)
def grad(P,f,h=.0012): G=np.stack([f(P+A(*(h*(np.arange(3)==i))))-f(P-A(*(h*(np.arange(3)==i)))) for i in range(3)],1)/(2*h);return G/np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-6)
def snap(P,g,act,it):
    fs_=[lambda X:base(X,g)]+[(lambda X,i=i:cut(X,g,i)) for i in range(len(g['cuts']))]
    for _ in range(it):
        for j,f in enumerate(fs_):
            w=act[:,j]
            if w.any(): Q=P[w];P[w]=Q-grad(Q,f)*np.clip(f(Q),-.02,.02)[:,None]*(.9 if j else .85)
    return P
def lap(T,F,k,free):
    nb=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);nb=np.concatenate([nb,nb[:,::-1]]);deg=np.maximum(np.bincount(nb[:,0],minlength=len(T)),1)[:,None]
    return T+(np.stack([np.bincount(nb[:,0],T[nb[:,1],i],len(T)) for i in range(3)],1)/deg-T)*k*free
def part(nm):
    t0=time.time();g=PARTS[nm](TM);J=g['J'];vx=VOX[nm];c=4;pts=np.concatenate([np.stack([p['c']-p['r'].max()*1.15-p['box'],p['c']+p['r'].max()*1.15+p['box']]) for p in g['P'] if p['op']>0]);lo=pts.min(0)-.03;hi=pts.max(0)+.03
    if g['sym']: hi[0]=max(hi[0],-lo[0]);lo[0]=-hi[0] if nm not in('band','shoe') else lo[0]
    lo[1]=max(lo[1],-.02);one_side=nm in('band','shoe')
    sh=np.ceil((hi-lo)/vx).astype(int)+1;cs=sh//c+2;G=np.stack(np.meshgrid(*[np.arange(s)*c*vx for s in cs],indexing='ij'),-1).reshape(-1,3)+lo
    cd=sdf(G,g).reshape(cs);vol=np.repeat(np.repeat(np.repeat(cd,c,0),c,1),c,2)[:sh[0],:sh[1],:sh[2]].copy();ix=np.argwhere(np.abs(vol)<c*vx*2.4);vol[tuple(ix.T)]=sdf(ix*vx+lo,g)
    V,F,_,_=marching_cubes(vol,0,spacing=(vx,)*3);V=V+lo
    e=np.concatenate([F[:,:2],F[:,1:]]);k,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2),directed=False);b=np.bincount(l).argmax();keep=l==b;mp=np.cumsum(keep)-1;F=mp[F[keep[F].all(1)]];V=V[keep]
    nt=int(TRIS[nm]*Z/(2 if one_side else 1));Hd=J['Hd'];r0=.172
    if nm=='skin': ds=V-Hd;r=np.linalg.norm(ds,axis=1,keepdims=True);V=Hd+ds*np.where(r<r0,2.3,(r+1.3*r0)/np.maximum(r,1e-9))
    V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=max(0,1-nt/len(F)),agg=3);V=V.astype(float)
    if nm=='skin': ds=V-Hd;r=np.linalg.norm(ds,axis=1,keepdims=True);V=Hd+ds*np.where(r<2.3*r0,1/2.3,(r-1.3*r0)/np.maximum(r,1e-9))
    nc=len(g['cuts']);act=np.stack([np.abs(base(V,g))]+[np.abs(cut(V,g,i)) for i in range(nc)],1)<np.array([.004]+[.0035]*nc)
    act[~act.any(1),0]=True;V=snap(V,g,act,4)
    if g['sym']: sg=np.where(V[:,0]<0,-1.,1.)
    else: sg=np.ones(len(V))
    Q=V.copy();Q[:,0]*=sg;_,E=base(V,g,True);use=np.array([p['op']>0 and p['name'][:3] not in('scm','cla') for p in g['P']])
    if nm=='hair': use=np.array([p['op']>0 for p in g['P']])
    w=np.exp(-np.maximum(E,-.004)/.010)*use;w/=np.maximum(w.sum(1,keepdims=True),1e-12)
    head=np.array([p['bone']=='head' and p['name'] not in('neck','scm') for p in g['P']]);hw=np.clip(w[:,head].sum(1)*1.6,0,1)[:,None] if head.any() else np.zeros((len(V),1))
    jw=np.zeros((len(V),1))
    if nm=='skin': jw=np.clip((J['Hd'][1]-.082*J['s']-V[:,1:2])/.015,0,1)
    free=np.maximum(1-hw,jw)*(act.sum(1)==1)[:,None]
    if nm in('skin','top','shorts'): # even out the triangles along every fold
        ff=np.maximum(free,.12*(act.sum(1)==1)[:,None]);V[:,0]=np.where(np.abs(V[:,0])<.002,0,V[:,0])
        for r in range(8):
            for _ in range(3): V=lap(V,F,.45,ff)
            V=snap(V,g,act,2)
    def level(m,src):
        pr=PARTS[nm](m);Q0,w0,P0=src;T=np.zeros_like(Q0)
        for i,(a,b) in enumerate(zip(P0,pr['P'])):
            if a['op']<0: continue
            T+=w0[:,i:i+1]*(b['c']+(((Q0-a['c'])@a['R'])/(a['r']+a['box'])*(b['r']+b['box']))@b['R'].T)
        if g['sym']: T[:,0]=np.where(np.abs(Q0[:,0])<.004,Q0[:,0],np.maximum(T[:,0],.001));T[:,0]*=sg
        for r in range(9):
            if abs(m-TM)>.01:
                for _ in range(2): T=lap(T,F,.3,free)
            T=snap(T,pr,act,1+(r>6)*3)
        N=grad(T,lambda X:sdf(X,pr));return T,N
    def run(m):
        if m==0 and nm in('skin','top','shorts'):
            s_=.3;T=level(s_,(Q,w,g['P']))[0];p_=PARTS[nm](s_);_,e=base(T,p_,True);w1=np.exp(-np.maximum(e,-.004)/.012)*use;w1/=w1.sum(1,keepdims=True);q1=T.copy();q1[:,0]*=sg;return level(m,(q1,w1,p_['P']))
        return level(m,(Q,w,g['P']))
    if nm=='skin':
        import os,pickle,tempfile;fl=[];kids=[]
        for m in LV:
            f=tempfile.mktemp(dir='.');fl.append(f);k=os.fork()
            if k==0: pickle.dump(run(m),open(f,'wb'));os._exit(0)
            kids.append(k)
        for k in kids: os.waitpid(k,0)
        out=[pickle.load(open(f,'rb')) for f in fl];[os.remove(f) for f in fl]
    else: out=[run(m) for m in LV]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    if (fn*grad(V[F].mean(1),lambda X:sdf(X,g))).sum()<0: F=F[:,::-1]
    flips=[round(float(((np.cross(T[F[:,1]]-T[F[:,0]],T[F[:,2]]-T[F[:,0]])*N[F].sum(1)).sum(1)<0).mean()),4) for T,N in out]
    wb=np.exp(-np.maximum(E,-.02)/.022)*use;wb/=np.maximum(wb.sum(1,keepdims=True),1e-12);B=np.zeros((len(V),11));R=(sg<0).astype(int);ar=np.arange(len(V))
    for i,p in enumerate(g['P']):
        b=p['bone']
        if b in('pelvis','chest','head'): B[:,BONES.index(b)]+=wb[:,i]
        elif b=='shoulder': B[:,1]+=wb[:,i]*.42;B[ar,3+R]+=wb[:,i]*.58
        else: B[ar,{'armU':3,'armF':5,'thigh':7,'shin':9}[b]+R]+=wb[:,i]
    if nm=='top': # the sleeve edge follows the shoulder a little
        q=Q-J['S'];k=np.clip(1-np.linalg.norm(q,axis=1)/.20,0,1)*.30;B*=(1-k)[:,None];B[ar,3+R]+=k
    if nm=='shorts': # legs of the shorts swing with the thighs
        q=(Q-J['H'])@n(J['K']-J['H'])/np.linalg.norm(J['K']-J['H']);k=np.clip((q+.12)/.42,0,1);k=k*k*(3-2*k);B[:]=0;B[:,0]=1-k;B[ar,7+R]=k
    if nm=='top': gl=PARTS[nm](1);edv=np.abs(cut(out[3][0],gl,2))
    names=[p['name'] for p in g['P']];ex=np.zeros(len(V))
    if nm=='skin': ex=w[:,names.index('bic')]-w[:,names.index('tri')]*.55
    ed=edv if nm=='top' else np.ones(len(V))
    if one_side: # mirror the finished piece for the other side
        mx=lambda X:X*A(-1,1,1);k=len(V);out=[(np.concatenate([T,mx(T)]),np.concatenate([N,mx(N)])) for T,N in out];F=np.concatenate([F,F[:,::-1]+k]);B2=B.copy();B2[:,[3,4,5,6,7,8,9,10]]=B[:,[4,3,6,5,8,7,10,9]];B=np.concatenate([B,B2]);ex=np.tile(ex,2);ed=np.tile(ed,2)
    print(nm,'verts',len(out[0][0]),'tris',len(F),'flipped',flips,round(time.time()-t0,1),'s',flush=True);return dict(out=out,F=F,B=B,ex=ex,ed=ed)
def shade(m): # soft shadow in the folds of each part, and which skin is under clothes (tucked in a little so it never shows through)
    i=LV.index(m);G_={k:PARTS[k](m) for k in NAMES};o=[]
    for k,p in zip(NAMES,R_):
        T,N=p['out'][i];q=np.zeros(len(T))
        for h,wt in((.014,.30),(.028,.45),(.060,.25)): q+=wt*np.clip(1-(1-sdf(T+N*h,G_[k])/h)*(1.5 if h<.05 else 1),0,1)
        if k=='skin': # the arms move away from the body, so the body casts no baked shadow on them
            ga=dict(G_[k],P=[x for x in G_[k]['P'] if x['bone'] in('armU','armF','shoulder')]);qa=np.zeros(len(T));w=np.clip((p['B'][:,3:7].sum(1)-.22)/.25,0,1)
            for h,wt in((.014,.30),(.028,.45),(.060,.25)): qa+=wt*np.clip(1-(1-base(T+N*h,ga)/h)*(1.5 if h<.05 else 1),0,1)
            q=q*(1-w)+qa*w
        o.append(q)
    T,N=R_[0]['out'][i];cov=np.zeros(len(T),bool);T=T.copy()
    for k,mg in(('top',.012),('shorts',.016)):
        g=G_[k];c=np.all([cut(T,g,j)<-mg for j in range(2)],0);d=base(T,g);Bn=R_[0]['B'];mine=(Bn[:,3:7].sum(1)<.30) if k=='top' else (Bn[:,[0,1,7,8]].sum(1)>.6);c=c&mine&(d<.022);T-=N*(np.clip(.012+d,0,.034)*c)[:,None];cov|=np.all([cut(T,g,j)<-.030 for j in range(len(g['cuts']))],0)&(d<.02)&mine
    hid=cov|(sdf(T,G_['shoe'])<-.012)|(sdf(T,G_['band'])<-.010)|(sdf(T,G_['hair'])<-.012);return np.concatenate(o),hid,T
if __name__=='__main__':
    import os,pickle
    only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else NAMES;old=pickle.load(open('parts.pkl','rb')) if os.path.exists('parts.pkl') else {}
    todo=[k for k in NAMES if k in only or k not in old]
    with get_context('fork').Pool(4) as po: old.update(zip(todo,po.map(part,todo,chunksize=1)))
    pickle.dump(old,open('parts.pkl','wb'));R_=[old[k] for k in NAMES]
    with get_context('fork').Pool(4) as po: S_=po.map(shade,LV,chunksize=1)
    sk=len(R_[0]['out'][0][0]);hid=np.all([x[1] for x in S_],0)
    for l in range(4): R_[0]['out'][l]=(S_[l][2],R_[0]['out'][l][1]);F0=R_[0]['F'];F0=F0[~hid[F0].all(1)];Fs=[];o=0
    for i,p in enumerate(R_): Fs.append((F0 if i==0 else p['F'])+o);o+=len(p['out'][0][0])
    F=np.concatenate(Fs);mat=np.concatenate([np.full(len(p['out'][0][0]),i) for i,p in enumerate(R_)]);cat=lambda k:np.concatenate([p[k] for p in R_])
    used=np.zeros(o,bool);used[F.ravel()]=True;mp=np.cumsum(used)-1;F=mp[F];pos=np.stack([np.concatenate([p['out'][l][0] for p in R_])[used] for l in range(4)]);nor=np.stack([np.concatenate([p['out'][l][1] for p in R_])[used] for l in range(4)]);ao=np.stack([x[0][used] for x in S_]);B=cat('B')[used];ex=cat('ex')[used];ed=cat('ed')[used];mat=mat[used]
    tp=np.argsort(-B,1)[:,:4];tw=np.take_along_axis(B,tp,1);tw/=tw.sum(1,keepdims=True);rng=np.abs(pos).max()*1.001
    js=[]
    for m in LV:
        J=joints(m);o_,R,sc=shoeframe(J);js.append({**{k:[round(float(x),4) for x in J[k]] for k in('S','E','W','H','K','F','C','N','Hd')},'q':[round(float(J[k]),4) for k in('s','hem','leg')],'sc':[round(float(x),4) for x in sc],'T':[round(float(x),4) for x in R[:,2]]})
    # neighbouring vertices next to each other pack better
    od=np.lexsort((np.round(pos[2][:,0]*6),np.round(pos[2][:,1]*30),mat));iv=np.argsort(od);F=iv[F];F=F[np.argsort(F.min(1))]
    pos,nor,ao=pos[:,od],nor[:,od],ao[:,od];tp,tw,ex,ed,mat=tp[od],tw[od],ex[od],ed[od],mat[od]
    # everything is stored as small differences (to the vertex before, and to the size before), which packs well; js/guy.js adds them up again
    dv=lambda a:np.concatenate([a[:1],a[1:]-a[:-1]]);P16=np.round(pos/rng*8191).astype(np.int32);dl=dv(P16);dl[:,1:]-=dl[:,:-1].copy();sp=lambda a:np.ascontiguousarray(a.astype('<i2')).view(np.uint8).reshape(-1,2).T.tobytes();by=lambda a:(a&255).astype(np.uint8).tobytes()
    raw=b''.join([sp(dl.transpose(0,2,1).reshape(-1)),by(dv(np.round(nor*127).astype(int)).transpose(0,2,1)),by(dv((np.clip(ao,0,1)*127).astype(int))),by(tp.T),by(np.round(tw*255).astype(int).T),by(mat),by(np.clip(ex*127+128,0,255).astype(int)),by(np.clip(ed/.04*255,0,255).astype(int)),sp(np.diff(F.reshape(-1).astype(np.int64),prepend=0))])
    print('verts',len(mat),'tris',len(F),'raw KB',len(raw)//1024,'zip KB',len(zlib.compress(raw,9))//1024)
    open('guy-model.js','w').write('export const B='+json.dumps(dict(n=len(mat),t=len(F),l=4,z=len(raw),r=round(float(rng),6),j=js),separators=(',',':'))+',D="'+base64.b64encode(zlib.compress(raw,9)[2:-4]).decode()+'";\n')
