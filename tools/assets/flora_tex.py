# FORGE2: proceduralny atlas roslinnosci (numpy + Pillow, bez Blendera, bez sieci).
# python tools/assets/flora_tex.py --species ancient|canopy|desert|ice --out atlas.png [--size 1024]
#
# Uklad atlasu (wspolrzedne UV jak w glTF po eksporcie z Blendera: u w prawo, v w gore w Blenderze):
#   kora   : u 0.00-0.25, v 0-1 (kafel w pionie i poziomie; pnie maja v > 1 i zawijanie REPEAT)
#   lisc A : u 0.25-0.625, v 0.625-1   (glowna kepka)
#   lisc B : u 0.625-1,   v 0.625-1   (druga kepka, inny uklad)
#   lisc C : u 0.25-0.625, v 0.25-0.625 (kepka mloda / jasniejsza)
#   lisc D : u 0.625-1,   v 0.25-0.625 (drobne liscie lian / igly)
#   pnacze : u 0.25-1,    v 0-0.25    (zwisajaca liana na karcie; dlugosc wzdluz u)
# Kanal alfa: 1 na lisciach, 0 tlo; RGB tla wypelnione srednim kolorem lisci (brak ciemnych obwodek w mipmapach).
import argparse, math
import numpy as np
from PIL import Image

REGIONS = {
    'bark': (0.0, 0.0, 0.25, 1.0),
    'A': (0.25, 0.625, 0.625, 1.0),
    'B': (0.625, 0.625, 1.0, 1.0),
    'C': (0.25, 0.25, 0.625, 0.625),
    'D': (0.625, 0.25, 1.0, 0.625),
    'vine': (0.25, 0.0, 1.0, 0.25),
}

SPECIES = {
    # ZIELONA: pradawny olbrzym dzungli (kapok/ceiba): szara kora z mchem, duze wydluzone liscie
    'ancient': dict(bark=((.46, .43, .37), (.17, .14, .11), (.62, .6, .52)), moss=(.25, .36, .12), lichen=.35,
                    leaf=[(.09, .33, .08), (.20, .50, .10), (.38, .64, .14)], young=[(.45, .66, .14), (.60, .72, .18), (.52, .50, .14)],
                    shapeA='long', shapeB='palmate', vine=(.10, .30, .08)),
    # ZIELONA: srednie drzewo (figowiec/mahon): czerwonobrazowa kora, drobniejsze owalne liscie
    'canopy': dict(bark=((.38, .25, .18), (.13, .08, .06), (.52, .38, .28)), moss=(.22, .32, .12), lichen=.15,
                   leaf=[(.07, .30, .08), (.16, .44, .10), (.30, .58, .12)], young=[(.48, .64, .14), (.62, .70, .2), (.36, .56, .1)],
                   shapeA='oval', shapeB='oval_dense', vine=(.12, .32, .08)),
    # PIASKOWA: akacja o plaskiej koronie, jasna spekana kora, drobne szarozielone liscie
    'desert': dict(bark=((.55, .42, .30), (.20, .13, .09), (.72, .60, .46)), moss=(.45, .40, .25), lichen=.25,
                   leaf=[(.25, .32, .12), (.38, .42, .16), (.52, .52, .24)], young=[(.60, .55, .22), (.78, .62, .25), (.45, .45, .18)],
                   shapeA='pinnate', shapeB='pinnate', vine=(.35, .32, .14)),
    # LODOWA: iglaste ze sniegiem, ciemna kora
    'ice': dict(bark=((.30, .24, .22), (.10, .08, .08), (.45, .40, .38)), moss=(.55, .62, .66), lichen=.45,
                leaf=[(.03, .15, .14), (.06, .24, .20), (.12, .32, .28)], young=[(.80, .88, .92), (.92, .96, 1.0), (.70, .80, .86)],
                shapeA='needle', shapeB='needle_snow', vine=(.10, .20, .18)),
}


def periodic_noise(h, w, rng, sx=1.0, sy=1.0, power=2.0, low=1.0):
    """Szum okresowy (kafelkujacy sie) z filtrowania widma bialego szumu. sx, sy: wydluzenie cech w poziomie/pionie
    (wieksze = dluzsze), low: odciecie najnizszych czestotliwosci (w cyklach na kafel)."""
    f = np.fft.fft2(rng.standard_normal((h, w)))
    cy = np.fft.fftfreq(h)[:, None] * h
    cx = np.fft.fftfreq(w)[None, :] * w
    k = np.sqrt((cx * sx) ** 2 + (cy * sy * w / h) ** 2)
    f *= 1.0 / np.maximum(k, low) ** power
    f[0, 0] = 0
    n = np.real(np.fft.ifft2(f))
    return (n - n.mean()) / (n.std() + 1e-9)


