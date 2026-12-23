cd /tmp/w && python3 ent.py | tail -1 | cut -c1-140; python3 /tmp/w/ensplice.py; X="$1"
f(){ timeout 58 node /tmp/w/efilm.mjs "$1" 2>&1 | grep -E "ERR|PAGE.*(rror|warn)" | grep -v "GPU stall\|Failed to load" | cut -c1-600; }
f '{"out":"/tmp/w/out/a.jpg","ts":[0.05,0.3,0.45,0.6,0.9,1.2,1.38,1.6,1.8,2.0,2.12,2.4],"cols":3'"$X"'}' & 
f '{"out":"/tmp/w/out/b.jpg","ts":[2.65,2.8,2.95,3.05,3.15,3.25,3.4,3.6,3.66,3.72,3.8,4.2],"cols":3'"$X"'}' &
f '{"out":"/tmp/w/out/big.jpg","ts":[3.45,4.1],"cols":1,"w":1280,"h":720'"$X"'}' & wait
