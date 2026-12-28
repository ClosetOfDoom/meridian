# MIEJSCA ODKRYWALNE: bryly z pol odleglosci (numpy) -> jedna siatka z jaskiniami, nawisami i lukami, bez laczen i dziur.
# Pole: funkcja f(P) -> (odleglosc, material); P (n,3), y w gore, y=0 poziom gruntu, spod bryly do -12 (chowa sie w nierownym terenie).
# siatka_pola: siatka powierzchniowa, wierzcholki dociagniete do pola, uv z dominujacej osi, AO z samego pola.
# mapa: to samo pole daje kola kolizji, wysokosc wierzchu (mozna na nim wyladowac) i strop nad pustka, wiec to, co widac, jest tym, co zatrzymuje.
import math
import numpy as np
from rosliny_lib import nrm, lerp, smooth, siatka, G, UP
def _h(i, j, k, s): n = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 97231) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
def szum(P, s=0):
    """szum wartosci -1..1"""
    P = np.asarray(P, float); I = np.floor(P).astype(np.int64); F = P - I; F = F * F * (3 - 2 * F); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(I[..., 0] + a, I[..., 1] + b, I[..., 2] + c, s) * (F[..., 0] if a else 1 - F[..., 0]) * (F[..., 1] if b else 1 - F[..., 1]) * (F[..., 2] if c else 1 - F[..., 2])
    return r * 2 - 1
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
smax = lambda a, b, k: -smin(-a, -b, k)
def kapsula(P, a, b, ra, rb=None):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip((P - a) @ d / max(1e-9, d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra if rb is None else ra + (rb - ra) * t)
def elipsoida(P, c, r): q = (P - np.asarray(c, float)) / np.asarray(r, float); k = np.linalg.norm(q, axis=-1); return (k - 1) * min(r) * (1 + 0 * k)
def pudlo(P, c, r, zaokr=0): q = np.abs(P - np.asarray(c, float)) - np.asarray(r, float) + zaokr; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - zaokr
def slup(P, x, z, r, y1, n=6, obr=0., y0=-14):
    """graniastoslup n-katny"""
    X, Zz = P[..., 0] - x, P[..., 2] - z; a = np.arctan2(Zz, X) - obr; s = 2 * math.pi / n; a = (a + s / 2) % s - s / 2; d = np.hypot(X, Zz) * np.cos(a) - r; return np.maximum(d, np.maximum(P[..., 1] - y1, y0 - P[..., 1]))
def suma(*x):
    """[(odleglosc, material), ...] -> najblizsza"""
    D = np.stack([np.broadcast_to(d, x[0][0].shape) for d, _ in x]); k = D.argmin(0); M = np.stack([np.broadcast_to(m, x[0][0].shape) for _, m in x]); return np.take_along_axis(D, k[None], 0)[0], np.take_along_axis(M, k[None], 0)[0]
def _licz(f, P):   # porcjami, bez zapychania pamieci
    d, m = [], []
    for i in range(0, len(P), 400000): a, b = f(P[i:i + 400000]); d.append(a); m.append(np.broadcast_to(b, a.shape))
    return np.concatenate(d), np.concatenate(m).astype(int)
def _grad(f, p, e=.12): return nrm(np.stack([_licz(f, p + v)[0] - _licz(f, p - v)[0] for v in np.eye(3) * e], -1))

def rozdziel(S):
    """usuwa uklady szachownicowe (dwa naroza w srodku po przekatnej), z ktorych powstaja krawedzie o czterech scianach: dopelnia je bryla"""
    S = S.copy()
    for _ in range(60):
        zm = 0
        for a, b in ((0, 1), (0, 2), (1, 2)):
            def w(i, j): q = [slice(None)] * 3; q[a] = slice(i, S.shape[a] - 1 + i); q[b] = slice(j, S.shape[b] - 1 + j); return tuple(q)
            for (p, r, u, v) in ((w(0, 0), w(1, 1), w(0, 1), w(1, 0)), (w(0, 1), w(1, 0), w(0, 0), w(1, 1))):
                k = (S[p] < 0) & (S[r] < 0) & (S[u] >= 0) & (S[v] >= 0)
                if k.any(): zm += int(k.sum()); x = S[u]; x[k] = -.05; S[u] = x
        c = lambda i, j, k: S[i:S.shape[0] - 1 + i, j:S.shape[1] - 1 + j, k:S.shape[2] - 1 + k]; suma = sum((c(i, j, k) < 0).astype(int) for i in (0, 1) for j in (0, 1) for k in (0, 1))
        for i, j, k in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)):
            A_, B_ = c(i, j, k), c(1 - i, 1 - j, 1 - k); m = (A_ < 0) & (B_ < 0) & (suma == 2)
            if m.any(): zm += int(m.sum()); x = c(1 - i, j, k); x[m] = -.05
            m = (A_ >= 0) & (B_ >= 0) & (suma == 6)
            if m.any(): zm += int(m.sum()); A_[m] = -.05
        if not zm: break
    return S
