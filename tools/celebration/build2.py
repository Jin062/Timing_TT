# the later win celebrations: kick (jump and spin kick), moon (moonwalk and spin), wall (one-hand stand)
import sys; sys.path.insert(0,'/tmp/w'); import mc, fk
from build import *
_load=fk.load
def loadM(p):       # the same recording seen in a mirror: left and right change places
    T,P,R,nm,par=_load(p); M=np.array([-1,1,1.]); P=P*M; R=R*M[:,None]*M[None,:]
    sw=lambda n:('r'+n[1:] if n[0]=='l' and 'r'+n[1:] in nm else 'l'+n[1:] if n[0]=='r' and 'l'+n[1:] in nm else n) if n else n
    return T,P,R,{sw(n):i for n,i in nm.items()},par
def mclip(name,ts,y,yaw=0,mir=False):
    mc.load=loadM if mir else _load; d=clip(name,ts,y); mc.load=_load
    return turn(d,yaw) if yaw else d
def turn(d,a):
    Y=yawM(a)
    for n in d:
        if n in QK: d[n]=m2q(np.einsum('ij,njk->nik',Y,q2m(d[n])))
        else: d[n]=d[n]@Y.T
    return d
def cat(ds): return {n:np.concatenate([d[n] for d in ds]) for n in ds[0]}
def contin(d):      # quaternions keep one sign along the way
    for n in QK:
        q=d[n]
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]*=-1
    return d
SH=lambda s:np.array([-.188 if s=='R' else .188,.405,0])
def arm(s,h,pole):  # upper arm and forearm directions that put the wrist at h (pelvis frame, before the trunk turns)
    v=np.array(h,float)-SH(s); L=min(np.linalg.norm(v),.565); v=v/np.linalg.norm(v); a=(L*L+.29**2-.28**2)/(2*L); r=np.sqrt(max(0,.29**2-a*a)); p=np.array(pole,float); p-=v*(p@v); p/=np.linalg.norm(p)
    e=v*a+p*r; return nrm(e),nrm(v*L-e)
def blade(y,z):  # the racket by where the blade points and where its face looks
    y=np.array(y,float); y/=np.linalg.norm(y); z=np.array(z,float); z-=y*(y@z); z/=np.linalg.norm(z); return np.stack([np.cross(y,z),y,z],1)
def spec(P,body=(0,0,0),sl=0,hl=0,R=None,L=None,hand=(0,0,0),head=(0,0,0),fR=(-.3,0,.4,0),fL=(.3,0,-.4,0)):
    """a held pose. body/hand/head: rotations; R/L: (wrist, pole) in the trunk's frame; fR/fL: x, z of the ball of the foot, heading, height, pitch"""
    B=rot(*body); o={'P':np.array(P,float),'body':B,'sl':B@rot(0,sl,0)@np.array([1.,0,0]),'hl':B@rot(0,hl,0)@np.array([1.,0,0]),'hand':B@(blade(*hand) if len(np.shape(hand[0])) else rot(*hand)),'head':B@rot(*head)}
    for s,a in(('R',R),('L',L)):
        u,f=arm(s,*a) if len(a)==2 else (nrm(np.array(a[1],float)),nrm(np.array(a[2],float))); Y=rot(0,sl,0) if len(a)==2 else np.eye(3); o['u'+s]=B@Y@u; o['f'+s]=B@Y@f
    o['foot']={'R':fR,'L':fL}; return o
