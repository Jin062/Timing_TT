"""Puts the hand-written, faster versions of a few functions (fast.gd) in place of the converted ones."""
import re, sys
p, f = sys.argv[1], sys.argv[2]
s, q = open(p).read(), open(f).read()
for n in re.findall(r'^func (\w+)\(', q, re.M):
    s = re.sub(r'^func %s\(.*?(?=^func |^static |\Z)' % n, '', s, count=1, flags=re.M | re.S)
open(p, 'w').write(s.rstrip() + '\n\n\n' + q)
