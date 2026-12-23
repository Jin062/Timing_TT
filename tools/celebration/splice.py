import json,re
p='/home/user/Timing_TT/public/index.html'; s=open(p).read(); m=json.load(open('/tmp/w/mc.json'))
js=open('/tmp/w/wc.js').read().replace('/*SETS*/',open('/tmp/w/sets.js').read().replace('/*WALL*/',open('/tmp/w/wall.js').read()))
for n in('flip','kick','moon','wall'):
    m=json.load(open('/tmp/w/mc.json' if n=='flip' else f'/tmp/w/mc_{n}.json')); js=js.replace(f'/*MOC {n}*/null',"{fps:%d,cut:%s,n:%d,w:%d,d:'%s'}"%(m['fps'],m['cut'],m['n'],m['w'],m['d']))
A='// ---- bought win celebrations ----\n'; Z='// ---- running it ----\n'
if A in s: s=s[:s.index(A)]+s[s.index(Z):]
s=s.replace(Z,js+Z,1); open(p,'w').write(s)
