# The guy on Me, as signed distance fields. m = 0 is a normal guy, m = 1 the giant. y up, z towards the viewer.
# He is made of separate parts (skin, hair, top, shorts, bands, shoes), so every edge between them is a real edge.
import numpy as np
A=lambda *v:np.array(v,float)
def n(v): return v/np.linalg.norm(v)
BONES=['pelvis','chest','head','armU','armF','thigh','shin']
def joints(m):
    L=lambda a,b:np.asarray(a,float)*(1-m)+np.asarray(b,float)*m
    S=L((.166,1.425,-.012),(.268,1.604,-.012)); d=n(A(.66,-.75,0)); d2=n(A(.60,-.76,.20))
    E=S+d*L(.275,.345); W=E+d2*L(.245,.300)
    return dict(S=S,d=d,d2=d2,E=E,W=W,H=L((.088,.905,0),(.134,.935,0)),K=L((.105,.49,.018),(.176,.575,.030)),F=L((.115,.105,-.02),(.194,.125,-.022)),C=L((0,1.12,0),(0,1.20,0)),N=L((0,1.50,-.005),(0,1.668,.002)),Hd=L((0,1.672,.018),(0,1.878,.042)),s=L(.98,.99),hem=L(.985,1.085),leg=L(.62,.64),fw=L(1.18,1.84),fl=L(1.06,1.44),fh=L(1.02,1.42),L=L)
class Bag:
    def __init__(s): s.P=[]
    def ell(s,name,bone,c,r,k,R=None,op=1): s.P.append(dict(name=name,bone=bone,c=np.asarray(c,float),r=np.maximum(np.asarray(r,float),.002),R=np.eye(3) if R is None else R,k=float(k),op=op,box=0,cyl=0))
    def box(s,name,bone,c,h,rad,k,R=None): s.P.append(dict(name=name,bone=bone,c=np.asarray(c,float),r=np.asarray(h,float),R=np.eye(3) if R is None else R,k=float(k),op=1,box=float(rad),cyl=0))
    def cyl(s,name,bone,p0,p1,ra,rad,k,ref=(0,0,1)): # round disc or tube along p0-p1
        p0=np.asarray(p0,float);p1=np.asarray(p1,float);u=n(p1-p0);f=np.asarray(ref,float);f=n(f-u*(f@u));s.P.append(dict(name=name,bone=bone,c=(p0+p1)/2,r=A(ra[0],np.linalg.norm(p1-p0)/2,ra[1]),R=np.stack([np.cross(u,f),u,f],1),k=float(k),op=1,box=float(rad),cyl=1))
    def cone(s,name,bone,p0,p1,r0,r1,k,flat=1.,ref=(0,0,1)): # tapered, from p0 (radius r0) to p1 (r1); flat squeezes it along ref
        p0=np.asarray(p0,float);p1=np.asarray(p1,float);u=n(p1-p0);f=np.asarray(ref,float);f=n(f-u*(f@u));s.P.append(dict(name=name,bone=bone,c=(p0+p1)/2,r=A((r0+r1)/2,np.linalg.norm(p1-p0)/2,(r0+r1)/2*flat),R=np.stack([np.cross(u,f),u,f],1),k=float(k),op=1,box=0,cyl=0,cone=(r0,r1,flat)))
    def mus(s,name,bone,p0,p1,w,dp,k,ref=(0,0,1),ext=1.12,op=1):
        p0=np.asarray(p0,float);p1=np.asarray(p1,float);u=n(p1-p0);f=np.asarray(ref,float);f=n(f-u*(f@u));s.ell(name,bone,(p0+p1)/2,(w,np.linalg.norm(p1-p0)/2*ext,dp),k,np.stack([np.cross(u,f),u,f],1),op)
