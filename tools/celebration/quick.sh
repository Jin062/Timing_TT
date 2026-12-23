cd /home/user/Timing_TT
J='"js":"$(`n0`).textContent=`탁구왕민트`"'
timeout 110 node /tmp/w/film.mjs '{"out":"/tmp/w/f1.jpg","w":640,"h":360,"t0":0,"t1":1.5,"step":0.13,"cols":4,'$J'}' &
timeout 110 node /tmp/w/film.mjs '{"out":"/tmp/w/f2.jpg","w":640,"h":360,"t0":1.6,"t1":2.8,"step":0.1,"cols":4,'$J'}' &
timeout 110 node /tmp/w/film.mjs '{"out":"/tmp/w/f3.jpg","w":640,"h":360,"t0":2.72,"t1":3.9,"step":0.075,"cols":4,'$J'}' &
wait
