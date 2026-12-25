# puts the scene entrances into the page: motion from *.json, code from ens.js
import json,re
p='/home/user/Timing_TT/public/index.html'; s=open(p).read(); js=open('/tmp/w/ens.js').read().rstrip('\n')
if '/*ENS*/' in s: i=s.index('/*ENS*/'); j=s.index('/*ENS*/',i+7)+7; s=s[:i]+js+s[j:]
else:
    k='// before the first serve: the opponent'; assert s.count(k)==1; s=s.replace(k,js+'\n'+k)
for n,k in(('lamp','L'),('tunnel','U'),('floor','F'),('photo','H')):
    m=json.load(open('/tmp/w/%s.json'%n)); a='/*%s*/'%k; body="MOC.%s=%s{fps:%d,cut:%s,n:%d,w:%d,d:'%s'}%s;"%(n,a,m['fps'],m['cut'],m['n'],m['w'],m['d'],a)
    if 'MOC.%s='%n in s: s=re.sub(r'MOC\.%s=[^\n]*'%n,lambda _:body,s)
    else: i=s.index('const EN_BASE='); s=s[:i]+body+'\n'+s[i:]
    b='/*%sS*/'%k
    if b in s: i=s.index(b); j=s.index(b,i+4); s=s[:i]+b+json.dumps(m['tm']['steps'],separators=(',',':'))+b+s[j+len(b):]
open(p,'w').write(s)
