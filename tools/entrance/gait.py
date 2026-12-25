# one clean walking cycle from a recorded steady walk (CMU 82_09): both legs averaged into one, so left and right match
import sys; sys.path.insert(0,'/tmp/w'); from ent import *
yaw_=lambda v:np.arctan2(-v[:,2],v[:,0])
dirY=lambda a:np.stack([np.cos(a),0*a,-np.sin(a)],1)
def four(ph,v,H):            # least squares Fourier series over the cycle -> a smooth periodic function
    X=lambda p:np.stack([np.ones_like(p)]+[f(2*np.pi*k*p) for k in range(1,H+1) for f in (np.cos,np.sin)],1)
    c=np.linalg.lstsq(X(ph),v,rcond=None)[0]; return lambda p:X(np.asarray(p,float)%1)@c
def cycle():
    ts=np.arange(6.4,9.95,1/120); D=clip('82_09-confident-walk-forward.glb',ts,8.2); face(D,heading(D)); v=np.polyfit(ts,D['P'][:,2],1); z0=np.polyval(v,ts); f=min(ballof(D,q)[:,1].min() for q in 'RL')
    on={'R':[6.48,7.85,9.20],'L':[7.18,8.55,9.88]}; T_=np.mean([b-a for q in on.values() for a,b in zip(q,q[1:])]); G={'v':v[0],'T':T_}; ac={k:[] for k in ('ph','z','y','pt','uz','ux','fz','fx')}; pv={k:[] for k in ('ph','y','z')}; yw={k:[] for k in ('ph','h','s','r')}
    for q,sg in(('R',-1),('L',1)):
        ph=(np.interp(ts,on[q],[0,1,2])); i=(ts>=on[q][0])&(ts<on[q][-1]); F=q2m(D['f'+q+'q'])[:,:,2]
        ac['ph'].append(ph[i]%1); ac['z'].append((D['an'+q][:,2]-z0)[i]); ac['y'].append(D['an'+q][i,1]-f); ac['pt'].append(np.arcsin(-F[i,1]))
        up,fo=D['u'+q],D['f'+q]; ac['uz'].append(np.arctan2(up[i,2],-up[i,1])); ac['fz'].append(np.arctan2(fo[i,2],-fo[i,1])); ac['ux'].append(sg*up[i,0]); ac['fx'].append(sg*fo[i,0])
        pv['ph'].append(ph[i]%1); pv['y'].append(D['P'][i,1]-f); pv['z'].append((D['P'][:,2]-z0)[i])
        yw['ph'].append(ph[i]%1); hy,sy=yaw_(D['hl']),yaw_(D['sl']); yw['h'].append(-sg*(hy-hy[i].mean())[i]); yw['s'].append(-sg*(sy-sy[i].mean())[i]); yw['r'].append(-sg*(D['hl'][:,1]-D['hl'][i,1].mean())[i])
    for d,H in((ac,7),(pv,4),(yw,3)):
        p=np.concatenate(d['ph'])
        for k in d:
            if k!='ph': G[('p' if d is pv else 'w' if d is yw else '')+k]=four(p,np.concatenate(d[k]),H)
    return G
