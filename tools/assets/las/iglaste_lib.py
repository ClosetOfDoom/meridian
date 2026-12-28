# DRZEWA PIETROWE: swierki pod sniegiem, modrzewie, suche kikuty. Pien z nabiegami, okolki galezi; galaz = zlozona wstega z kafla (nasada u dolu kafla), obwisla pod ciezarem.
from rosliny_lib import *
def iglaste(s, lod):
    sd = s['seed']; g = G(); H = s['H']; Z = s['zasieg']; y0 = s['korona'] * H; la = s.get('la', 0); lean = s.get('lean', .02); bark = s.get('kolumna', 'kora_s'); top = H * s.get('zlom', .985)
    axis = lambda y: hor(la) * lean * H * (max(0, y) / H) ** 1.8 + np.array([math.sin(y * .09 + sd) - math.sin(sd), 0, math.cos(y * .07 + sd) - math.cos(sd)]) * s.get('gie', .5) * min(1, max(0, y) / 10) + UP * y
    rad = pien(g, s, lod, axis, top, bark, s.get('rtop', .10)); q = (1, 1.6, 2.5)[lod]; y = y0; i = 0; P0 = s.get('profil', .82); ton0 = np.array(s.get('odcien', (1, 1, 1)))
    while y < H * .985 and y < top + .1:
        u = (y - y0) / (H - y0); L0 = Z * ((1 - u) ** P0 * min(1, .62 + 3.2 * u) + .035); dy = s['okolek'] * (1 - s.get('gesciej', .62) * u) * q; n = max(4 if s.get('gesciej', .62) > .5 else 3, int(round(s['ile'] * (1 - .30 * u) * (1, .84, .74)[lod]))); c = gen(sd, 3, i); a0 = i * 1.3 + c.uniform(0, 1)
        for k in range(n):
            a = a0 + k * 6.2832 / n + c.uniform(-.28, .28); L = L0 * c.uniform(.74, 1.14); yy = y + c.uniform(-.45, .45) * dy
            if c.random() < s.get('braki', .06) or L < .5: continue
            el = lerp(s.get('dol', -.12), s.get('gora', .75), u ** 1.3) + c.uniform(-.09, .09); opad = s.get('opad', .55) * (1 - .6 * u); m = (max(2, min(5, int(L / 2.6) + 1)), 2, 1 if L < 6 else 2)[lod]; p = axis(yy) + hor(a) * float(rad(yy, a) if yy < 12 else lerp(s['r'], .1, yy / H)) * .5; P = [p]; e = el
            for j in range(m): t = (j + .5) / m; e = el - opad * math.sin(math.pi * min(1, t * 1.05)) * .9 + .22 * max(0, t - .7); P.append(P[-1] + (hor(a) * math.cos(e) + UP * math.sin(e)) * L / m)
            kaf = s['kafel'][int(c.integers(len(s['kafel'])))]; ph = (k * .381966 + i * .17) % 1; t = np.linspace(0, 1, m + 1); wd = (L * s.get('szer', .40) + s.get('min', .9) * min(1, L / 2)) * (1, 1.35, 1.9)[lod]; ton = ton0 * c.uniform(.90, 1.08) * lerp(.80, 1.08, u)
            def wst(P, wd, t, ton, rows):
                z = len(g.d['n']); ribbon(g, P, wd, kaf, UP + 0 * hor(a), (lerp(.46, 1.10, t)[:, None] * ton), .75 * t ** 1.4 * min(1, L / 8), ph, (0, 1), .15 + .5 * t, rows=rows, curl=-s.get('zgiecie', .30) * (1, 1.2, 1.6)[lod]); N = g.d['n'][z]; pp = g.d['p'][z]; ax_ = np.array([axis(v)[[0, 2]] for v in pp[:, 1]]); R = np.stack([pp[:, 0] - ax_[:, 0], 0 * pp[:, 0] + .25 * Z, pp[:, 2] - ax_[:, 1]], 1); g.d['n'][z] = nrm(.45 * N + .75 * nrm(R))
            wst(np.array(P), wd, t, ton, 2 if L > 1.6 or lod else 1)
            if lod < 2 and L > s.get('bok', 5.5):   # pedy boczne
                for tt, sg in (((.30, 1), (.46, -1), (.62, 1)) if lod == 0 else ((.40, 1), (.55, -1))):
                    b = a + sg * c.uniform(.55, .85); l = L * (1 - tt) * c.uniform(.62, .85); j = tt * m; w = int(j); q0 = P[w] + (P[min(m, w + 1)] - P[w]) * (j - w); mm = 2 if lod == 0 else 1; Q = [q0]; e2 = e - .15
                    for j in range(mm): Q.append(Q[-1] + (hor(b) * math.cos(e2) + UP * math.sin(e2)) * l / mm); e2 -= .18
                    wst(np.array(Q), l * s.get('szer', .40) * (1.05, 1.4)[lod], np.linspace(tt * .8, 1, mm + 1), ton * .96, 2 if lod == 0 else 1)
        y += dy; i += 1
    if s.get('zlom', 1) > .9:   # czubek
        for k in range((3, 2, 2)[lod]): d = hor(k * 2.1); w = H * .035 * (1, 1, 1.5)[lod]; p = axis(top) - UP * H * .05; ribbon(g, np.stack([p, p + UP * H * .075]), w, s['kafel'][0], d, ton0 * 1.05, .3, .1, (0, 1), .5, nup=.6)
    return g, dict(H=round(H * (1.02 if s.get('zlom', 1) > .9 else s['zlom']), 1), r=round(s['r'] * 1.05, 2), korona=round(y0, 1), zasieg=round(Z, 1), cokol=round(float(np.mean([rad(1.2, a) for a in np.linspace(0, 6.28, 24)]) + s['r'] * .3), 2))
