D=$1; mkdir -p $D; cd /home/user/Timing_TT
f(){ timeout 118 node /tmp/w/film.mjs "$1" 2>&1 | grep -v "^$"; }
f '{"out":"'$D'/A-flip-0.0-1.6s.jpg","w":640,"h":360,"t0":0,"t1":1.6,"step":0.1,"js":"$(`n0`).textContent=`탁구왕민트`","cols":3}' &
f '{"out":"'$D'/B-catch-and-pose-1.6-4.0s.jpg","w":640,"h":360,"t0":1.6,"t1":4.0,"step":0.12,"js":"$(`n0`).textContent=`탁구왕민트`","cols":3}' &
f '{"out":"'$D'/default-win-scene.jpg","w":640,"h":360,"t0":0.1,"t1":2.8,"step":0.3,"js":"$(`n0`).textContent=`탁구왕민트`","cols":3,"wc":null}' &
wait
f '{"out":"'$D'/full.jpg","w":1280,"h":720,"t0":0.9,"t1":3.6,"step":0.9,"js":"$(`n0`).textContent=`탁구왕민트`","cols":1}' &
f '{"out":"'$D'/portrait-blue.jpg","w":390,"h":844,"t0":0.4,"t1":3.7,"step":0.47,"js":"$(`n0`).textContent=`탁구왕민트`","cols":4,"kit":"basic-blue"}' &
f '{"out":"'$D'/other-kit-ronin.jpg","w":640,"h":360,"t0":0.4,"t1":3.7,"step":0.41,"js":"$(`n0`).textContent=`탁구왕민트`","cols":3,"kit":"g-u-ronin","venue":"roof"}' &
wait; rm -rf $D/*.d; ls -la $D
