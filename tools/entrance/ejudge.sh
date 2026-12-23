D=$1; mkdir -p $D; S(){ python3 -c "import json,sys;a,b,s=map(float,sys.argv[1:]);n=int((b-a)/s+1.001);print(json.dumps([round(a+i*s,3) for i in range(n)]))" $1 $2 $3; }
f(){ timeout 100 node /tmp/w/efilm.mjs "$1" 2>&1 | grep -E "ERR|rror:"; }
f '{"out":"'$D'/1-walk-out-0.05-1.55s.jpg","ts":'"$(S 0.05 1.55 .1)"',"cols":3}' &
f '{"out":"'$D'/2-smash-to-end-1.65-3.85s.jpg","ts":'"$(S 1.65 3.85 .1)"',"cols":3}' &
f '{"out":"'$D'/3-full-size.jpg","ts":[0.5,1.4,2.4,3.6],"cols":1,"w":1280,"h":720}' &
wait
f '{"out":"'$D'/4-phone-portrait.jpg","ts":[0.3,0.85,1.3,1.5,1.95,2.33,2.38,3.6],"cols":4,"w":390,"h":844,"kit":"basic-blue"}' &
f '{"out":"'$D'/5-other-kit.jpg","ts":[0.4,0.9,1.4,2.0,2.33,2.38,2.45,2.85,3.6],"cols":3,"kit":"g-u-ronin"}' &
wait; rm -rf $D/*.d; ls $D