def siatka_pola(g, f, lo, hi, h, MAT, dno=-9., szczelna=False):
    """MAT[material] = (kafel kolumnowy, barwa, j. na szerokosc kolumny, j. na wysokosc, swiecenie[, 1 = warstwy skaly na tej samej wysokosci na wszystkich scianach, material na wierzchu polek])"""
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; n = tuple(len(a) for a in ax); P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); S = _licz(f, P)[0].reshape(n); S = rozdziel(S) if szczelna else S; ins = S < 0
    acc = np.zeros(tuple(k - 1 for k in n) + (3,)); cnt = np.zeros(tuple(k - 1 for k in n)); E = np.eye(3, dtype=int); kr = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; s0 = [slice(None)] * 3; s1 = list(s0); s0[a] = slice(0, -1); s1[a] = slice(1, None); A, B = S[tuple(s0)], S[tuple(s1)]; cr = (A < 0) != (B < 0); idx = np.argwhere(cr); t = (A[cr] / (A[cr] - B[cr])); q = idx.astype(float); q[:, a] += t; kr.append((idx, A[cr] < 0))
        for u in (0, 1):
            for v in (0, 1):
                k = idx - u * E[b] - v * E[c]; ok = (k >= 0).all(1) & (k < np.array(n) - 1).all(1); np.add.at(acc, tuple(k[ok].T), q[ok]); np.add.at(cnt, tuple(k[ok].T), 1)
    akt = cnt > 0; num = np.full(cnt.shape, -1); num[akt] = np.arange(akt.sum()); V = np.array(lo) + acc[akt] / cnt[akt][:, None] * h
    for _ in range(2): N = _grad(f, V); V = V - N * np.clip(_licz(f, V)[0], -h * .6, h * .6)[:, None]
    F = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; idx, wn = kr[a]; ok = (idx[:, b] > 0) & (idx[:, c] > 0) & (idx[:, b] < n[b] - 1) & (idx[:, c] < n[c] - 1); idx, wn = idx[ok], wn[ok]; q = [num[tuple((idx - u * E[b] - v * E[c]).T)] for u, v in ((1, 1), (0, 1), (0, 0), (1, 0))]; Q = np.stack(q, 1); Q[~wn] = Q[~wn][:, ::-1]; F.append(Q)
    Q = np.concatenate(F); Q = Q[(Q >= 0).all(1)]; Q = Q[V[Q][:, :, 1].max(1) > dno]; T_ = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); N = _grad(f, V); M = _licz(f, V)[1]
    ao = np.ones(len(V))
    for r, w in ((1.2, .30), (3.5, .34), (9., .36)): ao -= w * np.clip(1 - _licz(f, V + N * r)[0] / r, 0, 1)
    ao = np.clip(ao, .16, 1) * (.72 + .28 * smooth(-1, 5, V[:, 1])); fn = nrm(np.cross(V[T_[:, 1]] - V[T_[:, 0]], V[T_[:, 2]] - V[T_[:, 0]]) + 1e-12); os_ = np.abs(fn * [1, 1.0, 1]).argmax(1); mt = np.sort(M[T_], 1)[:, 1]; wa = np.array([len(MAT[m]) > 5 for m in range(max(MAT) + 1)])[mt]; os_ = np.where(wa & (fn[:, 1] < .80), np.where(np.abs(fn[:, 0]) > np.abs(fn[:, 2]), 0, 2), np.where(wa, 1, os_)); key = os_ * 100 + mt
    for k in np.unique(key):
        s = key == k; a, m = int(k) // 100, int(k) % 100; m = MAT[m][6] if a == 1 and len(MAT[m]) > 6 else m; kaf, kol, sx, sy, gl = MAT[m][:5]; vi, inv = np.unique(T_[s], return_inverse=True); p = V[vi]; q = p + .35 * h * szum(p / 6.1, 5)[:, None]; U, W = ((q[:, 2], q[:, 1]) if a == 0 else (q[:, 0], q[:, 2]) if a == 1 else (q[:, 0], q[:, 1])); U = U / sx % 2; U = np.where(U < 1, U, 2 - U); u0, v0, u1, v1 = siatka.T[kaf]; Wv = W / sy + (.37 * a if len(MAT[m]) < 6 or a == 1 else 0); Wv = Wv if v1 - v0 > .99 else v0 + .004 + (v1 - v0 - .008) * (1 - np.abs(Wv % 2 - 1)); C = np.zeros((len(vi), 4)); C[:, :3] = np.array(kol) * (ao[vi] * lerp(.80, 1.05, N[vi, 1] * .5 + .5) * (1 + .07 * szum(p / 11., 9)))[:, None]
        g.add(p, N[vi], np.stack([u0 + .004 + (u1 - u0 - .008) * U, Wv], -1), (0, 0), np.stack([0 * U, 0 * U + gl], -1), C, inv.reshape(-1, 3)); 
    return V, N, len(T_)

