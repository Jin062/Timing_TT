# the three walk-in motions of the scene entrances: 'lamp' (catches the ball that bounces under the lamp), 'tunnel' (raises the racket to the hall), 'floor' (opens the arms over the lit name)
import sys; sys.path.insert(0,'/tmp/w'); from tt import *
def base(tl,z_end,dur=4.0,half=.15,Tc=1.12):
    t=np.arange(int(round(dur*FPS)))/FPS; D,C=walkstop(t,tl,z_end,Tc=Tc,half=half); y=nrm(D['fR']+np.array([-.10,-.10,.40])); D['hand']=aim(y,np.array([-.80,.15,.55])); return t,D,C
def pose_to(D,t,s,u,f,w):     # authored arm keys laid over the walking arms, coming in over w=(from,to)
    k=sm((t-w[0])/(w[1]-w[0]))[:,None]; q0={n:D[n].copy() for n in('u'+s,'f'+s)}; arm(D,t,s,u,f)
    for n in q0: D[n]=nrm(q0[n]*(1-k)+D[n]*k)
def blade(D,t,y,z,w,world=False):
    k=sm((t-w[0])/(w[1]-w[0]))[:,None]; q0=D['hand'].copy(); racket(D,t,y,z,world); D['hand']=slerp(q0,D['hand'],k)
def turn(D,t,keys):           # shoulders, hips and trunk turned a little: + to the player's left
    a=track(t,[(p,[v]) for p,v in keys])[:,0]
    for n,k in(('sl',1.),('hl',.35)): D[n]=np.einsum('nij,nj->ni',np.stack([yawM(x*k) for x in a]),D[n])
    D['body']=m2q(np.einsum('nij,njk->nik',np.stack([yawM(.7*x) for x in a]),q2m(D['body'])))
def lean(D,t,keys):
    a=track(t,keys); D['body']=m2q(np.einsum('nij,njk->nik',q2m(D['body']),np.stack([rot(p,0,r) for p,r in a])))
def breathe(D,t,t0,a=.012):
    b=np.sin((t-t0)*3.4)*sm((t-t0)/.4); D['P'][:,1]+=a*.5*b
    for q in('uR','uL'): D[q]=nrm(D[q]+(a*b)[:,None]*np.array([0,1.,0]))
def lamp():
    # the ball comes down into the open palm; the ball hand stays out, one small toss, the eyes go up to whoever is across the table
    t,D,C=base(1.62,2.75,half=.21); turn(D,t,[(1.7,0),(2.25,.20),(2.6,.18),(3.1,.24),(4.0,.27)]); lean(D,t,[(1.7,[0,0]),(2.25,[.10,0]),(2.7,[-.02,.02]),(3.1,[-.05,.03]),(4.0,[-.06,.03])])
    pose_to(D,t,'L',[(1.55,[-.25,.10,-.96]),(1.98,[-.26,.22,-.94]),(2.12,[-.34,.42,-.84]),(2.25,[-.42,.60,-.68]),(2.36,[-.44,.46,-.77]),(2.85,[-.42,.50,-.76]),(4.0,[-.42,.52,-.75])],
                    [(1.55,[-.05,.55,-.83]),(1.98,[-.20,.94,-.10]),(2.12,[-.32,.92,.05]),(2.25,[-.38,.90,.16]),(2.36,[-.44,.89,.06]),(2.85,[-.40,.90,.13]),(4.0,[-.38,.91,.15])],(1.50,1.90))
    pose_to(D,t,'R',[(2.0,[.24,-.05,-.97]),(2.7,[.34,-.12,-.93]),(4.0,[.36,-.14,-.92])],[(2.0,[.10,.45,-.89]),(2.7,[.26,.42,-.87]),(4.0,[.27,.44,-.86])],(1.95,2.5))
    k=sm((t-2.45)/.6); D['P'][:,0]+=.085*k; D['hl']=nrm(D['hl']+k[:,None]*[0,.18,0])
    lookat(D,t,[(0,[.5,.95,3.6]),(1.6,[.5,.98,3.4]),(2.3,[.5,1.08,3.3]),(2.45,[.5,1.08,3.4]),(2.85,[.4,1.42,6.0]),(4.0,[.4,1.42,6.0])]); breathe(D,t,2.8,.016); knees(D); reach(D); return t,D,C
def tunnel():
    # the arm starts up with the last step and ends straight
    t,D,C=base(2.10,2.85); turn(D,t,[(1.8,0),(2.15,-.10),(2.60,.20),(4.0,.15)]); lean(D,t,[(1.9,[0,0]),(2.2,[.05,0]),(2.66,[-.10,.05]),(4.0,[-.12,.05])])
    pose_to(D,t,'R',[(1.72,[.24,.0,-.97]),(2.02,[.46,-.05,-.88]),(2.24,[.86,.12,-.48]),(2.42,[.86,.16,.42]),(2.60,[.42,.10,.90]),(2.78,[.33,.08,.94]),(4.0,[.31,.08,.95])],
                    [(1.72,[.10,.45,-.88]),(2.02,[.42,.40,-.80]),(2.24,[.86,.40,-.05]),(2.42,[.66,.26,.70]),(2.60,[.30,.08,.95]),(2.78,[.25,.06,.97]),(4.0,[.23,.06,.97])],(1.68,2.08))
    blade(D,t,[(1.72,[.10,.62,-.78]),(2.02,[.44,.50,-.72]),(2.24,[.88,.44,.05]),(2.42,[.60,.24,.76]),(2.60,[.24,.05,.97]),(4.0,[.20,.03,.98])],[(1.72,[-.90,.10,.1]),(2.02,[-.70,-.50,-.50]),(2.24,[-.10,-.80,.60]),(2.42,[-.30,-.93,.20]),(2.60,[-.10,-.99,.05]),(4.0,[-.10,-.99,.05])],(1.68,2.08))
    pose_to(D,t,'L',[(2.0,[-.24,.02,-.97]),(2.55,[-.36,-.10,-.93]),(4.0,[-.38,-.12,-.92])],[(2.0,[-.05,.40,-.91]),(2.55,[-.16,.42,-.89]),(4.0,[-.16,.44,-.88])],(1.95,2.4))
    k=sm((t-2.25)/.5); D['P'][:,0]-=.05*k; D['hl']=nrm(D['hl']-k[:,None]*[0,.10,0])
    lookat(D,t,[(0,[0,1.55,9]),(2.1,[0,1.65,9]),(2.6,[1.4,3.0,9]),(4.0,[1.4,3.0,9])]); breathe(D,t,2.7,.03); knees(D); reach(D); return t,D,C
