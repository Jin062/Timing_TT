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
        b=np.repeat(k0['ball'+s][None],n,0); b=b.copy(); b[:,1]=0; R0=q2m(k0['f'+s+'q'][None])[0]; y=np.full(n,np.arctan2(R0[0,2],R0[2,2])); pit=np.full(n,max(0,np.arcsin(np.clip(-R0[1,2],-1,1)))); h=np.zeros(n)
        for K in keys:
            f=K[1]['foot'][s]; T_=K[4]; dl=K[6][s] if len(K)>6 else 0; u=np.clip((t-K[0]-dl)/T_,0,1); k=sm(u); to=np.array([f[0],0,f[1]]); far=np.linalg.norm(b[-1]-to)+abs((f[3] if len(f)>3 else 0)-h[-1])
            b=b*(1-k[:,None])+to*k[:,None]; y=y+(f[2]-y)*k; pit=pit*(1-k)+(f[4] if len(f)>4 else 0)*k+.35*np.sin(np.pi*u)*min(1,far*4); h=h*(1-k)+(f[3] if len(f)>3 else 0)*k+np.sin(np.pi*u)*K[5]*min(1,far*4)
        c,s_=np.cos(pit),np.sin(pit); Q=np.array([yawM(y[i])@np.array([[1,0,0],[0,c[i],-s_[i]],[0,s_[i],c[i]]]) for i in range(n)])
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
    s,n=rate_map(.16,2.02,[(1.13,1.29,.36,.08)]); A=mclip('88_06-jump-and-spin-kick.glb',s,.05,-.05)
    pl={'R':plantk(s,[(.82,1.46)]),'L':plantk(s,[(1.02,1.84)])}
    footfix(A,{'R':8,'L':8},pl,45); centre(A)
    for sd,a,b in(('R',.0,.80),('R',1.52,3),('L',.55,.98),('L',1.90,3)):
        i,j=np.searchsorted(s,[a,b]); 
        if j-i>2: lock(A,sd,i,j,ein=3,eout=4)
    reach(A); k0=last(A)
    # the second shot is cut to the front: a guard, then the foot comes down on the ball
    Pz=lambda y,x=0,z=0:(x,y,z)
    g0=spec((-.05,.80,0),body=(.22,.25,0),sl=.2,R=((-.30,.12,.30),(-1,-.6,-.2)),L=((.26,.20,.34),(1,-.6,0)),hand=(-.3,.2,-.4),head=(-.15,-.2,0),fR=(-.24,.0,-.5),fL=(.26,.02,.5))
    up=spec((-.12,.90,-.02),body=(.02,.10,.05),sl=.12,R=((-.46,.46,.22),(-1,-.5,-.3)),L=((.42,.36,.20),(1,-.5,0)),hand=(-.2,.3,.2),head=(.10,-.08,0),fR=(-.24,.0,-.5),fL=(.20,.30,.18,.58,.1))
    on_=lambda w,bl,y,hd:spec((-.10,y,-.02),body=(.16,-.12,.02),sl=-.16,hl=.05,R=(w,(-1,-.55,.05)),L=((.35,.075,.40),(1,.2,-.4)),hand=(bl,(-.2,.3,1)),head=hd,fR=(-.24,.0,-.5),fL=(.17,.36,.20,.40,.0))
    on=on_((-.33,.33,.24),(-.10,.86,-.50),.885,(-.12,.10,-.03)); tap=on_((-.35,.36,.30),(-.30,.95,.02),.900,(-.20,.06,-.10))
    k=act(dict_from(g0),int(1.95*FPS),[(0,g0,16,.8,.2,0),(.22,up,17,.75,.20,.05),(.50,on,19,.52,.13,.0),(1.10,tap,22,.8,.1,0),(1.24,on,24,.5,.1,0),(1.46,tap,22,.8,.1,0),(1.60,on,24,.5,.1,0)])
    move(k,np.array([.35,0,-.7])); return [A,k],s,dict(cut=n/FPS)
def dict_from(o):   # a pose as a starting frame
    k={c:(m2q(o[c][None])[0] if c in QK else o[c]) for c in o if c!='foot'}
    for s in 'RL':
        f=o['foot'][s]; k['f'+s+'q']=m2q(yawM(f[2])[None])[0]; k['ball'+s]=np.array([f[0],0,f[1]],float)
    return k