rz=lambda a:np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); rx=lambda a:np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); ry=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
def torso(B,J,soft=0):
    L=J['L'];S=J['S'];kb=L(.05,.04);km=L(.045,.020)+soft;kf=L(.04,.014)+soft
    B.ell('ribs','chest',L((0,1.285,-.008),(0,1.43,-.012)),L((.142,.205,.098),(.212,.25,.150)),kb)
    B.ell('belly','pelvis',L((0,1.065,.014),(0,1.16,.0)),L((.134,.17,.104),(.158,.21,.114)),kb)
    B.ell('hipc','pelvis',L((0,.94,-.005),(0,.97,-.008)),L((.146,.10,.10),(.176,.13,.122)),kb)
    B.ell('side','chest',L((.10,1.26,-.012),(.150,1.40,-.015)),L((.040,.14,.066),(.062,.19,.105)),L(.03,.05))
    B.mus('lat','chest',L((.115,1.36,-.045),(.226,1.50,-.046)),L((.105,1.13,-.03),(.122,1.20,-.028)),L(.03,.064),L(.05,.092),km)
    B.ell('slope','chest',L((.080,1.445,-.012),(.120,1.605,-.012)),L((.080,.045,.050),(.130,.070,.078)),L(.04,.05))
    B.ell('rhomb','chest',L((.055,1.37,-.078),(.095,1.52,-.118)),L((.055,.10,.03),(.085,.13,.055)),km)
    B.mus('spine','chest',L((.032,1.32,-.082),(.044,1.42,-.120)),L((.034,.98,-.075),(.046,1.03,-.098)),L(.025,.038),L(.02,.040),km)
    B.ell('pec','chest',L((.066,1.345,.062),(.110,1.508,.100)),L((.070,.052,.030),(.122,.086,.066)),L(.035,.018)+soft,rz(L(.25,.20))@rx(-.18))
    B.mus('pecup','chest',L((.03,1.395,.06),(.040,1.585,.092)),L((.145,1.405,.03),(.205,1.585,.062)),L(.03,.062),L(.022,.056),L(.045,.045))
    B.mus('trap','chest',L((.026,1.535,-.022),(.045,1.690,-.022)),L((.140,1.440,-.018),(.215,1.645,-.022)),L(.032,.055),L(.026,.044),L(.05,.045),ref=(.3,1,0))
    B.mus('trapback','chest',L((.03,1.50,-.045),(.05,1.68,-.065)),L((.03,1.30,-.085),(.045,1.40,-.130)),L(.04,.075),L(.025,.045),km)
    for i,(y0,y1) in enumerate(((1.215,1.352),(1.155,1.278),(1.095,1.202),(1.04,1.125))): B.ell('ab%d'%i,'pelvis' if i else 'chest',L((.036,y0,.083-.002*i),(.046-.001*i,y1,.118-.006*i)),L((.032,.030,.010),(.043-.002*i,.036,.030)),kf,rz(L(0,.10)))
    B.mus('obl','pelvis',L((.118,1.17,.03),(.150,1.29,.045)),L((.115,1.0,.03),(.135,1.05,.04)),L(.028,.040),L(.05,.065),km)
