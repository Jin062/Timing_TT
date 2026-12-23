# mocap (CMU) -> the game's figure. Everything is worked out here; the game only replays it.
import sys,json,base64; sys.path.insert(0,'/tmp/w'); from fk import load
import numpy as np
C='/tmp/cmu/'
nrm=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
def m2q(M):
    out=[]
    for m in M:
        t=np.trace(m)
        if t>0: s=np.sqrt(t+1)*2; q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
        else:
            i=int(np.argmax(np.diag(m))); j=(i+1)%3; k=(i+2)%3; s=np.sqrt(max(1e-9,1+m[i,i]-m[j,j]-m[k,k]))*2; q=[0,0,0,0]; q[i]=s/4; q[3]=(m[k,j]-m[j,k])/s; q[j]=(m[j,i]+m[i,j])/s; q[k]=(m[k,i]+m[i,k])/s
        out.append(q)
    q=np.array(out); q/=np.linalg.norm(q,axis=1,keepdims=True)
    for i in range(1,len(q)):
        if q[i]@q[i-1]<0: q[i]*=-1
    return q
def q2m(q):
    x,y,z,w=(q/np.linalg.norm(q,axis=1,keepdims=True)).T
    return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],1).reshape(-1,3,3)
def slerp(a,b,k):
    d=np.sum(a*b,1,keepdims=True); b=np.where(d<0,-b,b); q=a*(1-k)+b*k; return q/np.linalg.norm(q,axis=1,keepdims=True)
QN=['body','fR','fL','head','hand']
def clip(name,ts,yaw0_at):
    """world-space targets of the rig at source times ts; facing +z at yaw0_at"""
    T,P,R,nm,_=load(C+name)
    a=P[np.argmin(abs(T-yaw0_at))]; l=a[nm['lhumerus']]-a[nm['rhumerus']]; th=np.arctan2(l[2],l[0]); c,s=np.cos(th),np.sin(th); Y=np.array([[c,0,s],[0,1,0],[-s,0,c]])
    P=P@Y.T; R=Y@R
    leg=np.linalg.norm(P[0,nm['ltibia']]-P[0,nm['lfemur']])+np.linalg.norm(P[0,nm['lfoot']]-P[0,nm['ltibia']]); k=.86/leg
    P=P*k
    d={}
    g=lambda n:P[:,nm[n]]
    d['P']=(g('lfemur')+g('rfemur'))/2
    up=nrm(g('lowerneck')-g('root')); sl=g('lhumerus')-g('rhumerus'); hl=g('lfemur')-g('rfemur')
    d['P']=d['P']+up*.06
    x=nrm(nrm(sl)+nrm(hl)); z=nrm(np.cross(x,up)); x=np.cross(up,z); d['body']=m2q(np.stack([x,up,z],2))
    for n,v in(('sl',sl),('hl',hl)): d[n]=nrm(v)
    for s_,o in(('R','r'),('L','l')):
        d['u'+s_]=nrm(g(o+'radius')-g(o+'humerus')); d['f'+s_]=nrm(g(o+'wrist')-g(o+'radius'))
        d['kn'+s_]=g(o+'tibia'); d['an'+s_]=g(o+'foot'); d['ba'+s_]=g(o+'toes'); d['f'+s_+'q']=m2q(R[:,nm[o+'foot']])
    d['head']=m2q(R[:,nm['head']]); 
    # the racket in the hand: blade along the hand and a little to the thumb side, face = palm
    H=R[:,nm['rhand']]; y=nrm(H@np.array([-1,0,.62])); zf=nrm(H@np.array([0,-1,0.])); zf=nrm(zf-y*np.sum(y*zf,1,keepdims=True)); d['hand']=m2q(np.stack([np.cross(y,zf),y,zf],2))
    o={}
    for n,v in d.items(): 
        w=np.stack([np.interp(ts,T,v[:,i]) for i in range(v.shape[1])],1); o[{'fRq':'fRq','fLq':'fLq'}.get(n,n)]=nrm(w) if n in('body','head','hand','fRq','fLq','sl','hl') or n[0] in 'uf' else w
    return o
QK=('body','head','hand','fRq','fLq')
def mix(a,b,k):
    k=np.clip(k,0,1)[:,None]; o={}
    for n in a:
        if n in QK: o[n]=slerp(a[n],b[n],k)
        else:
            o[n]=a[n]*(1-k)+b[n]*k
            if n[0] in 'uf' or n in('sl','hl'): o[n]=nrm(o[n])
    return o
def shift(d,v):
    for n in('P','knR','knL','anR','anL','baR','baL'): d[n]=d[n]+v
    return d
sm=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
