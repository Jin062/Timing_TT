"""Body and face recipes. Names, faces and kits are invented; none of them is modelled on a real player."""
M = 'macrodetails/'


def person(muscle=.45, weight=0., tall=.35, asian=1., ideal=.55, old=0., female=False, **face):
    """muscle 0..1 (average to strong), weight -1..1 (thin to heavy), tall -1..1, old 0..1; the rest are face targets, folder__name"""
    sex = 'female' if female else 'male'
    r = {}

    def add(k, w):
        if abs(w) > 1e-3:
            r[k] = r.get(k, 0) + w
    ms = (('averagemuscle', 1 - muscle), ('maxmuscle', muscle))
    ws = (('averageweight', 1 - abs(weight)), ('maxweight' if weight > 0 else 'minweight', abs(weight)))
    for age, a in (('young', 1 - old), ('old', old)):
        add(f'{M}asian-{sex}-{age}', asian * a)
        add(f'{M}caucasian-{sex}-{age}', (1 - asian) * a)
        for m, i in ms:
            for w, j in ws:
                k = a * i * j
                add(f'{M}universal-{sex}-{age}-{m}-{w}', k)
                add(f'{M}proportions/{sex}-{age}-{m}-{w}-idealproportions', ideal * k)
                add(f'{M}height/{sex}-{age}-{m}-{w}-{"max" if tall > 0 else "min"}height', abs(tall) * k)
    for k, w in face.items():
        folder, t = k.split('__')
        t = t.replace('_', '-')
        if folder in ('eyes', 'cheek'):
            r[f'{folder}/l-{t}'] = r[f'{folder}/r-{t}'] = w
        else:
            r[f'{folder}/{t}'] = w
    return r


