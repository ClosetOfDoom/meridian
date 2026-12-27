"""Tekstury drapieżnika liczone na teksel z map wypalonych w Blenderze (położenie spoczynkowe, normalne, AO). Czyste numpy.
Układ osi jak w predator_shape: x lewa, f przód, z góra."""
import numpy as np
import predator_shape as S
sm, V = S.sm, S.V
def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
_perm = np.random.RandomState(5).permutation(256); _perm = np.concatenate([_perm] * 3); _g = np.random.RandomState(6).rand(256) * 2 - 1
def noise(p):
    """gładki szum wartości w 3D, -1..1"""
    i = np.floor(p).astype(int); f = p - i; f = f * f * f * (f * (f * 6 - 15) + 10); i &= 255; r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                r = r + w * _g[_perm[_perm[_perm[(i[..., 0] + dx) & 255] + ((i[..., 1] + dy) & 255)] + ((i[..., 2] + dz) & 255)]]
    return r
def fbm(p, o=4): return sum(noise(p * 2 ** k + 17.3 * k) / 2 ** k for k in range(o)) / 1.6
def mix(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[..., None]
C = {k: lin(srgb(v)) for k, v in dict(grzbiet='#2b1b33', bok='#6d2f2a', bok2='#9a4a2c', brzuch='#b98a66', lapa='#1f1829', pysk='#3a2130', warga='#1a1018', paszcza='#6d1f3a',
     jezyk='#b04358', kosc='#efe2c4', kosc2='#a98c66', pazur='#1f1a26', grzywa='#1b1630', grzywa2='#47244a', kraw='#c4602f', turkus='#2ff0cc', bursztyn='#ffae2a', ucho='#7a3440').items()}
TEAL, AMBER = np.array([.05, .95, .78]), np.array([1., .34, .06])      # świecenie: znaki liściowe / paszcza i oczy
def seg(p, a, b): ba = b - a; t = np.clip((p - a) @ ba / (ba @ ba), 0, 1); return np.linalg.norm(p - a - t[..., None] * ba, axis=-1)
def fur(p, n):
    """wysokość włosa: pasma wydłużone do tyłu na tułowiu i w dół na nogach"""
    leg = 1 - sm(1.9, 2.7, p[..., 2]); d = np.stack([leg * 0, -(1 - leg) - .15 * leg, -.25 * (1 - leg) - leg], -1); d /= np.linalg.norm(d, axis=-1)[..., None]
    t = np.cross(n, d); t /= np.linalg.norm(t, axis=-1)[..., None] + 1e-6
    q = np.stack([(p * d).sum(-1) * 3.2, (p * t).sum(-1) * 26 + 2.2 * noise(p * 2.1), (p * n).sum(-1) * 6], -1)
    return .6 * noise(q) + .4 * noise(q * np.array([1.8, 2.1, 1]) + 9)
def cells(p):
    """odległość do najbliższej losowej plamki (komórki 1x1x1)"""
    ci = np.floor(p); best = np.full(p.shape[:-1], 9.)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                q = ci + np.array([dx, dy, dz]); r = np.stack([np.sin(q @ np.array(a)) * 43758.5453 % 1 for a in ((127.1, 311.7, 74.7), (269.5, 183.3, 246.1), (113.5, 271.9, 124.6))], -1)
                best = np.minimum(best, np.linalg.norm(p - q - .2 - .6 * r, axis=-1))
    return best
def body(p, n, ao, tag):
    """p: położenie spoczynkowe (x>=0), n normalna, ao 0..1, tag 0 tułów/nogi/ogon, 1 głowa, 2 żuchwa -> kolor lin, szorstkość, świecenie rgb, wysokość reliefu"""
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.3); w2 = fbm(p * 3.1 + 5); up = n[..., 2]
    # wysokość względem tułowia: 0 brzuch, 1 grzbiet
    lo = np.interp(f, [-6.6, -2.6, -1, 0, 1.2, 2, 3], [2.3, 2.8, 2.75, 2.5, 2.0, 2.4, 3.6]); hi = np.interp(f, [-6.6, -2.6, -1, 0, 1.2, 2, 3], [2.8, 3.95, 4.15, 4.1, 4.4, 4.6, 5.1])
    h = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    c = mix(np.broadcast_to(C['bok'], p.shape), C['bok2'], sm(-.6, .7, w + .5 - h))
    c = mix(c, C['brzuch'], (1 - sm(.02, .34, h + .12 * w)) * sm(1.5, 2.2, z + .2 * w) * (1 - .55 * sm(.35, .75, x)))
    leg = 1 - sm(1.2, 2.1, z + .15 * w); c = mix(c, C['lapa'], leg * .95); c = mix(c, C['grzbiet'], sm(.62, .92, h + .16 * w))
    tail = 1 - sm(-4.4, -2.9, f); c = mix(c, C['grzbiet'], tail * .85)
    # pręgi liściowe: łuki od grzbietu w dół boku; w środku każdej świeci żyła z odgałęzieniami jak nerwy liścia
    ph = f * 1.55 + .55 * (1 - np.clip(h, 0, 1)) ** 1.5 + .32 * w; k = np.abs((ph % 1) - .5) * 2; odd = np.floor(ph) % 2
    reach = sm(.18 + .3 * odd, .55 + .2 * odd, h + .1 * w2); trunk = sm(-2.7, -2.0, f) * (1 - sm(2.2, 2.9, f)); wid = .1 + .34 * reach * np.clip(h, 0, 1)
    c = mix(c, C['grzbiet'] * .8, sm(1 - wid - .12, 1 - wid * .55, k) * reach * trunk * .92)
    vein = sm(1 - .16 * reach, 1 - .05 * reach, k) * reach * trunk * sm(.2, .4, h) * (1 - sm(.93, 1.05, h))
    br = np.abs(((h * 6.5 + (k - 1) * 2.2) % 1) - .5) * 2; twig = sm(.8, .95, br) * sm(.5, .72, k) * reach * trunk * sm(.25, .45, h) * (1 - sm(.8, .95, h)) * .7
    # plamki świetlne na udzie, łopatce i ogonie
    best = cells(p * 2.6); zone = 1 - sm(.4, .72, seg(p, V(.75, -1.95, 3.25), V(.85, -1.5, 2.3))); zone = np.maximum(zone, 1 - sm(.3, .6, seg(p, V(.75, 1.5, 3.4), V(.9, 1.35, 2.5)))); zone = np.maximum(zone, tail * sm(.05, .2, up + .3) * .9)
    c = mix(c, C['grzbiet'] * .8, (1 - sm(.24, .4, best)) * zone * .75); glow = np.clip(vein + twig * .55 + (1 - sm(.13, .24, best)) * zone, 0, 1)
    hd = sm(2.9, 3.3, f); mask, lip, mouth, nose = (np.zeros_like(x) for _ in range(4))
    if tag == 1:     # głowa: ciemna maska wokół oczu i na nosie, jasne policzki, świecące łzy
        c = mix(c, C['bok'], hd * .8); e = np.linalg.norm((p - S.EYE[0]) * [1, .8, 1], axis=-1); q = p + .08 * w2[..., None]
        cheek = (1 - sm(.12, .34, seg(q, V(.62, 3.75, 4.42), V(.7, 3.2, 4.3)))) * .9; c = mix(c, C['bok2'], hd * cheek); chin = 1 - sm(4.06, 4.22, z + .08 * w); c = mix(c, C['brzuch'], hd * chin * .8)
        mask = np.clip(np.maximum.reduce([1 - sm(.16, .4, e + .06 * w2), sm(4.62, 4.86, z + .06 * w), sm(3.95, 4.25, f + .1 * w2)]) - .75 * cheek, 0, 1) * (1 - .8 * chin); c = mix(c, C['pysk'] * .8, hd * mask * .9)
        nose = (1 - sm(.13, .2, x)) * sm(4.74, 4.82, f) * sm(4.34, 4.42, z); c = mix(c, C['warga'] * .6, nose)
        tear = np.maximum(1 - sm(.02, .055, seg(p, V(.4, 4.12, 4.46), V(.34, 4.52, 4.4))), 1 - sm(.018, .05, seg(p, V(.55, 3.86, 4.62), V(.66, 3.3, 4.62)))); glow = np.maximum(glow * (1 - hd), tear * hd * .9)
        mouth = sm(3.3, 3.5, f) * (1 - sm(-.72, -.45, up)) * (1 - sm(4.05, 4.16, z)) * (1 - sm(.27, .36, x)); lip = sm(3.45, 3.6, f) * (1 - sm(3.98, 4.12, z - .02 * w)) * (1 - mouth)
    if tag == 2:
        c = mix(np.broadcast_to(C['brzuch'], p.shape) * .8, C['bok2'], sm(3.8, 3.95, z)); mouth = sm(.35, .62, up); lip = sm(.02, .25, up) * (1 - mouth); glow = glow * 0
    c = mix(c, C['warga'], lip * .9); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.1, .17, x)))
    hot = mouth * (1 - sm(3.5, 4.35, f)) * .8 + mouth * .1
    fr = fur(p, n); wr = fbm(p * np.array([2, 5, 5])); furk = (1 - mouth) * (1 - .8 * mask) * (1 - .5 * leg) * (1 - nose)
    c = c * (1 + .2 * fr * furk + .14 * w2)[..., None] * (.42 + .58 * ao ** 1.15)[..., None]; c = mix(c, c * .6, glow * .4); c = mix(c, C['turkus'] * .55, glow * .75)
    rough = .74 + .1 * fr - .12 * leg - .42 * mouth - .32 * lip - .42 * nose + .06 * w
    return c, np.clip(rough, .2, .95), glow[..., None] * TEAL + hot[..., None] * AMBER * .8, fr * furk * .5 + wr * .25
