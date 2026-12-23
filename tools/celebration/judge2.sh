# judge2.sh id dir : the pictures a buyer judge gets
I=$1; D=$2; mkdir -p $D; cd /home/user/Timing_TT; J='"wc":"'$I'","js":"$(`n0`).textContent=`탁구왕민트`"'
f(){ timeout 118 node /tmp/w/film.mjs "$1" 2>&1 | grep ERR; }
f '{"out":"'$D'/A-0.0-1.4s.jpg","w":640,"h":360,"t0":0,"t1":1.4,"step":0.1,"cols":3,'"$J"'}' &
f '{"out":"'$D'/B-1.5-2.9s.jpg","w":640,"h":360,"t0":1.5,"t1":2.9,"step":0.1,"cols":3,'"$J"'}' &
f '{"out":"'$D'/C-3.0-4.1s.jpg","w":640,"h":360,"t0":3.0,"t1":4.1,"step":0.1,"cols":3,'"$J"'}' &
f '{"out":"'$D'/large.jpg","w":1280,"h":720,"t0":1.38,"t1":3.88,"step":1.25,"cols":1,'"$J"'}' &
f '{"out":"'$D'/phone-portrait.jpg","w":390,"h":844,"t0":0.4,"t1":3.8,"step":0.48,"cols":4,"kit":"basic-blue",'"$J"'}' &
wait; rm -rf $D/*.d
