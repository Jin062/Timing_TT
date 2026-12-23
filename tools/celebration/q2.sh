# q2.sh id : one 6-wide sheet of the whole thing (two films at once)
J='"js":"$(`n0`).textContent=`탁구왕민트`"'; I=$1
f(){ timeout 110 node /tmp/w/film.mjs '{"out":"/tmp/w/'$I$3'.jpg","w":560,"h":315,"wc":"'$I'","t0":'$1',"t1":'$2',"step":0.12,"cols":4,'"$J"'}' 2>&1 | grep -A3 ERR; }
f 0 1.92 1 & f 2.04 3.96 2 & wait; ffmpeg -y -v error -i /tmp/w/${I}1.jpg -i /tmp/w/${I}2.jpg -filter_complex "vstack,scale=1900:-1" -q:v 3 /tmp/w/${I}_all.jpg
