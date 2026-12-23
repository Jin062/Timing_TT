# the bought entrance: two walks out of the gate and the wide stop, from recorded motion (CMU 105_33, 131_01)
import sys; sys.path.insert(0,'/tmp/w'); from build import *
def face(d,ang):      # turn the whole take about the vertical
    Y=yawM(ang)
    for n in d:
        v=d[n]
        if n in QK: d[n]=m2q(Y@q2m(v))
        else: d[n]=v@Y.T
    return d
def heading(d): v=d['P'][-1]-d['P'][0]; return -np.arctan2(v[0],v[2])
def ballof(d,s): return d['an'+s]+np.einsum('nij,j->ni',q2m(d['f'+s+'q']),[0,-.07,.12])
def contacts(b,base,vmax=.45,h=.055,gap=3):
    v=np.linalg.norm(np.gradient(b[:,[0,2]],1/FPS,axis=0),axis=1); on=(v<vmax)&(b[:,1]<b[:,1].min()+h); R=[]; i=0; n=len(b)
    while i<n:
        if on[i]:
            j=i
            while j+1<n and (on[j+1] or on[min(n-1,j+2)]): j+=1
            if j-i>=gap: R.append((i,j+1))
            i=j+1
        else: i+=1
    return R
def ground(d,base,hi=.07):
    """soles on the floor and still wherever the performer's were"""
    C={s:contacts(ballof(d,s),base) for s in 'RL'}; n=len(d['P']); w={}
    for s in 'RL':
        k=np.zeros(n)
        for a,b in C[s]:
            for i in range(max(0,a-3),min(n,b+3)): k[i]=max(k[i],1. if a<=i<b else float(sm((3-(a-i))/3+.0)) if i<a else float(sm((3-(i-b+1))/3)))
        w[s]=k
    footfix(d,base,w,45)
    for s in 'RL':
        for a,b in C[s]: lock(d,s,a,b,ein=5,eout=5)
    reach(d); return C
def bias(d,k,**t):     # lean limbs toward a wanted line, keeping their own movement
    for n,v in t.items(): d[n]=nrm(d[n]+k*(tgtv(v)-0))
    return d
def lp(v,k): 
    for _ in range(k): v=np.concatenate([v[:1],(v[:-2]+2*v[1:-1]+v[2:])/4,v[-1:]])
    return v
CF=dict(A0=4.20,Ar=1.0,nA=47,B0=4.80,nB=30,S0=3.35,S1=3.87,Sr=.54,hit=3.665,hold=3,lift=.55,wide=.025,end=1.22,hy=24,tw=30,wt=.10,dip=.02,L=6.62,
  uW=[-.30,-.80,.52],fW=[.72,-.40,.56],hW=[.75,-.1,.65],nW=[.2,-.95,.2],uP=[-.36,-.36,.86],fP=[.02,-.20,.98],hP=[-.02,.24,.97],nP=[.16,-.95,.24],uLW=[.70,-.70,-.1],fLW=[.3,-.5,.8],uLP=[.74,-.62,-.24],fLP=[-.66,-.70,.28])
def aim(y,z):    # a racket whose blade lies along y; z: the way its face looks (None: the way the arm swings)
    z=np.cross(np.array([1.,0,0]),y) if z is None else np.repeat(np.array(z,float)[None],len(y),0); z=nrm(z-y*np.sum(y*z,1,keepdims=True)); return m2q(np.stack([np.cross(y,z),y,z],2))
def soft(d,s,a,b,k,flat):   # a high kick of a step made a long low one: from the floor up only a part of the height is kept
    y0=d['an'+s][a:b,1].min(); w=sm(np.minimum(np.arange(b-a)/5,np.arange(b-a)[::-1]/5)); y=d['an'+s][a:b,1]; hi=np.maximum(0,y-y0-.05); d['an'+s][a:b,1]=y-w*hi*(1-k)
    d['f'+s+'q'][a:b]=slerp(d['f'+s+'q'][a:b],np.repeat(m2q(np.eye(3)[None]),b-a,0),(np.clip(w*hi/.25,0,1)*flat)[:,None])