def act(k0,n,keys,v0=None,br=.012,lag=dict(P=0,body=0,hl=0,sl=.02,uR=.03,fR=.055,uL=.03,fL=.055,hand=.07,head=.06)):
    """springs carry the figure from one held pose to the next: hips first, then trunk, arms, hand. keys: (time, pose, stiffness, damping, step seconds, step lift)"""
    ch=[c for c in k0 if c in lag]; x={c:k0[c].astype(float).copy() for c in ch}; v={c:(v0[c].copy() if v0 and c in v0 else 0*x[c]) for c in ch}; O={c:[] for c in ch}; sub=24; dt=1/FPS/sub
    q=lambda c,o:m2q(o[c][None])[0] if c in QK else o[c]
    for i in range(n):
        for c in ch: O[c].append(x[c]/np.linalg.norm(x[c]) if c!='P' else x[c].copy())
        for s_ in range(sub):
            t=i/FPS+s_*dt
            for c in ch:
                g=x[c]; w=14; z=.8; kk=None
                for K in keys:
                    if t>=K[0]+lag[c]: kk=K
                if kk is None: a=-2*z*w*v[c]
                else:
                    g=q(c,kk[1]); g=-g if c in QK and g@x[c]<0 else g; w,z=kk[2],kk[3]; g=g.copy()
                    if c=='P': g=g+np.array([0,br*np.sin((t-kk[0])*5.2),0])
                    a=w*w*(g-x[c])-2*z*w*v[c]
                v[c]=v[c]+a*dt; x[c]=x[c]+v[c]*dt
    d={c:np.array(O[c]) for c in ch}; t=np.arange(n)/FPS
    for s in 'RL':
        b=np.repeat(k0['ball'+s][None],n,0); b=b.copy(); b[:,1]=0; R0=q2m(k0['f'+s+'q'][None])[0]; y=np.full(n,np.arctan2(R0[0,2],R0[2,2])); pit=np.full(n,max(0,np.arcsin(np.clip(-R0[1,2],-1,1)))); h=np.full(n,k0.get('air'+s,0.))
        for K in keys:
            f=K[1]['foot'][s]; T_=K[4]; dl=K[6][s] if len(K)>6 else 0; u=np.clip((t-K[0]-dl)/T_,0,1); k=sm(u); to=np.array([f[0],0,f[1]]); far=np.linalg.norm(b[-1]-to)+abs((f[3] if len(f)>3 else 0)-h[-1])
            b=b*(1-k[:,None])+to*k[:,None]; y=y+(f[2]-y)*k; pit=pit*(1-k)+(f[4] if len(f)>4 else 0)*k+.35*np.sin(np.pi*u)*min(1,far*4); h=h*(1-k)+(f[3] if len(f)>3 else 0)*k+np.sin(np.pi*u)*K[5]*min(1,far*4)
        c,s_=np.cos(pit),np.sin(pit); Q=np.array([yawM(y[i])@np.array([[1,0,0],[0,c[i],-s_[i]],[0,s_[i],c[i]]]) for i in range(n)])
        if 'airR' in k0: Q=q2m(slerp(np.repeat(k0['f'+s+'q'][None],n,0),m2q(Q),sm(t/.22)[:,None]))
        a=b-np.einsum('nij,j->ni',Q,[0,-.07,.12]); a[:,1]+=h; d['f'+s+'q']=m2q(Q); d['an'+s]=a; hip=d['P']+d['hl']*(-.12 if s=='R' else .12)
        fw=np.stack([np.sin(y),0*y,np.cos(y)],1); d['kn'+s]=(hip+a)/2+fw*.32+np.array([-.05 if s=='R' else .05,0,0]); d['ball'+s]=b+np.array([0,1.,0])*h[:,None]
    reach(d); return d
def move(d,v):
    for q in('P','anR','anL','knR','knL','ballR','ballL'): d[q]=d[q]+v
def last(d,i=-1): return {n:d[n][i] for n in d}
def vel(d):
    o={}
    for c in d:
        a,b=d[c][-3],d[c][-1]; o[c]=(b-(-a if c in QK and a@b<0 else a))*FPS/2
    return o
def centre(d,i=0):
    m=(d['anR'][i]+d['anL'][i])/2*[1,0,1]; move(d,-m); return m
def plantk(s,ups): # weight 1 on the floor, 0 in the given stretches (source time)
    w=np.ones(len(s))
    for a,b in ups: w=np.minimum(w,1-sm((s-a)/.05)*(1-sm((s-b)/.05)))
    return w
GUARD=lambda P,**k:spec(P,**k)

