# NEMEA: uklad atlasu 2560x2048 (stary kwadrat 2048 zajmuje u 0..0.8, pas nemea_pas_atlas.py u 0.8..1); u0, v0, u1, v1, v w gore
_S = {'kora_o': (0, 0, .125, 1), 'kora_s': (.125, 0, .25, 1), 'o1': (.25, .75, .5, 1), 'o2': (.5, .75, .75, 1), 'oG': (.75, .75, 1, 1), 's1': (.25, .5, .5, .75), 's2': (.5, .5, .75, .75), 'sG': (.75, .5, 1, .75),
 'paproc': (.25, .25, .375, .5), 'palma': (.375, .25, .5, .5), 'banan': (.5, .25, .625, .5), 'szeroki': (.625, .25, .75, .5), 'dlon': (.75, .25, 1, .5), 'pnacze1': (.25, 0, .3125, .25), 'pnacze2': (.3125, 0, .375, .25),
 'broda': (.375, 0, .4375, .25), 'sznur': (.4375, 0, .5, .25), 'sciolka': (.5, 0, .75, .25), 'runo': (.75, 0, 1, .25)}
KAFLE = {k: (a * .8, b, c * .8, d) for k, (a, b, c, d) in _S.items()}
KAFLE.update({'kora_b': (.8, 0, .9, 1), 'trzcina': (.9, .5, 1, 1), 'lilia': (.9, .375, 1, .5), 'kwiat': (.9, .25, 1, .375), 'relief': (.9, .125, 1, .25), 'cegly': (.9, 0, 1, .125), 'swiatlo': (.547, .36, .553, .40)})   # swiatlo: gladki srodek liscia 'szeroki' (barwe daje wierzcholek)