def skin(m):
    J=joints(m);L=J['L'];S,d,d2,E,W,H,K,F,Hd=[J[k] for k in('S','d','d2','E','W','H','K','F','Hd')];B=Bag();ell,mus,box=B.ell,B.mus,B.box
    km=L(.045,.017)
    torso(B,J)
    ell('glute','pelvis',L((.068,.925,-.062),(.085,.955,-.080)),L((.072,.082,.062),(.092,.10,.078)),L(.03,.02))
    mus('neck','head',L((0,1.45,-.012),(0,1.620,-.014)),L((0,1.62,.004),(0,1.820,.012)),L(.049,.081),L(.051,.082),L(.016,.014),ext=1.5)
    mus('scm','head',L((.05,1.61,-.004),(.062,1.790,.002)),L((.014,1.452,.038),(.024,1.630,.072)),L(.010,.016),L(.010,.016),L(.025,.03))
    s=J['s'];h=lambda x,y,z:Hd+A(x,y,z)*s; q=lambda *v:A(*v)*s
    ell('skull','head',h(0,.022,-.015),q(.073,.090,.090),.03)
    ell('face','head',h(0,-.030,.026),q(L(.057,.062),.086,.064),.03)
    ell('fore','head',h(0,.045,.040),q(.052,.040,.040),.03)
    box('jaw','head',h(0,L(-.074,-.072),.026),q(L(.029,.042),L(.012,.015),.032),.020,.022,rx(.12))
    ell('chin','head',h(0,L(-.098,-.097),L(.066,.073)),q(L(.020,.029),.017,.018),.018)
    ell('cheek','head',h(.044,-.020,.056),q(.019,.010,.014),.032,rz(-.30))
    ell('cheekf','head',h(.041,-.045,.046),q(L(.018,.021),.030,.028),.032)
    ell('brow','head',h(.028,L(.019,.016),L(.075,.0775)),q(.030,L(.008,.0095),L(.011,.013)),.020,rz(L(-.05,.22))@ry(.40))
    mus('nose','head',h(0,.016,.082),h(0,-.024,.102),.0085*s,.0115*s,.014,ext=1.15)
    ell('tip','head',h(0,-.0275,.0985),q(.0100,.0075,.0105),.010)
    ell('nostril','head',h(.0100,-.0305,.0915),q(.0065,.0060,.0095),.010)
    ell('socket','head',h(.031,.000,L(.105,.107)),q(.022,.0125,.021),.014,op=-1)
    ell('eyeball','head',h(.031,-.001,.0730),q(.0145,.0135,.0145),.004)
    ell('lipU','head',h(0,-.0550,.0865),q(.024,.0062,.011),.012)
    ell('lipD','head',h(0,-.0690,.0845),q(.019,.0072,.011),.012)
    ell('ear','head',h(.0735,-.006,-.010),q(.009,.026,.016),.010,ry(-.40)@rx(-.12))
    km=L(.045,.010)
    z=A(0,0,1);out=n(np.cross(d,z));out=out if out[0]>0 else -out;L1=np.linalg.norm(E-S);L2=np.linalg.norm(W-E)
    mus('hum','armU',S,E,L(.035,.080),L(.035,.080),L(.03,.03),ext=1.25)
    ell('delt','shoulder',S+d*L(.028,.050)+out*L(.012,.030),L((.050,.072,.052),(.112,.138,.122)),L(.035,.018),np.stack([out,d,z],1))
    mus('deltF','shoulder',S+A(-.02,.02,0)+z*L(.022,.056),S+d*L1*.52+z*L(.018,.036)+out*L(.008,.02),L(.028,.052),L(.026,.050),km)
    mus('deltB','shoulder',S+A(-.02,.02,0)-z*L(.022,.056),S+d*L1*.52-z*L(.018,.036)+out*L(.008,.02),L(.028,.052),L(.026,.050),km)
    mus('bic','armU',S+d*L1*.24+z*L(.014,.030),S+d*L1*.97+z*L(.017,.038),L(.030,.088),L(.029,.096),km)
    mus('tri','armU',S+d*L1*.14-z*L(.014,.034),S+d*L1*.88-z*L(.018,.035),L(.032,.090),L(.031,.098),km)
    mus('triO','armU',S+d*L1*.30-z*L(.004,.015)+out*L(.01,.028),S+d*L1*.84-z*L(.004,.012)+out*L(.008,.022),L(.024,.062),L(.021,.060),km)
    o2=n(np.cross(d2,z));o2=o2 if o2[0]>0 else -o2; zz=n(np.cross(o2,d2));zz=zz if zz[2]>0 else -zz
    mus('fore','armF',E,W,L(.031,.066),L(.030,.067),L(.03,.025),ext=1.22)
    mus('ext','armF',E-d*L1*.12+o2*L(.012,.030)+zz*L(.006,.018),E+d2*L2*.70+o2*L(.004,.012)+zz*L(.004,.01),L(.025,.078),L(.029,.082),km)
    mus('flx','armF',E+d2*L2*.0-o2*L(.012,.028),E+d2*L2*.72-o2*L(.006,.014),L(.024,.072),L(.030,.080),km)
    hs=L(1.02,1.66);RH=np.stack([o2,d2,zz],1);hp=lambda a,b,c:W+(o2*a+d2*b+zz*c)*hs
    box('palm','armF',W+d2*.050*hs,A(.003,.021,.017)*hs,.0205*hs,.02,RH)
    for i in range(4): ell('kn%d'%i,'armF',hp(.0145,.083,.0285-.019*i),A(.0115,.0125,.0100)*hs,.007,RH)
    for i in range(4): mus('fing%d'%i,'armF',hp(.010,.082,.030-.0195*i),hp(-.026,.078,.030-.0195*i),.0112*hs,.0135*hs,.005,ref=d2,ext=1.35)
    for i in range(4): mus('fend%d'%i,'armF',hp(-.030,.082,.029-.0185*i),hp(-.030,.050,.029-.0185*i),.0105*hs,.0095*hs,.005,ref=zz,ext=1.3)
    mus('thumb','armF',hp(-.004,.030,.034),hp(-.030,.062,.040),.0125*hs,.0125*hs,.008,ref=o2,ext=1.35)
    mus('femur','thigh',H,K,L(.064,.108),L(.066,.112),L(.035,.03),ext=1.2)
    mus('rect','thigh',H+L((.004,-.03,.03),(.008,-.03,.050)),K+L((0,.06,.02),(0,.07,.032)),L(.047,.070),L(.036,.066),km)
    mus('vlat','thigh',H+L((.03,-.05,.008),(.050,-.05,.012)),K+L((.022,.06,.012),(.034,.06,.016)),L(.034,.060),L(.047,.080),km)
    mus('vmed','thigh',K+L((-.016,.20,.018),(-.028,.22,.030)),K+L((-.022,.035,.018),(-.034,.035,.026)),L(.025,.058),L(.025,.056),km)
    mus('ham','thigh',H+L((.006,-.06,-.036),(.008,-.06,-.050)),K+L((0,.03,-.026),(0,.03,-.040)),L(.048,.080),L(.038,.070),km)
    mus('add','thigh',H+L((-.032,-.02,-.004),(-.042,-.02,-.005)),K+L((-.02,.16,0),(-.026,.18,0)),L(.040,.058),L(.047,.078),km)
    ell('knee','shin',K+L((0,.004,.016),(0,.004,.026)),L((.037,.045,.033),(.070,.064,.058)),L(.025,.02))
    mus('tibia','shin',K,F,L(.034,.062),L(.034,.064),L(.03,.025),ext=1.16)
    mus('calfI','shin',K+L((-.014,-.015,-.018),(-.028,-.02,-.028)),K+(F-K)*.62+L((-.008,0,-.022),(-.015,0,-.032)),L(.028,.084),L(.034,.096),km)
    mus('calfO','shin',K+L((.015,-.015,-.016),(.030,-.02,-.024)),K+(F-K)*.56+L((.010,0,-.018),(.019,0,-.026)),L(.026,.078),L(.031,.084),km)
    mus('tib','shin',K+L((.010,-.05,.008),(.018,-.05,.014)),K+(F-K)*.82+L((.004,0,.014),(.008,0,.020)),L(.021,.048),L(.023,.050),km)
    mus('foot','shin',F,F+A(0,-.05,.06),.03,.03,.03)
    # grooves between the muscles: each point is found on the finished surface, looking in along the given direction
    G0=dict(P=list(B.P),sym=1,off=0);gr=L(.0022,.0165)
    def on(o_,dr):
        dr=n(dr);t=.32;p=o_+dr*t
        for _ in range(60):
            e=base(p[None],G0)[0]
            if abs(e)<.0004: break
            t-=e*.8;p=o_+dr*t
        return p+dr*gr*.80
    def groove(nm,bone,pts,w=1.):
        P_=[on(np.asarray(a,float),np.asarray(b,float)) for a,b in pts]
        for i in range(len(P_)-1): mus('gv_%s%d'%(nm,i),bone,P_[i],P_[i+1],gr*w,gr*w,L(.004,.020),ext=1.35,ref=pts[i][1],op=-1)
    groove('bt','armU',[(S+d*L1*t,out*c_+z*s_) for t,c_,s_ in((.52,.93,.36),(.74,.95,.30),(.95,.92,.40))],.95)
    groove('bi','armU',[(S+d*L1*t,-out*.9+z*.42) for t in(.42,.68,.92)],.9)
    groove('fa','armF',[(E+d2*L2*t,o2*c_+zz*s_) for t,c_,s_ in((.02,.20,.98),(.26,.42,.90),(.52,.62,.78))],.9)
    for x_,nm in((.62,'so'),(-.70,'si')): groove(nm,'shin',[(K+(F-K)*t,A(x_*q_,0,.75)) for t,q_ in((.14,.8),(.34,1.),(.56,.9))],.95)
    return dict(P=B.P,J=J,off=0,cuts=[],sym=1)
