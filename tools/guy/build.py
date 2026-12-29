# Turns body.py into js/guy-model.js. Needs numpy, scipy, scikit-image and fast-simplification: python build.py 13000
import numpy as np,time,sys,json,base64
from body import *
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.spatial import cKDTree
t0=time.time();TM=.55;NT=int(sys.argv[1]) if len(sys.argv)>1 else 13000;LV=[0,1/3,2/3,1]
PR,J=prims(TM);vx=.0052;lo=A(-.94,-.02,-.30);hi=A(.94,2.02,.36);sh=np.ceil((hi-lo)/vx).astype(int)+1
# coarse pass, then only the cells close to the skin
c=4;cs=sh//c+2;g=np.stack(np.meshgrid(*[np.arange(s)*c*vx for s in cs],indexing='ij'),-1).reshape(-1,3)+lo
cd=sdf(g,TM,PR).reshape(cs);vol=np.repeat(np.repeat(np.repeat(cd,c,0),c,1),c,2)[:sh[0],:sh[1],:sh[2]].copy()
idx=np.argwhere(np.abs(vol)<c*vx*2.2);vol[tuple(idx.T)]=sdf(idx*vx+lo,TM,PR)
V,F_,_,_=marching_cubes(vol,0,spacing=(vx,)*3);V=V+lo;print('fine',len(V),len(F_),round(time.time()-t0,1))
# keep the biggest piece
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
def biggest(V,F):
    e=np.concatenate([F[:,:2],F[:,1:]]);k,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2),directed=False);b=np.bincount(l).argmax();keep=l==b;mp=np.cumsum(keep)-1;F=F[keep[F].all(1)];return V[keep],mp[F]
V,F_=biggest(V,F_)
# the head needs far more detail than the rest, so the two parts are simplified on their own and share a frozen seam
def simp(V,F,target):
    r=1-target/len(F);a,b=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=r,agg=3);return a.astype(float),b
r0=.135;ds=V-J['Hd'];r=np.linalg.norm(ds,axis=1,keepdims=True);W2=J['Hd']+ds*np.where(r<r0,2.1,(r+1.1*r0)/np.maximum(r,1e-9))
sm,F_=simp(W2,F_,NT);ds=sm-J['Hd'];r=np.linalg.norm(ds,axis=1,keepdims=True);V=J['Hd']+ds*np.where(r<2.1*r0,1/2.1,(r-1.1*r0)/np.maximum(r,1e-9))
print('light',len(V),len(F_),round(time.time()-t0,1))
def grad(P,m,pr,h=.0015):
    G=np.stack([sdf(P+A(*(h*(np.arange(3)==i))),m,pr)-sdf(P-A(*(h*(np.arange(3)==i))),m,pr) for i in range(3)],1)/(2*h);return G/np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-6)
def snap(P,m,pr,it=5):
    for _ in range(it): d=sdf(P,m,pr);P=P-grad(P,m,pr)*np.clip(d,-.02,.02)[:,None]*.8
    return P
V=snap(V,TM,PR,3);sg=np.where(V[:,0]<0,-1.,1.);Q=V.copy();Q[:,0]*=sg
_,E=sdf(V,TM,PR,True);use=np.array([p['op']>0 and p['name'][:3] not in('ser','cla','scm') for p in PR]);w=np.exp(-np.maximum(E,-.004)/.010)*use;w/=w.sum(1,keepdims=True)
nb=np.concatenate([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]);nb=np.concatenate([nb,nb[:,::-1]]);deg=np.bincount(nb[:,0],minlength=len(V))[:,None];hn=[i for i,p in enumerate(PR) if p['bone']=='head' and p['name'] not in('neck','scm')];hw=np.clip(w[:,hn].sum(1)*1.6,0,1)[:,None]
def level(m,src=None):
    pr,_=prims(m);T=np.zeros_like(Q);Q0,w0,P0=src or (Q,w,PR)
    for i,(a,b) in enumerate(zip(P0,pr)):
        if a['op']<0: continue
        q=((Q0-a['c'])@a['R'])/(a['r']+a['box']);T+=w0[:,i:i+1]*(b['c']+(q*(b['r']+b['box']))@b['R'].T)
    T[:,0]=np.where(np.abs(Q0[:,0])<.004,Q0[:,0],np.maximum(T[:,0],.001));T=T*np.stack([sg,sg*0+1,sg*0+1],1)
    for r in range(11):
        for _ in range(3): T=T+(np.stack([np.bincount(nb[:,0],T[nb[:,1],i],len(V)) for i in range(3)],1)/deg-T)*.3*(1-hw)*(abs(m-TM)>.01)
        T=snap(T,m,pr,1+(r>8)*3)
    N=grad(T,m,pr);o=np.zeros(len(T))
    for h_,wt in((.012,.4),(.03,.35),(.07,.25)): o+=wt*np.clip(sdf(T+N*h_,m,pr)/h_,0,1)
    fn=np.cross(T[F_[:,1]]-T[F_[:,0]],T[F_[:,2]]-T[F_[:,0]]);bad=((fn*grad(T[F_].mean(1),m,pr)).sum(1)<0).mean();print('m',round(m,2),'resid',np.abs(sdf(T,m,pr)).max().round(4),'flipped',round(bad,4),'top',T[:,1].max().round(2),flush=True);return T,o,N