def bark(h, w, spec, rng):
    c0, c1, c2 = (np.array(c) for c in spec['bark'])
    # pionowe bruzdy: grzbiety szumu wydluzonego w pionie (cechy ~8x dluzsze niz szersze)
    n1 = periodic_noise(h, w, rng, sx=1.0, sy=6.0, power=2.3, low=4)
    n2 = periodic_noise(h, w, rng, sx=1.0, sy=3.0, power=1.6, low=3)
    warp = periodic_noise(h, w, rng, sx=1, sy=2, power=2.2, low=1)
    sh = np.roll(n1, 0, axis=1)
    idx = (np.arange(w)[None, :] + (warp * 6).astype(int)) % w
    n1 = np.take_along_axis(n1, idx, axis=1)
    ridge = 1 - np.abs(np.tanh(n1 * 1.1))                     # 1 na linii zera szumu = bruzda
    crack = np.clip((ridge - 0.86) * 7.0, 0, 1)
    plates = np.clip(0.5 + 0.32 * n2, 0, 1)
    fine = periodic_noise(h, w, rng, sx=1, sy=4, power=0.8, low=20)
    hl = np.clip((plates - 0.5) * 1.8, 0, 1) * (1 - crack)
    col = c0[None, None, :] * (0.88 + 0.1 * fine[..., None])
    col = col * (1 - hl[..., None]) + c2[None, None, :] * hl[..., None]
    # cien wzdluz krawedzi bruzdy (glebia)
    edge = np.clip((ridge - 0.55) * 2.0, 0, 1) * (1 - crack)
    col = col * (1 - 0.35 * edge[..., None])
    col = col * (1 - crack[..., None]) + c1[None, None, :] * crack[..., None]
    lich = np.clip((periodic_noise(h, w, rng, sx=1, sy=1.5, power=2.0, low=2) - 0.9) * 1.4, 0, 1) * spec['lichen'] * (1 - crack)
    col = col * (1 - lich[..., None]) + np.array(spec['moss'])[None, None, :] * lich[..., None]
    return np.clip(col, 0, 1)


def leaf_shape(u, v, kind):
    """u wzdluz liscia 0..1, v w poprzek (jednostki dlugosci). Zwraca maske 0..1 (miekka)."""
    if kind in ('long',):
        wd = 0.16 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.75 * (1 - 0.35 * u)
    elif kind in ('oval', 'oval_dense'):
        wd = 0.30 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.6 * (1 - 0.15 * u)
    elif kind == 'palmate':
        wd = 0.22 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.5
    else:
        wd = 0.05 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.4
    inside = (u > 0) & (u < 1)
    return np.where(inside, np.clip((wd - np.abs(v)) * 300, 0, 1), 0.0), wd


