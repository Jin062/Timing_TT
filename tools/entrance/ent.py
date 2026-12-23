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
CF=dict(D0=2.75,go=.19,uS=[-.80,-.40,.28],fS=[-.88,-.26,.32],hS=[-.86,.10,.44],nS=[.36,-.25,.90],uF=[.40,-.66,.56],fF=[-.22,.80,.55],A0=4.20,Ar=1.1,nA=40,B0=4.80,nB=25,S0=3.35,S1=3.80,Sr=.54,hit=3.665,hold=3,lift=.38,wide=.06,end=1.32,hy=30,tw=50,wt=.10,dip=.045,L=6.62,
  uW=[-.62,-.74,.26],fW=[.10,.62,.78],hW=[-.18,.93,.32],nW=[.18,-.28,.94],uP=[-.66,.34,.67],fP=[-.70,.24,.67],hP=[-.52,.62,.58],nP=[.24,-.48,.84],uLW=[.70,-.70,-.1],fLW=[.3,-.5,.8],uLP=[.62,-.62,-.48],fLP=[-.22,-.12,.97])
def aim(y,z):    # a racket whose blade lies along y; z: the way its face looks (None: the way the arm swings)
    z=np.cross(np.array([1.,0,0]),y) if z is None else np.repeat(np.array(z,float)[None],len(y),0); z=nrm(z-y*np.sum(y*z,1,keepdims=True)); return m2q(np.stack([np.cross(y,z),y,z],2))
def soft(d,s,a,b,k,flat):   # a high kick of a step made a long low one: from the floor up only a part of the height is kept
    y0=d['an'+s][a:b,1].min(); w=sm(np.minimum(np.arange(b-a)/5,np.arange(b-a)[::-1]/5)); y=d['an'+s][a:b,1]; hi=np.maximum(0,y-y0-.05); d['an'+s][a:b,1]=y-w*hi*(1-k)
    d['f'+s+'q'][a:b]=slerp(d['f'+s+'q'][a:b],np.repeat(m2q(np.eye(3)[None]),b-a,0),(np.clip(w*hi/.25,0,1)*flat)[:,None])
