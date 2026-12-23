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
CFG=dict(A0=.12,A1=1.50,B0=1.90,B1=2.58,H0=2.32,hold=.60,C0=10.36,Cd=1.25,Cy=10.0)
def build(c=CFG,log=False):
    # ---- shot A: the back flip
    sA,nA=rate_map(c['A0'],c['A1'],[(.90,1.16,.50,.10)])
    A=clip('88_01-backflip.glb',sA,.3); 
    pl={s:sm((.74-sA)/.04)+sm((sA-(1.31 if s=='R' else 1.31))/.03) for s in 'RL'}
    # the landing: the performer folds deep; the turn is finished a little further so the chest stays up, and the knees give less
    la=sm((sA-1.12)/.20); th=-np.radians(46)*la; c0,s0=np.cos(th),np.sin(th); Rx=np.zeros((nA,3,3)); Rx[:,0,0]=1; Rx[:,1,1]=c0; Rx[:,1,2]=-s0; Rx[:,2,1]=s0; Rx[:,2,2]=c0
    for n_ in('sl','hl','uR','fR','uL','fL'): A[n_]=np.einsum('nij,nj->ni',Rx,A[n_])
    for n_ in('body','head','hand'): A[n_]=m2q(np.einsum('nij,njk->nik',Rx,q2m(A[n_])))
    fl=sm((sA-1.17)/.14)[:,None]; q0=np.array([np.sin(np.radians(4)),0,0,np.cos(np.radians(4))])      # the soles turn to the floor in time
    for n_,yw in(('fRq',-.12),('fLq',.12)): t_=m2q(yawM(yw)[None]@q2m(q0[None])); A[n_]=slerp(A[n_],np.repeat(t_,nA,0),fl)
    A['P'][:,1]+=.10*sm((sA-1.24)/.10)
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
    tgt={s:H['ball'+s][n1:].mean(0) for s in 'RL'}
    plb={s:sm(((2.20 if s=='R' else 2.27)-sB)/.05)+sm((sB-(2.555 if s=='R' else 2.545))/.03) for s in 'RL'}
    footfix(B,{'R':15,'L':15},plb)
    k=sm((np.arange(nB)-(n1-5))/11); M=mix(B,{n:H[n] for n in B},k)
    M['ballR'],M['ballL']=B['ballR']*(1-k[:,None])+H['ballR']*k[:,None],B['ballL']*(1-k[:,None])+H['ballL']*k[:,None]
    j=int(np.searchsorted(sB,2.2)); l=int(np.searchsorted(sB,2.555))
    for s in 'RL': lock(M,s,0,j,eout=4); lock(M,s,l,nB,to=tgt[s],ein=8)
    footfix(M,{'R':0,'L':0},{s:plb[s] for s in 'RL'}); reach(M)
    # the held pose: the racket hand goes up high, the other arm keeps the performer's own shape
    # (up and out, nearly straight, the blade's face to the camera), the chin comes down so the face and hair read
    w=sm((sB-2.36)/.16)[:,None];
    sway=np.sin((np.arange(nB)-n1)/FPS*3.1)[:,None]*np.array([.05,.02,0])*sm((np.arange(nB)-n1)/14.)[:,None]
    tf=(nA+np.arange(nB))/FPS; pm=lambda c,a,b:(sm((tf-(c-a))/a)*(1-sm((tf-c)/b)))[:,None]      # two shakes of the raised racket, as winners do
    pk=0*pm(2.98,.17,.15); M['P'][:,1]-=.035*pk[:,0]
    M['uR']=nrm(M['uR']*(1-w)+w*(tgtv([-.50,.84,.10])+sway+pk*np.array([-.28,-.62,.10]))); M['fR']=nrm(M['fR']*(1-w)+w*(tgtv([-.26,.95,.14])+sway*1.6+pk*np.array([.22,-.05,.12])))
    M['hand']=toward(M['hand'],rot(.05,.10,.20),sm((sB-2.20)/.14)[:,None]); M['head']=toward(M['head'],rot(.40,.14,.08),w*.96)
    M['P']=M['P']+LAND
    for n in('anR','anL','knR','knL','ballR','ballL'): M[n]=M[n]+LAND
    print('land',LAND)
    # ---- shot C: the racket thrust up and out over a long stance
    nC=int(c['Cd']*FPS); u=np.arange(nC)/FPS; sC=c['C0']+np.interp(u,[0,.62,c['Cd']],[0,.86,1.22]); K=clip('55_22-superhero.glb',sC,c['Cy'])
    hC={s:K['ba'+s][:,1]-K['ba'+s][:,1].min() for s in 'RL'}; pc={s:sm((.05-hC[s])/.03) for s in 'RL'}; j=int(np.searchsorted(sC,10.86))
    for s in 'RL': pc[s][j:]=1
    footfix(K,{'R':10,'L':10},pc,28)
    for s in 'RL': lock(K,s,j,nC,ein=7)
    e=sm((sC-10.72)/.30)[:,None]*.86; K['uR']=nrm(K['uR']*(1-e)+e*tgtv([-.56,.16,.80])); K['fR']=nrm(K['fR']*(1-e)+e*tgtv([-.20,.20,.95]))      # the racket is held out to whoever is watching
    K['hand']=toward(K['hand'],rot(.10,.05,.24),e/.86); K['head']=toward(K['head'],rot(.34,.06,.03),.85)
    shift(K,-((K['anR'][-1]+K['anL'][-1])/2)*[1,0,1]+LAND); reach(K)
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
    A,M,K,nA,nB,nC,sA,sB=build(); X=export((A,M,K),'/tmp/w/mc.json'); print(nA,nB,nC,(nA+nB+nC)/FPS,X.shape,len(open('/tmp/w/mc.json').read()),abs(X).max())
    for n in(A,M,K):
        for i in range(0,len(n['P']),4): print(i,n['P'][i].round(2),n['ballR'][i].round(2),n['ballL'][i].round(2),n['anR'][i].round(2))