def draw_cluster(S, spec, rng, kind, young=False):
    """Kepka lisci na przezroczystym tle, S x S (supersampling 2x po stronie wywolujacego)."""
    img = np.zeros((S, S, 3))
    alpha = np.zeros((S, S))
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float64) / S  # y w dol obrazu (wiersze)
    pal = spec['young'] if young else spec['leaf']
    # galazka: od dolu srodka ku gorze
    stem = []
    if kind in ('needle', 'needle_snow'):
        n_leaves = 0
        # galazka iglasta: os + igly w jodelke
        for b in range(5):
            ang = -math.pi / 2 + (b - 2) * 0.32
            x0, y0 = 0.5, 0.95
            L = 0.85 - abs(b - 2) * 0.12
            for t in np.linspace(0.08, 1, 26):
                px, py = x0 + math.cos(ang) * L * t, y0 + math.sin(ang) * L * t
                for side in (-1, 1):
                    a2 = ang + side * (0.9 + rng.uniform(-.15, .15))
                    ln = 0.11 * (1 - 0.6 * t) + 0.02
                    stem.append((px, py, a2, ln, 0.012, rng.integers(0, 3)))
            stem.append((x0, y0, ang, L, 0.018, -1))
    elif kind == 'pinnate':
        for b in range(7):
            ang = -math.pi / 2 + (b - 3) * 0.36 + rng.uniform(-.08, .08)
            x0, y0 = 0.5, 0.97
            L = 0.8 - abs(b - 3) * 0.08
            for t in np.linspace(0.15, 1, 14):
                px, py = x0 + math.cos(ang) * L * t, y0 + math.sin(ang) * L * t
                for side in (-1, 1):
                    stem.append((px, py, ang + side * 1.25, 0.07 * (1.1 - .5 * t), 0.028, rng.integers(0, 3)))
            stem.append((x0, y0, ang, L, 0.01, -1))
    n_leaves = {'long': 24, 'palmate': 18, 'oval': 34, 'oval_dense': 52}.get(kind, 0)
    leaves = []
    for i in range(n_leaves):
        t = (i + rng.uniform(0, 1)) / max(1, n_leaves)
        if kind in ('long', 'palmate'):
            ang = -math.pi / 2 + (t - 0.5) * 3.3 + rng.uniform(-.2, .2)
            ox, oy = 0.5 + rng.uniform(-.06, .06), 0.62 + rng.uniform(-.1, .08)
            L = (0.44 if kind == 'long' else 0.38) * rng.uniform(.75, 1.05)
        else:
            # owalne: rozsiane po kepce, kilka galazek
            r = math.sqrt(rng.uniform(0.02, 1)) * 0.33
            a = rng.uniform(0, 2 * math.pi)
            ox, oy = 0.5 + math.cos(a) * r, 0.5 + math.sin(a) * r * 0.9
            ang = a + rng.uniform(-.6, .6) if r > .12 else rng.uniform(0, 2 * math.pi)
            L = (0.27 if kind == 'oval' else 0.22) * rng.uniform(.75, 1.15)
        leaves.append((ox, oy, ang, L, rng.integers(0, 3)))
    # galazki owalnych: linie od srodka do lisci
    branch = np.zeros((S, S))
    def seg(x0, y0, x1, y1, wdt):
        dx, dy = x1 - x0, y1 - y0
        l2 = dx * dx + dy * dy + 1e-9
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / l2, 0, 1)
        d = np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy))
        return np.clip((wdt - d) * S * 0.7, 0, 1)
    if kind in ('long', 'palmate'):
        branch = np.maximum(branch, seg(0.5, 1.0, 0.5, 0.62, 0.012))
    elif kind in ('oval', 'oval_dense'):
        for (ox, oy, ang, L, c) in leaves[::3]:
            branch = np.maximum(branch, seg(0.5, 0.98, ox, oy, 0.006))
    for (px, py, a2, ln, wdt, c) in stem:
        if c < 0:
            branch = np.maximum(branch, seg(px, py, px + math.cos(a2) * ln, py + math.sin(a2) * ln, wdt))
    bark_c = np.array(spec['bark'][0]) * 0.7
    img = img * (1 - branch[..., None]) + bark_c * branch[..., None]
    alpha = np.maximum(alpha, branch)
    # liscie (kolejnosc = malowanie od tylu do przodu)
    def win(x, y, r):
        """okno pikseli wokol (x, y) o promieniu r (ulamki obrazu): tylko tam liczymy ksztalt (szybkosc)"""
        r0, r1 = max(0, int((y - r) * S) - 2), min(S, int((y + r) * S) + 3)
        c0, c1 = max(0, int((x - r) * S) - 2), min(S, int((x + r) * S) + 3)
        return r0, r1, c0, c1

    def put_leaf(ox, oy, ang, L, c, kind_leaf, darker=1.0):
        r0, r1, c0, c1 = win(ox, oy, L * 1.05)
        if r1 <= r0 or c1 <= c0:
            return
        X, Y = xx[r0:r1, c0:c1], yy[r0:r1, c0:c1]
        ca, sa = math.cos(ang), math.sin(ang)
        rx, ry = X - ox, Y - oy
        u = (rx * ca + ry * sa) / L
        v = (-rx * sa + ry * ca) / L
        m, wd = leaf_shape(u, v, kind_leaf)
        base = np.array(pal[c]) * rng.uniform(.82, 1.12) * darker
        tipc = np.array(pal[min(2, c + 1)]) * rng.uniform(.9, 1.1) * darker
        if not m.any():
            return
        uu = np.clip(u, 0, 1)[..., None]
        col = base * (1 - uu) + tipc * uu
        rel = np.abs(v) / (np.asarray(wd) + 1e-6)
        mid = np.clip(1 - np.abs(v) * L * S / 2.2, 0, 1)[..., None]                  # nerw glowny
        lat = (np.clip(np.sin((u * 14 - np.abs(v) * 9) * math.pi) * 6 - 5.2, 0, 1) * (rel < .92))[..., None]
        fold = np.where(v > 0, 0.80, 1.0)[..., None]                                 # zlozenie wzdluz nerwu
        edge = np.clip(1 - (rel - 0.75) * 2.2, 0.72, 1)[..., None]
        col = col * fold * edge
        col = col * (1 - 0.45 * mid) + (col * 1.7 + 0.05) * 0.45 * mid
        col = col + 0.06 * lat
        mm = m[..., None]
        img[r0:r1, c0:c1] = img[r0:r1, c0:c1] * (1 - mm) + np.clip(col, 0, 1) * mm
        alpha[r0:r1, c0:c1] = np.maximum(alpha[r0:r1, c0:c1], m)
    for (px, py, a2, ln, wdt, c) in stem:
        if c >= 0:
            ca, sa = math.cos(a2), math.sin(a2)
            # igly / listki pierzaste jako waskie elipsy
            r0, r1, c0, c1 = win(px, py, ln + wdt)
            base = np.array(pal[c]) * rng.uniform(.85, 1.15)
            if r1 <= r0 or c1 <= c0:
                continue
            rx, ry = xx[r0:r1, c0:c1] - px, yy[r0:r1, c0:c1] - py
            u = (rx * ca + ry * sa) / ln
            v = (-rx * sa + ry * ca)
            m = np.where((u > 0) & (u < 1), np.clip((wdt * np.sin(np.pi * np.clip(u, 0, 1)) ** .5 - np.abs(v)) * S * 0.8, 0, 1), 0)
            mm = m[..., None]
            img[r0:r1, c0:c1] = img[r0:r1, c0:c1] * (1 - mm) + base * mm
            alpha[r0:r1, c0:c1] = np.maximum(alpha[r0:r1, c0:c1], m)
    order = sorted(range(len(leaves)), key=lambda i: leaves[i][1] if kind in ('long', 'palmate') else rng.uniform())
    for i in order:
        ox, oy, ang, L, c = leaves[i]
        # liscie z tylu ciemniejsze (okluzja w kepce)
        put_leaf(ox, oy, ang, L, c, kind, darker=0.75 + 0.25 * (i / max(1, len(leaves) - 1)) if kind.startswith('oval') else 1.0)
    if kind == 'needle_snow':
        # czapy sniegu na gornej stronie galazek
        sn = np.clip(periodic_noise(S, S, rng, sx=3, sy=3, power=1.5) * 0.8 + 0.2, 0, 1) * alpha
        top = np.clip((0.9 - yy) * 1.4, 0, 1)
        snow = np.clip(sn * top * 1.6 - 0.35, 0, 1)
        img = img * (1 - snow[..., None]) + np.array(spec['young'][1]) * snow[..., None]
    return img, alpha