GREY, WHITE, BLACK = (.17, .165, .16), (.52, .51, .49), (.018, .014, .013)
# style: short, buzz, bald, bob, perm, ponytail.  wear: band, glasses, shades, cap, capback, visor.  stache, lines: 0..1
RECIPES = {
    'jun': dict(shape=person(.42, 0, .3, 1., eyes__eye_scale_incr=.35, eyes__eye_height2_incr=.3, chin__chin_triangle=.35, chin__chin_width_decr=.3,
                             nose__nose_scale_horiz_decr=.25, nose__nose_greek_incr=.25, head__head_oval=.4, cheek__cheek_volume_decr=.25, mouth__mouth_angles_up=.2),
                fit=.8, skin=(.80, .575, .44), hair_color=BLACK, seed=7, brow=1., wear=('band',)),
    'kai': dict(shape=person(.75, 0, .55, .55, eyes__eye_scale_incr=.2, chin__chin_width_incr=.25, chin__chin_prominent_incr=.25, nose__nose_greek_incr=.45,
                             nose__nose_scale_vert_incr=.15, head__head_rectangular=.35, cheek__cheek_bones_incr=.35, cheek__cheek_volume_decr=.35),
                fit=.75, skin=(.66, .43, .31), hair_color=(.055, .030, .017), seed=21, part=-1, fringe=.72, brow=1.2),
    'uncle': dict(shape=person(.2, .75, -.1, 1., .1, .45, head__head_round=.5, cheek__cheek_volume_incr=.5, nose__nose_volume_incr=.4, chin__chin_width_incr=.4, neck__neck_double_incr=.5, stomach__stomach_pregnant_incr=.42),
                  fit=.9, skin=(.72, .49, .36), hair_color=(.028, .025, .023), seed=5, fringe=.55, brow=1.4, stache=.9, lines=.5),
    'granny': dict(shape=person(.0, .25, -.55, 1., .1, .92, True, head__head_round=.4, cheek__cheek_volume_incr=.3, eyes__eye_scale_incr=.15, mouth__mouth_angles_up=.5),
                   fit=1., skin=(.78, .57, .45), hair_color=WHITE, seed=9, brow=.7, style='perm', wear=('visor',), wear_color=(.42, .16, .40), lines=1., lips=.5),
    'office': dict(shape=person(.05, .1, .25, 1., .3, .15, head__head_rectangular=.3, chin__chin_height_incr=.2, nose__nose_scale_vert_incr=.2),
                   fit=.8, skin=(.80, .58, .45), hair_color=BLACK, seed=33, part=-1, fringe=.8, brow=1., wear=('glasses',), lines=.2),
    'student': dict(shape=person(.05, -.45, .15, 1., .5, eyes__eye_scale_incr=.4, chin__chin_triangle=.5, head__head_oval=.3, cheek__cheek_volume_decr=.2),
                    fit=1.2, skin=(.83, .61, .48), hair_color=(.10, .055, .03), seed=12, fringe=1.1, brow=.9, wear=('capback',), wear_color=(.05, .055, .07)),
    'secretary': dict(shape=person(.1, .15, -.05, 1., .4, .25, True, head__head_oval=.4, eyes__eye_scale_incr=.3, chin__chin_triangle=.3),
                      fit=.7, skin=(.82, .60, .48), hair_color=(.030, .018, .013), seed=14, brow=.75, style='bob', wear=('glasses',), lips=.8),
    'boss': dict(shape=person(.35, .85, .1, .9, .1, .4, head__head_square=.5, cheek__cheek_volume_incr=.4, chin__chin_width_incr=.5, nose__nose_width2_incr=.4, stomach__stomach_pregnant_incr=.35),
                 fit=.8, skin=(.70, .47, .34), hair_color=BLACK, seed=41, style='buzz', brow=1.5, stache=1., lines=.4),
    'grandpa': dict(shape=person(.05, -.25, -.1, 1., .2, 1., head__head_oval=.3, nose__nose_hump_incr=.3),
                    fit=1., skin=(.74, .53, .41), hair_color=WHITE, seed=3, style='bald', brow=1.5, stache=.8, wear=('glasses',), lines=1.),
    'coach': dict(shape=person(.6, .2, .35, .85, .5, .35, head__head_rectangular=.4, chin__chin_prominent_incr=.3, cheek__cheek_bones_incr=.3),
                  fit=.8, skin=(.68, .45, .32), hair_color=(.03, .028, .027), seed=17, style='buzz', brow=1.3, wear=('cap',), wear_color=(.02, .035, .12), lines=.4),
    'ace': dict(shape=person(.4, -.2, .2, 1., .7, 0, True, eyes__eye_scale_incr=.4, chin__chin_triangle=.4, head__head_oval=.4),
                fit=.6, skin=(.83, .61, .48), hair_color=BLACK, seed=26, brow=.8, style='bob', lips=.6),
    'loop': dict(shape=person(.55, 0., .3, .85, .6, .08, True, cheek__cheek_bones_incr=.35, eyes__eye_corner2_up=.4, chin__chin_width_decr=.2),
                 fit=.6, skin=(.74, .51, .38), hair_color=(.045, .022, .013), seed=28, brow=.9, style='ponytail', wear=('band',), lips=.7),
    'pro': dict(shape=person(.9, -.05, .5, .8, .8, 0, head__head_diamond=.4, cheek__cheek_bones_incr=.5, chin__chin_prominent_incr=.35, eyes__eye_scale_decr=.1, nose__nose_greek_incr=.3),
                fit=.55, skin=(.74, .52, .39), hair_color=BLACK, seed=52, style='buzz', brow=1.25, wear=('band',)),
}

# the haircuts of the web game's character screen, for the two players a person can be (jun, ace)
HAIRCUTS = {
    'short': dict(style='short', fringe=1., part=1), 'buzz': dict(style='buzz'), 'twoblock': dict(style='twoblock', fringe=1.05, part=-1), 'part': dict(style='short', fringe=.72, part=-1, seed=33),
    'pony': dict(style='ponytail'), 'bun': dict(style='bun'), 'bob': dict(style='bob'), 'bald': dict(style='bald'),
}
for _h in HAIRCUTS.values():
    _h['wear'] = ('band',)
