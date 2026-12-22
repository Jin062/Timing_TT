"""Body and face recipes. Names, faces and kits are invented; none of them is modelled on a real player."""
M = 'macrodetails/'


def male(muscle=.45, tall=.35, asian=1., ideal=.55, **face):
    r = {M + 'asian-male-young': asian, M + 'caucasian-male-young': 1 - asian,
         M + 'universal-male-young-averagemuscle-averageweight': 1 - muscle, M + 'universal-male-young-maxmuscle-averageweight': muscle,
         M + 'proportions/male-young-averagemuscle-averageweight-idealproportions': ideal * (1 - muscle),
         M + 'proportions/male-young-maxmuscle-averageweight-idealproportions': ideal * muscle,
         M + 'height/male-young-averagemuscle-averageweight-maxheight': tall}
    for k, w in face.items():
        folder, t = k.split('__')
        t = t.replace('_', '-')
        if folder == 'eyes':
            r[f'eyes/l-{t}'] = r[f'eyes/r-{t}'] = w
        elif folder == 'cheek':
            r[f'cheek/l-{t}'] = r[f'cheek/r-{t}'] = w
        else:
            r[f'{folder}/{t}'] = w
    return r


RECIPES = {
    'jun': dict(shape=male(.42, .3, 1., eyes__eye_scale_incr=.35, eyes__eye_height2_incr=.3, chin__chin_triangle=.35, chin__chin_width_decr=.3,
                           nose__nose_scale_horiz_decr=.25, nose__nose_greek_incr=.25, head__head_oval=.4, cheek__cheek_volume_decr=.25, mouth__mouth_angles_up=.2),
                fit=.8, skin=(.80, .575, .44), hair_color=(.018, .014, .013), seed=7, brow=1.),
    'kai': dict(shape=male(.75, .55, .55, eyes__eye_scale_incr=.2, chin__chin_width_incr=.25, chin__chin_prominent_incr=.25, nose__nose_greek_incr=.45,
                           nose__nose_scale_vert_incr=.15, head__head_rectangular=.35, cheek__cheek_bones_incr=.35, cheek__cheek_volume_decr=.35),
                fit=.75, skin=(.66, .43, .31), hair_color=(.055, .030, .017), seed=21, part=-1, fringe=.72, brow=1.2),
}
