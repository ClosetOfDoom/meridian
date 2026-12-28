# BUDOWNICTWO OSAD: narzedzia bryl (numpy + BVH Blendera). Uklad gry: y w gore, drzwi od strony +z, jednostki gry (postac ma ok. 6).
# UV na listwach z domy_tex.py: 12 j. = pelna szerokosc tekstury, 3 j. = wysokosc listwy. COLOR_0 = odcien * cien zaglebien / 2.
import math, json, struct
import numpy as np
UP = np.array([0, 1., 0]); LU, LV = 12., 3.
DREWNO, SCIANA, DACH, KAMIEN, TKANINA, PAS, DESKI, GLADKA = range(8)
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
A = lambda *x: np.array(x, float)
hor = lambda a, r=1., y=0.: np.array([math.sin(a) * r, y, math.cos(a) * r])   # kat 0 = drzwi (+z)
hexc = lambda h: np.array([((h >> 16) & 255) / 255., ((h >> 8) & 255) / 255., (h & 255) / 255.]) ** 2.2
class Bryla:
    def __init__(s, seed=1): s.V, s.U, s.C, s.F, s.n = [], [], [], [], 0; s.r = np.random.default_rng(seed)
    def add(s, V, U, C, F, na=None):
        """na: punkt odniesienia (sciany patrza OD niego) albo ('kier', wektor)"""
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3)
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-7; F, fn = F[ok], fn[ok]
        if na is not None and len(F):
            k = (fn @ np.asarray(na[1], float)).sum() if isinstance(na, tuple) and na[0] == 'kier' else (fn * (V[F].mean(1) - np.asarray(na, float))).sum()
            if k < 0: F = F[:, ::-1]
        C = np.broadcast_to(np.asarray(C, float), V.shape); s.V.append(V); s.U.append(np.asarray(U, float).reshape(-1, 2)); s.C.append(C.copy()); s.F.append(F + s.n); s.n += len(V)
    def siatka(s, P, listwa, U, T, tint=1., na=None):
        """P[n][m][3]; U w jednostkach gry wzdluz listwy, T 0..1 w poprzek listwy (0 = gora listwy)"""
        P = np.asarray(P, float); n, m = P.shape[:2]; i = np.arange(n * m).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
        U = np.broadcast_to(np.asarray(U, float), (n, m)); T = np.broadcast_to(np.asarray(T, float), (n, m)); t = np.asarray(tint, float); t = np.broadcast_to(t[..., None] if t.ndim == 2 else t, (n, m, 3))
        s.add(P, np.stack([U / LU, (listwa + .014 + .972 * np.clip(T, 0, 1)) / 8.], -1), t.reshape(-1, 3), np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]), na)
    def plat(s, a, b, c, d, listwa, kier, tint=1., t=(0, 1), u0=None, dl=None):
        """czworokat a,b (gora, lewo-prawo), d,c (dol)"""
        a, b, c, d = map(lambda x: np.asarray(x, float), (a, b, c, d)); u0 = s.r.random() * LU if u0 is None else u0; L = np.linalg.norm(b - a) if dl is None else dl
        s.siatka([[a, b], [d, c]], listwa, [[u0, u0 + L]] * 2, [[t[0]] * 2, [t[1]] * 2], tint, ('kier', kier))
    def rura(s, path, sek, listwa=DREWNO, tint=1., konce=True, obrot=None, szer=None):
        """path[n][3], sek[n][k][2] albo [k][2]: przekroj w ukladzie (bok, gora)"""
        P = np.asarray(path, float); n = len(P); sek = np.asarray(sek, float); sek = np.repeat(sek[None], n, 0) if sek.ndim == 2 else sek; k = sek.shape[1]; d = nrm(np.gradient(P, axis=0)); ref = A(0, 0, 1) if abs(d[0] @ UP) > .92 else UP
        if obrot is not None: ref = np.asarray(obrot, float)
        b = nrm(np.cross(d, ref)); g = np.cross(b, d); Q = P[:, None] + b[:, None] * sek[..., :1] + g[:, None] * sek[..., 1:]; Q = np.concatenate([Q, Q[:, :1]], 1); obw = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[0], axis=0), axis=1))]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        w = min(.94, obw[-1] / LV) if szer is None else szer; t0 = s.r.random() * (1 - w); u0 = s.r.random() * LU; odc = 1 + (s.r.random() - .5) * .22; tint = np.asarray(tint, float) * odc
        I = np.arange(n * (k + 1)).reshape(n, k + 1); a, bb, c, e = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); F = np.concatenate([np.stack([a, bb, c], 1), np.stack([a, c, e], 1)])
        V = Q.reshape(-1, 3); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); o = np.repeat(P, k + 1, 0)[F].mean(1)
        if (fn * (V[F].mean(1) - o)).sum() < 0: F = F[:, ::-1]
        T = t0 + w * obw / obw[-1]; s.add(V, np.stack([np.repeat((u0 + L)[:, None], k + 1, 1).ravel() / LU, (listwa + .014 + .972 * np.tile(T, n)) / 8.], -1), tint, F)
        if konce:
            for j, z in ((0, -1), (n - 1, 1)):
                R = Q[j, :-1]; c = R.mean(0); q = sek[j]; s.add(np.concatenate([[c], R]), np.stack([np.concatenate([[0], q[:, 0]]) / LU * .5 + t0, (listwa + .5 + np.clip(np.concatenate([[0], q[:, 1]]) * .12, -.45, .45)) / 8.], -1), tint * .82, [[0, i + 1, (i + 1) % k + 1] for i in range(k)], ('kier', d[j] * z))
    def belka(s, a, b, w, h=None, listwa=DREWNO, tint=1., faza=.16, obrot=None, zweza=1.):
        h = w if h is None else h; c = faza * min(w, h); q = np.array([[-w, -h + c], [-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]]); s.rura([a, b], [q, q * zweza], listwa, tint, obrot=obrot)
    def kloda(s, path, r, n=8, listwa=DREWNO, tint=1., konce=True):
        r = np.broadcast_to(np.asarray(r, float), (len(path),)); a = np.arange(n) * 2 * math.pi / n; kr = np.stack([np.cos(a), np.sin(a)], -1); s.rura(path, kr[None] * r[:, None, None], listwa, tint, konce)
    def obrot(s, prof, n, listwa, tint=1., sr=(0, 0), powt=None, T=None, kat=0., rf=None, na=None, zakres=1.):
        """bryla obrotowa: prof [(r, y)] od gory; rf(a) = mnoznik promienia (osmiokat, falowanie)"""
        prof = np.asarray(prof, float); a = kat + np.arange(n + 1) * 2 * math.pi * zakres / n; f = np.ones(n + 1) if rf is None else np.array([rf(x) for x in a]); R = prof[:, :1] * f[None]; P = np.stack([sr[0] + R * np.sin(a), np.repeat(prof[:, 1:], n + 1, 1), sr[1] + R * np.cos(a)], -1)
        obw = 2 * math.pi * prof[:, 0].max() * zakres; m = max(1, round(obw / LU)) if powt is None else powt; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); T = np.clip(L / max(LV, L[-1]), 0, 1) if T is None else np.asarray(T, float)
        s.siatka(P, listwa, np.linspace(0, m * LU, n + 1)[None] + s.r.random() * LU, T[:, None], tint, (sr[0], prof[:, 1].mean(), sr[1]) if na is None else na)
    def rzedami(s, prof, n, listwa, tint=1., sr=(0, 0), powt=None, rf=None, rz=3.):
        """jak obrot, ale faktura powtarza sie w pionie co rz jednostek (bez rozciagania)"""
        p = np.asarray(prof, float)[::-1]; R = lambda y: float(np.interp(y, p[:, 1], p[:, 0])); y = p[-1, 1]; u0 = s.r.random() * LU; powt = max(1, round(2 * math.pi * p[:, 0].max() / LU)) if powt is None else powt; a = np.arange(n + 1) * 2 * math.pi / n; f = np.array([1. if rf is None else rf(q) for q in a])
        while y > p[0, 1] + 1e-6:
            b = (math.ceil(y / rz - 1e-6) - 1) * rz; d = max(b, p[0, 1]); w = sorted({y, d, *[v for v in p[:, 1] if d < v < y]}, reverse=True); s.siatka([np.stack([sr[0] + R(v) * f * np.sin(a), np.full(n + 1, v), sr[1] + R(v) * f * np.cos(a)], -1) for v in w], listwa, (u0 + np.linspace(0, powt * LU, n + 1))[None], [[1 - (v - b) / rz] for v in w], tint, (sr[0], (y + d) / 2, sr[1])); y = d
    def pien(s, prof, pasy, rf=None, listwa=DREWNO, tint=1., m=3):
        """pien: sloj biegnie w gore, listwa odbijana lustrzanie dookola"""
        p = np.asarray(prof, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); u0 = s.r.random() * LU
        for i in range(pasy):
            t = np.linspace(0, 1, m + 1); a = (i + t) * 2 * math.pi / pasy; f = np.array([1. if rf is None else rf(q) for q in a]); s.siatka(np.stack([p[:, :1] * f * np.sin(a), np.repeat(p[:, 1:], m + 1, 1), p[:, :1] * f * np.cos(a)], -1), listwa, (u0 + L)[:, None], (t if i % 2 else 1 - t)[None], tint, (0, p[:, 1].mean(), 0))
    def pokrycie(s, S, nu, rzedy, grub, listwa=DACH, postrz=.0, zaklad=.35, tint=1., powt=None, dlug=None, na=None, zamk=True):
        """dach z zachodzacych rzedow; S(u, t) -> punkt, u 0..1 wzdluz okapu, t 0 (okap) .. 1 (kalenica)"""
        u = np.linspace(0, 1, nu + 1); e = 1e-3
        for j in range(rzedy):
            t0, t1 = j / rzedy, min(1, (j + 1 + zaklad) / rzedy); z = s.r.random(nu + 1) * postrz / rzedy; z[-1] = z[0] if zamk else z[-1]
            pt = lambda t: np.array([S(x, float(q)) for x, q in zip(u, np.broadcast_to(t, u.shape))])
            def norm(t): p = pt(t); du = np.array([S((x + e) % 1 if zamk else min(1, x + e), t) for x in u]) - np.array([S((x - e) % 1 if zamk else max(0, x - e), t) for x in u]); dt = pt(min(1, t + e)) - pt(max(0, t - e)); q = nrm(np.cross(du, dt)); o = A(0, p[:, 1].mean() - 6, 0) if na is None else np.asarray(na, float); return q * np.where((q * (p - o)).sum(1) < 0, -1, 1)[:, None]
            N0, N1 = norm(max(t0, .004)), norm(min(t1, .985)); lo = np.maximum(t0 - z, -.12); P = np.stack([pt(t1) + N1 * grub * .10, pt((t0 + t1) / 2 - z * .4) + N0 * grub * .78, pt(lo + .10 / rzedy) + N0 * grub * 1.08, pt(lo) + N0 * grub * .86, pt(lo + .05 / rzedy) - N0 * grub * .15])
            obw = np.linalg.norm(np.diff(P[2], axis=0), axis=1).sum() if dlug is None else dlug; m = max(1, round(obw / LU)) * LU if powt is None else powt * LU
            t = 1 + (s.r.random((1, nu + 1)) - .5) * .12; t[0, -1] = t[0, 0]; c = np.array([.94, 1., 1.04, .80, .42])[:, None] * t; s.siatka(P, listwa, (u * m + s.r.random() * LU)[None], np.array([.02, .48, .90, .985, .80])[:, None], c[..., None] * np.asarray(tint, float) if np.ndim(tint) else c * tint, A(0, P[..., 1].mean() - 14, 0) if na is None else na)
    def sciana(s, p0, p1, y0, y1, kier, listwa=SCIANA, tint=1., otw=None, gl=.45, rzad=3., f=None, okno_tint=.62):
        """pionowa plaszczyzna p0->p1 (x, z) od y0 do y1 w rzedach po 3 j.; otw = (x0, x1, ya, yb) w ulamkach szerokosci i w y; f(p) = odksztalcenie punktu"""
        p0, p1 = A(p0[0], 0, p0[1]), A(p1[0], 0, p1[1]); L = np.linalg.norm(p1 - p0); u0 = s.r.random() * LU; kier = nrm(np.asarray(kier, float)); g = (lambda p: p) if f is None else f
        def kaw(a, b, ya, yb):
            if b - a < 1e-3 or yb - ya < 1e-3: return
            y = ya
            while y < yb - 1e-6:
                q = min(yb, (math.floor(y / rzad + 1e-6) + 1) * rzad); m = max(2, int(math.ceil((b - a) * L / 2.6)) + 1); x = np.linspace(a, b, m); P = np.array([[g(p0 + (p1 - p0) * v + UP * h) for v in x] for h in (q, y)]); b0 = math.floor(y / rzad + 1e-6) * rzad
                s.siatka(P, listwa, (u0 + x * L)[None], np.array([[1 - (q - b0) / rzad], [1 - (y - b0) / rzad]]), tint, ('kier', kier)); y = q
        if otw is None: return kaw(0, 1, y0, y1)
        a, b, ya, yb = otw; kaw(0, a, y0, y1); kaw(b, 1, y0, y1); kaw(a, b, y0, ya); kaw(a, b, yb, y1); Q = lambda v, h, d: g(p0 + (p1 - p0) * v + UP * h) - kier * d; c = p0 + (p1 - p0) * (a + b) / 2
        for (v0, h0), (v1, h1) in (((a, ya), (a, yb)), ((b, ya), (b, yb)), ((a, ya), (b, ya)), ((a, yb), (b, yb))):
            m = A(*(p0 + (p1 - p0) * (v0 + v1) / 2)) + UP * (h0 + h1) / 2; s.plat(Q(v0, h0, 0), Q(v1, h1, 0), Q(v1, h1, gl), Q(v0, h0, gl), listwa, c + UP * (ya + yb) / 2 - m, okno_tint, (0, gl / 3))
    def plotno(s, P, tint=1., listwa=TKANINA, dl=None, T=(0, 1)):
        P = np.asarray(P, float); n, m = P.shape[:2]; L = np.linalg.norm(np.diff(P[0], axis=0), axis=1).sum(); L = max(1, round(L * 1.5)) / 1.5 if dl is None else dl; U = np.linspace(0, L, m)[None]; t = np.linspace(*T, n)[:, None]; k = np.cross(P[0, -1] - P[0, 0], P[-1, 0] - P[0, 0]); s.siatka(P, listwa, U, t, tint, ('kier', k)); s.siatka(P - nrm(k) * .06, listwa, U, t, np.asarray(tint) * .72, ('kier', -k))
    def garnek(s, x, y, z, r, tint=(.75, .42, .28), h=2.2): s.obrot([(r * .55, y + h * r), (r * .62, y + h * r * .93), (r * .46, y + h * r * .82), (r * .98, y + h * r * .52), (r * .82, y + h * r * .2), (r * .5, y)], 12, GLADKA, tint, (x, z), 1); s.obrot([(.01, y + h * r * .8), (r * .5, y + h * r * .9)], 12, GLADKA, .12, (x, z), 1, na=A(x, y - 9, z))
    def wynik(s): V, U, C, F = np.concatenate(s.V), np.concatenate(s.U), np.concatenate(s.C), np.concatenate(s.F); N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(N, F[:, i], fn) for i in range(3)]; return V, nrm(N), U, C, F