def make(c=CF):
    # ---- A: the walk out of the light
    s=c['A0']+np.arange(c['nA'])/FPS*c['Ar']; A=clip('105_23-coolwalk.glb',s,s[len(s)//2]); face(A,heading(A))
    shift(A,-A['P'][0]*[1,0,1]-np.array([0,0,.42])); A['anR'][:,0]-=c['wide']; A['anL'][:,0]+=c['wide']; fA=min(ballof(A,q)[:,1].min() for q in 'RL'); shift(A,np.array([0,-fA,0])); cA=ground(A,{'R':0,'L':0})
    # ---- B: past the camera, a ball thrown up from the free hand on the way
    s=c['B0']+np.arange(c['nB'])/FPS; B=clip('131_01-start-walk-stop.glb',s,6.9); shift(B,-B['P'][0]*[1,0,1]); fB=min(ballof(B,q)[:,1].min() for q in 'RL'); shift(B,np.array([0,-fB,0])); cB=ground(B,{'R':0,'L':0})
    v=B['P'][-1]-B['P'][0]; face(B,-np.arctan2(v[0],v[2])); shift(B,-B['P'][-1]*[1,0,0]+np.array([0,0,A['P'][-1][2]+.42]))
    y=nrm(B['fR']+np.array([-.05,-.25,.55])); B['hand']=aim(y,np.array([-1,0,.25]))   # the coloured side to the camera
    k=sm((np.arange(c['nB'])/FPS-.22)/.16)[:,None]*(1-sm((np.arange(c['nB'])/FPS-.52)/.2))[:,None]; B['fL']=nrm(B['fL']*(1-.6*k)+.6*k*np.array([-.1,.75,.65]))
    # ---- C: the smash: a pitcher's stride and whip (CMU 124_01), a racket in the hand
    s=np.arange(c['S0'],c['S1'],c['Sr']/FPS); ih=int(np.argmin(abs(s-c['hit']))); s=np.concatenate([s[:ih],c['hit']+np.arange(c['hold'])*.0012,s[ih:]+c['hold']*.0012]); nC=len(s);   # the hit is held for a moment
    C=clip('124_01-baseball-pitch.glb',s,2.0); fw=C['anL'][-1]-C['anR'][0]; face(C,-np.arctan2(fw[0],fw[2])+.10)
    up_=q2m(C['body'])[:,:,2]; C['body']=slerp(C['body'],m2q(np.stack([yawM(np.arctan2(v[0],v[2])) for v in up_])),np.full((nC,1),.42))
    a0=C['anL'][:,1]; C['anL'][:,1]=np.where(a0>.12,.12+(a0-.12)*c['lift'],a0); fC=min(ballof(C,q)[:,1].min() for q in 'RL'); shift(C,np.array([0,-fC,0])); cC=ground(C,{'R':0,'L':0})
    shift(C,-C['P'][-1]*[1,0,1]+np.array([.05,0,3.0])); g=(s-c['hit'])/c['Sr']; lag=-.55+1.0*sm((g+.05)/.10)-.25*sm((g-.10)/.12); h=np.interp(g,[-.10,-.01,.03,.12],[0,1,1,0])[:,None]; C['uR']=nrm(C['uR']*(1-.6*h)+.6*h*tgtv([-.42,.80,.42])); C['fR']=nrm(C['fR']*(1-.7*h)+.7*h*tgtv([-.12,.90,.42])); y=nrm(C['fR']+lag[:,None]*np.array([0,0,1.])); C['hand']=aim(y,None)
    k=(1-sm((g+.12)/.14))[:,None]; q=sm((np.arange(nC)/FPS)/.12)[:,None]; T1=nrm(tgtv([.62,.02,.78])*k+tgtv([.62,-.70,.10])*(1-k)); T2=nrm(tgtv([.12,.52,.84])*k+tgtv([-.50,.05,.86])*(1-k)); C['uL']=nrm(C['uL']*(1-.8*q)+.8*q*T1); C['fL']=nrm(C['fL']*(1-.8*q)+.8*q*T2)   # the free arm up for balance, pulled in at the hit
    ln=sm((g+.06)/.16); C['body']=qmul_(np.stack([m2q(rot(x,0,0)[None])[0] for x in .30*ln]),C['body']); C['P'][:,1]-=.05*ln
    C['head']=toward(C['head'],rot(.12,.0,.0),np.full((nC,1),.65))
    # ---- D: seen from close by, racket side leading, weight on the front leg: the racket comes down onto whoever is watching
    ne=int(round(c['end']*FPS)); t=np.arange(ne)/FPS; D=clip('131_01-start-walk-stop.glb',c['L']+.35*(1-np.exp(-(t+.4)*4)),6.9); shift(D,-D['P'][-1]*[1,0,1]); fD=min(ballof(D,q)[:,1].min() for q in 'RL'); shift(D,np.array([0,-fD,0]))
    for q in 'RL':
        for n in ('an','kn','ba'): D[n+q]=np.repeat(D[n+q][-1:],ne,0)
        D['f'+q+'q']=np.repeat(D['f'+q+'q'][-1:],ne,0)
    face(D,np.radians(c['hy'])); shift(D,np.array([0,0,2.8])); m=ne; pt=t
    e=1-np.exp(-17*pt)*np.cos(15*pt); E=e[:,None]; ec=np.clip(e,0,1)[:,None]; live=sm((pt-.25)/.3); b2=np.sin((pt-.25)*5.2)*live; jab=np.exp(-((pt-.62)/.075)**2)
    jab=np.exp(-((pt-.86)/.085)**2); mix=lambda a,b,o=0: nrm(tgtv(a)*(1-E)+E*(tgtv(b)+b2[:,None]*np.array([0,o,0])))
    D['uR']=mix(c['uW'],c['uP'],.035); D['fR']=mix(c['fW'],c['fP'],.05); D['hand']=slerp(np.repeat(m2q(frame(c['hW'],c['nW'])[None]),m,0),np.repeat(m2q(frame(c['hP'],c['nP'])[None]),m,0),np.clip(e,0,1.0)[:,None])
    w=sm((pt-.42)/.36)*2*np.pi; R_=q2m(D['hand']); D['hand']=m2q(np.stack([R_[:,:,0]*np.cos(w)[:,None]-R_[:,:,2]*np.sin(w)[:,None],R_[:,:,1],R_[:,:,2]*np.cos(w)[:,None]+R_[:,:,0]*np.sin(w)[:,None]],2))   # the racket twirled once in the fingers
    D['uL']=nrm(tgtv(c['uLW'])*(1-ec)+ec*(tgtv(c['uLP'])+b2[:,None]*np.array([.0,.03,0]))); D['fL']=nrm(tgtv(c['fLW'])*(1-ec)+ec*tgtv(c['fLP']))
    foot=(D['anR'][0]-D['P'][0])*[1,0,1]; D['P']=D['P']+foot*(c['wt']*(.35+.65*E)+.10*jab[:,None]); D['P'][:,1]-=c['dip']*np.clip(e,0,1.1)-.012*b2
    Y=[yawM(np.radians(c['tw'])*(x*1.6-.6)) for x in np.clip(e,0,1.08)]; D['sl']=np.stack([y@v for y,v in zip(Y,D['sl'])])
    D['head']=np.repeat(m2q(rot(.20,.12,.0)[None]),m,0); reach(B); reach(C); reach(D); return A,B,C,D,cA,cB,cC
def qmul_(a,b): return m2q(q2m(a)@q2m(b))
def frame(y,z): y=nrm(np.array(y,float)); z=np.array(z,float); z=nrm(z-y*(y@z)); return np.stack([np.cross(y,z),y,z],1)
if __name__=='__main__':
    A,B,C,D,cA,cB,cC=make(); c=CF
    X=export((A,B,C,D),'/tmp/w/ent.json'); T0=c['nA']/FPS; T1=T0+c['nB']/FPS; T2=T1+len(C['P'])/FPS; st=[]
    for d,k,o in((A,cA,0),(B,cB,T0),(C,cC,T1)):
        for q in 'RL':
            b=ballof(d,q)
            for a_,b_ in k[q]:
                if a_>2 and b_-a_>4: st.append([round(o+a_/FPS,3),round(float(b[a_+2,0]),2),round(float(b[a_+2,2]),2)])
    st.sort(); r=lambda v:round(float(v),3)
    tm=dict(moc='walk',open=.16,cut=r(T0),toss=r(T0+.42),cut2=r(T1),land=r(T1+(c['hit']-c['S0'])/c['Sr']),cut3=r(T2),point=r(T2+.10),hold=r(c['hold']/FPS),dur=r(len(X)/FPS),end=[r(D['P'][-1][0]),r(D['P'][-1][2])],steps=st[:6])
    json.dump(tm,open('/tmp/w/entm.json','w')); print(X.shape,abs(X).max(),cC); print(tm)