def draw_vine(Hh, Ww, spec, rng):
    """Zwisajaca liana: dlugosc wzdluz osi x (kolumny), kilka pedow z drobnymi liscmi."""
    img = np.zeros((Hh, Ww, 3)); alpha = np.zeros((Hh, Ww))
    yy, xx = np.mgrid[0:Hh, 0:Ww].astype(np.float64)
    vine = np.array(spec['vine'])
    for k in range(3):
        y0 = Hh * (0.22 + 0.28 * k) + rng.uniform(-6, 6)
        amp, fr, ph = rng.uniform(6, 14), rng.uniform(1.5, 3.5), rng.uniform(0, 6)
        yc = y0 + amp * np.sin(xx / Ww * fr * math.pi * 2 + ph)
        wd = 7.0 - 4.0 * xx / Ww
        m = np.clip(wd - np.abs(yy - yc), 0, 1)
        img = img * (1 - m[..., None]) + np.array(spec['bark'][0]) * 0.55 * m[..., None]
        alpha = np.maximum(alpha, m)
        for j in range(int(rng.integers(70, 95))):
            x = rng.uniform(0.02, 0.98) * Ww
            y = y0 + amp * math.sin(x / Ww * fr * math.pi * 2 + ph) + rng.uniform(-3, 3)
            ang = rng.uniform(0, 2 * math.pi)
            L = rng.uniform(26, 46) * (1.15 - 0.45 * x / Ww)
            ca, sa = math.cos(ang), math.sin(ang)
            r0, r1 = max(0, int(y - L) - 2), min(Hh, int(y + L) + 3)
            c0, c1 = max(0, int(x - L) - 2), min(Ww, int(x + L) + 3)
            X, Y = xx[r0:r1, c0:c1], yy[r0:r1, c0:c1]
            u = ((X - x) * ca + (Y - y) * sa) / L
            v = (-(X - x) * sa + (Y - y) * ca) / L
            lm, _ = leaf_shape(u, v, 'oval')
            col = vine * rng.uniform(.7, 1.3) * np.where(v > 0, .8, 1)[..., None]
            img[r0:r1, c0:c1] = img[r0:r1, c0:c1] * (1 - lm[..., None]) + np.clip(col, 0, 1) * lm[..., None]
            alpha[r0:r1, c0:c1] = np.maximum(alpha[r0:r1, c0:c1], lm)
    return img, alpha