osmiokat = lambda a: math.cos(math.pi / 8) / math.cos((a + 1e-9) % (math.pi / 4) - math.pi / 8)   # 1 w narozniku; naroza w wielokrotnosciach 45 st.
sciany8 = lambda a: osmiokat(a + math.pi / 8)                                                      # plaska sciana na wprost drzwi
def ao(M, otoczenie, n=26, zas=11., grunt=True):
    """cien zaglebien z promieni; otoczenie: bryly, ktore stoja razem"""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    V, F, k = [], [], 0
    for v, _, _, _, f in otoczenie: V.append(v); F.append(f + k); k += len(v)
    if grunt: V.append(np.array([[-60, .0, -60], [60, .0, -60], [60, .0, 60], [-60, .0, 60]], float)); F.append(np.array([[0, 2, 1], [0, 3, 2]]) + k)
    B = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()); v, N = M[0], M[1]; r = np.random.default_rng(4); i = np.arange(n) + .5; z = np.sqrt(1 - i / n); q = i * 2.39996; D = np.stack([np.sqrt(1 - z * z) * np.cos(q), np.sqrt(1 - z * z) * np.sin(q), z], -1); out = np.empty(len(v))
    for j in range(len(v)):
        w = N[j]; b = nrm(np.cross(w, A(0, 1, 0) if abs(w[1]) < .9 else A(1, 0, 0))); c = np.cross(w, b); d = D[:, :1] * b + D[:, 1:2] * c + D[:, 2:] * w; p = Vector(v[j] + w * .09); s = 0.
        for e in d: h = B.ray_cast(p, Vector(e), zas)[3]; s += 1. if h is None else min(1., h / zas) ** .7 * .9
        out[j] = s / n
    return np.clip(.16 + .84 * out ** 1.15, 0, 1)
