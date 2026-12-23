import json,re
p='/home/user/Timing_TT/public/index.html'; s=open(p).read(); m=json.load(open('/tmp/w/mc.json'))
js=open('/tmp/w/wc.js').read().replace('/*MOC*/null',"{fps:%d,cut:%d,n:%d,w:%d,d:'%s'}"%(m['fps'],m['cut'],m['n'],m['w'],m['d']))
A='// ---- bought win celebrations ----\n'; Z='// ---- running it ----\n'
if A in s: s=s[:s.index(A)]+s[s.index(Z):]
s=s.replace(Z,js+Z,1); open(p,'w').write(s)
