# Zestaw do budowy sanktuariow (bpy 5.2, tryb -b): siatki z numpy w ukladzie GRY (x prawo, y gora, z front), azymut 0 = +Z, 90 = +X.
# Kazda plaszczyzna to prostokatna siatka (grid), wiec drugi kanal UV (mapa swiatla) pakuje sie bez rozwijania: jeden prostokat na siatke.
# LOD-y buduje ten sam kod z mniejsza liczba segmentow; prostokaty mapy swiatla sa wspolne (klucz siatki), wiec przejscie LOD nie zmienia cieni.
import math, zlib, struct
import numpy as np

RAD = math.pi / 180


def png(path, a):
    """a: HxWx3 float 0..1 (bez zmiany gammy) -> PNG 8 bit."""
    b = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    h, w, _ = b.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), b.reshape(h, w * 3)], 1).tobytes()
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 6)) + ch(b'IEND', b''))


def tnoise(n, beta=1.8, seed=0, m=None, lo=0):
    """szum kafelkowalny (widmo 1/f^beta), srednia 0, odch. 1."""
    m = m or n
    r = np.random.default_rng(seed)
    f = np.sqrt((np.fft.fftfreq(m)[:, None] * m) ** 2 + (np.fft.fftfreq(n)[None] * n) ** 2)
    f[0, 0] = 1
    amp = f ** (-beta)
    amp[f <= lo] = 0
    amp[0, 0] = 0
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((m, n))) * amp).real
    return (z - z.mean()) / z.std()


def normal_map(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-dx, dy, np.ones_like(h)], -1)   # wiersz 0 = gora obrazu (v rosnie w dol obrazu -> znak +dy)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * .5 + .5


def noise3(p, s=1.0, seed=0):
    """gladki szum przestrzenny z sum sinusow, ok. -1..1; p: (...,3)."""
    r = np.random.default_rng(100 + seed)
    out = 0
    for i in range(7):
        d = r.standard_normal(3)
        d = d / np.linalg.norm(d) * (1.0 + .45 * i) * s
        out = out + np.sin(p @ d + r.uniform(0, 6.28)) * (1 / (1 + .35 * i))
    return out / 3.2


