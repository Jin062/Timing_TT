import json,struct,numpy as np
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        return np.frombuffer(bn,np.float32,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],c)
    N=j['nodes']; par=[-1]*len(N)
    for i,x in enumerate(N):
        for c in x.get('children',[]): par[c]=i
    an=j['animations'][0]; T=None; ch={}
    for c in an['channels']:
        s=an['samplers'][c['sampler']]; t=acc(s['input'])[:,0]; 
        if T is None or len(t)>len(T): T=t
        ch[(c['target']['node'],c['target']['path'])]=(t,acc(s['output']))
    F=len(T); P=np.zeros((F,len(N),3)); R=np.zeros((F,len(N),3,3))
    def q2m(q):
        x,y,z,w=(q/np.linalg.norm(q,axis=1,keepdims=True)).T
        return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],1).reshape(-1,3,3)
    done=set()
    def go(i):
        if i in done: return
        if par[i]>=0: go(par[i])
        tr=ch.get((i,'translation')); tr=np.stack([np.interp(T,tr[0],tr[1][:,k]) for k in range(3)],1) if tr else np.tile(N[i].get('translation',[0,0,0]),(F,1))
        r=ch.get((i,'rotation')); 
        q=np.tile(np.array(N[i].get('rotation',[0,0,0,1]),float),(F,1)) if r is None else (r[1] if len(r[1])==F else np.stack([np.interp(T,r[0],r[1][:,k]) for k in range(4)],1))
        M=q2m(q)
        if par[i]<0: P[:,i]=tr; R[:,i]=M
        else: P[:,i]=P[:,par[i]]+np.einsum('fij,fj->fi',R[:,par[i]],tr); R[:,i]=R[:,par[i]]@M
        done.add(i)
    for i in range(len(N)): go(i)
    nm={x.get('name'):i for i,x in enumerate(N)}
    return T,P,R,nm,par
