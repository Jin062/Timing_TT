cd /tmp/w; python3 tt.py | grep reach; python3 tsplice.py
B='renderer.setClearColor(0x8899aa,1); window.__oc=enCam; enCam=function(W,tall,cam=camera){ const P=W.mc.P||{x:0,z:0}; const p=W.pl.root.position; const s=SIDE; cam.fov=30; cam.updateProjectionMatrix(); cam.position.set(p.x+(s?4.2:0),1.0,p.z+(s?0:4.6)); cam.lookAt(p.x,.8,p.z); }'
for s in 0 1; do node efilm.mjs "$(python3 - "$1" "$2" "$s" "$B" <<'P'
import sys,json; e,ts,s,b=sys.argv[1:]; print(json.dumps(dict(ent=e,ts=json.loads(ts),cols=10,w=240,h=330,out='/tmp/w/out/leg%s.jpg'%s,js=b.replace('SIDE',s))))
P
)" | grep -E "ERR|rror" | grep -v TUNNEL; done; ffmpeg -y -v error -i out/leg0.jpg -i out/leg1.jpg -filter_complex vstack out/leg.jpg
