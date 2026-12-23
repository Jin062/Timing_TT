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
CF=dict(A0=4.02,Ar=1.06,nA=53,B0=4.80,cut=.75,L=6.62,Br=1.0,rise=.42,end=.94,st=1.,tw=36,uLU=[.74,-.62,-.24],fLU=[.66,-.74,.10],uLP=[.62,-.62,-.48],fLP=[-.10,.10,.99],uU=[-.80,.52,.10],fU=[-.62,.77,.06],hU=[-.40,.90,.10],nU=[.10,-.05,1],uP=[-.34,-.06,.94],fP=[-.14,.02,.99],hP=[-.04,.60,.80],nP=[.05,-.80,.60])
def make(c=CF):
    # ---- A: the walk out of the light
    s=c['A0']+np.arange(c['nA'])/FPS*c['Ar']; A=clip('105_33-machowalk.glb',s,s[len(s)//2]); face(A,heading(A)); 
    shift(A,-A['P'][0]*[1,0,1]-np.array([0,0,.42])); fA=min(ballof(A,q)[:,1].min() for q in 'RL'); shift(A,np.array([0,-fA,0])); cA=ground(A,{'R':0,'L':0})
    # ---- B: strides, the high step, the wide stop, in one take
    n1=int(round((c['L']-c['B0'])/c['Br']*FPS)); nr=int(c['rise']*FPS); ne=int(c['end']*FPS); nB=n1+nr+ne; t=np.arange(nB)/FPS
    s=np.minimum(c['B0']+t*c['Br'],c['L']+.35*(1-np.exp(-np.maximum(0,t-n1/FPS)*4))); B=clip('131_01-start-walk-stop.glb',s,6.9)
    shift(B,-B['P'][0]*[1,0,1]); fB=min(ballof(B,q)[:,1].min() for q in 'RL'); shift(B,np.array([0,-fB,0])); cB=ground(B,{'R':0,'L':0})
    # keep the way straight down the runway, starting a stride on from where A ends
    v=B['P'][-1]-B['P'][0]; face(B,-np.arctan2(v[0],v[2])*c['st']); shift(B,-B['P'][-1]*[1,0,0]+np.array([0,0,A['P'][-1][2]+.42]))
    # ---- the racket: up and out in the stop, then levelled at whoever is watching
    n=nB; tt=(np.arange(n)-n1)/FPS; up=sm((tt+.10)/.14)[:,None]; pt=(np.arange(n)-n1-nr)/FPS
    wd=sm((pt+.10)/.10)*(1-sm((pt-.0)/.08)); e=np.where(pt>0,1-np.exp(-15*pt)*np.cos(15*pt),0.); E_=np.clip(e,0,1.12)[:,None]; br=np.sin(np.maximum(0,tt)*4.2)*sm(tt/.4)
    B['uR']=nrm(B['uR']*(1-up)+up*tgtv(c['uU'])); B['fR']=nrm(B['fR']*(1-up)+up*tgtv(c['fU']))
    B['hand']=toward(B['hand'],frame(c['hU'],c['nU']),up)
    B['uR']=nrm(B['uR']+wd[:,None]*np.array([-.10,.35,-.35])); B['fR']=nrm(B['fR']+wd[:,None]*np.array([.15,.10,-.45]))
    B['uR']=nrm(B['uR']*(1-E_)+E_*(tgtv(c['uP'])+br[:,None]*np.array([0,.03,0]))); B['fR']=nrm(B['fR']*(1-E_)+E_*(tgtv(c['fP'])+br[:,None]*np.array([0,.045,0])))
    B['hand']=slerp(B['hand'],np.repeat(m2q(frame(c['hP'],c['nP'])[None]),n,0),np.clip(E_,0,1))
    ul=sm((tt+.14)/.16)[:,None]; e2=np.where(pt>-.03,1-np.exp(-17*(pt+.03))*np.cos(13*(pt+.03)),0.); E2=np.clip(e2,0,1.1)[:,None]
    B['uL']=nrm(B['uL']*(1-ul)+ul*tgtv(c['uLU'])); B['fL']=nrm(B['fL']*(1-ul)+ul*tgtv(c['fLU'])); B['uL']=nrm(B['uL']*(1-E2)+E2*(tgtv(c['uLP'])+br[:,None]*np.array([0,.03,0]))); B['fL']=nrm(B['fL']*(1-E2)+E2*tgtv(c['fLP']))
    # the trunk goes with the arm; the eyes stay on the opponent
    tw=np.clip(e,0,1.1)*sm(pt/.05); th=np.radians(c['tw'])*tw; 
    for i in range(n):
        Y=yawM(th[i]); B['sl'][i]=Y@B['sl'][i]
    B['P'][:,1]+=-.035*np.clip(e,0,1.1)+.010*br-.05*sm(tt/.07)*np.exp(-np.maximum(0,tt-.07)*7)*np.cos(np.maximum(0,tt-.07)*12); B['P'][:,2]+=.07*np.clip(e,0,1.05)
    hd=sm((np.arange(n)-n1+20)/16)[:,None]; B['head']=toward(B['head'],rot(.06,.05,.0),hd*.9)
    reach(B); return A,B,cA,cB,n1,nr,ne,s
def frame(y,z): y=nrm(np.array(y,float)); z=np.array(z,float); z=nrm(z-y*(y@z)); return np.stack([np.cross(y,z),y,z],1)
if __name__=='__main__':
    A,B,cA,cB,n1,nr,ne,s=make()
    for d,c in((A,cA),(B,cB)):
        print(c,'P0',d['P'][0].round(2),'P1',d['P'][-1].round(2),'n',len(d['P']))
        for q in 'RL': b=ballof(d,q); print(q,[tuple(b[i].round(2)) for i in range(0,len(b),6)])
    X=export((A,B),'/tmp/w/ent.json'); nA=len(A['P']); T0=nA/FPS; st=[]
    for d,c,o in((A,cA,0),(B,cB,T0)):
        for q in 'RL':
            b=ballof(d,q)
            for a_,b_ in c[q]:
                if a_>2 and b_-a_>6: st.append([round(o+a_/FPS,3),round(float(b[a_+2,0]),2),round(float(b[a_+2,2]),2)])
    st.sort(); land=T0+n1/FPS; print(st)
    tm=dict(moc='walk',open=.16,cut=T0,cut2=round(T0+CF['cut'],3),land=round(land-.05,3),point=round(land+CF['rise']+.05,3),dur=round(len(X)/FPS,3),end=[round(float(B['P'][-1][0]),2),round(float(B['P'][-1][2]),2)],steps=st[:6])
    json.dump(tm,open('/tmp/w/entm.json','w')); print(tm,X.shape,abs(X).max())