def downsample(a, f=2):
    h, w = a.shape[:2]
    return a.reshape(h // f, f, w // f, f, *a.shape[2:]).mean(axis=(1, 3))


def build(species, size=1024, seed=7):
    spec = SPECIES[species]
    rng = np.random.default_rng(seed)
    S = size
    rgb = np.zeros((S, S, 3)); al = np.zeros((S, S))

    def region(name):
        u0, v0, u1, v1 = REGIONS[name]
        # wiersz 0 obrazu = gora (v=1)
        return (int(round((1 - v1) * S)), int(round((1 - v0) * S)), int(round(u0 * S)), int(round(u1 * S)))

    r0, r1, c0, c1 = region('bark')
    # kora 0.02-0.23 uzywana przez UV; kolumna 0-0.25 cala nieprzezroczysta (pas ochronny dla mipmap)
    g0, g1 = int(round(0.02 * S)), int(round(0.23 * S))
    bk = bark(r1 - r0, g1 - g0, spec, rng)
    rgb[r0:r1, g0:g1] = bk
    rgb[r0:r1, c0:g0] = bk[:, -(g0 - c0):]                 # zawiniete kopie przy krawedziach
    rgb[r0:r1, g1:c1] = bk[:, :c1 - g1]
    al[r0:r1, c0:c1] = 1
    for name, kind, young in (('A', spec['shapeA'], False), ('B', spec['shapeB'], False), ('C', spec['shapeA'], True), ('D', 'oval_dense' if species != 'ice' else 'needle_snow', species == 'ice')):
        r0, r1, c0, c1 = region(name)
        n = r1 - r0
        im, a = draw_cluster(n * 2, spec, rng, kind, young)
        # margines 2% przy krawedzi regionu: brak twardego ciecia sasiedniego regionu w mipmapach
        m = np.ones(n); k = max(2, int(n * .02)); m[:k] = np.linspace(0, 1, k); m[-k:] = np.linspace(1, 0, k)
        rgb[r0:r1, c0:c1] = downsample(im); al[r0:r1, c0:c1] = downsample(a) * m[:, None] * m[None, :]
    r0, r1, c0, c1 = region('vine')
    im, a = draw_vine((r1 - r0) * 2, (c1 - c0) * 2, spec, rng)
    rgb[r0:r1, c0:c1] = downsample(im); al[r0:r1, c0:c1] = downsample(a)
    # tlo przezroczyste: RGB = sredni kolor lisci (bez ciemnych obwodek po mipmapach)
    leafmask = (al > 0.5)
    leafmask[:, :int(0.25 * S)] = False
    mean = rgb[leafmask].mean(axis=0) if leafmask.any() else np.array([.1, .3, .1])
    w = al[..., None]
    rgb = rgb * np.where(w > 0.02, 1, 0) + mean * np.where(w > 0.02, 0, 1)
    # rozciagniecie koloru na krawedz (alfa miekka): mieszaj z srednim proporcjonalnie
    rgb = np.where(w > 0.02, rgb / np.maximum(w, 0.02) * np.minimum(w * 4, 1) + mean * (1 - np.minimum(w * 4, 1)), rgb)
    out = np.concatenate([np.clip(rgb, 0, 1), np.clip(al, 0, 1)[..., None]], axis=2)
    return (out * 255 + 0.5).astype(np.uint8)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--species', required=True, choices=list(SPECIES))
    ap.add_argument('--out', required=True)
    ap.add_argument('--size', type=int, default=1024)
    ap.add_argument('--seed', type=int, default=7)
    a = ap.parse_args()
    Image.fromarray(build(a.species, a.size, a.seed), 'RGBA').save(a.out)
    print('ATLAS', a.species, a.out)