G=cycle()
def walk(ph,z,k=1.,amp=1.,arm=1.,dip=0.):
    """ph: cycles since the RIGHT heel struck; z: where the body's mean position is; k: stride length"""
    n=len(ph); d={}; one=np.ones(n); pt0=float(G['pt'](np.array([.25]))[0]); y0=float(G['y'](np.array([.25]))[0])
    # body: the same rise and fall for both steps, a small shift over the standing foot
    sw=-np.cos(2*np.pi*(ph-.32)); P=np.stack([.018*sw,.5*(G['py'](ph)+G['py'](ph+.5))-y0+.07-dip,z+.35*k*.5*(G['pz'](ph)+G['pz'](ph+.5))],1); d['P']=P
    h=.5*(G['wh'](ph)-G['wh'](ph+.5))*amp; s=.5*(G['ws'](ph)-G['ws'](ph+.5))*amp; r=.5*(G['wr'](ph)-G['wr'](ph+.5)); d['hl']=nrm(dirY(h)+np.stack([0*r,r,0*r],1)); d['sl']=dirY(s)
    d['body']=m2q(np.stack([rot(.035,0,-.25*a)@yawM(.5*(x+y)) for a,x,y in zip(r,h,s)])); d['head']=m2q(np.repeat(np.eye(3)[None],n,0))
    for q,sg,o in(('R',-1,0.),('L',1,.5)):
        p=ph+o; pt=(G['pt'](p)-pt0); y=G['y'](p)-y0+.07; Y=yawM(sg*.10); d['f'+q+'q']=m2q(np.stack([Y@rot(a,0,0) for a in pt]))
        d['an'+q]=np.stack([sg*.082*one,y,z+k*G['z'](p)],1); d['ba'+q]=ballof(d,q)
        uz,fz=G['uz'](p),G['fz'](p); mu,mf=float(G['uz'](np.arange(0,1,.01)).mean()),float(G['fz'](np.arange(0,1,.01)).mean()); a=arm*(.75 if q=='R' else 1.)
        for nme,an,m,x in(('u'+q,uz,mu,.16),('f'+q,fz,mf,.05)): g=m+a*(an-m); d[nme]=nrm(np.stack([sg*x*one,-np.cos(g),np.sin(g)],1))
    return d
def plant(d,pin=None):
    """a standing foot neither slides nor sinks: the ball stays where it came down until the toes leave"""
    C={}; knees(d)
    for q in 'RL':
        b=ballof(d,q); he=d['an'+q]+np.einsum('nij,j->ni',q2m(d['f'+q+'q']),[0,-.07,-.05]); lo=np.minimum(b[:,1],he[:,1]); d['an'+q][:,1]+=np.maximum(0,.002-lo); d['ball'+q]=ballof(d,q)
        C[q]=[c for c in contacts(d['ball'+q],0,vmax=.55,h=.035,gap=3)]
        for a,b_ in C[q]: lock(d,q,a,b_,ein=4,eout=6)
    return C
def knees(d,out=.03):        # the knee bends straight ahead over the foot, always
    for q,sg in(('R',-1),('L',1)): d['kn'+q]=(d['P']+d['hl']*sg*.12+d['an'+q])/2+np.array([sg*out,0,.5])
def heels(d,L=.846):          # a leg behind that would be too short lifts its heel instead of dragging the body along
    for q,sg in(('R',-1),('L',1)):
        F=q2m(d['f'+q+'q']); add=np.zeros(len(F))
        for i in range(len(F)):
            b=d['an'+q][i]+F[i]@np.array([0,-.07,.12]); hip=d['P'][i]+d['hl'][i]*sg*.12-q2m(d['body'][i:i+1])[0][:,1]*.06
            if b[2]>hip[2]: continue
            while add[i]<.8 and np.linalg.norm(b-F[i]@rot(add[i],0,0)@np.array([0,-.07,.12])-hip)>L: add[i]+=.02
        add=np.maximum(add,lp(add,3)); 
        for i in np.nonzero(add>1e-3)[0]:
            b=d['an'+q][i]+F[i]@np.array([0,-.07,.12]); F[i]=F[i]@rot(add[i],0,0); d['an'+q][i]=b-F[i]@np.array([0,-.07,.12])
        d['f'+q+'q']=m2q(F)
