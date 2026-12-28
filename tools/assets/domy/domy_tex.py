# BUDOWNICTWO OSAD: tekstury listwowe (trim sheet) trzech kultur, liczone z szumu okresowego, bez zdjec i bez generatorow.
# python tools/assets/domy/domy_tex.py KATALOG_WYJ   ->  <osada>_kolor.webp, <osada>_nm.webp  (1024 x 2048, osiem listew po 256 px, kazda okresowa w poziomie)
# Listwy: 0 drewno (sloj w poziomie) 1 sciana (okresowa takze w pionie) 2 dach (jeden rzad pokrycia) 3 kamien 4 tkanina 5 pas zdobiony 6 deski pionowe 7 gladka (barwe daje wierzcholek)
import sys, os
import numpy as np
from PIL import Image
W, H = 1024, 256
Y, X = np.mgrid[0:H, 0:W].astype(float); U, V = X / W, Y / H
def szum(seed, sx, sy, p=1.):
    """szum okresowy w obu osiach; sx, sy = typowa wielkosc plamy w pikselach; srednia 0, odchylenie 1"""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(H, W))); fy, fx = np.fft.fftfreq(H)[:, None], np.fft.fftfreq(W)[None]
    k = np.exp(-((fx * sx) ** 2 + (fy * sy) ** 2) * 3) if p == 1 else 1 / (1 + ((fx * sx) ** 2 + (fy * sy) ** 2) * 12) ** p
    k[0, 0] = 0; q = np.fft.ifft2(f * k).real; return q / q.std()
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rgb = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.
mix = lambda a, b, k: np.asarray(a) * (1 - k[..., None]) + np.asarray(b) * k[..., None]
def paleta(k, *b):
    k = np.clip(k, 0, 1) * (len(b) - 1); i = np.minimum(k.astype(int), len(b) - 2); f = (k - i)[..., None]; B = np.array([rgb(x) for x in b]); return B[i] * (1 - f) + B[i + 1] * f
def komorki(seed, nx, ny, luz=.75, rzedy=False):
    """kamienie: numer komorki, odleglosc od krawedzi (px) - okresowo"""
    r = np.random.default_rng(seed); P = []
    for j in range(ny):
        for i in range(nx): P.append([((i + .5 * (j % 2) + (r.random() - .5) * luz) % nx) * W / nx, (j + .5 + (r.random() - .5) * luz * (.3 if rzedy else 1)) * H / ny])
    P = np.array(P); D = np.full((len(P), H, W), 0.)
    for n, (px, py) in enumerate(P):
        dx = np.abs(X - px); dx = np.minimum(dx, W - dx); dy = np.abs(Y - py); dy = np.minimum(dy, H - dy); D[n] = np.hypot(dx * nx / W, dy * ny / H * (1.25 if rzedy else 1))
    s = np.partition(D, 1, axis=0); return D.argmin(0), (s[1] - s[0]) * min(W / nx, H / ny)
def drewno(seed, b, zyl=1.):
    g = szum(seed, 150, 2.4) * .55 + szum(seed + 1, 420, 7) * .45; fal = szum(seed + 2, 260, 60); s = np.sin((V * 26 + fal * 1.6) * 2 * np.pi * .5); p = sm(1.15, 2.1, szum(seed + 3, 190, 2.2))
    h = .5 + .13 * g + .08 * s - .34 * p; return paleta(.5 + .17 * g + .10 * s - .35 * p + .08 * szum(seed + 4, 60, 40), *b), h * zyl
def deski(seed, b, n=14, sek=4):
    r = np.random.default_rng(seed); x = U * n; i = x.astype(int); f = x - i; ton = r.random(n)[i]; g = np.roll(szum(seed, 2.4, 150), 0, 0); s = np.sin((f * 5 + szum(seed + 2, 40, 260) * .7 + ton * 9) * 2 * np.pi)
    szp = sm(.0, .045, np.minimum(f, 1 - f)); h = szp * (.55 + .11 * g + .05 * s + .12 * ton); c = paleta(.34 + .14 * g + .06 * s + .34 * (ton - .4), *b); c = c * (.28 + .72 * szp)[..., None]
    gw = np.zeros((H, W))
    for k in range(n):
        for y in (26, H - 26): gw += np.exp(-(((X - (k + .5) * W / n) / 3.4) ** 2 + ((Y - y) / 3.4) ** 2) ** 2)
    return c * (1 - .55 * gw)[..., None], h + .2 * gw
