import json,re
p='/home/user/Timing_TT/public/index.html'; s=open(p).read()
for n,k in(('smash','S'),('calm','C')):
    try: m=json.load(open('/tmp/w/%s.json'%n))
    except FileNotFoundError: continue
    js="{fps:%d,cut:%s,n:%d,w:%d,d:'%s'}"%(m['fps'],m['cut'],m['n'],m['w'],m['d'])
    a='/*%s*/'%k; i=s.index('MOC.%s=%s'%(n,a)); j=s.index(a,i+len('MOC.%s='%n)+len(a)); s=s[:i]+'MOC.%s=%s%s;%s'%(n,a,js,a)+s[j+len(a):]
    b='/*%sS*/'%k; i=s.index(b); j=s.index(b,i+4); s=s[:i]+b+json.dumps(m['tm']['steps'],separators=(',',':'))+b+s[j+len(b):]
open(p,'w').write(s)