def tall(d,L=.851):         # the leg that carries the body is nearly straight: the hips ride as high as it lets them
    n=len(d['P']); y=np.full(n,np.nan)
    for q,sg in(('R',-1),('L',1)):
        b=ballof(d,q)
        for i in range(n):
            hx=d['P'][i]+d['hl'][i]*sg*.12; a=d['an'+q][i]; h2=(a[0]-hx[0])**2+(a[2]-hx[2])**2
            if b[i,1]<.03 and -.22<a[2]-hx[2]<.32 and h2<L*L: y[i]=np.nanmin([y[i],a[1]+np.sqrt(L*L-h2)+.06-hx[1]+d['P'][i][1]])
    j=np.nonzero(~np.isnan(y))[0]; y=np.interp(np.arange(n),j,y[j]); d['P'][:,1]=lp(np.minimum(y,lp(y,4)),3)
def herm(u,a,b,va,T):         # from a (moving at va) to b (at rest) in T seconds, u: 0..1
    u=np.clip(u,0,1)[:,None]; return a*(2*u**3-3*u**2+1)+va*T*(u**3-2*u**2+u)+b*(3*u**2-2*u**3)
def walkout(n,z_end,Tc=1.12,k=1.12,ph0=.0,arm=1.15,dip=0.):
    """n frames of steady walking, the body ending at z_end"""
    t=np.arange(n)/FPS; v=G['v']*G['T']/Tc*k; d=walk(ph0+t/Tc,z_end+v*(t-t[-1]),k=k,arm=arm*np.ones(n),dip=dip); C=plant(d); tall(d); heels(d,.849); knees(d); P0=d['P'].copy(); reach(d); print('reach moves',abs(d['P']-P0).max(0).round(3)); return d,C
def walkstop(t,tl,z_end,Tc=1.12,k=1.05,arm=1.1,dip=0.,half=.15,rest=.980):
    """the same walk; at tl the left heel comes down for the last time, the right foot closes up beside it, the body comes to rest over both"""
    n=len(t); v=G['v']*G['T']/Tc*k; ph=(t-tl)/Tc+.45      # .45: the right leg's phase when the left heel lands
    st=sm((t-tl)/.55); d=walk(ph,v*(t-tl),k=k,amp=1-st,arm=arm*(1-.85*st),dip=dip); at=lambda a,x:np.array([np.interp(x,t,a[:,c]) for c in range(a.shape[1])])
    vel=lambda a,x:(at(a,x+.02)-at(a,x-.02))/.04
    w=sm((t-tl+.42)/.40); d['anL'][:,0]+=(half-.082)*w                                     # the last step a little wider
    tf=tl+.16; L=at(d['anL'],tf); hold=sm((t-tl-.06)/.10)[:,None]; L[1]=.07; d['anL']=d['anL']*(1-hold)+L*hold; q0=m2q(yawM(.13)[None]); d['fLq']=slerp(d['fLq'],np.repeat(q0,n,0),hold)
    ts=tl+.20*Tc; Ts=.50; e=np.array([-half,.07,L[2]-.03]); i=t>=ts; u=(t-ts)/Ts; h=herm(u,at(d['anR'],ts),e,vel(d['anR'],ts)*[1,.25,1],Ts); d['anR'][i]=h[i]
    q=d['fRq'][np.argmin(abs(t-ts))]; d['fRq'][i]=slerp(np.repeat(q[None],n,0),np.repeat(m2q(yawM(-.13)[None]),n,0),sm(u/.8)[:,None])[i]
    t0=tl+.02; Tp=.70; e=np.array([0,rest,L[2]+.01]); h=herm((t-t0)/Tp,at(d['P'],t0),e,vel(d['P'],t0),Tp); i=t>=t0; d['P'][i]=h[i]
    knees(d); shift(d,np.array([0,0,z_end-d['P'][-1][2]])); C=plant(d); tall(d); heels(d,.849); knees(d); P0=d['P'].copy(); reach(d); print('reach moves',abs(d['P']-P0).max(0).round(3)); return d,C
if __name__=='__main__':
    print('speed',G['v'],'cycle',G['T']); p=np.arange(0,1,.05)
    for k in('z','y','pt','uz','fz','py','pz','wh','ws','wr'): print(k,np.asarray(G[k](p)).round(3))
