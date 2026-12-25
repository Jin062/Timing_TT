# two entrances from recorded motion (CMU): 'smash' (a table tennis forehand smash) and 'calm' (walk out, stop, fold the arms)
import sys; sys.path.insert(0,'/tmp/w'); from ent import *
from scipy.interpolate import PchipInterpolator, CubicSpline
def track(ts,keys):          # keys: [(t,[..])]; passes through every key without stopping at it
    k=np.array([a for a,_ in keys]); v=np.array([b for _,b in keys],float); return PchipInterpolator(k,v,axis=0)(np.clip(ts,k[0],k[-1]))
def soft_(v,n=1):
    for _ in range(n): v=np.concatenate([v[:1],(v[:-2]+2*v[1:-1]+v[2:])/4,v[-1:]])
    return v
yaw_=lambda v:np.arctan2(-v[:,2],v[:,0])          # how far a left-pointing line is turned: + = to the player's left
dirY=lambda a:np.stack([np.cos(a),0*a,-np.sin(a)],1)
def frame_(d):               # the trunk as the arms see it: right, forward, up
    L=nrm(d['sl']); U=q2m(d['body'])[:,:,1]; F=nrm(np.cross(L,U)); U=np.cross(F,L); return -L,F,U
def arm(d,ts,s,u,f,mixk=1.):
    R,F,U=frame_(d)
    for n,k in(('u'+s,u),('f'+s,f)):
        a=track(ts,k); w=nrm(R*a[:,:1]+F*a[:,1:2]+U*a[:,2:3]); d[n]=nrm(d[n]*(1-mixk)+w*mixk)
def racket(d,ts,y,z,world=False):
    R,F,U=frame_(d); a=nrm(track(ts,y)); b=track(ts,z)
    if world: W3=np.array([[-1,0,0],[0,0,1],[0,1,0.]]); Y=a@W3.T; Z=b@W3.T
    else: Y=R*a[:,:1]+F*a[:,1:2]+U*a[:,2:3]; Z=R*b[:,:1]+F*b[:,1:2]+U*b[:,2:3]
    Y=nrm(Y); Z=nrm(Z-Y*np.sum(Y*Z,1,keepdims=True)); d['hand']=m2q(np.stack([np.cross(Y,Z),Y,Z],2))
def lookat(d,ts,pts,k=1.):   # the head turned to points in the room, never further than a neck goes
    B=q2m(d['body']); H=d['P']+B[:,:,1]*.56; T_=track(ts,pts); v=nrm(T_-H); by=np.arctan2(B[:,0,2],B[:,2,2]); y=np.arctan2(v[:,0],v[:,2]); sy=yaw_(d['sl']); dy=(y-sy+np.pi)%(2*np.pi)-np.pi; dy=np.clip(dy,-1.25,1.25); p=np.clip(np.arcsin(v[:,1]),-.5,.5)
    d['head']=m2q(np.stack([yawM(a)@rot(-b,0,0) for a,b in zip(soft_(sy+dy,2),soft_(p,2))]))
