import sys; sys.path.insert(0,'/tmp/w'); from fk import load; import numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C=['lfemur','ltibia','lfoot','ltoes'],['rfemur','rtibia','rfoot','rtoes'],['lhumerus','lradius','lwrist'],['rhumerus','rradius','rwrist'],['root','lowerneck','head'],['lhumerus','rhumerus'],['lfemur','rfemur']
names=sys.argv[2:]; fig,ax=plt.subplots(len(names)*2,1,figsize=(22,4.2*len(names)))
for r,n in enumerate(names):
    n,t0,t1=(n.split(':')+['0','7.5'])[:3]; t0=float(t0); t1=float(t1)
    T,P,R,nm,_=load('/tmp/cmu/'+n+'.glb'); k=.86/(np.linalg.norm(P[0,nm['ltibia']]-P[0,nm['lfemur']])+np.linalg.norm(P[0,nm['lfoot']]-P[0,nm['ltibia']])); P=P*k
    v=P[-1,nm['root']]-P[0,nm['root']]; print(n,'dur',round(T[-1],2),'travel',v.round(2),'speed',[round(float(np.linalg.norm((P[min(len(T)-1,np.searchsorted(T,t+.25)),nm['root']]-P[np.searchsorted(T,t),nm['root']])[[0,2]])/.25),2) for t in np.arange(0,T[-1]-.3,.5)][:24])
    ts=np.linspace(t0,min(T[-1],t1),26)
    for m in (0,1):
        for i,t in enumerate(ts):
            f=np.searchsorted(T,t); f=min(f,len(T)-1); p=P[f]; l=p[nm['lhumerus']]-p[nm['rhumerus']]; l=l*[1,0,1]; l/=np.linalg.norm(l); fw=np.cross(l,[0,1,0]); q=p-p[nm['root']]*[1,0,1]
            u=q@l if m==0 else q@fw
            for c in C: ax[r*2+m].plot([u[nm[j]]+i*1.1 for j in c],[q[nm[j],1] for j in c],color='r' if c[0][0]=='r' and c[0]!='root' else 'k',lw=1.6)
            if m==0: ax[r*2].text(i*1.1-.2,-.12,f'{t:.2f}',fontsize=8)
        ax[r*2+m].set_aspect('equal'); ax[r*2+m].set_ylim(-.15,2); ax[r*2+m].set_xlim(-1,28.5); ax[r*2+m].axis('off'); ax[r*2+m].set_title(n if m==0 else 'side',fontsize=9)
plt.tight_layout(); plt.savefig(sys.argv[1],dpi=60)
