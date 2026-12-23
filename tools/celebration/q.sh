# q.sh id [w h] : three strips of one celebration
J='"js":"$(`n0`).textContent=`탁구왕민트`"'; I=$1; W=${2:-640}; H=${3:-360}; C=${4:-4}
f(){ timeout 115 node /tmp/w/film.mjs '{"out":"/tmp/w/'$I$4'.jpg","w":'$W',"h":'$H',"wc":"'$I'","t0":'$1',"t1":'$2',"step":'$3',"cols":'$C','$J'}'; }
f 0 1.45 0.13 1 & f 1.5 2.7 0.11 2 & f 2.8 4.1 0.115 3 & wait