def spikes():
    rs=np.random.RandomState(5);o=[]
    for r_,(z,ln,up) in enumerate(((.050,.046,.92),(.026,.050,1.0),(.000,.046,.92),(-.028,.038,.8),(-.056,.030,.5))):
        for i,x in enumerate(np.linspace(-.046,.046,6 if r_<3 else 5)+(r_%2)*.007):
            j=rs.rand(4)-.5;y=.105-.55*(abs(x)/.06)**2*.055-.30*max(0,-z)-.18*max(0,z-.03)*2
            dr=n(A(x*5+.38+j[0]*.35,up*(1-.25*(abs(x)/.06)**2),z*4-.12+j[1]*.35+(.28 if r_==0 else 0)));o.append((A(x,y,z),dr,ln*.86*(1+j[2]*.35)*(1-.25*(abs(x)/.06)**2),.0235+.004*j[3]))
    return o
SP=spikes()
def hair(m):
    J=joints(m);s=J['s'];Hd=J['Hd'];B=Bag()
    B.ell('cap','head',Hd+A(0,.052,-.016)*s,A(.0725,.064,.0875)*s,.01)
    B.ell('quiff','head',Hd+A(.004,.094,.040)*s,A(.050,.026,.036)*s,.02,rx(-.25))
    for i,(c,dr,ln,w) in enumerate(SP): B.cone('sp%d'%i,'head',Hd+(c-dr*.016)*s,Hd+(c+dr*ln)*s,w*s,.0052*s,.009)
    line=lambda P:-((P[:,1]-Hd[1])/s-(.052-.20*np.clip((.05-(P[:,2]-Hd[2])/s),0,.2)))*s
    return dict(P=B.P,J=J,off=0,cuts=[line],sym=0)