def walkA(name,s0,n,rate,z1,wide=.05,arms=1.2,ln=1.25):
    s=s0+np.arange(n)/FPS*rate; A=clip(name,s,s[len(s)//2]); face(A,heading(A)); shift(A,-A['P'][0]*[1,0,1])
    for k in ('P','knR','knL','anR','anL','baR','baL'): A[k][:,2]*=ln
    x=A['P'][:,0].mean(); shift(A,np.array([-x,0,z1-A['P'][-1][2]])); A['anR'][:,0]-=wide; A['anL'][:,0]+=wide
    f=min(ballof(A,q)[:,1].min() for q in 'RL'); shift(A,np.array([0,-f,0])); c=ground(A,{'R':0,'L':0})
    for q in ('uR','uL','fR','fL'): z=A[q][:,2]; A[q][:,2]=z+(arms-1)*(z-z.mean()); A[q]=nrm(A[q])
    y=nrm(A['fR']+np.array([-.10,-.10,.40])); A['hand']=aim(y,np.array([-.80,.15,.55])); reach(A); return A,c
S_=dict(T0=1.0,s0=1.90,hit=2.10,sh=2.87,hold=.05,T1=2.60,dur=4.0,wide=.80,at=[.06,2.72])
def smash(c=S_):
    A,cA=walkA('105_23-coolwalk.glb',4.2,40,1.1,1.75)
    n=int(round((c['dur']-c['T0'])*FPS)); t=c['T0']+np.arange(n)/FPS
    # film time -> recorded time: the stance taken, the swing at its own speed, a breath at the hit, then the way back to standing
    s=PchipInterpolator([c['T0'],1.70,c['hit'],c['hit']+c['hold'],2.40,2.90,c['dur']],[2.02,2.50,c['sh'],c['sh']+.012,3.20,3.72,4.26])(t)
    C=clip('124_07-baseball-swing.glb',s,1.0); face(C,-np.pi/2)          # where the ball comes from is now straight ahead
    C=smooth_an(C,('P','anR','anL','knR','knL'),1)
    # less turn than a batter: from side-on to a little past square
    hy,sy=np.unwrap(yaw_(C['hl'])),np.unwrap(yaw_(C['sl'])); hy=hy-2*np.pi*np.round(hy[0]/(2*np.pi)); sy=sy-2*np.pi*np.round(sy[0]/(2*np.pi))
    g=lambda a:np.interp(a,np.radians([-110,0,45,90]),np.radians([-112,-28,14,40])); h=lambda a:np.interp(a,np.radians([-110,0,45]),np.radians([-70,6,28]))
    sy2,hy2=soft_(g(sy),2),soft_(h(hy),2); sy2-=np.radians(20)*np.exp(-((t-2.07)/.085)**2); rec=sm((t-2.46)/.66); sy2=sy2*(1-rec)+np.radians(9)*rec; hy2=hy2*(1-rec)+np.radians(6)*rec
    C['sl'],C['hl']=dirY(sy2),dirY(hy2)
    ln=track(t,[(1.0,[.16,.02]),(1.70,[.17,.13]),(2.0,[.22,.08]),(2.14,[.30,-.04]),(2.40,[.28,-.10]),(3.0,[.07,-.02]),(4.0,[.0,0.])])      # lean ahead, lean to the racket side
    C['body']=m2q(np.stack([rot(a,0,b)@yawM(.5*(x+y)) for (a,b),x,y in zip(ln,sy2,hy2)]))
    # feet: the recorded steps, drawn a little closer together, then the back foot comes up as the player straightens
    m=(C['anR'][n//4]+C['anL'][n//4])/2
    for k in ('P','anR','anL','knR','knL','baR','baL'): C[k][:,2]=m[2]+(C[k][:,2]-m[2])*c['wide']
    st=sm((t-2.38)/.56); up_=np.sin(np.pi*np.clip((t-2.38)/.56,0,1)); f=min(ballof(C,q)[:,1].min() for q in 'RL'); shift(C,np.array([0,-f,0])); C['P'][:,1]-=track(t,[(1.0,[.05]),(1.45,[.12]),(1.80,[.19]),(1.92,[.205]),(2.12,[.10]),(2.40,[.10]),(3.05,[.02]),(4.0,[.02])])[:,0]; STEP=(st,up_); cC=ground(C,{'R':0,'L':0})
    shift(C,np.array([c['at'][0]-C['P'][-1][0],0,c['at'][1]-C['P'][-1][2]])); 
    st,up_=STEP; r0=C['anR'][int((2.38-c['T0'])*FPS)].copy(); tgt=np.array([C['anL'][-1][0]-.44,.0,C['anL'][-1][2]-.20]); toe=np.array([0,-.07,.12])
    for s_,yw,k_ in(('R',-.34,st),('L',.20,sm((t-2.60)/.35))):
        fl=np.repeat(m2q((yawM(yw))[None]),n,0); q0=C['f'+s_+'q']; C['f'+s_+'q']=slerp(q0,m2q(np.einsum('nij,njk->nik',q2m(fl),np.stack([rot(.55*u if s_=='R' else 0,0,0) for u in up_]))),k_[:,None])
    b0=ballof(C,'R'); b0[:,1]=C['anR'][:,1]*0+b0[:,1]; g0=b0[int((2.38-c['T0'])*FPS)]; g1=np.array([tgt[0],.004,tgt[2]]); nb=np.where((st>0)[:,None],g0*(1-st[:,None])+g1*st[:,None]+np.stack([0*up_,.07*up_,0*up_],1),b0); C['anR']=nb-np.einsum('nij,j->ni',q2m(C['fRq']),toe)
    bl=ballof(C,'L'); j=int((2.38-c['T0'])*FPS); bl2=np.where((t>=2.38)[:,None],bl[j]*[1,0,1]+[0,.004,0],bl); C['anL']=bl2-np.einsum('nij,j->ni',q2m(C['fLq']),toe)
    mid=(C['anR']+C['anL'])/2; px=np.stack([mid[:,0]-.015*np.sin((t-3)*2.2),C['P'][:,1],mid[:,2]+.03],1); C['P']=C['P']*(1-st[:,None])+px*st[:,None]
    pm=lambda a:np.exp(-((t-a)/.075)**2); C['P'][:,1]-=.05*pm(3.22)+.035*pm(3.56); hw=st[:,None]; fw=np.array([0,0,.5])
    for s_,sg in(('R',-1),('L',1)): C['kn'+s_]=C['kn'+s_]*(1-hw)+hw*((C['P']+C['an'+s_])/2+fw+np.array([sg*.10,0,0]))
    C['P'][:,2]+=.09*sm((t-1.90)/.22)*(1-sm((t-2.38)/.56))      # the weight goes into the ball
    # the racket arm: back and up at shoulder height, then out and through in front, ending before the other shoulder
    T_=c['hit']; H_=c['hold']
    arm(C,t,'R',[(1.0,[.54,-.06,-.84]),(1.25,[.62,-.12,-.77]),(1.52,[.78,-.32,-.54]),(1.84,[.82,-.42,-.38]),(1.96,[.93,-.02,.08]),(2.04,[.76,.62,.08]),(T_,[-.34,.94,-.02]),(T_+H_,[-.42,.90,-.02]),(2.26,[-.52,.84,.12]),(2.36,[-.60,.78,.18]),(2.50,[-.62,.77,.10]),(2.68,[-.38,.62,-.68]),(2.86,[.06,.26,-.96]),(3.02,[.28,.06,-.96]),(3.18,[.36,-.10,-.93]),(3.4,[.34,-.06,-.94]),(4.0,[.34,-.05,-.94])],
                  [(1.0,[.10,.94,.32]),(1.25,[.24,.91,.34]),(1.52,[.50,.70,.50]),(1.84,[.62,.60,.50]),(1.96,[.74,.46,.48]),(2.04,[.62,.74,.24]),(T_,[-.24,.96,.12]),(T_+H_,[-.42,.90,.04]),(2.26,[-.74,.65,.18]),(2.36,[-.84,.36,.42]),(2.50,[-.80,.20,.56]),(2.68,[-.90,.42,-.08]),(2.86,[-.46,.62,-.64]),(3.02,[.0,.66,-.75]),(3.18,[.16,.46,-.87]),(3.4,[.12,.52,-.84]),(4.0,[.12,.52,-.84])])
    # blade and coloured face in the room's own directions (right, ahead, up): the face looks at the ball's target through the hit
    racket(C,t,[(1.0,[.10,.74,.66]),(1.25,[.25,.66,.70]),(1.52,[.62,.05,.78]),(1.84,[.62,-.40,.68]),(1.96,[.88,-.10,.46]),(T_,[.66,.60,.46]),(T_+H_,[.40,.82,.40]),(2.26,[-.34,.84,.42]),(2.36,[-.52,.50,.70]),(2.50,[-.40,.34,.85]),(2.68,[-.82,.46,.28]),(2.86,[-.50,.72,-.46]),(3.02,[-.10,.78,-.62]),(3.18,[.10,.62,-.78]),(3.4,[.08,.66,-.75]),(4.0,[.08,.66,-.75])],
                [(1.0,[-.90,.10,-.10]),(1.25,[-.60,.70,-.1]),(1.52,[.10,.98,-.10]),(1.84,[.50,.84,.10]),(1.96,[.32,.93,-.02]),(T_,[-.30,.90,-.34]),(T_+H_,[-.56,.74,-.36]),(2.26,[-.86,-.10,-.45]),(2.36,[-.76,-.56,-.30]),(2.50,[-.66,-.74,-.10]),(2.68,[-.56,-.80,-.15]),(2.86,[-.70,-.50,-.50]),(3.02,[-.76,-.52,-.40]),(3.18,[-.66,-.62,-.40]),(4.0,[-.62,-.66,-.42])],world=True)
    # the free arm: points at the ball, is pulled in as the trunk turns, and closes in a fist when the point is won
    arm(C,t,'L',[(1.0,[-.45,.25,-.86]),(1.30,[-.62,.55,-.55]),(1.60,[-.74,.66,.02]),(1.84,[-.80,.48,-.16]),(1.95,[-.66,-.10,-.75]),(2.05,[-.44,-.62,-.65]),(T_+.03,[-.40,-.68,-.62]),(2.27,[-.44,-.42,-.80]),(2.50,[-.46,-.24,-.86]),(2.80,[-.48,.06,-.87]),(3.08,[-.42,.70,-.57]),(3.26,[-.48,-.06,-.87]),(3.44,[-.42,.58,-.70]),(3.58,[-.46,.20,-.87]),(3.74,[-.44,.40,-.80]),(4.0,[-.36,.42,-.83])],
                  [(1.0,[.10,.95,.25]),(1.30,[-.25,.85,.46]),(1.60,[-.42,.62,.66]),(1.84,[-.10,.80,.60]),(1.95,[.24,.88,.36]),(2.05,[.34,.88,-.14]),(T_+.03,[.30,.92,-.05]),(2.27,[.16,.94,.30]),(2.50,[.10,.95,.30]),(2.80,[.08,.80,.60]),(3.08,[.14,.24,.96]),(3.26,[.20,.88,.42]),(3.44,[.18,.36,.92]),(3.58,[.20,.72,.66]),(3.74,[.20,.56,.80]),(4.0,[.18,.44,.88])])
    lookat(C,t,[(1.0,[-.2,2.0,5.2]),(1.45,[-.3,.95,4.1]),(1.75,[-.45,1.35,3.6]),(T_,[-.45,1.32,3.3]),(2.25,[.1,1.1,5.5]),(2.6,[0,1.2,7]),(3.05,[-.8,1.2,5.2]),(4.0,[-.8,1.3,5.2])])
    for q in ('uR','fR','uL','fL'): C[q]=nrm(soft_(C[q],1))
    reach(C); return A,C,t,s,cA,cC
def out(name,parts,tm):
    X=export(parts,'/tmp/w/%s.json'%name); m=json.load(open('/tmp/w/%s.json'%name)); m['tm']=tm; json.dump(m,open('/tmp/w/%s.json'%name,'w')); print(name,X.shape,abs(X).max()*8000)
def stepsof(parts):
    st=[]
    for d,k,o in parts:
        for q in 'RL':
            b=ballof(d,q)
            for a_,b_ in k[q]:
                if a_>2 and b_-a_>3: st.append([round(o+a_/FPS,3),round(float(b[a_+2,0]),2),round(float(b[a_+2,2]),2)])
    return sorted(st)[:6]
def calm(dur=4.0,T0=1.05):
    """walks out at an easy pace, stops, folds the arms; the racket stands against the shoulder"""
    A,cA=walkA('105_23-coolwalk.glb',4.2,42,.98,1.25,wide=.03,arms=1.15,ln=1.05)
    n=int(round((dur-T0)*FPS)); t=T0+np.arange(n)/FPS; s=PchipInterpolator([T0,1.92,3.1,dur],[.98,2.14,2.60,2.86])(t)
    C=clip('16_34-slow-walk-stop.glb',s,1.0); face(C,heading(C)); shift(C,-C['P'][-1]*[1,0,1]+np.array([0,0,2.75])); f=min(ballof(C,q)[:,1].min() for q in 'RL'); shift(C,np.array([0,-f,0]))
    w=.100*sm((t-T0)/1.1)+.02; C['anR'][:,0]-=w; C['anL'][:,0]+=w; tn=sm((t-1.45)/.45); C['fRq']=m2q(np.einsum('nij,njk->nik',np.stack([yawM(-.12*k) for k in tn]),q2m(C['fRq']))); C['fLq']=m2q(np.einsum('nij,njk->nik',np.stack([yawM(.16*k) for k in tn]),q2m(C['fLq']))); cC=ground(C,{'R':0,'L':0}); kk_=.115*sm((t-1.75)/.45); C['knR'][:,0]-=kk_; C['knL'][:,0]+=kk_
    tw=sm((t-2.15)/.8); C['sl']=np.einsum('nij,nj->ni',np.stack([yawM(-.17*k) for k in tw]),C['sl']); C['hl']=np.einsum('nij,nj->ni',np.stack([yawM(-.07*k) for k in tw]),C['hl']); C['body']=m2q(np.einsum('nij,njk->nik',np.stack([yawM(-.12*k) for k in tw]),q2m(C['body'])))
    y=nrm(C['fR']+np.array([-.10,-.10,.40])); C['hand']=aim(y,np.array([-.80,.15,.55]))
    q0={k:C[k].copy() for k in ('uR','fR','uL','fL','hand')}
    br=np.sin((t-2.9)*3.6)*sm((t-2.9)/.4)*2.
    R,F,U=frame_(C); D={}
    def go(k,keys): a=track(t,keys); D[k]=nrm(R*a[:,:1]+F*a[:,1:2]+U*a[:,2:3])
    go('uR',[(1.90,[.22,.04,-.97]),(2.16,[.24,.20,-.95]),(2.38,[.18,.36,-.92]),(2.60,[-.04,.38,-.92]),(4.0,[-.04,.38,-.92])])
    go('fR',[(1.90,[.02,.50,-.86]),(2.16,[-.44,.88,-.18]),(2.38,[-.90,.40,.12]),(2.60,[-.98,.10,.14]),(4.0,[-.98,.08,.14])])
    go('uL',[(2.06,[-.22,.05,-.97]),(2.34,[-.28,.32,-.90]),(2.58,[-.20,.62,-.76]),(2.82,[-.06,.62,-.78]),(4.0,[-.06,.62,-.78])])
    go('fL',[(2.06,[.0,.45,-.89]),(2.34,[.34,.92,.0]),(2.58,[.80,.54,.26]),(2.82,[.97,-.12,.22]),(4.0,[.97,-.16,.20])])
    k=sm((t-1.88)/.28)[:,None]; kl=sm((t-2.04)/.28)[:,None]
    for q in ('uR','fR','uL','fL'): kk=k if q[1]=='R' else kl; C[q]=nrm(q0[q]*(1-kk)+D[q]*kk+ (.012*br)[:,None]*np.array([0,1.,0]))
    a=track(t,[(1.90,[.05,.70,-.70]),(2.16,[-.24,.92,.0]),(2.38,[-.84,.50,-.10]),(2.60,[-.93,.14,-.34]),(4.0,[-.93,.14,-.34])]); b=track(t,[(1.90,[-.90,.10,.30]),(2.16,[-.94,-.26,.10]),(2.38,[-.52,-.84,.10]),(2.60,[-.02,-.99,.05]),(4.0,[-.02,-.99,.05])])      # the blade goes in on edge, under the other arm
    tp=sum(np.exp(-((t-q)/.055)**2) for q in (3.30,3.56)); a=a+tp[:,None]*np.array([-.02,.0,.16])      # two light taps of the racket on the arm: nobody holds perfectly still
    Y=nrm(R*a[:,:1]+F*a[:,1:2]+U*a[:,2:3]); Z=R*b[:,:1]+F*b[:,1:2]+U*b[:,2:3]; Z=nrm(Z-Y*np.sum(Y*Z,1,keepdims=True)); C['hand']=slerp(q0['hand'],m2q(np.stack([np.cross(Y,Z),Y,Z],2)),k)
    C['P'][:,1]+=.008*br; ws=sm((t-2.55)/.75); C['P'][:,0]+=.10*ws; C['P'][:,1]-=.022*ws+.045*np.exp(-((t-1.88)/.11)**2); C['hl']=nrm(C['hl']+ws[:,None]*[0,.13,0]); C['sl']=nrm(C['sl']-ws[:,None]*[0,.05,0]); C['body']=m2q(np.einsum('nij,njk->nik',np.stack([rot(-.03*w,0,-.055*w) for w in ws]),q2m(C['body'])))      # the weight settles on one leg
    lookat(C,t,[(T0,[0,1.25,8]),(2.3,[0,1.25,8]),(2.62,[0,1.0,6]),(3.0,[0,.80,7]),(3.45,[.1,1.62,7]),(4.0,[.1,1.60,7])])
    reach(A); reach(C); return A,C,cA,cC
if __name__=='__main__':
    A,C,t,s,cA,cC=smash(); print(cC)
    for i in range(0,len(t),6): print(round(t[i],2),round(s[i],2),'P',C['P'][i].round(2),'R',C['anR'][i].round(2),'L',C['anL'][i].round(2),'sh',round(np.degrees(yaw_(C['sl'])[i])),'hp',round(np.degrees(yaw_(C['hl'])[i])))
    out('smash',(A,C),dict(steps=stepsof(((A,cA,0),(C,cC,1.0)))))
    A,C,cA,cC=calm(); out('calm',(A,C),dict(steps=stepsof(((A,cA,0),(C,cC,1.05)))))