class Mesh:
    def __init__(s, lod=0, rects=None):
        s.lod = lod
        s.P, s.N, s.UV, s.L, s.C, s.F, s.M = [], [], [], [], [], [], []
        s.n = 0
        s.mats = []
        s.rects = rects if rects is not None else {}
        s.cnt = {}
        s.T = [np.eye(4)]
        s.key = 'x'
        s.w = 1.0
        s.used = []

    # --- przeksztalcenia
    def push(s, m):
        s.T.append(s.T[-1] @ m)

    def pop(s):
        s.T.pop()

    def seg(s, n, lo=3):
        return max(lo, int(round(n / (1, 2.2, 4.5)[s.lod])))

    def grid(s, P, mat, tile=32.0, row=None, col=(1, 1, 1), var=.1, wrap=False, flip=False, dirt=None, uoff=0.0, N=None, uvs=None, w=1.0):
        """P: (nv+1, nu+1, 3). mat: nazwa; row: wiersz arkusza zlota (0..3) albo None = kafel co `tile` jednostek."""
        P = np.asarray(P, float)
        nv, nu = P.shape[0] - 1, P.shape[1] - 1
        T = s.T[-1]
        P = P @ T[:3, :3].T + T[:3, 3]
        dU = np.linalg.norm(np.diff(P, axis=1), axis=2)
        dV = np.linalg.norm(np.diff(P, axis=0), axis=2)
        lu, lv = max(1e-3, dU.sum(1).mean()), max(1e-3, dV.sum(0).mean())
        cu = np.concatenate([[0], np.cumsum(dU.mean(0))])
        cu = cu / max(cu[-1], 1e-9)
        cv = np.concatenate([[0], np.cumsum(dV.mean(1))])
        cv = cv / max(cv[-1], 1e-9)
        if uvs is not None:
            U, V = uvs
        elif row is not None:
            rep = max(1, round(lu / (4 * lv))) if wrap else lu / (4 * lv)
            m = .03
            U = np.tile(cu * rep + uoff, (nv + 1, 1))
            V = np.tile((1 - (row + 1) / 4 + (m + cv * (1 - 2 * m)) / 4)[:, None], (1, nu + 1))
        else:
            rep = max(1, round(lu / tile)) if wrap else lu / tile
            U = np.tile(cu * rep + uoff, (nv + 1, 1))
            V = np.tile((cv * lv / tile)[:, None], (1, nu + 1))
        # normalne z siatki
        if N is None:
            du = np.empty_like(P)
            du[:, 1:-1] = P[:, 2:] - P[:, :-2]
            du[:, 0] = P[:, 1] - P[:, 0]
            du[:, -1] = P[:, -1] - P[:, -2]
            if wrap:
                du[:, 0] = du[:, -1] = P[:, 1] - P[:, -2]
            dv = np.empty_like(P)
            dv[1:-1] = P[2:] - P[:-2]
            dv[0] = P[1] - P[0]
            dv[-1] = P[-1] - P[-2]
            N = np.cross(du, dv)
            l = np.linalg.norm(N, axis=2, keepdims=True)
            bad = l[..., 0] < 1e-9
            N = N / np.maximum(l, 1e-9)
            if bad.any():
                avg = N[~bad].mean(0) if (~bad).any() else np.array([0, 1, 0])
                N[bad] = avg / max(np.linalg.norm(avg), 1e-9)
        else:
            N = N @ T[:3, :3].T
            N = N / np.linalg.norm(N, axis=2, keepdims=True)
        if flip:
            N = -N
        k = s.key + ':' + str(s.cnt.setdefault(s.key, 0))
        s.cnt[s.key] += 1
        if k not in s.rects:
            s.rects[k] = [lu, lv, w * s.w]
        s.used.append(k)
        f = 1 + var * noise3(P, .035, 3) + var * .6 * noise3(P, .16, 5)
        c = np.asarray(col, float)[None, None] * f[..., None]
        if dirt is not None:   # (y0, y1, kolor): przy y0 pelny brud, przy y1 czysto
            y0, y1, dc = dirt
            t = np.clip((P[..., 1] - y0) / (y1 - y0) + .25 * noise3(P, .12, 9), 0, 1)[..., None]
            c = c * (t + (1 - t) * np.asarray(dc)[None, None])
        if mat not in s.mats:
            s.mats.append(mat)
        base = s.n
        s.P.append(P.reshape(-1, 3))
        s.N.append(N.reshape(-1, 3))
        s.UV.append(np.stack([U, V], -1).reshape(-1, 2))
        s.L.append((k, np.stack([np.tile(cu, (nv + 1, 1)), np.tile(cv[:, None], (1, nu + 1))], -1).reshape(-1, 2)))
        s.C.append(np.clip(c, 0, 1).reshape(-1, 3))
        idx = np.arange((nv + 1) * (nu + 1)).reshape(nv + 1, nu + 1) + base
        a, b, d, e = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
        q = np.stack([a, b, d, e], -1).reshape(-1, 4)
        if flip:
            q = q[:, ::-1]
        s.F.append(q)
        s.M.append(np.full(len(q), s.mats.index(mat)))
        s.n += (nv + 1) * (nu + 1)

    # --- bryly
    def lathe(s, prof, mat='stone', n=48, a0=0, a1=360, cx=0, cz=0, hard=True, row=None, flute=None, disp=None, close=False, **k):
        """prof: [(r,y),...] od dolu po zewnetrznej stronie do gory i do srodka (normalne na zewnatrz). hard: osobna siatka na odcinek."""
        full = abs(a1 - a0) >= 359.99
        m = s.seg(n * (abs(a1 - a0) / 360 if not full else 1), 6 if full else 1)
        a = np.linspace(a0, a1, m + 1) * RAD
        pr = np.asarray(prof, float)
        if close:
            pr = np.concatenate([pr, pr[:1]])
        rows = [(i, i + 2) for i in range(len(pr) - 1)] if hard else [(0, len(pr))]
        for i0, i1 in rows:
            seg = pr[i0:i1]
            if np.abs(np.diff(seg, axis=0)).sum() < 1e-6:
                continue
            r = np.tile(seg[:, :1], (1, m + 1))
            y = np.tile(seg[:, 1:2], (1, m + 1))
            if flute:
                r = r * (1 - flute[1] * (.5 - .5 * np.cos(a * flute[0])) ** .5)[None]
            P = np.stack([cx + r * np.sin(a), y, cz + r * np.cos(a)], -1)
            if disp:
                P = disp(P, np.linspace(0, 1, len(seg))[:, None])
            rw = row[i0] if isinstance(row, (list, tuple)) else row
            mt = mat[i0] if isinstance(mat, (list, tuple)) else mat
            if rw is None and mt == 'gold':
                rw = 0
            s.grid(P, mt, row=rw if mt == 'gold' else None, wrap=full, **k)

    def ringfloor(s, r0, r1, y, mat='stone', row=None, cx=0, cz=0, n=96, parts=4, nr=1, **k):
        """pozioma tarcza/pierscien w sektorach (r0 wewn., r1 zewn.)."""
        for q in range(parts):
            m = s.seg(n / parts, 3)
            a = np.linspace(q * 360 / parts, (q + 1) * 360 / parts, m + 1) * RAD
            r = np.linspace(r1, r0, nr + 1)[:, None]
            P = np.stack([cx + r * np.sin(a), np.full((nr + 1, m + 1), y, float), cz + r * np.cos(a)], -1)
            if row is None and mat != 'gold':
                rm = max(r1 * .75, 6)
                t = k.get('tile', 32.0)
                rep = max(1, round(2 * math.pi * rm / parts / t))
                U = np.tile(np.linspace(0, rep, m + 1), (nr + 1, 1))
                V = np.tile((r1 - r) / t, (1, m + 1))
                s.grid(P, mat, uvs=(U, V), **{**k, 'N': np.tile([0., 1., 0.], (nr + 1, m + 1, 1))})
            else:
                lu = 2 * math.pi * (r0 + r1) / 2 / parts
                rep = max(1, round(lu / (4 * (r1 - r0))))
                U = np.tile(np.linspace(0, rep, m + 1), (nr + 1, 1))
                rw = row or 0
                V = np.tile(1 - (rw + 1) / 4 + (.03 + np.linspace(0, 1, nr + 1)[:, None] * .94) / 4, (1, m + 1))
                s.grid(P, mat, uvs=(U, V), **{**k, 'N': np.tile([0., 1., 0.], (nr + 1, m + 1, 1))})

    def box(s, c, h, yaw=0, mat='stone', rnd=0.0, faces='xXyYzZ', row=None, tilt=None, **k):
        """c srodek, h polowy wymiarow, yaw w stopniach (0: os z = +Z). rnd > 0: zaokraglone krawedzie (tylko LOD0)."""
        cy, sy = math.cos(yaw * RAD), math.sin(yaw * RAD)
        R = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        if tilt is not None:
            R = R @ rot(*tilt)[:3, :3]
        M = np.eye(4)
        M[:3, :3] = R
        M[:3, 3] = c
        s.push(M)
        hx, hy, hz = h
        ax = {'X': ((0, 0, -1), (0, 1, 0), (1, 0, 0), hz, hy, hx), 'x': ((0, 0, 1), (0, 1, 0), (-1, 0, 0), hz, hy, hx),
              'Z': ((1, 0, 0), (0, 1, 0), (0, 0, 1), hx, hy, hz), 'z': ((-1, 0, 0), (0, 1, 0), (0, 0, -1), hx, hy, hz),
              'Y': ((1, 0, 0), (0, 0, -1), (0, 1, 0), hx, hz, hy), 'y': ((1, 0, 0), (0, 0, 1), (0, -1, 0), hx, hz, hy)}
        r = rnd if s.lod == 0 else 0
        for f in faces:
            u, v, n, a, b, d = ax[f]
            u, v, n = map(np.array, (u, v, n))
            if r:
                tu = np.array([-a, -a + r, a - r, a])
                tv = np.array([-b, -b + r, b - r, b])
                eu, ev = np.array([-1, 0, 0, 1]), np.array([-1, 0, 0, 1])
            else:
                tu, tv, eu, ev = np.array([-a, a]), np.array([-b, b]), np.zeros(2), np.zeros(2)
            k1 = r * .293
            P = (tu - eu * k1)[None, :, None] * u + (tv - ev * k1)[:, None, None] * v + (d - k1 * np.maximum(np.abs(eu)[None], np.abs(ev)[:, None]))[..., None] * n
            Nn = n + eu[None, :, None] * u + ev[:, None, None] * v
            s.grid(P, mat, N=Nn.astype(float), row=row if mat == 'gold' else None, **k)
        s.pop()

    def tube(s, path, rad, mat='gold', n=8, row=0, up=(0, 1, 0), flat=1.0, cap=False, **k):
        """rura wzdluz lamanej; rad: liczba albo lista; flat: splaszczenie w osi binormalnej."""
        p = np.asarray(path, float)
        rad = np.broadcast_to(np.asarray(rad, float), (len(p),))
        t = np.gradient(p, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        u = np.cross(np.broadcast_to(np.asarray(up, float), t.shape), t)
        bad = np.linalg.norm(u, axis=1) < 1e-3
        u[bad] = np.cross(np.array([1., .1, 0]), t[bad])
        u /= np.linalg.norm(u, axis=1, keepdims=True)
        v = np.cross(t, u)
        m = s.seg(n, 4)
        a = np.linspace(0, 2 * math.pi, m + 1)
        P = p[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + flat * np.sin(a)[None, :, None] * v[:, None])
        s.grid(P, mat, row=row if mat == 'gold' else None, wrap=True, **k)
        if cap:
            for e, fl in ((0, True), (-1, False)):
                Q = np.stack([P[e], np.tile(p[e], (m + 1, 1))])
                s.grid(Q, mat, row=0 if mat == 'gold' else None, flip=fl, N=np.tile(t[e], (2, m + 1, 1)), **k)

    def ball(s, c, r, mat='gold', n=16, sq=1.0, disp=0, seed=0, row=0, **k):
        m, j = s.seg(n, 6), s.seg(n / 2, 3)
        a = np.linspace(0, 2 * math.pi, m + 1)
        b = np.linspace(-math.pi / 2, math.pi / 2, j + 1)[:, None]
        d = np.stack([np.cos(b) * np.sin(a), np.sin(b) * np.ones_like(a), np.cos(b) * np.cos(a)], -1)
        q = d * r
        if disp:
            q = q * (1 + disp * noise3(d * 2.2 + seed, 1.0, seed))[..., None]
        q[..., 1] *= sq
        s.grid(q + np.asarray(c, float), mat, row=row if mat == 'gold' else None, wrap=True, **k)

    def leaves(s, C, size, rng, col, var=.25, flat=.35):
        """liscie: romby (2 trojkaty) wokol punktow C z losowa orientacja; normalne jak chmura (od srodka)."""
        n = len(C)
        step = (1, 2, 5)[s.lod]
        C = C[::step]
        size = size * (1, 1.45, 2.3)[s.lod]
        n = len(C)
        ctr = C.mean(0)
        d = rng.standard_normal((n, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        e = np.cross(d, rng.standard_normal((n, 3)))
        e /= np.linalg.norm(e, axis=1, keepdims=True)
        z = size * rng.uniform(.65, 1.25, (n, 1))
        nn = C - ctr
        nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6) + np.array([0, .35, 0])
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        P = np.stack([C - d * z, C + e * z * flat, C + d * z, C - e * z * flat], 1).reshape(-1, 3)
        T = s.T[-1]
        P = P @ T[:3, :3].T + T[:3, 3]
        if 'leaf' not in s.mats:
            s.mats.append('leaf')
        f = rng.uniform(1 - var, 1 + var, (n, 1)) * (0.72 + .4 * np.clip(nn[:, 1:2] + .3, 0, 1))
        cc = np.repeat(np.clip(np.asarray(col)[None] * f, 0, 1), 4, 0)
        k = s.key + ':L' + str(s.cnt.setdefault(s.key + 'L', 0))
        s.cnt[s.key + 'L'] += 1
        s.rects.setdefault(k, [1.5, 1.5, 1.0])
        s.used.append(k)
        s.P.append(P); s.N.append(np.repeat(nn @ T[:3, :3].T, 4, 0)); s.C.append(cc)
        s.UV.append(np.tile([[0, 0], [1, 0], [1, 1], [0, 1.]], (n, 1)))
        s.L.append((k, np.full((n * 4, 2), .5)))
        s.F.append(np.arange(n * 4).reshape(-1, 4) + s.n)
        s.M.append(np.full(n, s.mats.index('leaf')))
        s.n += n * 4


    def raw(s, P, N, UV, LM, F, mat, size, col=(1, 1, 1), var=.1, w=1.0):
        """gotowa siatka trojkatow z wlasnym rozwinieciem LM (0..1) w jednym prostokacie mapy swiatla o rozmiarze size."""
        T = s.T[-1]
        P = np.asarray(P, float) @ T[:3, :3].T + T[:3, 3]
        N = np.asarray(N, float) @ T[:3, :3].T
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        k = s.key + ':R' + str(s.cnt.setdefault(s.key + 'R', 0))
        s.cnt[s.key + 'R'] += 1
        s.rects.setdefault(k, [size[0], size[1], w * s.w])
        s.used.append(k)
        if mat not in s.mats:
            s.mats.append(mat)
        f = 1 + var * noise3(P, .035, 3) + var * .6 * noise3(P, .16, 5)
        s.P.append(P); s.N.append(N); s.UV.append(np.asarray(UV, float)); s.L.append((k, np.asarray(LM, float)))
        s.C.append(np.clip(np.asarray(col, float)[None] * f[:, None], 0, 1))
        F = np.asarray(F); s.F.append(np.concatenate([F, F[:, 2:3]], 1) + s.n); s.M.append(np.full(len(F), s.mats.index(mat)))
        s.n += len(P)

def rot(ax, deg):
    a = deg * RAD
    x, y, z = np.asarray(ax, float) / np.linalg.norm(ax)
    c, s_, t = math.cos(a), math.sin(a), 1 - math.cos(a)
    M = np.eye(4)
    M[:3, :3] = [[t * x * x + c, t * x * y - s_ * z, t * x * z + s_ * y], [t * x * y + s_ * z, t * y * y + c, t * y * z - s_ * x], [t * x * z - s_ * y, t * y * z + s_ * x, t * z * z + c]]
    return M


def move(x, y, z):
    M = np.eye(4)
    M[:3, 3] = (x, y, z)
    return M


# --- plaskie scianki, kry (podloga floe) i nieregularne plyty
def facet(P):
    """siatka -> plaskie scianki: kazdy wewnetrzny wiersz i kolumna podwojone, normalna na czworokat (zdegenerowane paski wypadaja przy eksporcie)."""
    P = np.asarray(P, float); nv, nu = P.shape[0] - 1, P.shape[1] - 1
    a, b, c, d = P[:-1, :-1], P[:-1, 1:], P[1:, 1:], P[1:, :-1]
    N = np.cross(c - a, d - b); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    iv = np.repeat(np.arange(nv + 1), 2)[1:-1]; iu = np.repeat(np.arange(nu + 1), 2)[1:-1]
    qv = np.repeat(np.arange(nv), 2); qu = np.repeat(np.arange(nu), 2)
    return P[iv][:, iu], N[qv][:, qu]


def fgrid(b, P, mat, out, **k):
    """scianki; out: punkt wewnetrzny, od ktorego normalne maja odchodzic."""
    Q, N = facet(P)
    m = np.abs(N).sum(2) > .1
    b.grid(Q, mat, N=N, flip=(((Q[m] - np.asarray(out, float)) * N[m]).sum(1)).mean() < 0, **k)


def corners(f):
    n = len(f['R']); a = np.arange(n + 1) * 2 * math.pi / n; R = np.array(f['R'] + f['R'][:1])
    return np.stack([f['x'] + R * np.sin(a), f['z'] + R * np.cos(a)], -1)


def outline(f, sub):
    c = corners(f)
    return np.concatenate([c[i] + (c[i + 1] - c[i]) * np.arange(sub)[:, None] / sub for i in range(len(c) - 1)] + [c[-1:]])


def up(P):
    return np.tile([0., 1., 0.], P.shape[:2] + (1,))


def top_of(b, f, mat='ice', col=(.80, .92, 1), tile=64, nr=3):
    """gorna plaszczyzna kry: UV z polozenia, wiec bez szwow miedzy krami."""
    q = outline(f, 4 if b.lod == 0 else 1); c = np.array([f['x'], f['z']])
    p = c + (q[None] - c) * np.linspace(1, 0.002, nr + 1)[:, None, None]
    P = np.stack([p[..., 0], np.full(p.shape[:2], float(f['y'])), p[..., 1]], -1)
    b.grid(P, mat, uvs=(P[..., 0] / tile, P[..., 2] / tile), N=up(P), col=col, var=.12)


def orient(b, n):
    """obieg ostatniej siatki zgodny z normalna n (srednia po czworokatach)."""
    P, F = b.P[-1], b.F[-1] - (b.n - len(b.P[-1])); v = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]).sum(0)
    if v @ (b.T[-1][:3, :3] @ np.asarray(n, float)) < 0:
        b.F[-1] = b.F[-1][:, ::-1]


