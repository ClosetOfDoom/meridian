"""STUDIO STWORZEŃ – narzędzia malowania na teksel: barwy, szum, włos, komórki. Wzór ciała i dodatków opisuje gatunek (body, strip).
Układ osi jak w creature_shape: x lewa, f przód, z góra."""
import numpy as np
from creature_shape import V, sm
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
def lock(kind, u, v):
    """karta sierści: krycie (kosmyki rozchodzące się ku końcom) i jasność wzdłuż włosa; barwę niosą barwy wierzchołków. Zwraca (kolor, szorstkość, świecenie, wysokość, krycie)"""
    j = int(kind[-1]) if kind[-1].isdigit() else 0; z0 = u * 0; n = 5 + j; x = u + .03 * np.sin(v * 5 + j * 2.1) + .02 * noise(np.stack([u * 5, v * 3, z0 + j * 3.7], -1)); c = x * n; i = np.floor(c); fr = np.abs(c - i - .5) * 2
    r = np.modf(np.abs(np.sin((i + 1.3) * 12.9898 + j * 78.233) * 43758.5453))[0]; edge = np.abs(u - .5) * 2; top = 1 - .3 * edge ** 2.2 - .4 * r          # zewnętrzne i losowe kosmyki krótsze
    q = v / np.maximum(top, .05); wid = 1 - sm(.22, 1.0, q) * .86; a = np.where(v < .1, 1., (wid > fr * (1 - .12 * noise(np.stack([u * 40, v * 6, z0], -1)))) * (q < .985)); a = a * (edge < .985 - .1 * v)      # końce tępe: cieńsze niż piksel migotałyby
    st = noise(np.stack([x * 46, v * 2.2, z0 + j], -1)); st2 = noise(np.stack([x * 90, v * 4, z0 + 5 + j], -1)); deep = sm(.6, 1, fr) * sm(.1, .4, v)
    g = np.clip((.6 + .4 * sm(0, .66, v)) * (1 + .13 * st + .08 * st2) * (1 - .22 * deep) + .08 * sm(.6, 1, v), 0, 1); o = np.ones(u.shape + (3,))
    return o * g[..., None] ** 1.6, z0 + .86 - .1 * st, o * 0, (1 - fr) * .5 + st * .3, a