def kick(log=False):
    s,n=rate_map(.30,1.92,[(1.13,1.29,.36,.08)]); A=mclip('88_06-jump-and-spin-kick.glb',s,.05,-2.25)
    pl={'R':plantk(s,[(.82,1.46)]),'L':plantk(s,[(1.02,1.84)])}
    footfix(A,{'R':8,'L':8},pl,45); centre(A)
    for sd,a,b in(('R',.0,.80),('R',1.52,3),('L',.55,.98),('L',1.90,3)):
        i,j=np.searchsorted(s,[a,b]); 
        if j-i>2: lock(A,sd,i,j,ein=3,eout=4)
    reach(A); k0=last(A)
    # the second shot is cut to the front: a guard, then the foot comes down on the ball
    Pz=lambda y,x=0,z=0:(x,y,z)
    # cut on the landing: deep down with the free hand on the floor, then up, and the foot goes on the ball
    dn=spec((-.04,.50,-.04),body=(.78,.30,.04),sl=.25,R=((-.52,.40,-.10),(-.4,-.3,-1)),L=((.20,-.05,.50),(1,.2,-.2)),hand=((-.75,.55,-.2),(.3,.3,.9)),head=(-.52,-.15,0),fR=(-.30,-.10,-.55),fL=(.32,.14,.55))
    up=spec((-.10,.93,-.02),body=(.0,.10,.05),sl=.12,R=((-.50,.40,.18),(-.6,-1,-.3)),L=((.46,.30,.22),(.6,-1,0)),hand=((-.45,.85,.1),(.2,.1,1)),head=(.06,-.08,0),fR=(-.24,.0,-.5),fL=(.20,.30,.18,.58,.1))
    on_=lambda w,bl,y,hd:spec((-.10,y,-.02),body=(.16,-.12,.02),sl=-.16,hl=.05,R=(w,(-1,-.55,.05)),L=((.35,.075,.40),(1,.2,-.4)),hand=(bl,(-.2,.3,1)),head=hd,fR=(-.24,.0,-.5),fL=(.17,.36,.20,.40,.0))
    on=on_((-.33,.33,.24),(-.10,.86,-.50),.885,(-.12,.10,-.03)); tap=on_((-.35,.36,.30),(-.30,.95,.02),.900,(-.20,.06,-.10))
    out=spec((-.13,.90,-.03),body=(.02,-.20,.09),sl=-.22,hl=.05,R=((-.60,.72,.16),(-.4,-1,-.2)),L=((.35,.05,.40),(1,.2,-.4)),hand=((-.62,.78,.08),(.35,.2,1)),head=(.02,.20,-.02),fR=(-.24,.0,-.5),fL=(.17,.36,.20,.40,.0))
    # one take: out of the landing he swings round to the front low down, comes up, and the foot goes on the ball
    move(A,np.array([0,0,-.65])); contin(A); g=np.array([.33,0,.20]); dn['P']=dn['P']+np.array([0,.06,0])
    k=act(start(A,g),int(2.35*FPS),[(0,dn,12,.95,.22,.05,dict(R=.02,L=.16)),(.33,up,13,.80,.24,.06),(.69,on,18,.55,.13,.0),(1.32,tap,24,.8,.1,0),(1.46,out,17,.50,.1,0)],vel(A))
    move(k,g); J=cat([{q:d[q] for q in k} for d in(A,k)]); return [contin(J)],s,dict(cut=n/FPS)
def start(A,g):     # the last moment of a recording as the start of an act round g
    k0=last(A); b=dict(k0)
    for q in('P','anR','anL','knR','knL'): b[q]=k0[q]-g
    for S in 'RL':
        q=b['an'+S]+q2m(k0['f'+S+'q'][None])[0]@np.array([0,-.07,.12]); b['ball'+S]=q*[1,0,1]; b['air'+S]=max(0.,q[1])
    return b
def dict_from(o):   # a pose as a starting frame
    k={c:(m2q(o[c][None])[0] if c in QK else o[c]) for c in o if c!='foot'}
    for s in 'RL':
        f=o['foot'][s]; k['f'+s+'q']=m2q(yawM(f[2])[None])[0]; k['ball'+s]=np.array([f[0],0,f[1]],float)
    return k
