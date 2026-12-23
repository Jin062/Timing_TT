import sys; sys.path.insert(0,'/tmp/w'); from mc import *
FPS=40
def rate_map(src0,src1,slow):   # film time -> source time, with a slow stretch
    dt=1/960; s=src0; S=[s]
    while s<src1:
        r=1.0
        for a,b,v,e in slow: r-= (1-v)*float(sm((s-(a-e))/e)*(1-sm((s-b)/e)))
        s+=r*dt; S.append(s)
    S=np.array(S); n=int(len(S)*dt*FPS); return np.interp(np.arange(n)/FPS,np.arange(len(S))*dt,S), n
def yawM(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def footfix(d,base,plant,maxp=40):
    """feet: neutral pitch at rest, soles on the floor while planted, planted feet do not slide"""
    n=len(d['P'])
    for s in 'RL':
        q=q2m(d['f'+s+'q']); out=[]
        for i in range(n):
            f=q[i][:,2]; pitch=np.arcsin(-f[1])-np.radians(base[s]); 
            w=plant[s][i]
            if w>0: pitch=pitch*(1-w)+w*np.clip(pitch,0,np.radians(maxp if np.isscalar(maxp) else maxp[i]))
            yaw=np.arctan2(q[i][0,2],q[i][2,2]) if q[i][1,1]>.25 else None
            if yaw is not None and w>.99:      # on the floor: no roll, just heading and heel lift
                Y=yawM(yaw); c,s_=np.cos(pitch),np.sin(pitch); out.append(Y@np.array([[1,0,0],[0,c,-s_],[0,s_,c]]))
            else:
                a=np.radians(base[s]); c,s_=np.cos(-a),np.sin(-a); out.append(q[i]@np.array([[1,0,0],[0,c,-s_],[0,s_,c]]))
        q=np.array(out); a=d['an'+s]
        ball=a+np.einsum('nij,j->ni',q,[0,-.07,.12]); heel=a+np.einsum('nij,j->ni',q,[0,-.07,-.05]); lo=np.minimum(ball[:,1],heel[:,1])
        dy=np.where(plant[s]>0,-lo*plant[s],0)+np.where(lo+np.where(plant[s]>0,-lo*plant[s],0)<0,-(lo+np.where(plant[s]>0,-lo*plant[s],0)),0)
        a=a.copy(); a[:,1]+=dy; d['an'+s]=a; d['kn'+s]=d['kn'+s]+np.stack([0*dy,dy*.5,0*dy],1); d['f'+s+'q']=m2q(q); d['ball'+s]=a+np.einsum('nij,j->ni',q,[0,-.07,.12])
    return d
def lock(d,s,i0,i1,to=None,ein=0,eout=4):
    """hold the ball of the foot still between two frames; ease in before and out after"""
    b=d['ball'+s]; t=np.array(to if to is not None else b[i0:i1].mean(0)); 
    for i in range(max(0,i0-ein),min(len(b),i1+eout)):
        w=1 if i0<=i<i1 else float(sm(1-(i0-i)/(ein+1))) if i<i0 else float(sm(1-(i-i1+1)/(eout+1)))
        v=(t-b[i])*w; v[1]=0; d['an'+s][i]+=v; d['kn'+s][i]+=v*.5; b[i]+=v
    return t
def reach(d):   # legs never longer than they are
    for it in range(3):
        for s,sg in(('R',-1),('L',1)):
            B=q2m(d['body']); hip=d['P']+d['hl']*sg*.12-B[:,:,1]*.06; v=d['an'+s]-hip; L=np.linalg.norm(v,axis=1); ex=np.maximum(0,L-.852)
            d['P']=d['P']+v/L[:,None]*ex[:,None]
    return d
def smooth_an(d,keys,k=1):
    for n in keys:
        v=d[n]; w=np.array([1,2,1])/4
        for _ in range(k): v=np.concatenate([v[:1],(v[:-2]+2*v[1:-1]+v[2:])/4,v[-1:]])
        d[n]=v
    return d
def toward(q,R,k):      # turn a rotation toward a fixed one
    T_=np.repeat(m2q(R[None]),len(q),0); T_=T_*np.sign((q*T_).sum(1,keepdims=True)); return nrm(q*(1-k)+T_*k)
def rot(x,y,z):
    cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
tgtv=lambda v:nrm(np.array([v],float))
CFG=dict(A0=.22,A1=1.50,B0=1.90,B1=2.58,H0=2.32,hold=.48,C0=10.36,Cd=1.32,Cy=10.0)
def build(c=CFG,log=False):
    # ---- shot A: the back flip
    sA,nA=rate_map(c['A0'],c['A1'],[(.88,1.28,.62,.08)])
    A=clip('88_01-backflip.glb',sA,.3); 
    pl={s:sm((.74-sA)/.04)+sm((sA-(1.31 if s=='R' else 1.31))/.03) for s in 'RL'}
    # the back swing stays below the shoulder until the trunk has folded
    bs=((1-sm((sA-.36)/.16))*.72)[:,None]; A['uL']=nrm(A['uL']*(1-bs)+bs*tgtv([.30,-.72,-.62])); A['fL']=nrm(A['fL']*(1-bs)+bs*tgtv([.12,-.60,-.79])); A['uR']=nrm(A['uR']*(1-bs)+bs*tgtv([-.30,-.76,-.56])); A['fR']=nrm(A['fR']*(1-bs)+bs*tgtv([-.10,-.66,-.74]))
    # the landing: the performer folds deep; the turn is finished a little further so the chest stays up, and the knees give less
    la=sm((sA-1.0)/.33); th=-np.radians(46)*la; c0,s0=np.cos(th),np.sin(th); Rx=np.zeros((nA,3,3)); Rx[:,0,0]=1; Rx[:,1,1]=c0; Rx[:,1,2]=-s0; Rx[:,2,1]=s0; Rx[:,2,2]=c0
    for n_ in('sl','hl','uR','fR','uL','fL'): A[n_]=np.einsum('nij,nj->ni',Rx,A[n_])
    for n_ in('body','head','hand'): A[n_]=m2q(np.einsum('nij,njk->nik',Rx,q2m(A[n_])))
    fl=sm((sA-1.17)/.14)[:,None]; q0=np.array([np.sin(np.radians(4)),0,0,np.cos(np.radians(4))])      # the soles turn to the floor in time
    for n_,yw in(('fRq',-.12),('fLq',.12)): t_=m2q(yawM(yw)[None]@q2m(q0[None])); A[n_]=slerp(A[n_],np.repeat(t_,nA,0),fl)
    A['P'][:,1]+=.10*sm((sA-1.24)/.10)
    ex=sm((sA-.60)/.09)*(1-sm((sA-.755)/.08)); A['P'][:,1]+=.075*ex
    for n_ in('fRq','fLq'): q_=np.stack([np.sin(np.radians(17)*ex),0*ex,0*ex,np.cos(np.radians(17)*ex)],1); A[n_]=m2q(np.einsum('nij,njk->nik',q2m(A[n_]),q2m(q_)))
    A=footfix(A,{'R':8,'L':8},pl,np.where(sA>1.1,14,40))
    j=int(np.searchsorted(sA,.72)); k=int(np.searchsorted(sA,1.33))
    for s in 'RL': lock(A,s,0,j,eout=3); lock(A,s,k,nA,ein=4)
    m=(A['anR'][0]+A['anL'][0])/2; shift(A,-m*[1,0,1]); reach(A)
    # ---- shot B: crouch, a jump with the arm thrown up, then the held pose
    n1=int((c['B1']-c['B0'])*FPS/c.get('Br',1)); nh=int(c['hold']*FPS); nB=n1+nh
    sB=c['B0']+np.arange(nB)/FPS*c.get('Br',1); B=clip('134_05-pump-jump.glb',np.minimum(sB,2.68),2.42)
    t=np.minimum(sB,2.68); drift=np.polyfit(t[t<2.2],B['P'][t<2.2][:,[0,2]],1)[0]; 
    dv=np.zeros((nB,3)); dv[:,0]=-drift[0]*(t-t[0]); dv[:,2]=-drift[1]*(t-t[0]); shift(B,dv)
    m=(B['anR'][0]+B['anL'][0])/2; shift(B,-m*[1,0,1]); shift(B,np.array([0,-.09,0])); LAND=(A['anR'][-1]+A['anL'][-1])/2*[1,0,1]
    sH=c['H0']+np.maximum(0,np.arange(nB)-n1+8)/FPS*c.get('Hr',.42); H=clip('79_69-very-happy.glb',sH,c.get('Hy',6.9)); shift(H,-((H['anR'][n1]+H['anL'][n1])/2)*[1,0,1]+[0,-.045,0])
    footfix(H,{'R':-4,'L':-6},{s:np.ones(nB) for s in 'RL'})
    tgt={s:H['ball'+s][n1:].mean(0)+np.array([-.13 if s=='R' else .13,0,-.05 if s=='R' else .06]) for s in 'RL'}
    plb={s:sm(((2.20 if s=='R' else 2.27)-sB)/.05)+sm((sB-(2.555 if s=='R' else 2.545))/.03) for s in 'RL'}
    footfix(B,{'R':15,'L':15},plb)
    k=sm((np.arange(nB)-(n1-5))/11); M=mix(B,{n:H[n] for n in B},k)
    M['ballR'],M['ballL']=B['ballR']*(1-k[:,None])+H['ballR']*k[:,None],B['ballL']*(1-k[:,None])+H['ballL']*k[:,None]
    j=int(np.searchsorted(sB,2.2)); l=int(np.searchsorted(sB,2.555))
    for s in 'RL': lock(M,s,0,j,eout=4); lock(M,s,l,nB,to=tgt[s],ein=8)
    footfix(M,{'R':0,'L':0},{s:plb[s] for s in 'RL'}); reach(M)
    # the held pose: the racket hand goes up and out, straight; the knees take the landing and spring back; the other fist pulls in
    th=(sB-2.545); rec=sm(th/.07)*np.exp(-np.maximum(0,th-.07)*7)*np.cos(np.maximum(0,th-.07)*13); st=sm((sB-2.45)/.12)
    M['P'][:,1]-=.055*st+.10*rec; w=sm((sB-2.36)/.16)[:,None]; r=rec[:,None]
    M['uR']=nrm(M['uR']*(1-w)+w*(tgtv([-.74,.64,.14])+r*np.array([-.05,-.30,.05]))); M['fR']=nrm(M['fR']*(1-w)+w*(tgtv([-.50,.85,.12])+r*np.array([.05,-.16,.10])))
    up=(sm((sB-2.04)/.14)*(1-sm((sB-2.40)/.10)))[:,None]      # the eyes go up to the falling racket and the hand goes to meet it
    ar=up*(1-w)*.75; M['uR']=nrm(M['uR']*(1-ar)+ar*tgtv([-.62,.42,.66])); M['fR']=nrm(M['fR']*(1-ar)+ar*tgtv([-.25,.92,.30]))
    wl=sm((sB-2.50)/.16)[:,None]; M['uL']=nrm(M['uL']*(1-wl)+wl*(tgtv([.72,-.42,.30])+r*np.array([0,-.3,0]))); M['fL']=nrm(M['fL']*(1-wl)+wl*(tgtv([.10,.86,.50])+r*np.array([-.1,-.2,.1])))
    M['hand']=toward(M['hand'],rot(.05,.10,.20),sm((sB-2.20)/.14)[:,None]); M['head']=toward(M['head'],rot(-.55,-.35,0),up*.8); M['head']=toward(M['head'],rot(.40,.14,.08),sm((sB-2.46)/.14)[:,None]*.96)
    M['P']=M['P']+LAND
    for n in('anR','anL','knR','knL','ballR','ballL'): M[n]=M[n]+LAND
    print('land',LAND)
    # ---- shot C: straight out of the catch: the racket sweeps down across the chest and is drawn out long, the weight sits back over the other leg;
    # then a breath, and the head turns from the racket to whoever is watching
    nC=int(c['Cd']*FPS); u=np.arange(nC)/FPS; K={n:np.repeat(M[n][-1:],nC,0) for n in M}; k0={n:M[n][-1] for n in M}
    wd=sm(u/.17); v=np.maximum(0,u-.15); e=1-np.exp(-11*v)*np.cos(12*v); g=np.clip(e,0,1); W_=(wd*(1-g))[:,None]; E=e[:,None]; Z=np.clip(1-wd-0*g,0,1)[:,None]*(1-g)[:,None]
    br=np.sin(np.maximum(0,u-.55)*5.0)*sm((u-.55)/.3)
    pump=sm((u-.64)/.14)*(1-sm((u-.80)/.09)); v2=np.maximum(0,u-.82); kick=np.exp(-9*v2)*np.sin(15*v2)*(u>.82); X_=(-pump+.45*kick)      # one more thrust of the racket, then still but breathing
    def key(n,wind,end): a_=k0[n][None]; return nrm(a_*Z+tgtv(wind)*W_+tgtv(end)*E)
    def keyq(n,wind,end):
        a_=np.repeat(k0[n][None],nC,0); q1=toward(a_,wind,wd[:,None]); return slerp(q1,np.repeat(m2q(end[None]),nC,0)*np.sign((q1[0]*m2q(end[None])[0]).sum()),E)
    Rw=rot(.10,.42,-.10); R_=rot(-.09,-.26,-.17); ex_=np.array([1.,0,0])
    K['body']=keyq('body',Rw,R_); K['sl']=key('sl',Rw@rot(0,.12,0)@ex_,R_@rot(0,-.10,0)@ex_); K['hl']=key('hl',rot(0,.15,0)@ex_,rot(0,-.12,-.04)@ex_)
    K['uR']=key('uR',[-.02,-.72,.69],[-.64,.77,.04]); K['fR']=key('fR',[.72,-.22,.66],[-.70,.71,.04]); K['uL']=key('uL',[.80,-.55,-.10],[.74,-.60,-.30]); K['fL']=key('fL',[-.15,.25,.95],[-.70,-.36,.62])
    K['uR']=nrm(K['uR']+X_[:,None]*np.array([.02,.62,-.30])); K['fR']=nrm(K['fR']+X_[:,None]*np.array([-.55,-.10,-.10]))
    K['hand']=keyq('hand',rot(.2,.5,-1.0),rot(.05,-.05,.30)); K['head']=keyq('head',rot(.30,.15,0),rot(.26,-.12,.02))
    bL,bR=k0['ballL']*[1,0,1],k0['ballR']*[1,0,1]; stp=sm((u-.13)/.17); lift=np.sin(np.pi*np.clip((u-.13)/.17,0,1))*.08; toR=bL+np.array([-.60,0,.06])
    f0=lambda y:np.repeat(m2q((yawM(y)@q2m(q0[None])[0])[None]),nC,0); K['fRq']=slerp(K['fRq'],f0(-.62),stp[:,None]); K['fLq']=slerp(K['fLq'],f0(.38),sm((u-.05)/.25)[:,None])
    P0=k0['P']; Pw=bL*[1,0,1]+np.array([-.10,.80,-.02]); Pe=bL+np.array([-.43,.905,-.03]); K['P']=P0*Z+Pw*W_+Pe*np.minimum(1,1-Z-W_); K['P'][:,1]+=.020*br+.05*X_
    K['uR'][:,1]+=.045*br; K['uL'][:,1]+=.045*br
    for s_,b in(('R',bR+(toR-bR)*stp[:,None]),('L',np.repeat(bL[None],nC,0))):
        a_=b-np.einsum('nij,j->ni',q2m(K['f'+s_+'q']),[0,-.07,.12]); a_[:,1]=.072+(lift if s_=='R' else 0); K['an'+s_]=a_; hip=K['P']+K['hl']*(-.12 if s_=='R' else .12); K['kn'+s_]=(hip+a_)/2+np.array([-.16 if s_=='R' else .14,0,.30]); K['ball'+s_]=b
    reach(K)
    return A,M,K,nA,nB,nC,sA,sB
def export(parts,path):
    F=[]
    for d in parts:
        B=q2m(d['body']); loc=lambda v:np.einsum('nji,nj->ni',B,v); lq=lambda q:m2q(np.einsum('nji,njk->nik',B,q2m(q)))
        sl,hl=loc(d['sl']),loc(d['hl'])
        F.append(np.concatenate([d['P'],d['body'],np.arctan2(-sl[:,2],sl[:,0])[:,None],np.arctan2(-hl[:,2],hl[:,0])[:,None],loc(d['uR']),loc(d['fR']),loc(d['uL']),loc(d['fL']),
          loc(d['anR']-d['P']),loc(d['knR']-d['P']),loc(d['anL']-d['P']),loc(d['knL']-d['P']),lq(d['fRq']),lq(d['fLq']),lq(d['head']),lq(d['hand'])],1))
    X=np.concatenate(F); Q=np.round(X*8000).astype('<i2'); s=base64.b64encode(Q.tobytes()).decode()
    json.dump({'fps':FPS,'cut':[int(v) for v in np.cumsum([len(f) for f in F])[:-1]],'n':len(X),'w':X.shape[1],'d':s},open(path,'w')); return X
if __name__=='__main__':
    A,M,K,nA,nB,nC,sA,sB=build(); X=export((A,M,K),'/tmp/w/mc.json'); iC=(nA+nB)/FPS; ir=float(np.interp(.74,sA,np.arange(nA)))/FPS; il=float(np.interp(1.33,sA,np.arange(nA)))/FPS; tm=dict(rel=ir,cut=nA/FPS,cat=nA/FPS+.48,cut2=iC,land=il); json.dump(tm,open('/tmp/w/tm.json','w')); print(tm); print(nA,nB,nC,(nA+nB+nC)/FPS,X.shape,len(open('/tmp/w/mc.json').read()),abs(X).max())
    for n in(A,M,K):
        for i in range(0,len(n['P']),4): print(i,n['P'][i].round(2),n['ballR'][i].round(2),n['ballL'][i].round(2),n['anR'][i].round(2))
