# win.py out.png  file t0 t1  [file t0 t1 ...] : front and side of a stretch of motion, root travel kept
import sys; sys.path.insert(0,'/tmp/w'); from fk import load
import numpy as np; from PIL import Image,ImageDraw
a=sys.argv[2:]; n=18; W=90*n; rows=[]
for p,t0,t1 in zip(a[::3],a[1::3],a[2::3]):
    T,P,R,nm,par=load('/tmp/cmu/'+p); inv={i:k for k,i in nm.items()}; ts=np.linspace(float(t0),float(t1),n); fr=[int(np.argmin(abs(T-t))) for t in ts]
    leg=np.linalg.norm(P[0,nm['ltibia']]-P[0,nm['lfemur']])*2; k=58/leg*.86*1.05
    l=P[fr[0],nm['lhumerus']]-P[fr[0],nm['rhumerus']]; l=l*[1,0,1]; l/=np.linalg.norm(l); f=np.cross(l,[0,1,0])
    for nmv,ax in(('front',-l),('side',f)):
        im=Image.new('RGB',(W,170),'white'); d=ImageDraw.Draw(im); d.line([0,152,W,152],fill='#ccc')
        for j,q in enumerate(fr):
            for i in range(P.shape[1]):
                if par[i]<0: continue
                c=lambda v:(45+j*90+(v-P[q,0])@ax*k,152-v[1]*k); L=inv[i] or ''
                d.line([c(P[q,par[i]]),c(P[q,i])],fill='red' if L[1:] in('femur','tibia','foot','toes','humerus','radius','wrist','hand') and L[0]=='l' else 'black',width=2)
            d.text((25+j*90,156),f'{T[q]:.2f} {(P[q,0]-P[fr[0],0])@ax/leg*.86:.1f}',fill='blue')
        d.text((2,2),p+' '+nmv,fill='green'); rows.append(im)
o=Image.new('RGB',(W,170*len(rows)))
for i,r in enumerate(rows): o.paste(r,(0,170*i))
o.save(sys.argv[1])