def lim(v,a): return np.array(v)
def moon():
    s,n=rate_map(2.78,4.60,[]); s=np.interp(np.linspace(0,1,int(1.40*FPS)),np.linspace(0,1,len(s)),s); n=len(s); A=mclip('90_32-moonwalk.glb',s,2.4); th=np.arctan2(*(A['P'][-1]-A['P'][0])[[0,2]]); turn(A,np.pi-th); contin(A)
    A['P'][:,1]+=.015; centre_=(A['anR'][0]+A['anL'][0])/2*[1,0,1]
    # the foot that slides back is flat; the one that stands is high on its toes
    for x in 'RL':
        v=np.linalg.norm(np.gradient(A['an'+x][:,[0,2]],axis=0),axis=1)*FPS; v=np.convolve(np.pad(v,3,'edge'),np.ones(7)/7,'valid'); fl=sm((v-.45)/.7)
        out=[]
        for i,m in enumerate(q2m(A['f'+x+'q'])):
            y=np.arctan2(m[0,2],m[2,2])*.6; p=(1-fl[i])*.78; c,k_=np.cos(p),np.sin(p); out.append(yawM(y)@np.array([[1,0,0],[0,c,-k_],[0,k_,c]]))
        Q=np.array(out); ball=A['an'+x]+np.einsum('nij,j->ni',q2m(A['f'+x+'q']),[0,-.07,.12]); a=ball*[1,0,1]-np.einsum('nij,j->ni',Q,[0,-.07,.12]); heel=a+np.einsum('nij,j->ni',Q,[0,-.07,-.05]); a[:,1]-=np.minimum(0,heel[:,1]); A['f'+x+'q']=m2q(Q); A['an'+x]=a; A['ball'+x]=ball*[1,0,1]
    A['P'][:,1]+=.02; move(A,-centre_)
    # the racket is held over the brow like the brim of a hat all along the walk; the trunk leans over it
    w=sm((np.arange(n)/FPS-.02)/.26)[:,None]; B=q2m(A['body']); Lx=np.array([[1,0,0],[0,np.cos(.10),-np.sin(.10)],[0,np.sin(.10),np.cos(.10)]]); B=B@Lx; A['body']=m2q(B); A['P'][:,2]-=0
    ph=2*np.pi*(np.arange(n)/FPS-.06)/.74; Sw=np.sin(ph); B=np.array([b@rot(.035*np.cos(2*p),.17*q,.07*q) for b,p,q in zip(B,ph,Sw)]); A['body']=m2q(B); A['P'][:,1]+=-.012+.012*np.cos(2*ph)
    for i in range(n):
        a_=.62*Sw[i]*w[i,0]; T=B[i]@rot(-a_,0,0)@B[i].T; A['uL'][i]=T@A['uL'][i]; A['fL'][i]=B[i]@rot(-a_*1.5,0,0)@B[i].T@A['fL'][i]
    u,f=arm('R',(-.17,.665,.235),(-1,.02,.10)); H=blade((.55,.20,.80),(.62,.62,-.45)); A['uR']=nrm(A['uR']*(1-w)+w*(B@u)); A['fR']=nrm(A['fR']*(1-w)+w*(B@f)); A['hand']=slerp(A['hand'],m2q(B@H),w); A['head']=slerp(A['head'],m2q(np.array([b@rot(.30+.10*np.cos(2*p),-.10*q,-.05) for b,p,q in zip(B,ph,Sw)])),w)
    reach(A); contin(A); k0=last(A); g=A['P'][-1]*[1,0,1]; m=(k0['ballR']+k0['ballL'])/2
    c=np.array([0,0,0.])
    wide=spec((0,.80,0),body=(.12,-.45,0),sl=-.45,R=((-.60,.36,.10),(-.3,-1,0)),L=((.50,.34,.34),(.3,-1,0)),hand=((-.9,.2,.3),(.2,.2,1)),head=(.0,.35,0),fR=(-.13,-.02,-.2,0,.10),fL=(.13,.05,.2,0,.30))
    spin=spec((0,.985,0),body=(-.02,0,0),sl=.05,R=((.02,.15,.30),(-1,-.55,.1)),L=((-.03,.08,.26),(1,-.6,.1)),hand=((.75,.62,.05),(.1,-.1,1)),head=(.0,0,0),fR=(-.055,.0,-.08,0,.80),fL=(.055,.03,.08,0,.80))
    toe=spec((0,1.035,0),body=(-.10,0,0),sl=.0,R=((-.07,.93,.14),(-1,0,.1)),L=((.12,.92,.14),(1,0,.1)),hand=((.10,.99,-.05),(.1,.0,1)),head=(-.12,0,0),fR=(-.055,.0,-.08,0,.80),fL=(.055,.03,.08,0,.80))
    pt=spec((-.10,.845,-.02),body=(.0,.16,.20),sl=.10,hl=-.08,R=((-.66,.76,.10),(-.3,-1,-.1)),L=((.22,.02,.02),(1,.25,-.45)),hand=((-.66,.75,.05),(.4,.2,1)),head=(-.04,.42,.03),fR=(-.24,.03,-.50),fL=(.56,.06,.66,0,.0))
    brim=spec((-.14,.84,.0),body=(.10,-.16,-.06),sl=-.10,hl=-.08,R=((-.185,.665,.225),(-1,.05,.08)),L=((.22,.02,.02),(1,.25,-.45)),hand=((.93,.10,.16),(-.05,.62,.78)),head=(.36,.02,-.10),fR=(-.24,.03,-.50),fL=(.56,.06,.66,0,.0))
    pt2=spec((-.03,.80,-.01),body=(.06,.02,.05),sl=-.12,hl=.12,R=((-.60,.58,.24),(-.3,-1,-.1)),L=((.22,.02,.02),(1,.25,-.45)),hand=((-.75,.62,.25),(.4,.2,1)),head=(.10,.22,.03),fR=(-.24,.03,-.50),fL=(.56,.06,.66,0,.0))
    for z_ in(wide,spin,toe,pt,brim):
        z_['P']=z_['P']+0; 
    b0=dict(k0); 
    for q in('P','anR','anL','knR','knL','ballR','ballL'): b0[q]=k0[q]-g
    K=act(b0,int(2.95*FPS),[(0,wide,17,.8,.14,.02),(.14,spin,20,.75,.12,.02),(.70,toe,17,.72,.08,0),(.98,pt,20,.50,.13,.05),(1.42,pt2,22,.7,.1,0),(1.60,pt,22,.55,.1,0),(1.98,brim,15,.62,.1,0)],vel(A),br=.009)
    t=np.arange(len(K['P']))/FPS; e=np.clip((t-.13)/.70,0,1); yw=2*np.pi*(e*e*(3-2*e)*.55+.45*(1-(1-e)**2)); piv=np.zeros(3)      # a full turn on the toes, quickest in the middle
    for i in range(len(t)):
        Y=yawM(yw[i])
        for q in K:
            K[q][i]=(m2q((Y@q2m(K[q][i:i+1])[0])[None])[0] if q in QK else Y@K[q][i])
    contin(K); move(K,g); print('moon at',g,'hit',n/FPS+.98+.12)
    J=cat([{q:d[q] for q in K} for d in(A,K)]); return [contin(J)],s,dict(cut=n/FPS)