def flat(b, P, n, mat, **k):
    """plaska siatka o podanej normalnej, obieg dopasowany."""
    P = np.asarray(P, float); n = np.asarray(n, float); b.grid(P, mat, N=np.tile(n / np.linalg.norm(n), P.shape[:2] + (1,)), **k); orient(b, n)


def outward(b, ref):
    """ostatnia siatka: normalne i obieg od punktu ref (w ukladzie lokalnym b)."""
    T = b.T[-1]; r = T[:3, :3] @ np.asarray(ref, float) + T[:3, 3]; P, N = b.P[-1], b.N[-1]
    if ((P - r) * N).sum() < 0:
        b.N[-1] = -N; b.F[-1] = b.F[-1][:, ::-1]


def ramp(t, cs):
    """barwa z listy kolorow rozlozonych rowno na 0..1."""
    cs = np.asarray(cs, float); t = np.clip(t, 0, 1) * (len(cs) - 1); i = np.minimum(t.astype(int), len(cs) - 2); f = (t - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def rock(b, f, seed, mat='stone', cols=((1, 1, 1), (.62, .60, .78)), tile=44):
    """wyspa pod podloga: obrys jak bryla kolizji (ROCK), oble polki, zwezenie ku dolowi."""
    q = outline(f, max(1, (54, 30, 18)[b.lod] // len(f['R']))); c = np.array([f['x'], f['z']]); n = len(q) - 1; a = np.arange(n + 1) / n * 2 * math.pi; y, W, H = f['y'], f['wall'], f['deep']; rows = [(1, y, 0), (1.0, y - W * .3, 0), (.985, y - W, 0)]; K = (14, 8, 4)[b.lod]
    rows += [((1 - t ** 1.55) ** .8 if t < 1 else .006, y - W - H * t, t) for t in np.linspace(0, 1, K + 1)[1:]]; P = []; C = []
    for i, (s, yy, t) in enumerate(rows):
        d = np.stack([np.sin(a), np.cos(a), np.full(n + 1, yy * .02)], -1); j = 1 + min(1, t * 4) * (.13 * noise3(d * 2.4 + seed, 1, seed) + .05 * noise3(d * 7 + seed, 1, seed + 1)) + (.012 * noise3(d * 8, 1, seed + 2) - .010 if i else 0); j[-1] = j[0]
        p = c + (q - c) * (s * j)[:, None]; P.append(np.stack([p[:, 0], np.full(n + 1, float(yy)), p[:, 1]], -1)); C.append(np.tile(np.array(cols[0]) * (1 - t) + np.array(cols[1]) * t, (n + 1, 1)))
    P = np.array(P); rep = max(1, round(2 * math.pi * np.mean(f['R']) / tile)); b.w = .4; b.grid(P, mat, uvs=(np.tile(np.arange(n + 1) / n * rep, (len(P), 1)), P[..., 1] / tile), wrap=True, flip=True, var=.14); b.C[-1] = np.clip(b.C[-1] * np.array(C).reshape(-1, 3), 0, 1); outward(b, (f['x'], y - W - H * .3, f['z'])); b.w = 1


def slab(b, c, h, yaw, seed, taper=0.0, tilt=None, jag=.06, tile=22, mat='slate', col=(.86, .90, 1)):
    """nieregularna plyta kamienia: osmiobok, plaskie scianki, gorna plaszczyzna dokladnie na c.y + h.y."""
    r = np.random.default_rng(seed); hx, hy, hz = h
    k = min(hx, hz) * .34; s = lambda: k * r.uniform(.3, 1)
    q = np.array([(hx - s(), hz), (hx, hz - s()), (hx, -hz + s()), (hx - s(), -hz), (-hx + s(), -hz), (-hx, -hz + s()), (-hx, hz - s()), (-hx + s(), hz)])
    q = np.concatenate([q, q[:1]]); M = move(*c) @ rot((0, 1, 0), yaw)
    if tilt is not None:
        M = M @ rot(*tilt)
    b.push(M)
    e = 1 - jag * r.uniform(.2, 1, (9, 1)); e[-1] = e[0]
    t = 1 - taper
    ring = lambda s, y: np.stack([(q * s)[:, 0], np.full(9, float(y)), (q * s)[:, 1]], -1)
    P = np.array([ring(e, -hy), ring(1.0, -hy * .2), ring(1 - taper * .55, hy * .55), ring(t, hy - min(.25, hy * .3)), ring(t * .985, hy)])
    if b.lod:
        P = P[[0, 4]] if b.lod == 2 else P[[0, 2, 4]]
    fgrid(b, P, mat, (0, 0, 0), col=col, tile=tile, var=.16)
    T = np.array([ring(t * .985, hy), ring(.002, hy)])
    b.grid(T, mat, uvs=(T[..., 0] / tile + seed * .31, T[..., 2] / tile), N=up(T), col=col, var=.16)
    b.pop()


def pack(rects, size, pad=3):
    """polki: klucz -> (x, y, w, h) w pikselach; gestosc dobierana tak, by wszystko sie zmiescilo."""
    keys = list(rects)
    lo, hi = .05, 20.0
    best = None
    for _ in range(26):
        d = (lo + hi) / 2
        it = []
        for k in keys:
            lu, lv, w = rects[k]
            pw, ph = max(2, min(size - 2 * pad, lu * d * w)), max(2, min(size - 2 * pad, lv * d * w))
            it.append((k, pw, ph, ph > pw))
        it.sort(key=lambda t: -min(t[1], t[2]))
        x = y = pad
        sh = 0
        out = {}
        ok = True
        for k, pw, ph, r in it:
            a, b = (ph, pw) if r else (pw, ph)
            a, b = math.ceil(a), math.ceil(b)
            if x + a + pad > size:
                x = pad
                y += sh + pad
                sh = 0
            if y + b + pad > size:
                ok = False
                break
            out[k] = (x, y, a, b, r)
            x += a + pad
            sh = max(sh, b)
        if ok:
            best, lo = (d, out), d
        else:
            hi = d
    return best


def to_blender(bpy, name, m, layout, size, mats):
    P = np.concatenate(m.P); N = np.concatenate(m.N); UV = np.concatenate(m.UV); C = np.concatenate(m.C)
    F = np.concatenate(m.F); M = np.concatenate(m.M)
    L = np.zeros((len(P), 2))
    if layout:
        o = 0
        for k, q in m.L:
            x, y, a, b, r = layout[k]
            u, v = (q[:, 1], q[:, 0]) if r else (q[:, 0], q[:, 1])
            L[o:o + len(q), 0] = (x + .5 + u * (a - 1)) / size
            L[o:o + len(q), 1] = (y + .5 + v * (b - 1)) / size
            o += len(q)
    # czworokaty -> trojkaty, bez zdegenerowanych
    A = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); MA = np.concatenate([M, M])
    e = np.linalg.norm(np.cross(P[A[:, 1]] - P[A[:, 0]], P[A[:, 2]] - P[A[:, 0]]), axis=1)
    keep = e > 1e-5
    A, MA = A[keep], MA[keep]
    g2b = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(g2b(P).tolist(), [], A.tolist())
    for mt in m.mats:
        me.materials.append(mats(mt))
    me.polygons.foreach_set('material_index', MA.astype(np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(A), bool))
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    for nm, src in (('UVMap', UV), ('LM', L)) if layout else (('UVMap', UV),):
        l = me.uv_layers.new(name=nm)
        l.data.foreach_set('uv', src[vi].astype(np.float32).ravel())
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
    ca.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    me.color_attributes.active_color = ca
    me.update()
    me.normals_split_custom_set_from_vertices(g2b(N).tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob, len(A)