def strip(kind, u, v):
    """dodatki: wzór z współrzędnych u,v prostokąta w pasku atlasu"""
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .62
    if kind in ('blade', 'frill', 'brow'):
        base = mix(one * C['grzywa'], C['grzywa2'], sm(.1, .7, v + .15 * nz)); c = mix(base, C['kraw'], sm(.55, 1, e + .1 * nz) * sm(.12, .4, v) * .85 * (kind != 'frill'))
        rib = 1 - sm(.03, .1, np.abs(u - .5) * (1.2 - .5 * v)); br = np.abs(((v * 6 - e * 1.5) % 1) - .5) * 2
        gl = rib * sm(.08, .3, v) * (1 - sm(.8, .98, v)) * .85 + sm(.86, .96, br) * (1 - sm(.35, .75, e)) * sm(.2, .4, v) * .5; tip = sm(.8, .97, v + .04 * nz)
        if kind == 'frill': c = mix(base, C['turkus'] * .5, sm(.35, .95, v) * .7); gl = np.clip(gl + sm(.45, 1, v) * (.35 + .4 * sm(.4, .9, e)), 0, 1); tip = tip * 0
        if kind == 'brow': c = mix(one * C['kosc2'] * .32, C['kosc2'], sm(.3, 1, v + .2 * nz)) * (1 + .3 * noise(np.stack([v * 16, u * 2, z0], -1)))[..., None]; gl = gl * 0; tip = tip * 0; ro = ro * .7
        c = mix(c, C['kosc'] * .8, tip * .75) * (.55 + .45 * sm(0, .28, v))[..., None] * (1 + .18 * st)[..., None]; c = mix(c, C['turkus'] * .55, gl * .7); em = gl[..., None] * TEAL; ht = ht + (1 - e) * .5
    elif kind == 'toe':      # u obiega palec od spodu: opuszki u 0 i 1
        c = mix(one * C['lapa'], C['grzbiet'], .5 + nz) * (1 + .22 * st)[..., None]; pad = np.exp(-u ** 2 / .004) + np.exp(-(1 - u) ** 2 / .004); c = mix(c, C['warga'], pad * .8) * (.6 + .4 * sm(0, .4, v))[..., None]
    elif kind == 'ear':
        c = mix(one * C['grzbiet'], C['ucho'], (1 - sm(.3, .75, e)) * sm(.05, .3, v)) * (1 + .2 * st)[..., None]; c = mix(c, C['kraw'], sm(.75, .95, e) * .5); em = ((1 - sm(.02, .07, np.abs(e - .3))) * sm(.15, .4, v) * (1 - sm(.6, .85, v)) * .6)[..., None] * TEAL
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; a = np.arctan2(v - .5, u - .5); dv = np.abs(v - .5) * 2; slit = np.abs(u - .5) * 2 / (.2 * np.sqrt(np.clip(1 - (dv / .74) ** 2, .003, 1))); pup = (1 - sm(.7, 1.05, slit)) * (dv < .74); iris = 1 - sm(.74, .82, r)
        c = mix(one * C['warga'] * .5, C['bursztyn'] * (.7 + .5 * noise(np.stack([a * 9, r * 3, z0], -1)))[..., None], iris); c = mix(c, C['kraw'], iris * sm(.45, .75, r) * .7); c = mix(c, one * .004, pup)
        em = (iris * (1 - pup) * (1 - .4 * sm(.4, .8, r)))[..., None] * np.array([1., .5, .06]); ro = z0 + .15; ht = z0
    elif kind == 'claw': c = mix(one * C['pazur'], C['kosc2'] * .7, sm(.55, 1, v)) * (1 + .15 * st)[..., None]; ro = z0 + .32
    elif kind == 'tooth': c = mix(one * C['kosc2'], C['kosc'], sm(.05, .5, v)); ro = z0 + .28; ht = ht * .3
    else: c = one * C['warga'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
