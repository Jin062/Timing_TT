# the walking cycle as a small table for the entrances that are posed in the page (EN_GAIT): 40 moments of one cycle
import sys,re; sys.path.insert(0,'/tmp/w'); from gait import *; import json
N=40; v=G['v']*G['T']; n=int(3*N); t=np.arange(n); d=walk(t/N,v*t/N,k=1.,amp=1.,arm=1.,dip=0.); global_fps=FPS
import build,ent; 
C=plant(d); tall(d); heels(d,.849); knees(d); reach(d); i=slice(N,2*N); z=(v*t/N)
pt=lambda q:np.arcsin(-q2m(d['f'+q+'q'])[:,1,2])
cols=[d['P'][:,0],d['P'][:,1]]+[c for q in 'LR' for c in (d['an'+q][:,0],d['an'+q][:,1],d['an'+q][:,2]-z,pt(q))]+[yaw_(d['sl']),yaw_(d['hl'])]
T_=np.stack(cols,1)[i]; print(T_.round(3)[::4]); print('wrap',abs(np.stack(cols,1)[2*N-1]-np.stack(cols,1)[N]).max().round(3)); rows=[[int(round(x*1000)) for x in r] for r in T_]; print(v)
p='/home/user/Timing_TT/public/index.html'; s=open(p).read(); js='const EN_GAIT={len:%.4f,f:%s};'%(v,json.dumps(rows,separators=(',',':')))
if 'const EN_GAIT=' in s: s=re.sub(r'const EN_GAIT=.*\n',lambda m:js+'\n',s,count=1)
else: a='function enWalkGait('; assert s.count(a)==1; s=s.replace(a,js+'\n'+a)
open(p,'w').write(s)
