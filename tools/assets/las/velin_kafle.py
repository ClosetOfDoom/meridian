# VELIN: uklad atlasu wspolny dla velin_atlas.py i velin_rosliny.py (u0, v0, u1, v1; v w gore)
a, m, b, n, c, d = .375, .5, .625, .75, .875, .9375
KAFLE = {'kora_s': (0, 0, .125, 1), 'kora_b': (.125, 0, .25, 1), 'osad': (.25, 0, .375, 1),
 'skrzyp': (a, .5, m, 1), 'cyprys': (m, .75, n, 1), 'rozeta': (n, .75, 1, 1), 'wrzos': (m, .5, n, .75), 'paproc': (n, .5, c, .75), 'cegly': (c, .5, 1, .75),
 'welnianka': (a, .25, m, .5), 'torf': (m, .25, n, .5), 'wrzosiec': (n, .25, 1, .5), 'zwir': (a, 0, b, .25), 'krzak': (b, 0, c, .25),
 'dzwonek': (c, .125, 1, .25), 'blady': (c, .0625, d, .125), 'sloje': (d, .0625, 1, .125), 'zdzblo': (c, 0, d, .0625), 'zloto': (d, 0, 1, .0625)}
