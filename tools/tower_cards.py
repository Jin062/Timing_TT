#!/usr/bin/env python3
"""Draws the pixel pictures of the 12 tactic cards of the streak tower (64x44 each, one sheet of 4x3, in the order of
TW_CARDS) and puts the sheet into index.html as --twc-art.  Needs Pillow.   python3 tools/tower_cards.py"""
import base64, io, math, random, re
from pathlib import Path
from PIL import Image, ImageDraw
W,H=64,44
B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
def hx(s): return tuple(int(s[i:i+2],16) for i in(0,2,4))
class C:
    def __init__(s,top,bot):   # dithered sky
        s.i=Image.new('RGB',(W,H)); s.p=s.i.load(); s.d=ImageDraw.Draw(s.i); a,b=hx(top),hx(bot); n=5
        for y in range(H):
            for x in range(W):
                t=y/(H-1)*(n-1)+(B[y%4][x%4]/16-.5); t=max(0,min(n-1,round(t)))/(n-1); s.p[x,y]=tuple(int(a[k]+(b[k]-a[k])*t) for k in range(3))
    def px(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<W and 0<=y<H: s.p[x,y]=hx(c)
    def ball(s,cx,cy,r,pal=('5b3a12','b06a14','f0962a','ffc25a','fff0c0'),ol='1a0f08'):
        for y in range(int(cy-r-2),int(cy+r+3)):
            for x in range(int(cx-r-2),int(cx+r+3)):
                dx,dy=x-cx,y-cy; q=math.hypot(dx,dy)
                if q<=r:
                    z=math.sqrt(max(0,r*r-q*q)); l=(-dx*.55-dy*.65+z*.55)/r; t=(l+.35)/1.3*len(pal)+(B[y%4][x%4]/16-.5)*.7
                    s.px(x,y,pal[max(0,min(len(pal)-1,int(t)))])
                elif q<=r+1 and ol: s.px(x,y,ol)
    def ring(s,cx,cy,r,c,w=1,a0=0,a1=360,ry=None):
        ry=ry or r; n=int(r*14)
        for k in range(n+1):
            a=math.radians(a0+(a1-a0)*k/n)
            for j in range(w): s.px(round(cx+math.cos(a)*(r-j)),round(cy+math.sin(a)*(ry-j)),c)
    def poly(s,pts,f,o=None): s.d.polygon(pts,fill=hx(f),outline=hx(o) if o else None)
    def rect(s,a,b,c,d,f): s.d.rectangle((a,b,c,d),fill=hx(f))
    def line(s,pts,c,w=1): s.d.line(pts,fill=hx(c),width=w)
    def spark(s,x,y,r=2,c='fff6cf',c2='ffd766'):
        s.px(x,y,'ffffff')
        for k in range(1,r+1):
            for dx,dy in((k,0),(-k,0),(0,k),(0,-k)): s.px(x+dx,y+dy,c if k<r else c2)
    def paddle(s,cx,cy,r,ang,face=('6e1420','b3202c','dc3a3c','f2665a'),wood=('6b4020','a86a34','d99a56')):
        a=math.radians(ang); ux,uy=math.cos(a),math.sin(a); vx,vy=-uy,ux
        for y in range(H):
            for x in range(W):
                dx,dy=x-cx,y-cy; u=dx*ux+dy*uy; v=dx*vx+dy*vy
                q=math.hypot(u/1.08,v)
                hnd=r*.8<u<r*2.0 and abs(v)<=r*.2; neck=r*.72<u<r*1.18 and abs(v)<=r*.62-(u-r*.72)*.9
                if q<=r and u<r*.74:
                    l=(-dx-dy*1.2)/r*.45+.5+(B[y%4][x%4]/16-.5)*.25; s.px(x,y,'1b0a0c' if q>r-1.1 else face[max(0,min(3,int(l*4)))])
                elif neck or hnd: s.px(x,y,wood[2] if v*(1)<-r*.08 else wood[1] if v<r*.1 else wood[0])
                elif (q<=r+1 and u<r*.8) or (r*.8<u<r*2.1 and abs(v)<=r*.2+1.2): s.px(x,y,'120a0a')
    def coin(s,cx,cy,rx=8,th=3):
        for k in range(th,-1,-1):
            for y in range(-3,4):
                for x in range(-rx,rx+1):
                    if (x/rx)**2+(y/3.3)**2<=1:
                        if k>0: c='7a4a0e' if (x+rx)%3==0 else 'b87918'
                        else: c='ffe28a' if (x/rx)**2+(y/3.3)**2>.62 and y<=0 else 'f2c14e' if (x/rx)**2+(y/3.3)**2>.62 else 'd99a26'
                        s.px(cx+x,cy+y+k,c)
    def bolt(s,pts,c='ffffff',g='f5c542'):
        s.line([(x+1,y) for x,y in pts],g,2); s.line(pts,c,1)
out=[]
random.seed(4)
# perf: a ball in the exact middle of the sights
c=C('0b1a30','1d4f74')
for r,k in((20,'2b6c94'),(14,'4fa3c9'),(8,'9fe0f2')): c.ring(32,22,r,k,1)
for a,b in((0,9),(54,63)): c.line([(a,22),(b,22)],'9fe0f2')
c.line([(32,0),(32,4)],'9fe0f2'); c.line([(32,39),(32,43)],'9fe0f2')
for q in range(45,360,90):
    a=math.radians(q); c.line([(32+math.cos(a)*16,22+math.sin(a)*16),(32+math.cos(a)*20,22+math.sin(a)*20)],'ffd766',2)
c.ball(32,22,6); c.spark(29,18,3); c.spark(50,9); c.spark(12,34); out.append(c)
# antiSpin: a spinning ball stopped dead by a cold barrier
c=C('0c1430','26326e')
for r,k in((13,'e8703a'),(10,'ffab5e')):
    for a in(200,20,110,290): c.ring(20,22,r,k,2 if r>12 else 1,a,a+58)
c.ball(20,22,7)
for x in range(37,46):
    for y in range(3,41):
        e=min(x-37,45-x); bv=5 if (y<5+abs(41-x) or y>38-abs(41-x)) else 0
        if not bv: c.px(x,y,'eafaff' if e==0 else '8fd8f5' if (x+y)%7<2 else '3f8fc4' if e<3 else '2a6a9e')
c.ring(41,22,6,'eafaff',1); c.line([(37,26),(45,18)],'eafaff',1)
for x,y in((33,12),(34,31),(32,16),(35,8),(33,35)): c.spark(x,y,1,'eafaff','8fd8f5')
for y in(12,22,32): c.line([(50,y),(58,y)],'4a5aa0')
out.append(c)
# weakSrv: a serve that wobbles past the other racket
c=C('1b1036','5a2a72')
pts=[(2,36),(12,26),(20,32),(30,18),(38,25),(45,12)]
c.line([(x,y+2) for x,y in pts],'8a3fa0',3); c.line(pts,'e58cf0',2); c.line(pts,'fff0ff',1)
c.paddle(50,30,9,60,('17181f','2a2c37','3d404f','5a5e72'))
for r in(13,16): c.ring(50,29,r,'c88be0',1,150,215); c.ring(50,29,r,'c88be0',1,-30,25)
c.ball(46,10,5); c.spark(12,10,2); c.spark(30,8,1); out.append(c)
# counterEdge: the brick wall sends it back
c=C('10202c','2c5a62')
for r in range(9):
    for k in range(-1,4):
        x=36+k*10+(5 if r%2 else 0); y=r*5-1
        a=max(36,x); b=min(63,x+8)
        if b>=a: c.rect(a,y,b,y+3,('8f9aa8','7c8796','a3aebc')[(r*3+k)%3]); c.line([(a,y),(b,y)],'c9d2dc'); c.line([(a,y+3),(b,y+3)],'5a6472')
for x in(35,): c.line([(x,0),(x,43)],'0a1218')
for a in range(-60,61,30):
    t=math.radians(180+a); c.line([(34+math.cos(t)*3,22+math.sin(t)*4),(34+math.cos(t)*9,22+math.sin(t)*10)],'ffe07a',2 if a==0 else 1)
c.line([(41,18),(45,22),(42,26),(47,30)],'38424e'); c.line([(45,22),(51,20)],'38424e')
c.line([(2,8),(30,20)],'c8f0e6'); c.line([(2,9),(28,20)],'5aa89e')
c.line([(29,25),(6,36)],'ffc25a',3); c.line([(29,25),(6,36)],'fff0c0',1); c.ball(9,34,6); out.append(c)
# dblPay: two stacks of coins
c=C('2a1408','8a4a14')
for k in range(24):
    a=k*15; 
    if k%2: c.line([(32+math.cos(math.radians(a))*8,20+math.sin(math.radians(a))*8),(32+math.cos(math.radians(a))*46,20+math.sin(math.radians(a))*46)],'a35c1c',2)
c.rect(0,37,63,43,'3a1c0a'); c.line([(0,37),(63,37)],'d08a3a')
for k in range(4): c.coin(18,35-k*5)
for k in range(6): c.coin(44,35-k*5)
c.coin(31,38,8,2); c.ball(18,11,5); c.spark(50,6,3); c.spark(12,22,2); c.spark(34,28,1); c.spark(30,6,1); out.append(c)
# sudden: one blow, all or nothing
c=C('120406','5e0e14')
for k in range(9):
    x=k*8; h=8+((k*37)%9); c.poly([(x-5,43),(x,43-h),(x+5,43)],'a81e18'); c.poly([(x-3,43),(x,43-h*.6),(x+3,43)],'f0682a')
c.ball(32,23,13,('2a0a10','6a141c','b42a2a','e85a3c','ffb08a'))
c.line([(32,9),(29,16),(35,21),(30,28),(33,37)],'120406',3)
c.bolt([(40,0),(33,10),(36,13),(27,25),(33,26),(25,42)],'ffffff','ffd766')
for x,y in((14,12),(50,14),(52,30),(12,28)): c.poly([(x,y-2),(x+3,y+1),(x-1,y+2)],'e85a3c')
c.spark(33,12,3); out.append(c)
# extraCond: a table in the storm
c=C('0e1622','37506a')
for x,y,r in((10,6,7),(20,4,8),(32,6,8),(45,4,9),(56,6,7)): c.d.ellipse((x-r,y-r,x+r,y+r-1),fill=hx('56697e'))
for x,y,r in((12,3,6),(24,2,7),(40,2,8),(54,3,6)): c.d.ellipse((x-r,y-r,x+r,y+r-2),fill=hx('8398ac'))
for k in range(34):
    x=random.randrange(0,70); y=random.randrange(12,42); c.line([(x,y),(x-2,y+4)],'7fa6c8')
c.bolt([(48,10),(43,18),(47,19),(41,29)])
c.poly([(8,34),(16,27),(56,27),(62,34)],'1f6a4c','0c2a20'); c.line([(11,33),(60,33)],'e8f4ee'); c.line([(35,27),(35,34)],'e8f4ee')
c.rect(7,34,62,36,'0f3a2c'); c.rect(12,37,14,43,'1a222c'); c.rect(56,37,58,43,'1a222c')
c.line([(35,23),(35,30)],'dfe8f0'); 
for y in(23,25,27): c.line([(31,y),(38,y+1)],'aab8c6')
c.ball(20,18,4); c.line([(28,14),(36,13)],'c8d8e6'); c.line([(26,20),(34,20)],'c8d8e6'); out.append(c)
# heal
c=C('0b2a22','1f6e50')
hp=['.111..111.','1111111111','1111111111','1111111111','.11111111.','..111111..','...1111...','....11....']
for y,r in enumerate(hp):
    for x,v in enumerate(r):
        if v=='1':
            for a in range(3):
                for b in range(3):
                    X,Y=17+x*3+a,9+y*3+b; l=(x+y*1.2); c.px(X,Y,'ffb3b0' if (x,y) in((2,1),(1,1),(1,2)) else 'f2606a' if l<9 else 'd43a50' if l<13 else '9c2240')
s=c.i.copy().load()
red={hx(k) for k in('ffb3b0','f2606a','d43a50','9c2240')}
for y in range(H):
    for x in range(W):
        if s[x,y] not in red and any(0<=x+a<W and 0<=y+b<H and s[x+a,y+b] in red for a,b in((1,0),(-1,0),(0,1),(0,-1))): c.px(x,y,'1a0a14')
c.poly([(20,26),(38,11),(43,16),(25,31)],'f0dcb8','6b4a34'); c.rect(29,18,34,24,'d8bc90')
for x,y in((25,25),(27,27),(36,15),(38,17),(31,20),(33,22)): c.px(x,y,'8a6a48')
for x,y in((8,14),(54,11),(10,33),(53,33)): c.rect(x-1,y-3,x+1,y+3,'a8f0c8'); c.rect(x-3,y-1,x+3,y+1,'a8f0c8')
out.append(c)
# cleanse: a cloth leaves the table shining
c=C('12263a','2c6078')
c.poly([(0,20),(63,14),(63,43),(0,43)],'1d5a86'); c.poly([(0,20),(63,14),(63,16),(0,22)],'e8f4ff')
for x in range(W):
    for y in range(18,H):
        if 22+ (x-0)*-.09 < y and 26<= y-(-x*.35)-10 <=44 and x<44: c.px(x,y,'3f94c4' if (x+y)%5 else '7cc6ea')
for k in range(26):
    x=random.randrange(46,63); y=random.randrange(20,43); c.px(x,y,'16304a'); c.px(x+1,y,'34506a')
c.poly([(34,20),(46,15),(53,24),(48,33),(36,31)],'f4f0e4','3a3428'); c.line([(38,22),(46,20),(50,25)],'c8c0a8'); c.line([(38,28),(46,27)],'c8c0a8'); c.line([(41,18),(43,30)],'dcd4bc')
c.spark(12,30,4); c.spark(26,25,2); c.spark(22,39,3); c.spark(8,12,1); c.ball(17,9,4); out.append(c)
# scout: the coach's board under a glass
c=C('0a1c18','14382e'); c.rect(3,3,60,40,'7a5230'); c.rect(5,5,58,38,'1c4a3a'); c.line([(5,5),(58,5)],'0e2a20')
c.d.rectangle((11,9,40,34),outline=hx('9cc8b4')); c.line([(11,21),(40,21)],'9cc8b4')
for x,y in((16,14),(33,15)): c.line([(x-2,y-2),(x+2,y+2)],'f08a7a'); c.line([(x+2,y-2),(x-2,y+2)],'f08a7a')
c.ring(18,29,3,'ffe07a'); c.line([(21,27),(26,20),(33,24)],'ffe07a'); c.line([(33,24),(30,24)],'ffe07a'); c.line([(33,24),(32,21)],'ffe07a')
for y in range(H):
    for x in range(W):
        q=math.hypot(x-43,y-19)
        if q<10: r,g,b=c.p[x,y]; c.p[x,y]=(min(255,r+38),min(255,g+52),min(255,b+60))
c.line([(38,14),(48,24)],'ff6a5a',3); c.line([(48,14),(38,24)],'ff6a5a',3)
c.ring(43,19,11,'f2d68a',1); c.ring(43,19,12,'c8963a',2); c.ring(43,19,13,'3a2408',1)
c.line([(51,28),(59,37)],'3a2408',6); c.line([(51,28),(58,36)],'a86a34',3); c.line([(37,15),(39,13)],'ffffff'); out.append(c)
# headStart: the board already says 1:0
c=C('0c1a2c','20466c')
for x in(10,24,40,54): c.poly([(x,0),(x-8,43),(x+8,43)],'2a567e')
c.rect(6,8,57,35,'0a0d16'); c.d.rectangle((6,8,57,35),outline=hx('c8963a')); c.rect(9,11,30,32,'1c3f7a'); c.rect(34,11,54,32,'7a1c28')
c.rect(9,21,30,21,'102650'); c.rect(34,21,54,21,'4e1018')
c.rect(18,14,21,29,'ffe07a'); c.rect(15,16,18,18,'ffe07a'); c.rect(15,28,24,30,'ffe07a')
c.d.rectangle((39,14,49,29),outline=hx('c8a0a4'),width=3)
c.rect(32,17,33,18,'f4f6fb'); c.rect(32,25,33,26,'f4f6fb')
c.rect(16,36,18,43,'3a2a14'); c.rect(45,36,47,43,'3a2a14'); c.spark(11,8,3); c.ball(55,9,5); c.spark(28,7,1); out.append(c)
# dampen: the machine behind the trick is jammed
c=C('1c1420','4a3446')
def gear(cx,cy,r,n,cols,ph=0):
    for y in range(H):
        for x in range(W):
            dx,dy=x-cx,y-cy; q=math.hypot(dx,dy); a=math.atan2(dy,dx)+ph; R=r+(3 if math.cos(a*n)>.1 else 0)
            if r*.32<q<=R:
                l=(-dx-dy)/r*.4+.5+(B[y%4][x%4]/16-.5)*.25; c.px(x,y,cols[max(0,min(3,int(l*4)))] if q<R-.9 else '140e14')
            elif q<=r*.32: c.px(x,y,'140e14')
gear(23,24,13,8,('5a4a3a','8a7048','b8965a','e0c07a')); gear(48,14,8,7,('3c4654','5c6a7c','8294a8','b4c4d4'),.4)
c.line([(12,14),(20,20),(18,26),(30,34),(28,40)],'140e14',2)
c.line([(30,40),(52,28)],'2a1a10',6); c.line([(30,40),(52,28)],'9aa8b8',4); c.line([(31,38),(51,27)],'e4ecf4',1)
c.d.ellipse((49,22,60,33),fill=hx('9aa8b8'),outline=hx('2a1a10')); c.poly([(55,25),(63,20),(63,29)],'3a2a38')
for x,y in((37,22),(39,26),(36,18)): c.spark(x,y,2,'fff0c0','ff9a3a')
for x,y in((8,8),(12,38),(6,30)): c.rect(x,y,x+1,y+1,'8a7048')
out.append(c)
S=Image.new('RGB',(W*4,H*3))
for n,c in enumerate(out): S.paste(c.i,((n%4)*W,(n//4)*H))
S=S.quantize(200,dither=Image.Dither.NONE); buf=io.BytesIO(); S.save(buf,'PNG',optimize=True)
page=Path(__file__).resolve().parent.parent/'public/index.html'; t=page.read_text('utf8')
t,n=re.subn(r'--twc-art:url\([^)]*\)','--twc-art:url(data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()+')',t)
assert n==1; page.write_text(t,'utf8'); print('cards',len(buf.getvalue()),'bytes')