def moon():
    s,n=rate_map(2.72,4.62,[]); A=mclip('90_32-moonwalk.glb',s,2.4); th=np.arctan2(*(A['P'][-1]-A['P'][0])[[0,2]]); turn(A,np.pi-th)   # straight back along -z
    footfix(A,{'R':2,'L':2},{x:np.ones(n) for x in 'RL'},42); centre(A)
    s2=np.linspace(4.42,5.24,int(.80*FPS)); B=mclip('88_10-stretch-and-spin.glb',s2,4.42,-.35); contin(B); footfix(B,{'R':6,'L':6},{'R':plantk(s2,[(5.0,5.18)]),'L':plantk(s2,[(4.72,5.10)])},45)
    for sd,a,b in(('R',0,5.0),('L',0,4.72)):
        i,j=np.searchsorted(s2,[a,b]); lock(B,sd,i,j,eout=4)
    reach(B); move(B,-(B['P'][-1])*[1,0,1]); k0=last(B); yB=np.arctan2(*(q2m(k0['body'][None])[0][:,2])[[0,2]]); print('spin ends facing',yB)
    # the end: up on the toes for a moment, then the racket pulled down over the eyes like the brim of a hat and the free arm thrown out
    toe=spec((0,.97,0),body=(-.06,.0,0),sl=.05,R=((-.16,.60,.26),(-1,.1,-.1)),L=((.16,.10,.26),(1,-.4,-.2)),hand=(.9,.2,.9),head=(.10,.05,0),fR=(-.10,.02,-.25,0,.75),fL=(.12,.05,.25,0,.75))
    hat_=lambda w,hd,Pz,L_:spec((-.13,Pz,-.02),body=(.08,-.28,-.13),sl=-.12,hl=-.10,R=(w,(-1,.10,.05)),L=(L_,(.3,-1,-.2)),hand=((.93,.12,.10),(.05,.62,.78)),head=hd,fR=(-.20,.03,-.42),fL=(.46,.10,.62,0,.0))
    hat=hat_((-.205,.675,.20),(.36,.06,-.12),.875,(.60,.26,.20)); lift=hat_((-.21,.735,.27),(-.06,.02,-.05),.893,(.63,.33,.16))
    k=act(k0,int(1.45*FPS),[(0,toe,15,.75,.16,.05),(.34,hat,17,.50,.16,.03),(.98,lift,11,.75,.1,0)],vel(B)); L=A['P'][-1]*[1,0,1]
    for d in(B,k): move(d,L)
    return [A,B,k],s,dict(cut=n/FPS,cut2=None)
def wall():
    s,n=rate_map(15.45,17.62,[(16.35,16.95,.72,.15)]); A=mclip('89_04-spins-flips-stand-on-one-hand.glb',s,15.2,0,True); contin(A)
    ro=sm((s-16.80)/.25)[:,None]; A['uR']=nrm(A['uR']*(1-ro)+ro*tgtv([-.88,.05,.35])); A['fR']=nrm(A['fR']*(1-ro)+ro*tgtv([-.62,.62,.35])); A['hand']=slerp(A['hand'],np.repeat(m2q(rot(.2,.2,.75)[None]),n,0),ro)   # the racket arm stays out: this is a stand on one hand
    B=q2m(A['body']); hand=A['P']+B[:,:,1]*.405+A['sl']*.188+A['uL']*.29+A['fL']*.28; w=sm((s-15.66)/.16)*(1-sm((s-17.30)/.14)); i,j=np.searchsorted(s,[15.80,17.32]); to=hand[i:j].mean(0)*[1,0,1]+[0,.052,0]
    v=(to-hand)*w[:,None]; j1=np.searchsorted(s,17.44); v[j:]=v[j][None]*(w[j:]/max(w[j],1e-6))[:,None]; v[:,1]+=np.where(w<1,0,0); 
    for q in('P','anR','anL','knR','knL'): A[q]=A[q]+v
    pl={'L':1-sm((s-15.84)/.06),'R':(1-sm((s-15.52)/.08))+sm((s-17.36)/.05)}      # (mirrored: the recorded right foot is the left one here)
    footfix(A,{'R':8,'L':8},pl,50); lock(A,'L',0,int(np.searchsorted(s,15.84)),eout=4); lock(A,'R',int(np.searchsorted(s,17.40)),n,ein=3); reach(A)
    m=to*[1,0,1]
    move(A,-m)
    lo=spec((.0,.62,.0),body=(.62,.30,0),sl=.25,R=((-.44,.10,.34),(-1,.2,-.3)),L=((.22,-.16,.34),(1,-.2,-.2)),hand=(.3,.2,.6),head=(-.35,-.1,0),fR=(-.36,-.12,-.55),fL=(.30,.12,.5))
    sw=spec((.02,.86,.0),body=(.02,.0,0),sl=.05,R=((-.52,.42,.20),(-.4,-1,-.2)),L=((.52,.40,.22),(.4,-1,-.2)),hand=(-.1,.1,.6),head=(.02,0,0),fR=(-.30,.02,-.52),fL=(.32,.05,.5))
    cr=spec((.07,.865,-.03),body=(-.13,.16,-.05),sl=.05,hl=-.05,R=((.10,.235,.30),(-1,-.55,.10)),L=((-.12,.165,.245),(1,-.55,.10)),hand=(-.10,.0,-.30),head=(.20,-.20,.10),fR=(-.32,.06,-.60),fL=(.30,.02,.52))
    nod=dict(cr); nod['head']=cr['body']@rot(.42,-.16,.04); nod['P']=cr['P']+np.array([0,-.018,.01])
    k=act(dict_from(lo),int(1.72*FPS),[(0,lo,16,.8,.2,0),(.12,sw,15,.72,.2,0),(.42,cr,17,.55,.16,.03),(1.02,nod,16,.75,.1,0),(1.20,cr,16,.55,.1,0)])
    return [A,k],s,dict(cut=n/FPS)
if __name__=='__main__':
    np.set_printoptions(precision=2,suppress=True)
    for name in sys.argv[1:]:
        parts,s,tm=globals()[name](); X=export(parts,f'/tmp/w/mc_{name}.json'); print(name,tm,[len(p['P']) for p in parts],len(X)/FPS,abs(X).max())