def wall():
    s,n=rate_map(15.50,17.98,[(16.40,16.80,.80,.12),(17.55,17.98,1.25,.1)]); A=mclip('89_04-spins-flips-stand-on-one-hand.glb',s,15.2,0,True); contin(A)
    ro=sm((s-16.80)/.25)[:,None]; A['uR']=nrm(A['uR']*(1-ro)+ro*tgtv([-.88,.05,.35])); A['fR']=nrm(A['fR']*(1-ro)+ro*tgtv([-.62,.62,.35])); A['hand']=slerp(A['hand'],np.repeat(m2q(rot(.2,.2,.75)[None]),n,0),ro)   # the racket arm stays out: this is a stand on one hand
    B=q2m(A['body']); hand=A['P']+B[:,:,1]*.405+A['sl']*.188+A['uL']*.29+A['fL']*.28; w=sm((s-15.66)/.16)*(1-sm((s-17.30)/.14)); i,j=np.searchsorted(s,[15.80,17.32]); to=hand[i:j].mean(0)*[1,0,1]+[0,.052,0]
    v=(to-hand)*w[:,None]; j1=np.searchsorted(s,17.44); v[j:]=v[j][None]*(w[j:]/max(w[j],1e-6))[:,None]; v[:,1]+=np.where(w<1,0,0); 
    for q in('P','anR','anL','knR','knL'): A[q]=A[q]+v
    pl={'L':1-sm((s-15.84)/.06),'R':(1-sm((s-15.54)/.08))+sm((s-17.36)/.05)}      # (mirrored: the recorded right foot is the left one here)
    footfix(A,{'R':8,'L':8},pl,50); lock(A,'L',0,int(np.searchsorted(s,15.84)),eout=4); lock(A,'R',int(np.searchsorted(s,17.40)),n,ein=3); reach(A)
    m=to*[1,0,1]
    move(A,-m)
    # the foot that comes down turns out and the heel sinks: nobody stands on an upright shoe
    kf=sm((s-17.34)/.20); B0=A['anR']+np.einsum('nij,j->ni',q2m(A['fRq']),[0,-.07,.12]); c_,s_2=np.cos(.42),np.sin(.42); QT=yawM(1.95)@np.array([[1,0,0],[0,c_,-s_2],[0,s_2,c_]]); A['fRq']=slerp(A['fRq'],np.repeat(m2q(QT[None]),n,0),kf[:,None]); A['anR']=B0-np.einsum('nij,j->ni',q2m(A['fRq']),[0,-.07,.12]); reach(A); contin(A)
    # cut while rising and turning; the racket arm sweeps over the head as the name goes on, then the arms fold
    wR=(-.30,.02,-.52); wL=(.31,.05,.5)
    lo=spec((-.10,.80,-.05),body=(.18,.42,.05),sl=.20,R=((-.52,.30,.20),(-.5,-1,-.3)),L=((.46,.20,.26),(1,-.5,-.2)),hand=((-.6,.7,.3),(.3,0,1)),head=(-.12,-.25,0),fR=wR,fL=wL)
    s1=spec((-.16,.86,.0),body=(-.04,.30,.16),sl=.20,R=((-.62,.66,.12),(-.5,-1,-.2)),L=((.40,.10,.24),(1,-.5,-.3)),hand=((-.62,.78,.0),(.2,.1,1)),head=(-.08,.10,-.05),fR=wR,fL=wL)
    s2=spec((.14,.86,.0),body=(-.05,-.34,-.17),sl=-.24,R=((.20,.88,.22),(-1,-.1,.5)),L=((.42,.04,.10),(1,-.3,-.4)),hand=((.70,.71,.0),(.1,.1,1)),head=(-.10,-.12,.05),fR=wR,fL=wL)
    # the arm swings down past the side and the racket ends on the shoulder; the weight goes on to one straight leg, the other rests
    eL=(.20,.17,.62,0,.10)
    cr=spec((-.17,.935,-.02),body=(-.05,.12,.02),sl=.02,hl=-.10,R=((-.47,.40,.19),(-.7,-1,-.35)),L=((.215,.01,.03),(1,.25,-.45)),hand=((.10,.86,-.50),(.80,.25,.55)),head=(.04,.14,-.10),fR=wR,fL=eL)
    nod=dict(cr); nod['head']=cr['body']@rot(-.16,.10,-.02); nod['R']=1; nod['uR'],nod['fR']=(lambda q:(q['uR'],q['fR']))(spec((-.17,.935,-.02),body=(-.05,.12,.02),sl=.02,hl=-.10,R=((-.50,.52,.20),(-.7,-1,-.35)),L=((.215,.01,.03),(1,.25,-.45)),fR=wR,fL=eL)); nod.pop('R')
    g=np.array([-.10,0,-.60]); k=act(start(A,g),int(1.95*FPS),[(0,lo,15,.9,.26,.09,dict(L=0,R=.20)),(.30,s1,14,.85,.2,0),(.56,s2,11,.95,.2,0),(.98,cr,13,.72,.18,.04),(1.46,nod,17,.6,.1,0)],vel(A))
    move(k,g); J=cat([{q:d[q] for q in k} for d in(A,k)]); return [contin(J)],s,dict(cut=n/FPS)
