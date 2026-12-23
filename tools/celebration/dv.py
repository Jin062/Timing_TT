# dv.py out.png name [step] : the exported motion as sticks (front, side), as the game will rebuild it
import sys; sys.path.insert(0,'/tmp/w'); import build2; from build2 import *; from PIL import Image,ImageDraw
def ik(a,b,l1,l2,pole):
    v=b-a; L=min(np.linalg.norm(v),l1+l2-1e-3); v=v/np.linalg.norm(v); x=(l1*l1-l2*l2+L*L)/(2*L); r=np.sqrt(max(0,l1*l1-x*x)); p=pole-a; p=p-v*(p@v); p=p/(np.linalg.norm(p)+1e-9); return a+v*x+p*r,a+v*L
def draw(out,name,step=3):
    parts,s,tm=getattr(build2,name)(); d=cat([{k:p[k] for k in p if k in parts[-1] and k in parts[0]} for p in parts]); n=len(d['P']); fr=list(range(0,n,step)); cw=110; W=cw*len(fr)//2+cw; ims=[]
    for ax in(np.array([-1,0,0.]),np.array([0,0,1.])):
        im=Image.new('RGB',(cw*((len(fr)+1)//2),2*200),'white'); D=ImageDraw.Draw(im)
        for j,i in enumerate(fr):
            ox=cw*(j%((len(fr)+1)//2))+cw//2; oy=200*(j//((len(fr)+1)//2))+175; k=75; P=d['P'][i]; B=q2m(d['body'][i:i+1])[0]; c=lambda v:(ox+((v-P)*[1,0,1])@ax*k,oy-v[1]*k); seg=lambda a,b,col,w=2:D.line([c(a),c(b)],fill=col,width=w)
            D.line([ox-50,oy,ox+50,oy],fill='#bbb'); neck=P+B@[0,.45,0]; seg(P,neck,'black'); H=q2m(d['head'][i:i+1])[0]; seg(neck,neck+H@[0,.27,0],'black',4); seg(neck+H@[0,.2,0],neck+H@[0,.2,.12],'green')
            for S,g,col in(('R',-1,'black'),('L',1,'red')):
                sh=P+B@[0,.405,0]+d['sl'][i]*g*.188; e=sh+d['u'+S][i]*.29; h=e+d['f'+S][i]*.28; seg(sh,e,col); seg(e,h,col)
                hp=P+B@[0,-.06,0]+d['hl'][i]*g*.12; kn,an=ik(hp,d['an'+S][i],.43,.43,d['kn'+S][i]); seg(hp,kn,col); seg(kn,an,col); F=q2m(d['f'+S+'q'][i:i+1])[0]; seg(an+F@[0,-.07,-.05],an+F@[0,-.07,.17],col,3)
                if S=='R': Q=q2m(d['hand'][i:i+1])[0]; seg(h,h+Q@[0,.22,0],'blue',4)
            D.text((ox-45,oy+6),f'{i} {i/FPS:.2f} {P[0]:.1f} {P[2]:.1f}',fill='blue')
        ims.append(im)
    o=Image.new('RGB',(ims[0].width,800)); o.paste(ims[0],(0,0)); o.paste(ims[1],(0,400)); o.save(out)
draw(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 4)
