# Body as a signed distance field. m = 0 is a normal guy, m = 1 the giant. x is mirrored, y up, z towards the viewer.
import numpy as np
A=lambda *v:np.array(v,float)
def n(v): return v/np.linalg.norm(v)
BONES=['pelvis','chest','head','armU','armF','thigh','shin']
def joints(m):
    L=lambda a,b:np.asarray(a,float)*(1-m)+np.asarray(b,float)*m
    S=L((.165,1.425,-.012),(.362,1.655,-.005)); d=n(A(.66,-.75,0)); d2=n(A(.62,-.76,.16))
    E=S+d*L(.275,.35); W=E+d2*L(.245,.32)
    return dict(S=S,d=d,d2=d2,E=E,W=W,H=L((.088,.905,0),(.158,.95,0)),K=L((.108,.49,.018),(.235,.525,.035)),F=L((.118,.085,-.02),(.275,.10,-.025)),C=L((0,1.12,0),(0,1.18,0)),N=L((0,1.50,-.005),(0,1.735,.035)),Hd=L((0,1.655,.018),(0,1.895,.095)),L=L)
def prims(m):
    J=joints(m);L=J['L'];S,d,d2,E,W,H,K,F,Hd=[J[k] for k in('S','d','d2','E','W','H','K','F','Hd')]
    P=[]
    def ell(name,bone,c,r,k,R=None,op=1): P.append(dict(name=name,bone=bone,c=np.asarray(c,float),r=np.maximum(np.asarray(r,float),.002),R=np.eye(3) if R is None else R,k=float(k),op=op,box=0))
    def box(name,bone,c,h,rad,k,R=None): P.append(dict(name=name,bone=bone,c=np.asarray(c,float),r=np.asarray(h,float),R=np.eye(3) if R is None else R,k=float(k),op=1,box=float(rad)))
    def mus(name,bone,p0,p1,w,dp,k,ref=(0,0,1),ext=1.12,op=1): # long axis = column 1, ref side = column 2
        p0=np.asarray(p0,float);p1=np.asarray(p1,float);u=n(p1-p0);f=np.asarray(ref,float);f=n(f-u*(f@u));ell(name,bone,(p0+p1)/2,(w,np.linalg.norm(p1-p0)/2*ext,dp),k,np.stack([np.cross(u,f),u,f],1),op)
    rz=lambda a:np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); rx=lambda a:np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); ry=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    kb=L(.05,.035);km=L(.045,.016);kf=L(.04,.012)
    # torso
    ell('ribs','chest',L((0,1.285,-.008),(0,1.45,-.01)),L((.142,.205,.098),(.245,.27,.165)),kb)
    ell('belly','pelvis',L((0,1.065,.016),(0,1.13,.0)),L((.134,.17,.105),(.182,.21,.125)),kb)
    ell('side','chest',L((.10,1.26,-.012),(.185,1.42,-.01)),L((.040,.14,.066),(.075,.20,.115)),L(.03,.05))
    ell('slope','chest',L((.080,1.445,-.012),(.165,1.665,-.005)),L((.080,.045,.050),(.165,.095,.085)),L(.04,.05))
    ell('hipc','pelvis',L((0,.94,-.005),(0,.98,-.01)),L((.148,.10,.10),(.185,.12,.125)),kb)
    mus('lat','chest',L((.115,1.36,-.045),(.265,1.56,-.055)),L((.105,1.13,-.03),(.13,1.17,-.03)),L(.03,.085),L(.05,.105),km)
    mus('teres','chest',L((.15,1.38,-.05),(.285,1.565,-.07)),L((.08,1.30,-.075),(.17,1.42,-.12)),L(.03,.06),L(.025,.06),km)
    ell('rhomb','chest',L((.055,1.37,-.078),(.115,1.56,-.135)),L((.055,.10,.03),(.10,.13,.06)),km)
    mus('spine','chest',L((.032,1.32,-.082),(.05,1.45,-.135)),L((.034,.98,-.075),(.05,1.03,-.105)),L(.025,.042),L(.02,.045),km)
    ell('pec','chest',L((.066,1.345,.062),(.132,1.553,.128)),L((.070,.052,.030),(.14,.093,.075)),L(.035,.014),rz(L(.25,.18))@rx(-.18))
    mus('pecup','chest',L((.03,1.395,.06),(.05,1.63,.12)),L((.145,1.405,.03),(.30,1.65,.07)),L(.03,.05),L(.022,.055),km)
    ell('clav','chest',L((.085,1.442,.026),(.16,1.695,.052)),L((.085,.012,.014),(.15,.018,.026)),L(.025,.035),rz(L(.06,-.02)))
    mus('trap','chest',L((.026,1.545,-.022),(.05,1.83,-.01)),L((.140,1.445,-.018),(.29,1.69,-.02)),L(.032,.075),L(.026,.070),L(.05,.05),ref=(.3,1,0))
    mus('trapback','chest',L((.03,1.50,-.045),(.06,1.75,-.07)),L((.03,1.30,-.085),(.05,1.42,-.15)),L(.04,.09),L(.025,.05),km)
    for i,(y0,y1) in enumerate(((1.215,1.385),(1.155,1.300),(1.095,1.215),(1.04,1.130))):
        ell('ab%d'%i,'pelvis' if i else 'chest',L((.036,y0,.083-.002*i),(.054-.002*i,y1,.132-.009*i)),L((.032,.030,.010),(.050-.002*i,.043,.036)),L(.04,.010),rz(L(0,.12)))
    mus('ablow','pelvis',L((.032,1.02,.082),(.042,1.10,.098)),L((.018,.93,.075),(.025,.99,.095)),L(.03,.040),L(.012,.024),kf)
    mus('obl','pelvis',L((.118,1.17,.03),(.165,1.29,.05)),L((.115,1.0,.03),(.135,1.045,.045)),L(.028,.045),L(.05,.07),km,ref=(0,0,1))
    for i in range(3): mus('ser%d'%i,'chest',L((.095,1.25-.035*i,.015),(.222,1.44-.052*i,.075-.004*i)),L((.075,1.235-.035*i,.040),(.165,1.405-.05*i,.125-.008*i)),L(.006,.015),L(.006,.020),L(.03,.022))
    ell('glute','pelvis',L((.068,.925,-.062),(.095,.965,-.09)),L((.072,.082,.062),(.105,.11,.088)),L(.03,.02))
    # neck and head
    mus('neck','head',L((0,1.45,-.012),(0,1.70,-.0)),L((0,1.60,.004),(0,1.84,.06)),L(.051,.105),L(.053,.098),L(.03,.035),ext=1.5)
    mus('scm','head',L((.05,1.60,-.004),(.075,1.83,.045)),L((.014,1.452,.038),(.035,1.68,.095)),L(.010,.022),L(.010,.022),L(.025,.035))
    s=L(1.0,1.06);h=lambda x,y,z:Hd+A(x,y,z)*s; q=lambda *v:A(*v)*s
    ell('skull','head',h(0,.022,-.015),q(.074,.093,.092),.03)
    ell('face','head',h(0,-.032,.028),q(L(.057,.064),.086,.066),.03)
    box('jaw','head',h(0,L(-.080,-.082),.03),q(L(.028,.05),L(.012,.02),.032),.020,.028,rx(.15))
    ell('chin','head',h(0,L(-.105,-.108),L(.068,.074)),q(L(.021,.032),.016,.016),.02)
    ell('cheek','head',h(.041,-.026,.062),q(.02,.013,.018),.018,rz(-.25))
    ell('brow','head',h(.03,L(.021,.016),L(.079,.084)),q(.032,L(.009,.013),L(.012,.018)),.012,rz(L(-.05,.28))@ry(.35))
    mus('nose','head',h(0,.012,.086),h(0,-.028,.106),.0095*s,.012*s,.012,ext=1.15)
    ell('nostril','head',h(.011,-.033,.095),q(.009,.008,.012),.008)
    ell('socket','head',h(.031,.0,L(.104,.106)),q(.021,.0135,.02),.012,op=-1)
    ell('eyeball','head',h(.031,-.001,.0735),q(.0145,.0145,.0145),.002)
    ell('lipU','head',h(0,-.055,.089),q(.021,.0065,.011),.008)
    ell('lipD','head',h(0,-.068,.086),q(.018,.0065,.011),.008)
    ell('mouth','head',h(0,-.0615,.103),q(.023,.0022,.014),.004,op=-1)
    ell('ear','head',h(.077,-.008,-.008),q(.010,.027,.017),.008,ry(-.35))
    ell('hairtop','head',h(0,.053,-.018),q(.083,.077,.096),.012)
    ell('hairfront','head',h(0,.105,.048),q(.060,.027,.042),.02,rx(-.25))
    # arm
    z=A(0,0,1);out=n(np.cross(d,z));out=out if out[0]>0 else -out;L1=np.linalg.norm(E-S);L2=np.linalg.norm(W-E)
    mus('hum','armU',S,E,L(.035,.074),L(.035,.074),L(.03,.03),ext=1.25)
    ell('delt','shoulder',S+d*L(.028,.045)+out*L(.012,.03),L((.050,.072,.052),(.110,.138,.112)),L(.035,.018),np.stack([out,d,z],1))
    mus('deltF','shoulder',S+A(-.02,.02,0)+z*L(.022,.06),S+d*L1*.5+z*L(.018,.04)+out*L(.008,.02),L(.028,.056),L(.026,.052),km)
    mus('deltB','shoulder',S+A(-.02,.02,0)-z*L(.022,.06),S+d*L1*.5-z*L(.018,.04)+out*L(.008,.02),L(.028,.056),L(.026,.052),km)
    mus('bic','armU',S+d*L1*.24+z*L(.014,.03),S+d*L1*.97+z*L(.017,.038),L(.030,.078),L(.029,.086),km)
    mus('tri','armU',S+d*L1*.14-z*L(.014,.035),S+d*L1*.86-z*L(.018,.035),L(.032,.080),L(.031,.088),km)
    mus('triO','armU',S+d*L1*.30-z*L(.004,.015)+out*L(.01,.03),S+d*L1*.84-z*L(.004,.012)+out*L(.008,.022),L(.024,.056),L(.021,.054),km)
    o2=n(np.cross(d2,z));o2=o2 if o2[0]>0 else -o2; zz=n(np.cross(o2,d2));zz=zz if zz[2]>0 else -zz
    mus('fore','armF',E,W,L(.031,.062),L(.030,.064),L(.03,.025),ext=1.22)
    mus('ext','armF',E-d*L1*.10+o2*L(.012,.03)+zz*L(.006,.018),E+d2*L2*.66+o2*L(.004,.012)+zz*L(.004,.01),L(.025,.066),L(.029,.071),km)
    mus('flx','armF',E+d2*L2*.02-o2*L(.012,.028),E+d2*L2*.70-o2*L(.006,.014),L(.024,.063),L(.030,.072),km)
    hs=L(1,1.72);hc=W+d2*.052*hs;RH=np.stack([o2,d2,zz],1);hp=lambda a,b,c:W+(o2*a+d2*b+zz*c)*hs
    box('palm','armF',hc,A(.012,.032,.028)*hs,.012*hs,.02,RH)
    for i in range(4): mus('fing%d'%i,'armF',hp(.010,.082,.030-.0195*i),hp(-.026,.078,.030-.0195*i),.0112*hs,.0135*hs,.004,ref=d2,ext=1.35)
    for i in range(4): mus('fend%d'%i,'armF',hp(-.030,.082,.029-.0185*i),hp(-.030,.050,.029-.0185*i),.0105*hs,.0095*hs,.004,ref=zz,ext=1.3)
    mus('thumb','armF',hp(-.004,.030,.034),hp(-.030,.062,.040),.0125*hs,.0125*hs,.008,ref=o2,ext=1.35)
    # leg
    v=n(K-H);w=n(F-K)
    mus('femur','thigh',H,K,L(.064,.100),L(.066,.106),L(.035,.03),ext=1.2)
    mus('rect','thigh',H+L((.004,-.03,.03),(.01,-.03,.055)),K+L((0,.06,.02),(0,.07,.035)),L(.047,.080),L(.036,.074),km)
    mus('vlat','thigh',H+L((.03,-.05,.008),(.062,-.05,.012)),K+L((.022,.06,.012),(.042,.06,.018)),L(.034,.076),L(.047,.094),km)
    mus('vmed','thigh',K+L((-.016,.20,.018),(-.034,.235,.032)),K+L((-.022,.035,.018),(-.042,.035,.03)),L(.025,.057),L(.025,.057),km)
    mus('ham','thigh',H+L((.006,-.06,-.036),(.01,-.06,-.055)),K+L((0,.03,-.026),(0,.03,-.045)),L(.048,.094),L(.038,.080),km)
    mus('add','thigh',H+L((-.032,-.02,-.004),(-.05,-.02,-.005)),K+L((-.02,.16,0),(-.03,.18,0)),L(.040,.070),L(.047,.088),km)
    ell('knee','shin',K+L((0,.004,.016),(0,.004,.028)),L((.037,.045,.033),(.064,.060,.054)),L(.025,.02))
    mus('tibia','shin',K,F,L(.037,.062),L(.037,.064),L(.03,.025),ext=1.16)
    mus('calfI','shin',K+L((-.014,-.015,-.018),(-.03,-.02,-.03)),K+(F-K)*.60+L((-.008,0,-.022),(-.016,0,-.035)),L(.028,.062),L(.034,.074),km)
    mus('calfO','shin',K+L((.015,-.015,-.016),(.032,-.02,-.026)),K+(F-K)*.54+L((.010,0,-.018),(.02,0,-.028)),L(.026,.057),L(.031,.066),km)
    mus('tib','shin',K+L((.010,-.05,.008),(.02,-.05,.015)),K+(F-K)*.80+L((.004,0,.014),(.008,0,.022)),L(.021,.040),L(.023,.044),km)
    # trainers
    fs=L(1,1.32);T=n(A(L(.18,.30),0,1));Tx=n(np.cross(A(0,1,0),T));RF=np.stack([Tx,A(0,1,0),T],1);g=lambda x,y,zf:A(F[0],0,F[2])+(Tx*x+A(0,1,0)*y+T*zf)*fs
    mus('collar','shin',g(0,.045,0),g(0,.11,-.002),.042*fs,.046*fs,.015,ext=1.0)
    ell('heel','shin',g(0,.036,-.018),A(.038,.044,.050)*fs,.015,RF)
    mus('mid','shin',g(0,.056,.0),g(.002,.030,.12),.036*fs,.036*fs,.02,ref=(0,1,0),ext=1.1)
    ell('toe','shin',g(.004,.026,.125),A(.045,.034,.066)*fs,.02,RF)
    return P,J
def one(p,P):
    q=(P-p['c'])@p['R']
    if p['box']:
        a=np.abs(q)-p['r'];return np.linalg.norm(np.maximum(a,0),axis=1)+np.minimum(a.max(1),0)-p['box']
    k0=np.linalg.norm(q/p['r'],axis=1);k1=np.linalg.norm(q/p['r']**2,axis=1);return k0*(k0-1)/np.maximum(k1,1e-9)
def sdf(P,m,PR=None,each=False):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);PR=PR or prims(m)[0];d=None;E=[]
    for p in PR:
        e=one(p,Q);E.append(e)
        if p['op']<0: e=-e;h=np.maximum(p['k']-np.abs(d-e),0)/p['k'];d=np.maximum(d,e)+h*h*p['k']/4;continue
        if d is None: d=e;continue
        h=np.maximum(p['k']-np.abs(d-e),0)/p['k'];d=np.minimum(d,e)-h*h*p['k']/4
    y=P[:,1];d=np.maximum(d,-y) # flat soles
    return (d,np.stack(E,1)) if each else d