def kamien(seed, b, spoina, nx=12, ny=4, rzedy=False):
    i, d = komorki(seed, nx, ny, .8, rzedy); r = np.random.default_rng(seed); t = r.random(nx * ny)[i]; e = sm(1.5, 13, d + 2.2 * szum(seed + 5, 16, 16)); g = szum(seed + 6, 26, 26, .9)
    h = e * (.62 + .22 * t) + .07 * g; c = mix(rgb(spoina) * .8, paleta(.18 + .55 * t + .13 * g, *b), sm(.1, .55, e)); return c * (.62 + .38 * e)[..., None], h
def gladka(seed): g = szum(seed, 60, 26, .8); return np.repeat((.86 + .06 * g)[..., None], 3, 2), .5 + .06 * g
def tkanina(seed, b, wzor):
    w = .5 + .25 * np.sin(X * np.pi / 2) + .25 * np.sin(Y * np.pi / 2); f = szum(seed, 90, 60); return wzor * (.80 + .12 * w + .07 * f)[..., None], .5 + .10 * w
# ------------------------------------------------------------------ NEMEA: plecionka, strzecha, lina, farba turkusowa
def nemea():
    L = [drewno(11, (0x2a1a10, 0x5c3c22, 0x8a6238, 0xb0875a))]
    m = 32; a, b = (X // m).astype(int), (Y // (m / 2)).astype(int); nad = (a + b) % 2; fx, fy = X % m / m, Y % (m / 2) / (m / 2); r = np.random.default_rng(3)
    poz = np.sin(np.pi * fy) ** .6 * (.45 + .55 * np.sin(np.pi * fx)); pio = np.sin(np.pi * fx) ** .5 * (.40 + .6 * np.sin(np.pi * fy)); t = np.where(nad, r.random((H, W // m))[b, a], r.random((H, W // m))[a % H, a]); h = np.where(nad, poz, pio * .86)
    wl = np.where(nad, szum(12, 60, 2), szum(13, 2, 60)); c = paleta(.30 + .30 * t + .11 * wl + .10 * szum(14, 120, 80), 0x5e4320, 0x9c7638, 0xcaa55c, 0xe6cb8a); L.append((c * (.34 + .66 * h)[..., None], h * .8 + .05 * wl))
    s = szum(15, 2.6, 260) * .6 + szum(16, 7, 400) * .4; kep = szum(17, 46, 900); h = .55 + .17 * s + .10 * kep; c = paleta(.50 + .13 * s + .07 * kep - .26 * V + .08, 0x4a3820, 0x8a6c3a, 0xb8995a, 0xd8c08a); mech = sm(.7, 1.9, szum(18, 90, 70)) * sm(.95, .3, V)
    L.append((mix(c * (.72 + .28 * sm(-1.6, .2, s))[..., None], paleta(.5 + .2 * s, 0x2f4a16, 0x5d7c26, 0x8fa53c), mech * .55), h))
    L.append(kamien(19, (0x4a5148, 0x6f7766, 0x8f937e, 0xb0ae96), 0x34402a, 10, 3))
    z = (np.abs(((U * 24) % 1) - .5) * 2); y = np.abs(V - .5) * 2; ro = sm(.06, -.06, np.abs(z + y - .78) - .16); pas = sm(.78, .82, y); w = mix(np.broadcast_to(rgb(0x117a72), (H, W, 3)), rgb(0xf0c268), ro); w = mix(w, rgb(0xb8452c), sm(.06, -.04, z + y - .42)); w = mix(w, rgb(0xf0c268), pas * sm(.98, .94, y)); L.append(tkanina(20, None, w))
    d0, hd = drewno(21, (0x50351c, 0x7c5730, 0xa47c48)); q = (U * 12) % 1; k = np.hypot((q - .5) * 85.3, (V - .5) * 256 * .62); sp = np.abs(((k / 13. - np.arctan2(V - .5, (q - .5) * .55) / 2 / np.pi) % 1) - .5) * 2; ob = sm(46, 42, k); r1 = sm(.55, .38, sp) * ob; r2 = sm(.86, .9, np.abs(V - .5) * 2)
    L.append((mix(mix(d0, rgb(0x15877e) * (.8 + .2 * hd[..., None]), (ob * (1 - r1)) * .9), rgb(0xe9b455), np.clip(r1 * .8 + r2, 0, 1) * .9), hd * .5 + .35 * (1 - r1) * ob + .3 * r2))
    L.append(deski(22, (0x2e1d11, 0x5f4024, 0x8d6439, 0xb08a58)))
    q = (X * 1. / 32 + Y / 64.) % 1; g = np.sin(np.pi * q) ** .6; L.append((np.repeat((.40 + .56 * g + .05 * szum(23, 3, 14))[..., None], 3, 2) * np.array([1, .93, .78]), g * .8)); return L
# ------------------------------------------------------------------ SARGA: glina ze sloma, glazura, wypalona cegla, pasiasta tkanina
def sarga():
    L = [drewno(31, (0x32170f, 0x6a3420, 0x91533a, 0xb57a58))]
    g = szum(32, 150, 90, 1.2); d = szum(33, 14, 9, .9); st = sm(1.7, 2.6, szum(34, 26, 2.2)) + sm(1.9, 2.8, szum(35, 3, 18)); pek = sm(.050, .0, np.abs(szum(36, 90, 80, 1.4))) * sm(.2, 1.2, szum(37, 200, 160)); h = .5 + .10 * g + .06 * d + .08 * st - .30 * pek
    L.append((mix(paleta(.48 + .15 * g + .05 * d - .4 * pek, 0x8c4a2a, 0xc47a48, 0xe0a06a, 0xf0c090), rgb(0xf4d8a0), np.clip(st, 0, 1) * .38), h))
    n = 16; x = U * n; i = x.astype(int); fx = x - i; r = np.random.default_rng(5); t = r.random(n)[i]; luk = np.abs(fx - .5) * 2; dol = V + .20 * luk ** 2; br = sm(1.0, .93, luk) * sm(1.16, 1.09, dol); wyp = np.sqrt(np.clip(1 - luk ** 2 * .9, 0, 1)); g = szum(38, 24, 24, .9); ody = sm(1.5, 2.2, szum(39, 26, 22))
    gl = paleta(.30 + .42 * t + .10 * g + .20 * (1 - V), 0x0a4a55, 0x12808a, 0x2cb0ac, 0x86d8c4); L.append((mix(gl, rgb(0xc98a5c), ody * .85) * (.35 + .65 * br * (.75 + .25 * wyp))[..., None], br * (.45 + .5 * wyp) - .12 * ody))
    L.append(kamien(40, (0x6e3a28, 0x99583a, 0xbb7a50, 0xd8a070), 0x7a4a30, 14, 4, True))
    p = (U * 16) % 1; w = mix(np.broadcast_to(rgb(0xf2d6a4), (H, W, 3)), rgb(0xa8301f), sm(.46, .5, p) * sm(1., .96, p)); w = mix(w, rgb(0x1b7f86), sm(.03, .01, np.abs(p - .25))); w = mix(w, rgb(0xe4a23c), sm(.88, .90, np.abs(V - .5) * 2)); L.append(tkanina(41, None, w))
    q = (U * 12) % 1 - .5; y = V - .5; k = np.maximum(np.abs(q) * 85.3, np.abs(y) * 150); k2 = (np.abs(q) * 85.3 + np.abs(y) * 150) * .72; gw = np.minimum(k, k2) if False else np.minimum(np.maximum(k, k2), 99); s1 = sm(34, 31, gw); s2 = sm(24, 21, gw); s3 = sm(11, 8, gw); fu = sm(.90, .93, np.abs(y) * 2)
    w = mix(np.broadcast_to(rgb(0xe9c896), (H, W, 3)), rgb(0x15828a), s1); w = mix(w, rgb(0xf4e2bc), s2); w = mix(w, rgb(0xb23a24), s3); w = mix(w, rgb(0x15828a), fu); g = szum(42, 30, 30, .9); L.append((w * (.90 + .06 * g)[..., None], .5 + .16 * s1 - .12 * s2 + .16 * s3 + .2 * fu + .03 * g))
    L.append(deski(43, (0x3c1c12, 0x743a24, 0x9c5c3c, 0xb98058), 12)); L.append(gladka(44)); return L
# ------------------------------------------------------------------ VELIN: ciemne deski, gont z nalotem, otoczaki, welna, rzezbiony splot
def velin():
    L = [drewno(51, (0x1c1512, 0x43332a, 0x695243, 0x8d7665)), deski(52, (0x1f1916, 0x46372e, 0x6b5648, 0x8c7768), 16)]
    n = 18; r = np.random.default_rng(6); gr = np.cumsum(.7 + .6 * r.random(n)); gr = np.concatenate([[0], gr / gr[-1]]); i = np.clip(np.searchsorted(gr, U, side='right') - 1, 0, n - 1); f = (U - gr[i]) / (gr[i + 1] - gr[i]); t = r.random(n)[i]; kon = .90 + .09 * r.random(n)[i]; s = szum(53, 2.2, 130); br = sm(0, .05, np.minimum(f, 1 - f)) * sm(kon + .015, kon - .015, V)
    nal = sm(.5, 1.9, szum(54, 60, 40)) * sm(.2, .9, V); c = paleta(.25 + .42 * t + .14 * s + .1 * (1 - V), 0x1d2c3a, 0x34506a, 0x55758c, 0x86a3b0); L.append((mix(c, paleta(.5 + .2 * s, 0x5f7a6a, 0x8ea892, 0xb9c9b4), nal * .6) * (.26 + .74 * br)[..., None], br * (.5 + .22 * t + .09 * s + .18 * V)))
    L.append(kamien(55, (0x3b414c, 0x5d6573, 0x7f8796, 0xa7aeb8), 0x2c3a34, 11, 3))
    q = (U * 20) % 1; w = np.broadcast_to(rgb(0x2b4a6e), (H, W, 3)); zz = np.abs(((U * 20) % 1) - .5) * 2; w = mix(w, rgb(0xe6e2d4), sm(.07, .03, np.abs(V - .28 - zz * .12))); w = mix(w, rgb(0xe6e2d4), sm(.07, .03, np.abs(V - .72 + zz * .12))); w = mix(w, rgb(0xb4483c), sm(.05, .02, np.abs(V - .5) - .02 * (zz > .5))); L.append(tkanina(56, None, w))
    d0, hd = drewno(57, (0x3a2c24, 0x6a5444, 0x937a64)); a = np.sin(U * 2 * np.pi * 10); y = (V - .5) * 2; n1, n2 = np.abs(y - .52 * a), np.abs(y + .52 * a); nad = np.cos(U * 2 * np.pi * 10) > 0; w1, w2 = sm(.24, .16, n1), sm(.24, .16, n2); sp = np.maximum(w1 * np.where(nad, 1, .72), w2 * np.where(nad, .72, 1)); row = sm(.03, .06, np.abs(np.where(np.where(nad, w1 >= w2, w1 > w2), n1, n2))); fu = sm(.88, .91, np.abs(y))
    c = mix(d0 * .55, rgb(0x9fd2d0), sp * row * .80); L.append((mix(c, rgb(0x5aa0aa), fu * .8), .2 + .55 * sp * (.7 + .3 * row) + .4 * fu + .1 * hd)); L.append(deski(58, (0x2a211c, 0x54423a, 0x7c6656, 0x9c8878), 12)); L.append(gladka(59)); return L
def zapisz(n, L, out):
    kol, nm = np.zeros((2048, 1024, 3)), np.zeros((2048, 1024, 3))
    for j, (c, h) in enumerate(L):
        c = np.clip(c, 0, 1); s = 5.5; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = np.gradient(h, axis=0) * 2 * s; q = np.stack([-dx, dy, np.ones_like(h)], -1); q /= np.linalg.norm(q, axis=-1, keepdims=True); kol[j * 256:(j + 1) * 256] = c; nm[j * 256:(j + 1) * 256] = q * .5 + .5
    k = Image.fromarray((kol * 255 + .5).astype('uint8')); k.save(f'{out}/{n}_kolor.png'); k.save(f'{out}/{n}_kolor.webp', quality=86, method=6); Image.fromarray((nm * 255 + .5).astype('uint8')).resize((512, 1024), Image.LANCZOS).save(f'{out}/{n}_nm.webp', quality=86, method=6)
    print('ZAPIS', n, *[os.path.getsize(f'{out}/{n}_{x}.webp') // 1024 for x in ('kolor', 'nm')], 'KB')
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for f in (nemea, sarga, velin): zapisz(f.__name__, f(), out)
