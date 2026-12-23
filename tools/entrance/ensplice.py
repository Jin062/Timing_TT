import json
p='/home/user/Timing_TT/public/index.html'; s=open(p).read(); m=json.load(open('/tmp/w/ent.json')); tm=open('/tmp/w/entm.json').read()
js=open('/tmp/w/en.js').read().replace('/*MOC*/null',"{fps:%d,cut:%s,n:%d,w:%d,d:'%s'}"%(m['fps'],m['cut'],m['n'],m['w'],m['d'])).replace('/*TM*/null',tm.replace('"walk"',"'walk'").replace('"',''))
A='// ---- bought entrances ----\n'; Z='// ---- running it ----\n'
if A in s: s=s[:s.index(A)]+s[s.index(Z):]
s=s.replace(Z,js+Z,1); open(p,'w').write(s)
