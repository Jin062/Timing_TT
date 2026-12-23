# print panels for u-galaxy (front, back, shorts) and the drifting star tile the fabric shader reads
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R=np.random.default_rng(7); K='/home/user/Timing_TT/public/kits/'
def noise(n,cells,tile=False):
    g=R.random((cells+1,cells+1)); 
    if tile: g[-1]=g[0]; g[:,-1]=g[:,0]
    x=np.linspace(0,cells,n,endpoint=False); i=x.astype(int); f=x-i; f=f*f*(3-2*f)
    a=g[i][:,i]; b=g[i][:,i+1]; c=g[i+1][:,i]; d=g[i+1][:,i+1]; fx=f[None]; fy=f[:,None]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
def fbm(n,c0=3,o=6,tile=False): return sum(noise(n,c0*2**k,tile)*.5**(k+1) for k in range(o))
def c(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)])/255
S=1024
yy,xx=np.mgrid[0:S,0:S]/S
def panel(band,seed,hot=.75):
    n1,n2,n3=fbm(S),fbm(S),fbm(S,5)
    wx,wy=xx+(n1-.5)*.35,yy+(n2-.5)*.35
    d=band(wx,wy)                       # signed distance from the river of stars
    core=np.exp(-(d/.075)**2); mid=np.exp(-(d/.17)**2); wide=np.exp(-(d/.34)**2)
    im=c('#0a0b24')[None,None]*(1-yy[...,None]*.25)+c('#1a1650')*(wide*.8)[...,None]
    im=im+c('#5a2bb8')*(mid*np.clip(n3*1.7-.35,0,1))[...,None]*1.15
    im=im+c('#e0489c')*(mid*np.clip(n1*2.6-1.15,0,1))[...,None]*.9
    im=im+c('#28b6e8')*(mid*(1 if hot>.3 else .75)*np.clip(n2*2.6-1.2,0,1))[...,None]*.8
    im=im+c('#ffe6f2')*(core*np.clip(n3*2.2-.75,0,1))[...,None]*hot
    dust=np.clip((n2*n1)*4.2-1.12,0,1)*mid        # dark lanes through the river
    im=im*(1-dust*.62)[...,None]
    img=Image.fromarray((np.clip(im,0,1)*255).astype('uint8'))
    lay=Image.new('L',(S,S)); dr=ImageDraw.Draw(lay)
    for _ in range(900):
        x,y=R.random(2)*S
        if R.random()<.35+.65*mid[int(y),int(x)]:
            r=R.random()**3*2.4+.5; dr.ellipse([x-r,y-r,x+r,y+r],fill=int(120+135*R.random()))
    g=lay.filter(ImageFilter.GaussianBlur(3)); a=np.clip(np.asarray(lay)/255.+np.asarray(g)/255.*.8,0,1)[...,None]
    im=np.asarray(img)/255.*(1-a)+a*np.array([.95,.95,1.])
    return im
def lines(im,polys,stars):
    lay=Image.new('L',(S*2,S*2)); d=ImageDraw.Draw(lay)
    for p,w in polys: d.line([(x*S*2,y*S*2) for x,y in p],fill=255,width=w*2,joint='curve')
    for x,y,r in stars:
        X,Y,q=x*S*2,y*S*2,r*2; d.polygon([(X,Y-q),(X+q*.17,Y-q*.17),(X+q,Y),(X+q*.17,Y+q*.17),(X,Y+q),(X-q*.17,Y+q*.17),(X-q,Y),(X-q*.17,Y-q*.17)],fill=255)
    lay=lay.resize((S,S),Image.LANCZOS); gl=np.asarray(lay.filter(ImageFilter.GaussianBlur(9)))/255.
    a=np.asarray(lay)/255.; shade=(.93+.07*np.sin((xx+yy)*18))[...,None]
    im=im+gl[...,None]*np.array([.42,.40,.8])*.9
    return np.clip(im*(1-a[...,None])+a[...,None]*np.array([.90,.93,1.])*shade,0,1)
def arc(cx,cy,rx,ry,rot,a0,a1,n=160):
    t=np.linspace(a0,a1,n); X,Y=np.cos(t)*rx,np.sin(t)*ry; co,si=np.cos(rot),np.sin(rot); return list(zip(cx+X*co-Y*si,cy+X*si+Y*co))
def save(im,name): Image.fromarray((np.clip(im,0,1)*255).astype('uint8')).resize((512,512),Image.LANCZOS).save(K+name,quality=88,method=6)
f=panel(lambda x,y:((y-.72)+(x-.5)*.62)*.85,1)
f=lines(f,[(arc(.5,.66,.66,.20,-.5,0,6.3),7),(arc(.5,.66,.72,.245,-.5,0,6.3),2),(arc(.5,.66,.56,.15,-.5,0,6.3),2)],[(.79,.385,62),(.2,.80,34),(.36,.9,20),(.66,.62,18)])
save(f,'u-galaxy_front.webp')
b=panel(lambda x,y:((y-.74)-(x-.5)*.62)*.85,2,.22)
b=lines(b,[(arc(.5,.74,.6,.18,.5,0,6.3),7),(arc(.5,.74,.66,.225,.5,0,6.3),2),(arc(.5,.74,.5,.13,.5,0,6.3),2)],[(.24,.55,40),(.8,.9,30)])
save(b,'u-galaxy_back.webp')
s=panel(lambda x,y:(y-.95)+(x-.5)*.25,3)
s=lines(s,[([(0,.80),(.25,.74),(.5,.80),(.75,.74),(1,.80)],0)] and [],[(.2,.6,22),(.72,.72,26)])
save(s,'u-galaxy_shorts.webp')
# tile: R nebula, G second nebula, B stars, (256, repeats)
n=256; a=fbm(n,3,5,True); bb=fbm(n,4,5,True); st=np.zeros((n,n))
for _ in range(95):
    x,y=R.integers(0,n,2); v=R.random()**2*.8+.2; st[y,x]=max(st[y,x],v)
    if v>.6:
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): st[(y+dy)%n,(x+dx)%n]=max(st[(y+dy)%n,(x+dx)%n],v*.45)
nm=lambda z:np.clip((z-z.min())/(z.max()-z.min()),0,1)
Image.fromarray((np.dstack([nm(a),nm(bb),st])*255).astype('uint8')).save(K+'fx-stars.webp',lossless=True,method=6)
im=Image.new('RGB',(1536,512)); [im.paste(Image.open(K+f'u-galaxy_{p}.webp'),(i*512,0)) for i,p in enumerate(('front','back','shorts'))]; im.save('/tmp/w/art.jpg')