def top(m):
    J=joints(m);L=J['L'];B=Bag();torso(B,J,.012);S,d,Hd=J['S'],J['d'],J['Hd']
    B.mus('neck','chest',L((0,1.45,-.012),(0,1.620,-.014)),L((0,1.62,.004),(0,1.820,.012)),L(.060,.093),L(.062,.094),L(.03,.045),ext=1.5)
    B.ell('hemf','pelvis',A(0,J['hem']+.0,.004),L((.158,.12,.126),(.198,.14,.146)),L(.04,.05))
    hem=lambda P:J['hem']+.018*np.cos(np.arctan2(P[:,0],P[:,2])*2)-P[:,1]
    nk=L(1.556,1.745);neck=lambda P:(P[:,1]+.20*(P[:,2]-.01)-nk)*.98
    Rh,t0,ax=L(.054,.112),L(.030,.050),n(A(.97,-.10,0))
    def hole(P):
        q=P-S;t=-(q@ax)-t0;u=q-np.outer(q@d,d);r=np.linalg.norm(u*A(1,1,.92),axis=1)-Rh
        a,b=t,r;k=.03;hh=np.maximum(k-np.abs(a-b),0)/k;return -(np.maximum(a,b)+hh*hh*k/4)
    return dict(P=B.P,J=J,off=L(.012,.011),cuts=[hem,neck,hole],sym=1)
def shorts(m):
    J=joints(m);L=J['L'];H,K=J['H'],J['K'];v=n(K-H);ln=np.linalg.norm(K-H);B=Bag()
    B.ell('hip','pelvis',(0,H[1]+L(.030,.050),-.004),L((.150,.105,.114),(.194,.112,.142)),.035)
    B.cone('band','pelvis',(0,H[1]+.03,-.002),(0,J['hem']+.05,.002),L(.150,.186),L(.147,.180),.03,flat=.75)
    B.ell('glute','pelvis',L((.066,.925,-.060),(.082,.955,-.078)),L((.082,.095,.074),(.104,.115,.092)),.05)
    o=A(1,0,0)*L(.002,-.010)
    B.cone('leg','thigh',H+v*ln*.08+o,H+v*ln*.95+o*1.3,L(.084,.130),L(.090,.146),L(.035,.040),flat=1.06)
    J_=J
    def folds(P):
        a=np.arctan2(P[:,2],P[:,0]-H[0]);t=(P-H)@v/ln;return L(.0028,.0042)*(np.sin(a*3+t*9+np.sin(t*7)*1.2)*np.clip(t*1.6,0,1)+.8*np.sin((P[:,1]-H[1])*70+np.abs(P[:,0])*55)*np.exp(-((P[:,1]-H[1]+.02)/.06)**2)*np.exp(-(P[:,0]/.10)**2))
    hem=lambda P:(P-H)@v-J['leg']*ln
    waist=lambda P:P[:,1]-(J['hem']+.03)
    mid=lambda P:L(.004,.006)-P[:,0]-.12*np.clip(P[:,1]-(H[1]-L(.085,.100)),0,1)*7 # keeps the two legs apart below the crotch
    return dict(P=B.P,J=J,off=0,cuts=[hem,waist,mid],sym=1,bump=folds)
def band(m):
    J=joints(m);L=J['L'];E,W,d2=J['E'],J['W'],J['d2'];B=Bag();l=np.linalg.norm(W-E);a,b=E+d2*l*.80,W+d2*L(.004,.010);r=L(.0335,.0690)
    B.cyl('band','armF',a,b,(r,r*1.02),.006,.01);B.cyl('strap','armF',a+(b-a)*.30,a+(b-a)*.58,(r+.004,(r+.004)*1.02),.004,.004)
    return dict(P=B.P,J=J,off=0,cuts=[],sym=1)