def glb(sciezka, M):
    """M: {nazwa: (V, N, U, C, F)}; COLOR_0 = barwa/2 (Uint8), pozycje i UV Float32"""
    buf, bv, ac, me, no = bytearray(), [], [], [], []
    def w(a, cel, typ, ct, mm=False):
        while len(buf) % 4: buf.append(0)
        bv.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=cel)); buf.extend(a.tobytes()); q = dict(bufferView=len(bv) - 1, componentType=ct, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
        if ct == 5121: q['normalized'] = True
        if mm: q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
        ac.append(q); return len(ac) - 1
    for n, (V, N, U, C, F) in M.items():
        c = np.concatenate([np.clip(C / 2, 0, 1), np.ones((len(C), 1))], 1); at = dict(POSITION=w(V.astype('<f4'), 34962, 'VEC3', 5126, True), NORMAL=w(N.astype('<f4'), 34962, 'VEC3', 5126), TEXCOORD_0=w(U.astype('<f4'), 34962, 'VEC2', 5126), COLOR_0=w((c * 255 + .5).astype('u1'), 34962, 'VEC4', 5121)); me.append(dict(name=n, primitives=[dict(attributes=at, indices=w(F.astype('<u4').ravel(), 34963, 'SCALAR', 5125))])); no.append(dict(name=n, mesh=len(me) - 1))
    while len(buf) % 4: buf.append(0)
    j = json.dumps(dict(asset=dict(version='2.0', generator='meridian domy'), scene=0, scenes=[dict(nodes=list(range(len(no))))], nodes=no, meshes=me, accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(buf))])).encode(); j += b' ' * (-len(j) % 4)
    open(sciezka, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
