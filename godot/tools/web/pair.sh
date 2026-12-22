#!/bin/bash
# pair.sh name [bodies] : draws the new models at the frames the tracer photographed; sheets /tmp/ath/pair_<name>_k.jpg
NM=$1; WH=${2:-jun,kai}
NN=$(python3 -c "import json;print(','.join(str(x[0]) for x in json.load(open('/tmp/w/pics_$NM.json'))))")
[ -n "$FAST" ] && NN=-
. /tmp/nixenv.sh; cd /home/user/Timing_TT/godot; timeout 115 bash -c '. /tmp/nixenv.sh; gdx --path . "$@"' _ res://lab/pair.tscn -- /tmp/w/trace_$NM.json "$NN" $WH $NM > /tmp/pair_$NM.log 2>&1; grep -E "mean|SCRIPT|at:" /tmp/pair_$NM.log | grep -v gl_man
python3 - $NM <<'P'
import sys,json; from PIL import Image,ImageDraw
M=sys.argv[1]; L=json.load(open(f'/tmp/w/pics_{M}.json')); c=6; q=12
for s in range(0,len(L),q):
    im=Image.new('RGB',(320*c,1280))
    for i,(k,t) in enumerate(L[s:s+q]):
        for j,p in enumerate('on'):
            try: im.paste(Image.open(f'/tmp/ath/{p}_{M}_{k}.jpg').resize((320,320)),(320*(i%c),640*(i//c)+320*j))
            except Exception: pass
        ImageDraw.Draw(im).text((320*(i%c)+6,640*(i//c)+6),f'{k} {t}',fill='white')
    im.save(f'/tmp/ath/pair_{M}_{s//q}.jpg',quality=86)
P
