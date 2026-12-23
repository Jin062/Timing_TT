set -e; cd /tmp/w && python3 ent.py > ent.log 2>&1 || { tail -4 ent.log; exit 1; }; tail -1 ent.log | cut -c1-200; python3 ensplice.py; set +e; X="$1"
f(){ timeout 58 node /tmp/w/efilm.mjs "$1" 2>&1 | grep -E "ERR|PAGE.*(rror|warn)" | grep -v "GPU stall\|Failed to load" | cut -c1-600; }
f '{"out":"/tmp/w/out/a.jpg","ts":[0.45,1.2,1.38,1.55,1.7,1.78,1.86,1.95,2.04],"cols":3'"$X"'}' & 
f '{"out":"/tmp/w/out/b.jpg","ts":[2.0,2.15,2.3,2.45,2.5,2.55,2.6,2.65,2.7,2.78,2.86,2.92,3.0,3.3,3.45,3.55,3.7,4.0],"cols":3'"$X"'}' &
f '{"out":"/tmp/w/out/big.jpg","ts":[2.58,3.9],"cols":1,"w":1280,"h":720'"$X"'}' & wait
