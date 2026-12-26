from PIL import Image,ImageDraw
import subprocess,numpy as np
W,H,F=1280,720,30; COL=[(90,110,140),(70,130,220),(150,80,210),(90,110,140),(70,130,220),(230,170,50)]
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-i','/mnt/project-files/eval/box-sound/slot-only.mp3','-t','10','-c:v','libx264','-pix_fmt','yuv420p','-crf','28','-c:a','aac','-b:a','128k','slot-guide.mp4'],stdin=subprocess.PIPE)
def crate(d,y,lid,rot=0):
    d.rectangle((440,y+60,840,y+280),fill=(70,78,88),outline=(150,160,170),width=6); d.rectangle((440,y+60,840,y+90),fill=(200,150,40))
    d.rectangle((430,y-lid,850,y+60-lid),fill=(92,100,112),outline=(170,180,190),width=6)
    for x in (520,730): d.rectangle((x,y+40,x+34,y+100),fill=(210,210,215) if lid==0 else (120,120,125))
for f in range(300):
    t=f/F; im=Image.new('RGB',(W,H),(18,20,26)); d=ImageDraw.Draw(im); d.rectangle((0,520,W,H),fill=(34,36,44))
    if t<2.9:
        y=240 if t>.33 else int(-300+540*(t/.33)**2)
        if .33<t<.45: y-=int(14*np.sin((t-.33)/.12*np.pi))
        lid=0 if t<2.0 else int(min(1,(t-2.0)/.4)*170); crate(d,y,lid)
        if 1.0<t<1.7: d.rectangle((625,y+70,655,y+110),fill=(255,220,90)); d.line((640,y+90,640+int(26*np.cos((t-1)*4)),y+90+int(26*np.sin((t-1)*4))),fill=(40,30,0),width=6)
    else:
        u=min(1,max(0,(t-3)/4.6)); x=375+37*150*(1-(1-u)**3.4); s=2.0
        if t<8.0:
            for c in range(int(x/150)-5,int(x/150)+6):
                cx=640+(c*150+75-x)*1.5; k=5 if c==39 else (c*7)%5; d.rectangle((cx-104,260,cx+104,470),fill=COL[k],outline=(230,230,235),width=3)
            d.line((640,235,640,495),fill=(255,220,90),width=6)
        else:
            q=min(1,(t-8)/.15); r=int(80+420*q); g=max(0,1-(t-8)/2.2)
            d.ellipse((640-r,365-r,640+r,365+r),fill=(int(40+150*g),int(34+110*g),int(26+20*g))); d.rectangle((500,190,780,540),fill=COL[5],outline=(255,245,210),width=8)
    p.stdin.write(im.tobytes())
p.stdin.close(); p.wait()