from multiprocessing import get_context
def far(m): # the slim end is reached in two steps, which keeps the skin tidy
    if m>.01: return level(m)
    s_=.28;T=level(s_)[0];p_=prims(s_)[0];_,e=sdf(T,s_,p_,True);w1=np.exp(-np.maximum(e,-.004)/.012)*use;w1/=w1.sum(1,keepdims=True);q1=T.copy();q1[:,0]*=sg;return level(m,(q1,w1,p_))
with get_context('fork').Pool(4) as po: r_=po.map(far,LV,chunksize=1)
out,ao,nor=zip(*r_)
if (np.cross(V[F_[:,1]]-V[F_[:,0]],V[F_[:,2]]-V[F_[:,0]])*grad(V[F_].mean(1),TM,PR)).sum()<0: F_=F_[:,::-1]
# bones: 0 pelvis 1 chest 2 head 3/4 upper arm 5/6 forearm 7/8 thigh 9/10 shin
wb=np.exp(-np.maximum(E,-.02)/.022)*use;wb/=wb.sum(1,keepdims=True);B=np.zeros((len(V),11));R=sg<0
for i,p in enumerate(PR):
    b=p['bone'];
    if b in('pelvis','chest','head'): B[:,BONES.index(b)]+=wb[:,i]
    elif b=='shoulder': B[:,1]+=wb[:,i]*.42;B[np.arange(len(V)),3+R]+=wb[:,i]*.58
    else: B[np.arange(len(V)),{'armU':3,'armF':5,'thigh':7,'shin':9}[b]+R]+=wb[:,i]
top=np.argsort(-B,1)[:,:4];tw=np.take_along_axis(B,top,1);tw/=tw.sum(1,keepdims=True)
# colour regions as distances, so their edges stay sharp however light the mesh is
Hd=J['Hd'];q=(Q-Hd)/(1+.06*TM);n_=lambda s:next(i for i,p in enumerate(PR) if p['name']==s)
line=.056-.95*np.clip(.075-q[:,2],0,.075)-.35*np.clip(-q[:,2],0,.12)-.10*np.clip(np.abs(q[:,0])-.035,0,.03);hair=np.minimum(q[:,1]-line,(E[:,n_('ear')]-.004)*2.5)
H,K=J['H'],J['K'];v=(Q-H)@n(K-H)/np.linalg.norm(K-H);an=np.arctan2(Q[:,2]-H[2],Q[:,0]-(H[0]+(K[0]-H[0])*v))
tear=np.abs(((an/(2*np.pi)*9)%1)-.5)*2 # 0..1 zigzag round the leg, for the giant
es=1+.06*TM;face=Q[:,2]>Hd[2]+.045;eu=np.where(face,(Q[:,0]/es-.031),.05);ev=np.where(face,(Q[:,1]-Hd[1])/es+.001,-.05)
bic=(w[:,n_('bic')]-w[:,n_('tri')]*.55)*127+128
eye=.0145*(1+.06*TM)-np.linalg.norm(Q-(Hd+A(.031,-.001,.0735)*(1+.06*TM)),axis=1)+.0012;eye=np.where(E[:,n_('eyeball')]<.003,.004,np.clip(-E[:,n_('eyeball')],-.02,0))
enc=lambda f,s:np.clip(f/s*127+128,0,255).astype(np.uint8)
fl=np.stack([enc(hair,.03),enc(eu,.05),enc(ev,.05),(tear*255).astype(np.uint8),np.clip(bic,0,255).astype(np.uint8)],1)
pos=np.stack(out);rng=np.abs(pos).max()*1.001
js=[{k:[float(x) for x in np.round(joints(m)[k],4)] for k in('S','E','W','H','K','F','C','N','Hd')} for m in LV]
parts=[(np.round(pos/rng*32767)).astype('<i2').tobytes(),(np.clip(np.stack(ao),0,1)*255).astype(np.uint8).tobytes(),np.round(np.stack(nor)*127).astype(np.int8).tobytes(),top.astype(np.uint8).tobytes(),np.round(tw*255).astype(np.uint8).tobytes(),fl.tobytes(),F_.astype('<u2').tobytes()]
raw=b''.join(parts);import zlib;print('verts',len(V),'raw KB',len(raw)//1024,'zip KB',len(zlib.compress(raw,9))//1024)
open('guy-model.js','w').write('export const B='+json.dumps(dict(n=len(V),t=len(F_),l=len(LV),r=float(rng),j=js))+',D="'+base64.b64encode(raw).decode()+'";\n')