def shoeframe(J):
    F=J['F'];T=n(A(J['L'](.16,.24),0,1));X=n(np.cross(A(0,1,0),T));R=np.stack([X,A(0,1,0),T],1);o=A(F[0],0,F[2]);sc=A(J['fw'],J['fh'],J['fl']);return o,R,sc
def shoe(m):
    J=joints(m);B=Bag();o,R,sc=shoeframe(J);g=lambda x,y,z:o+R@(A(x,y,z)*sc);rr=lambda x,y,z:A(x,y,z)*sc
    # chunky sole: three flat discs melted together
    for nm,x,z,r1,r2,h in(('solH',-.001,-.022,.041,.044,.020),('solM',.000,.055,.040,.060,.018),('solT',.002,.128,.049,.056,.018)): B.cyl(nm,'shin',g(x,.010,z),g(x,h+.010,z),(r1*sc[0]-.010,r2*sc[2]-.010),.010,.030,ref=R[:,2])
    B.ell('toebox','shin',g(.002,.052,.122),rr(.0475,.036,.060),.016,R@rx(.12))
    B.ell('vamp','shin',g(0,.080,.058),rr(.040,.050,.078),.022,R@rx(.42))
    B.cyl('heel','shin',g(0,.045,-.014),g(0,.155,-.012),(.0440*sc[0]-.012,.0450*sc[2]-.012),.012,.028,ref=R[:,2])
    B.ell('counter','shin',g(0,.070,-.040),rr(.040,.045,.030),.02,R)
    B.mus('tongue','shin',g(0,.105,.060),g(0,.196,.046),.0310*sc[0],.0125*sc[2],.008,ref=R[:,2],ext=1.15)
    B.ell('pad','shin',g(0,.158,-.012),rr(.0480,.016,.050),.012,R)
    return dict(P=B.P,J=J,off=0,cuts=[lambda P:-P[:,1]],sym=1)
PARTS=dict(skin=skin,hair=hair,top=top,shorts=shorts,band=band,shoe=shoe)
def one(p,P):
    q=(P-p['c'])@p['R']
    if 'cone' in p:
        r0,r1,fl=p['cone'];h=p['r'][1];t=np.clip(q[:,1]/h,-1,1);r=r0+(r1-r0)*(t+1)/2;return (np.sqrt(q[:,0]**2+(q[:,1]-t*h)**2+(q[:,2]/fl)**2)-r)*min(1,fl)
    if p['cyl']:
        a=np.stack([(np.linalg.norm(q[:,[0,2]]/p['r'][[0,2]],axis=1)-1)*p['r'][[0,2]].min(),np.abs(q[:,1])-p['r'][1]],1);return np.linalg.norm(np.maximum(a,0),axis=1)+np.minimum(a.max(1),0)-p['box']
    if p['box']:
        a=np.abs(q)-p['r'];return np.linalg.norm(np.maximum(a,0),axis=1)+np.minimum(a.max(1),0)-p['box']
    k0=np.linalg.norm(q/p['r'],axis=1);k1=np.linalg.norm(q/p['r']**2,axis=1);return k0*(k0-1)/np.maximum(k1,1e-9)
def base(P,g,each=False):
    Q=P
    if g['sym']: Q=P.copy();Q[:,0]=np.abs(Q[:,0])
    d=None;E=[]
    for p in g['P']:
        e=one(p,Q);E.append(e)
        if p['op']<0: e=-e;h=np.maximum(p['k']-np.abs(d-e),0)/p['k'];d=np.maximum(d,e)+h*h*p['k']/4;continue
        if d is None: d=e;continue
        h=np.maximum(p['k']-np.abs(d-e),0)/p['k'];d=np.minimum(d,e)-h*h*p['k']/4
    d=d-g['off']
    if 'bump' in g: d=d-g['bump'](Q)
    return (d,np.stack(E,1)) if each else d
def cut(P,g,i):
    Q=P
    if g['sym']: Q=P.copy();Q[:,0]=np.abs(Q[:,0])
    return g['cuts'][i](Q)
def sdf(P,g):
    d=base(P,g)
    for i in range(len(g['cuts'])): d=np.maximum(d,cut(P,g,i))
    return d