def floor():
    # the arm goes round and points the racket at the name as it lights up; chest up, the weight on one leg
    t,D,C=base(1.30,2.75,dur=3.7,half=.21); lean(D,t,[(1.42,[0,0]),(1.68,[.07,0]),(2.25,[-.08,.05]),(3.7,[-.11,.06])]); turn(D,t,[(1.42,0),(2.0,.36),(2.44,-.24),(3.7,-.27)])
    pose_to(D,t,'R',[(1.38,[.26,.05,-.96]),(1.72,[.36,-.04,-.93]),(1.98,[.68,.02,-.73]),(2.20,[.94,.10,-.32]),(2.42,[.98,.12,.08]),(3.7,[.98,.11,.12])],
                    [(1.38,[.05,.50,-.86]),(1.72,[.36,.34,-.87]),(1.98,[.72,.22,-.66]),(2.20,[.95,.16,-.26]),(2.42,[.98,.13,.12]),(3.7,[.98,.12,.16])],(1.33,1.72))
    pose_to(D,t,'L',[(1.42,[-.26,.05,-.96]),(1.95,[-.52,-.20,-.83]),(2.35,[-.74,-.36,-.57]),(3.7,[-.74,-.37,-.56])],
                    [(1.42,[-.05,.50,-.86]),(1.95,[.22,.40,-.89]),(2.35,[.68,.14,-.72]),(3.7,[.68,.14,-.72])],(1.38,1.80))
    blade(D,t,[(1.38,[.10,.62,-.78]),(1.72,[.36,.40,-.84]),(1.98,[.72,.24,-.65]),(2.20,[.95,.14,-.26]),(2.42,[.97,.12,.18]),(3.7,[.96,.11,.22])],[(1.38,[-.90,.10,.1]),(1.72,[-.70,.60,.0]),(1.98,[-.40,.88,.10]),(2.20,[-.18,.92,.30]),(2.42,[-.12,.88,.44]),(3.7,[-.12,.88,.44])],(1.33,1.72))
    k=sm((t-1.72)/.6); D['P'][:,0]+=.075*k; D['hl']=nrm(D['hl']+k[:,None]*[0,.15,0])
    lookat(D,t,[(0,[0,1.2,7]),(1.22,[0,.9,6]),(1.57,[0,.6,4.8]),(2.0,[0,.5,4.8]),(2.45,[-.1,3.6,7.2]),(3.7,[-.1,3.4,7.2])]); breathe(D,t,2.3,.03); knees(D); reach(D); return t,D,C
def photo():
    # the smash of 'walk', with the walk led into the stance by two real steps instead of a cut
    A,C,t,s,cA,cC=smash(); shift(A,np.array([0,0,.62])); e={n:A[n][-1] for n in A if isinstance(A[n],np.ndarray)}; v=(A['P'][-1]-A['P'][-5])/4*FPS
    k=sm((t-1.0)/.52)[:,None]; w=(1-k); u=np.minimum(t-1.0,.5)[:,None]
    for n in('uR','fR','uL','fL','sl','hl'): C[n]=nrm(np.repeat(e[n][None],len(t),0)*w+C[n]*k)
    for n in('body','head','hand'): C[n]=slerp(np.repeat(e[n][None],len(t),0),C[n],k)
    C['P']=(e['P']+v*u*np.exp(-u*3))*w+C['P']*k
    order=('R','L') if A['anR'][-1][2]<A['anL'][-1][2] else ('L','R')      # the back foot goes first
    for q,(a,b) in zip(order,((1.0,1.27),(1.24,1.52))):
        x=np.clip((t-a)/(b-a),0,1); y=sm(x)[:,None]; C['an'+q]=np.repeat(e['an'+q][None],len(t),0)*(1-y)+C['an'+q]*y+np.stack([0*x,.09*np.sin(np.pi*x),0*x],1); C['f'+q+'q']=slerp(np.repeat(e['f'+q+'q'][None],len(t),0),C['f'+q+'q'],y)
        sg=-1 if q=='R' else 1; kn=(C['P']+C['hl']*sg*.12+C['an'+q])/2+np.array([sg*.05,0,.5]); C['kn'+q]=kn*w+C['kn'+q]*k
    reach(C); print('gap',e['P'].round(2),C['P'][0].round(2),C['P'][24].round(2)); return A,C,cA,cC
if __name__=='__main__':
    for n,f in(('lamp',lamp),('tunnel',tunnel),('floor',floor)):
        t,D,C=f(); out(n,(D,),dict(steps=stepsof(((D,C,0),)))); print(n,D['P'][0].round(2),D['P'][-1].round(2),json.load(open('/tmp/w/%s.json'%n))['tm'])
    A,C,cA,cC=photo(); out('photo',(A,C),dict(steps=stepsof(((A,cA,0),(C,cC,1.0)))))
