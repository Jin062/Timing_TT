# judge sheets: j3.sh outdir entrance
D=$1; E=$2; rm -rf $D; mkdir -p $D; S(){ python3 -c "import json,sys;a,b,s=map(float,sys.argv[1:]);n=int((b-a)/s+1.001);print(json.dumps([round(a+i*s,3) for i in range(n)]))" $1 $2 $3; }
f(){ timeout 110 node /tmp/w/efilm.mjs "$1" 2>&1 | grep -E "ERR|rror:"; }
f '{"ent":"'$E'","out":"'$D'/1-0.10-1.90s.jpg","ts":'"$(S .1 1.9 .15)"',"cols":4}' &
f '{"ent":"'$E'","out":"'$D'/2-1.90-2.66s.jpg","ts":'"$(S 1.9 2.66 .05)"',"cols":4}' &
f '{"ent":"'$E'","out":"'$D'/3-2.70-3.80s.jpg","ts":'"$(S 2.7 3.8 .1)"',"cols":4}' & wait
f '{"ent":"'$E'","out":"'$D'/4-full-size.jpg","ts":[0.7,1.92,2.1,2.3,2.8,3.6],"cols":2,"w":1120,"h":630}' &
f '{"ent":"'$E'","out":"'$D'/5-phone-portrait.jpg","ts":[0.6,1.3,1.8,2.1,2.35,2.8,3.6],"cols":7,"w":390,"h":844,"kit":"basic-blue"}' &
f '{"ent":"'$E'","out":"'$D'/6-other-uniform-lefty.jpg","ts":[0.7,1.5,1.95,2.1,2.3,2.7,2.9,3.6],"cols":4,"kit":"g-u-ronin","js":"players[0].setGearHand(true)"}' & wait
rm -rf $D/*.d; ls $D