def flip():
    """the back flip as before; from the landing on one single movement: the knees give, he comes up out of the crouch looking for the racket, reaches, and the catch itself swings into the last pose"""
    A,M,K0,nA,nB,nC,sA,sB=build(); contin(A); k0=last(A); g=(k0['anR']+k0['anL'])/2*[1,0,1]
    b0=dict(k0)
    for q in('P','anR','anL','knR','knL'): b0[q]=k0[q]-g
    for S in 'RL': b0['ball'+S]=(b0['an'+S]+q2m(k0['f'+S+'q'][None])[0]@np.array([0,-.07,.12]))*[1,0,1]
    bR,bL=b0['ballR'],b0['ballL']; yw=lambda S:(lambda m:np.arctan2(m[0,2],m[2,2]))(q2m(k0['f'+S+'q'][None])[0]); fR=(bR[0],bR[2],yw('R')); fL=(bL[0],bL[2],yw('L'))
    dip=spec((0,.63,-.03),body=(.62,.0,0),sl=0,R=((-.42,.06,.30),(-1,-.2,-.5)),L=((.42,.06,.30),(1,-.2,-.5)),hand=(.3,.1,.3),head=(-.30,0,0),fR=fR,fL=fL)
    wR=(bR[0]-.24,bR[2]+.02,-.55); wL=(bL[0]+.02,bL[2]+.02,.42)
    rise=spec((-.07,.80,-.02),body=(.08,-.14,-.02),sl=-.12,R=((-.40,.62,.36),(-1,-.5,-.1)),L=((.38,.10,.30),(1,-.4,-.3)),hand=(-.1,.1,.25),head=(-.52,-.12,0),fR=wR,fL=wL)
    get=spec((-.12,.89,-.02),body=(-.05,-.22,-.05),sl=-.18,R=((-.40,.90,.22),(-1,-.2,-.1)),L=((.40,-.02,.18),(1,-.3,-.4)),hand=(.0,.05,.22),head=(-.50,-.20,.0),fR=wR,fL=wL)
    # caught: the arm gives with the racket, comes round and down past the shoulder, and is thrown up long as the leg steps out: one swing
    give=spec((-.12,.85,-.02),body=(-.02,-.18,-.08),sl=-.10,R=((-.50,.76,.18),(-1,-.5,-.2)),L=((.42,.18,.26),(1,-.5,-.2)),hand=(.05,.1,.30),head=(-.10,-.05,.03),fR=wR,fL=wL)
    end=spec((-.13,.885,-.03),body=(-.07,-.24,-.13),sl=-.10,hl=-.08,R=((-.52,.86,.10),(-.6,-1,-.1)),L=((.215,.01,.03),(1,.25,-.45)),hand=((-.42,.90,.02),(.3,.1,1)),head=(.20,-.02,.06),fR=wR,fL=wL)
    more=dict(end); more['P']=end['P']+np.array([-.015,.012,0]); more['head']=end['body']@rot(.02,.12,.02)
    k=act(b0,int(2.20*FPS),[(0,dip,17,.9,.2,0),(.13,rise,11,.92,.26,.05),(.36,get,13,.9,.2,0),(.60,give,18,.85,.2,0),(.69,end,12,.68,.2,0),(1.45,more,7,.8,.2,0)],vel(A),br=.010)
    move(k,g); J=cat([{q:d[q] for q in k} for d in(A,k)]); print('flip: caught at',nA/FPS+.60,'land',nA/FPS,g); return [contin(J)],sA,dict(cut=nA/FPS)
if __name__=='__main__':
    np.set_printoptions(precision=2,suppress=True)
    for name in sys.argv[1:]:
        parts,s,tm=globals()[name](); X=export(parts,f'/tmp/w/mc_{name}.json'); print(name,tm,[len(p['P']) for p in parts],len(X)/FPS,abs(X).max())