def make(c=CF):
    # ---- A: the walk out of the light
    s=c['A0']+np.arange(c['nA'])/FPS*c['Ar']; A=clip('105_23-coolwalk.glb',s,s[len(s)//2]); face(A,heading(A))
    shift(A,-A['P'][0]*[1,0,1]-np.array([0,0,.42])); [A[n].__setitem__((slice(None),2),A[n][:,2]*1.18) for n in ('P','knR','knL','anR','anL','baR','baL')]; A['anR'][:,0]-=c['wide']; A['anL'][:,0]+=c['wide']; fA=min(ballof(A,q)[:,1].min() for q in 'RL'); shift(A,np.array([0,-fA,0])); cA=ground(A,{'R':0,'L':0})
    a_=np.arctan2(A['sl'][:,2],A['sl'][:,0]); a_=np.unwrap(a_); da=1.5*(a_-a_.mean()); A['sl']=np.stack([yawM(-x)@v for x,v in zip(da,A['sl'])])   # more shoulder in the walk
    for q in ('uR','uL','fR','fL'): z=A[q][:,2]; A[q][:,2]=z+1.1*(z-z.mean()); A[q]=nrm(A[q])
    ta=np.arange(c['nA'])/FPS; w=(sm((ta-.42)/.42))*2*np.pi; R_=q2m(A['hand']); A['hand']=m2q(np.stack([R_[:,:,0]*np.cos(w)[:,None]-R_[:,:,2]*np.sin(w)[:,None],R_[:,:,1],R_[:,:,2]*np.cos(w)[:,None]+R_[:,:,0]*np.sin(w)[:,None]],2))
    # ---- B: past the camera, a ball thrown up from the free hand on the way
    s=c['B0']+np.arange(c['nB'])/FPS; B=clip('131_01-start-walk-stop.glb',s,6.9); shift(B,-B['P'][0]*[1,0,1]); fB=min(ballof(B,q)[:,1].min() for q in 'RL'); shift(B,np.array([0,-fB,0])); cB=ground(B,{'R':0,'L':0})
    v=B['P'][-1]-B['P'][0]; face(B,-np.arctan2(v[0],v[2])); shift(B,-B['P'][-1]*[1,0,0]+np.array([0,0,A['P'][-1][2]+.42]))
    y=nrm(B['fR']+np.array([-.05,-.25,.55])); B['hand']=aim(y,np.array([-1,0,.25]))   # the coloured side to the camera
    tb=np.arange(c['nB'])/FPS; k=sm((tb-.27)/.17)[:,None]; h=sm((tb-.05)/.2)[:,None]*.85; tu=nrm(np.array([.18,-.86,.42])*(1-k)+np.array([.22,.28,.94])*k); tf=nrm(np.array([-.05,-.12,.99])*(1-k)+np.array([.02,.88,.48])*k); B['uL']=nrm(B['uL']*(1-h)+h*tu); B['fL']=nrm(B['fL']*(1-h)+h*tf)   # the free hand dips, then throws the ball up and stays up
    B['uR']=nrm(.25*B['uR']+.75*tgtv([-.66,-.74,-.16])); B['fR']=nrm(.25*B['fR']+.75*tgtv([-.62,-.42,.66])); y=nrm(B['fR']+np.array([-.10,-.10,.35])); B['hand']=aim(y,np.array([-.92,.15,.36]))   # the racket held clear of the hip
    B['head']=np.stack([m2q((rot(-.38*x,0,0)@q2m(b[None])[0])[None])[0] for x,b in zip(sm((tb-.36)/.2),B['head'])]); B['P'][:,1]-=.03*np.sin(np.pi*np.clip((tb-.12)/.3,0,1))
    B0_={n:B[n][-1].copy() for n in ('uL','fL','uR','fR','hand')}
    # ---- C: the smash: a pitcher's stride and whip (CMU 124_01), a racket in the hand
    s=np.arange(c['S0'],c['S1'],c['Sr']/FPS); ih=int(np.argmin(abs(s-c['hit']))); s=np.concatenate([s[:ih],c['hit']+np.arange(c['hold'])*.0012,s[ih:]+c['hold']*.0012]); nC=len(s);   # the hit is held for a moment
    C=clip('124_01-baseball-pitch.glb',s,2.0); fw=C['anL'][-1]-C['anR'][0]; face(C,-np.arctan2(fw[0],fw[2])+.10)
    up_=q2m(C['body'])[:,:,2]; C['body']=slerp(C['body'],m2q(np.stack([yawM(np.arctan2(v[0],v[2])) for v in up_])),np.full((nC,1),.42))
    a0=C['anL'][:,1]; C['anL'][:,1]=np.where(a0>.12,.12+(a0-.12)*c['lift'],a0); kf=.75*(1-sm((np.arange(nC)-9)/7))[:,None]; C['fLq']=slerp(C['fLq'],np.repeat(m2q(np.eye(3)[None]),nC,0),kf); fC=min(ballof(C,q)[:,1].min() for q in 'RL'); shift(C,np.array([0,-fC,0])); cC=ground(C,{'R':0,'L':0})
    shift(C,-C['P'][-1]*[1,0,1]+np.array([.05,0,3.0])); g=(s-c['hit'])/c['Sr']; lag=-.55+1.0*sm((g+.05)/.10)-.25*sm((g-.10)/.12); h=np.interp(g,[-.10,-.01,.03,.12],[0,1,1,0])[:,None]; C['uR']=nrm(C['uR']*(1-.6*h)+.6*h*tgtv([-.42,.80,.42])); C['fR']=nrm(C['fR']*(1-.7*h)+.7*h*tgtv([-.12,.90,.42])); y=nrm(C['fR']+lag[:,None]*np.array([0,0,1.])); C['hand']=aim(y,None)
    k=(1-sm((g+.12)/.14))[:,None]; q=sm((np.arange(nC)/FPS)/.12)[:,None]; T1=nrm(tgtv([.62,.02,.78])*k+tgtv([.62,-.70,.10])*(1-k)); T2=nrm(tgtv([.12,.52,.84])*k+tgtv([-.50,.05,.86])*(1-k)); C['uL']=nrm(C['uL']*(1-.8*q)+.8*q*T1); C['fL']=nrm(C['fL']*(1-.8*q)+.8*q*T2)   # the free arm up for balance, pulled in at the hit
    ln=sm((g+.06)/.16); C['body']=qmul_(np.stack([m2q(rot(x,0,0)[None])[0] for x in .30*ln]),C['body']); C['P'][:,1]-=.05*ln
    m0=(1-sm(np.arange(nC)/FPS/.20))[:,None]; e_=B0_
    for n in ('uL','fL','uR','fR'): C[n]=nrm(C[n]*(1-m0)+m0*e_[n])
    C['hand']=slerp(C['hand'],np.repeat(e_['hand'][None],nC,0),m0)
    C['head']=toward(C['head'],rot(.12,.0,.0),np.full((nC,1),.65))
    # ---- D: seen from the front, still down in the lunge the hit ended in: the racket is whipped out to the side, the fist comes up, the head last
    ne=int(round(c['end']*FPS)); t=np.arange(ne)/FPS; one=np.ones((ne,1)); D={n:np.repeat(C[n][-1:],ne,0) for n in C}
    spr=lambda d,k=14,w=13: np.where(t>d,1-np.exp(-k*np.maximum(0,t-d))*np.cos(w*np.maximum(0,t-d)),0.)
    go=c['go']; e=spr(go); f=spr(go+.10,13,11); h=sm((t-go-.16)/.20); j=np.exp(-((t-go-.52)/.075)**2); br=np.sin((t-go)*5.4)*sm((t-go-.2)/.3); sink=1.6*np.exp(-((t-.10)/.09)**2)
    Rb=np.stack([yawM(np.radians(-10*x))@rot(.50-.24*x+.05*y+.015*z,0,-.07*x) for x,y,z in zip(np.clip(e,0,1.2),j,br)]); D['body']=m2q(Rb)
    D['P']=np.stack([.02-.03*e,.735+.045*np.clip(e,0,1.2)-.03*sink-.03*j+.008*br,.05-.06*e+.03*j],1)
    D['sl']=np.stack([yawM(np.radians(38-62*x+6*y))@np.array([1.,0,0]) for x,y in zip(np.clip(e,0,1.15),j)]); D['hl']=np.stack([yawM(np.radians(12-14*x))@np.array([1.,0,0]) for x in np.clip(e,0,1.1)])
    ff=yawM(np.radians(8)); fb=yawM(np.radians(-24))@rot(.72,0,0)
    for q,F,at in (('L',ff,[.21,0,.50]),('R',fb,[-.27,0,-.56])):
        an=np.array(at,float); an[1]=-(F@np.array([0,-.07,.12]))[1]+.004; D['an'+q]=one*an; D['ba'+q]=one*(an+F@np.array([0,-.07,.12])); D['f'+q+'q']=np.repeat(m2q(F[None]),ne,0)
    D['knL']=(D['P']+D['anL'])/2+one*np.array([.10,.12,.6]); D['knR']=(D['P']+D['anR'])/2+one*np.array([-.10,-.05,.5])
    ad=lambda A,B,x,s=0: nrm(tgtv(A)*(1-x[:,None])+x[:,None]*tgtv(B)+s)
    D['uR']=ad([.02,-.66,.75],c['uS'],e); D['fR']=ad([.72,-.34,.60],c['fS'],e,.02*br[:,None]*np.array([0,1.,0]))
    D['hand']=slerp(np.repeat(m2q(frame([.80,-.30,.52],[.35,.90,.10])[None]),ne,0),np.repeat(m2q(frame(c['hS'],c['nS'])[None]),ne,0),np.clip(e,0,1.05)[:,None])
    D['uL']=ad([.70,-.66,-.10],c['uF'],f)-0; D['fL']=ad([.40,-.30,.86],c['fF'],f,-.35*j[:,None]*np.array([0,1.,-.3])); D['uL']=nrm(D['uL']-.18*j[:,None]*np.array([0,1.,0]))
    D['head']=np.stack([m2q(rot(.46*(1-x)-.06*x+.10*y,-.20*x,.05*x)[None])[0] for x,y in zip(h,j)])
    face(D,np.radians(c['hy'])); shift(D,np.array([.0,0,c['D0']])); cD={'R':[],'L':[]}
    reach(B); reach(C); reach(D); return A,B,C,D,cA,cB,cC,cD
def qmul_(a,b): return m2q(q2m(a)@q2m(b))
def frame(y,z): y=nrm(np.array(y,float)); z=np.array(z,float); z=nrm(z-y*(y@z)); return np.stack([np.cross(y,z),y,z],1)
if __name__=='__main__':
    A,B,C,D,cA,cB,cC,cD=make(); c=CF
    X=export((A,B,C,D),'/tmp/w/ent.json'); T0=c['nA']/FPS; T1=T0+c['nB']/FPS; T2=T1+len(C['P'])/FPS; st=[]
    for d,k,o in((A,cA,0),(B,cB,T0),(C,cC,T1),(D,cD,T2)):
        for q in 'RL':
            b=ballof(d,q)
            for a_,b_ in k[q]:
                if a_>2 and b_-a_>4: st.append([round(o+a_/FPS,3),round(float(b[a_+2,0]),2),round(float(b[a_+2,2]),2)])
    st.sort(); r=lambda v:round(float(v),3)
    tm=dict(moc='walk',open=.16,cut=r(T0),toss=r(T0+.42),cut2=r(T1),land=r(T1+(c['hit']-c['S0'])/c['Sr']),cut3=r(T2),point=r(T2+c['go']+.05),hold=r(c['hold']/FPS),dur=r(len(X)/FPS),end=[r(D['P'][-1][0]),r(D['P'][-1][2])],steps=st[:6],d0=c['D0'])
    json.dump(tm,open('/tmp/w/entm.json','w')); print(X.shape,abs(X).max(),cC); print(tm)