def mapa(f, lo, hi, krok=2., cialo=(1.5, 6.5), maks=14., pc=25):
    """kola kolizji [x, z, r, wysokosc], siatka wierzchu i stropu (co `krok` j., 0 = brak bryly / brak pustki)"""
    X = np.arange(lo[0], hi[0] + .5, 1.); Zz = np.arange(lo[2], hi[2] + .5, 1.); Y = np.arange(0, hi[1] + 1, 1.); P = np.stack(np.meshgrid(X, Y, Zz, indexing='ij'), -1); S = _licz(f, P.reshape(-1, 3))[0].reshape(P.shape[:3]) < 0
    top = np.where(S.any(1), Y[len(Y) - 1 - S[:, ::-1].argmax(1)] + .5, 0); w = (Y >= cialo[0]) & (Y <= cialo[1]); C = S[:, w].any(1); C[[0, -1]] = False; C[:, [0, -1]] = False
    strop = np.where(~C & (top > cialo[1]), Y[np.where(Y[None, :, None] > cialo[1], S, False).argmax(1)], 0)
    brz = np.argwhere(~C); kom = np.argwhere(C); D = np.zeros(C.shape)
    for i in range(0, len(kom), 500): D[tuple(kom[i:i + 500].T)] = np.sqrt(((kom[i:i + 500, None] - brz[None]) ** 2).sum(-1).min(1)) - .35
    kola = []; L = D.copy(); II, JJ = np.indices(C.shape)
    while len(kola) < 400:
        i, j = np.unravel_index(L.argmax(), L.shape); r = L[i, j]
        if r < .6: break
        r = min(float(D[i, j]), maks); q = np.hypot(II - i, JJ - j); s = (q <= r) & C; kola.append([round(float(X[i]), 1), round(float(Zz[j]), 1), round(r, 1), round(float(np.percentile(top[s], pc)), 1)]); L[q < max(1.4, r * .92)] = 0
    k = int(krok); nx, nz = (len(X) + k - 1) // k, (len(Zz) + k - 1) // k
    return dict(kola=kola, siatka=dict(x0=float(X[0]), z0=float(Zz[0]), krok=krok, nx=nx, nz=nz, top=[int(round(v)) for v in top[::k, ::k].ravel()], strop=[int(round(v)) for v in strop[::k, ::k].ravel()]))
def sople(g, P, L, w, kafel='sople', ph=0., gl=.06):
    """zaslona sopli wzdluz lamanej P (okap), dlugosc L: pionowe karty, gora kafla = okap"""
    P = np.asarray(P, float)
    for k in range(len(P) - 1):
        a, b = P[k], P[k + 1]; n = nrm(np.cross(b - a, UP) + 1e-9); l = L * (.7 + .6 * abs(math.sin(k * 2.3 + ph))); V = np.array([a - UP * l, b - UP * l, b, a]); u = (k * .37 + ph) % .5; e = min(.5, np.linalg.norm(b - a) / w * .5)
        C = np.ones((4, 4)); C[:, :3] = np.array([[1.1], [1.1], [.9], [.9]]); g.add(V, nrm(n + .3 * UP), siatka.tile(kafel, np.array([u, u + e, u + e, u]), np.array([0, 0, 1, 1.])), (0, 0), (0, gl), C, [[0, 1, 2], [0, 2, 3]])
