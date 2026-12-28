"""WIJ PRÓŻNI: dzika bestia spod czarnych dziur (F.beasts w free.js). Opancerzony wij: zachodzące płyty, rzędy odnóży, tarcza głowy z oczami po bokach,
chwytaki i żuwaczki, widły na końcu ogona. Osobny gatunek, ale ten sam szkielet Spine00..Spine25 co Lewiatan (kości spoczynkowe co do liczby), bo na nich leżą
kapsuły trafień (motion/abyss-hit.js): szerokość ciała w każdym odcinku = promień kapsuły, w szarży odnóża składają się wzdłuż ciała.
Klipy: Idle (oddech), Swim (fala odnóży od ogona do głowy, ciało prostsze i faluje góra-dół), Rage (unosi przód, rozstawia odnóża i chwytaki), Lunge (skręt sprężyny, chwyt).
blender -b --factory-startup --python tools/assets/bestia/wij.py -- <katalog roboczy>      całość: bash tools/assets/bestia/budowa.sh"""
import os, sys, math
sys.dont_write_bytecode = True; ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); sys.path.insert(0, os.path.join(ROOT, 'tools/assets/bossy'))
import numpy as np
import bpy
from mathutils import Matrix, Vector, Quaternion
from lib import *
W = sys.argv[sys.argv.index('--') + 1]; os.makedirs(W, exist_ok=True)
TX, TY = 2048, 1024
PL1, PL2, BRZ, NOGA, ROG, GLOWA, OKO, ZAR = (0, 0, 1024, 512), (1024, 0, 1024, 512), (0, 512, 1024, 256), (1024, 512, 256, 512), (1280, 512, 256, 512), (1536, 512, 512, 512), (0, 768, 256, 256), (256, 768, 256, 256)
grafit, popiol, kosc, rdza, mieso, bursztyn = lin('#15161b'), lin('#3b3a3f'), lin('#b9a88a'), lin('#5a2c1a'), lin('#2a1216'), lin('#ff9a3a')
A = np.array
def n_(v): return v / max(1e-9, np.linalg.norm(v))
def uv(r, u, v, pad=6): x, y, w, h = r; return ((x + pad + u * (w - 2 * pad)) / TX, 1 - (y + pad + v * (h - 2 * pad)) / TY)
# ---------- tekstury: wysokość -> normalne, barwa, chropowatość, żar ----------
def siatka(r): x, y, w, h = r; return np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
def plyta(r, zi):
    U, V_ = siatka(r); o = np.ones(U.shape + (3,)); d = np.abs(U - .5) * 2; n = fbm2(U * 14 + zi * 9, V_ * 7 + zi * 3); m = fbm2(U * 60 + zi, V_ * 30 + 4, o=3)
    lin_ = np.abs((((V_ + .05 * n + .12 * d * d) * 9) % 1) - .5) * 2                                # linie przyrostu
    gz = np.floor(U * 40), np.floor(V_ * 10); cx, cy = (gz[0] + .35 + .3 * hash2(*gz)) / 40, (gz[1] + .35 + .3 * hash2(gz[1], gz[0])) / 10; gr = hash2(gz[0] + 7, gz[1] + zi) > .42
    guz = np.clip(1 - np.hypot((U - cx) * 40, (V_ - cy) * 10) / .36, 0, 1) ** .7 * gr                       # guzki
    kil = 1 - sm(.02, .1, d); boki = 1 - sm(.0, .05, np.abs(d - .56)); tyl = sm(.8, .93, V_ + .03 * n); rys = 1 - sm(.0, .05, np.abs(fbm2(U * 9 + 31 * zi, V_ * 5 + 8)))
    ht = .02 * lin_ + .05 * guz * (1 - tyl) + .09 * kil + .05 * boki + .05 * tyl + .02 * n + .012 * m - .03 * rys * (1 - tyl)
    c = mix(o * grafit, popiol, .5 + .8 * n + .25 * guz); c = mix(c, rdza, sm(.1, .7, n + .5 * d) * .7); c = mix(c, kosc, np.clip(tyl * (.75 + .5 * m) + .45 * kil + .3 * boki + .16 * guz, 0, 1) * .85); c = mix(c, grafit * .5, rys * .6 * (1 - tyl))
    pas = sm(.0, .1, V_) * (1 - sm(.14, .24, V_ + .05 * n)); zar = pas * (.55 + .45 * sm(-.2, .3, n)) + .5 * rys * (1 - sm(.3, .62, V_)) * (1 - tyl)       # żar tylko w szparze pod sąsiednią płytą i w pęknięciach przy niej
    return ht, c, .06 + .05 * tyl, np.clip(.5 + .15 * n - .12 * tyl - .1 * kil, .2, .9), zar, (2.6 / r[2], 1.2 / r[3])
def brzuch(r):
    U, V_ = siatka(r); o = np.ones(U.shape + (3,)); k = (V_ * 2) % 1; n = fbm2(np.cos(V_ * 2 * np.pi) * 2 + U * 18, np.sin(V_ * 2 * np.pi) * 2 + 9); f = np.sin(k * np.pi); sz = 1 - sm(.0, .1, np.minimum(k, 1 - k))
    zm = np.abs(np.sin(U * 40 + 3 * n)); ot = np.minimum(np.abs(U - .1), np.abs(U - .9)); otw = 1 - sm(.012, .03, np.hypot(ot, (k - .5) * .16)); wa = 1 - sm(.0, .02, np.abs(np.hypot(ot, (k - .5) * .16) - .036))
    c = mix(o * mieso, lin('#6b4238'), .55 * f + .3 * n); c = mix(c, kosc * .8, wa * .8); c = c * (.6 + .4 * zm)[..., None]
    return .06 * f + .02 * zm + .03 * wa - .05 * otw + .015 * n, c, o[..., 0] * .02, .55 - .15 * f, np.clip(otw + .5 * sz * sm(-.1, .5, n), 0, 1), (6.28 / r[2], .5 / r[3])
def noga(r, rog=False):
    U, V_ = siatka(r); o = np.ones(U.shape + (3,)); n = fbm2(U * 6, V_ * 14 + 3); q = np.abs(np.sin(V_ * 34 + 2 * n)); st = sum(np.exp(-((V_ - a) / .018) ** 2) for a in (.3, .62))
    c = mix(o * grafit, rdza, .5 + n); c = mix(c, kosc, sm(.2 if rog else .66, .98, V_ + .1 * n)); c = mix(c, popiol, .4 * q)
    st = st * (0 if rog else 1)
    return .02 * q + .05 * (1 - np.abs(U * 2 % 1 - .5) * 2) - .06 * st, c, o[..., 0] * .05, .5 - .2 * sm(.7, 1, V_) + .1 * n, np.clip(st, 0, 1) * .9, (.5 / r[2], 1.2 / r[3])
def glowa(r):   # u = odległość od osi, v = 0 przód .. 1 kark
    U, V_ = siatka(r); o = np.ones(U.shape + (3,)); n = fbm2(U * 8 + 3, V_ * 8 + 5); m = fbm2(U * 34, V_ * 34, o=3); gz = np.floor(U * 22), np.floor(V_ * 22); guz = np.clip(1 - np.hypot(U * 22 - gz[0] - .5, V_ * 22 - gz[1] - .5) / .36, 0, 1) ** .6 * (hash2(*gz) > .5)
    szew = 1 - sm(.0, .02, np.abs(U - .32 - .16 * np.sin(V_ * 3.6))); brzeg = sm(.86, .96, U) + (1 - sm(.03, .1, V_)); kil = 1 - sm(.0, .08, U); by = 1 - sm(.0, .03, np.abs(np.hypot(U * .9, V_ - .45) - .2))
    c = mix(o * grafit, popiol, .5 + n + .3 * guz); c = mix(c, rdza, sm(.0, .6, n + .3 * U) * .6); c = mix(c, kosc, np.clip(.8 * brzeg + .55 * kil + .35 * guz + .4 * by, 0, 1) * .85)
    return .05 * guz + .07 * kil + .05 * np.clip(brzeg, 0, 1) + .03 * n + .012 * m + .04 * by - .05 * szew, c, o[..., 0] * .06, .46 + .14 * n - .12 * np.clip(brzeg, 0, 1), szew * (.5 + .5 * sm(-.3, .2, n)), (.5 / r[2], .5 / r[3])
def oko(r):
    U, V_ = siatka(r); o = np.ones(U.shape + (3,)); y = V_ * 16; x = U * 16 + .5 * (np.floor(y) % 2); d = np.hypot(x % 1 - .5, y % 1 - .5); f = 1 - sm(.3, .5, d); g = np.hypot(U - .5, V_ - .5) * 2
    return .08 * f, mix(o * lin('#1a0804'), bursztyn * .7, f * (1 - .5 * g)), o[..., 0] * .1, .12 + .3 * (1 - f), f * (1 - .55 * sm(.3, 1, g)) * .9 + .1, (1 / r[2], 1 / r[3])
def zar_(r): U, V_ = siatka(r); o = np.ones(U.shape + (3,)); return o[..., 0] * 0, o * bursztyn * .6, o[..., 0] * 0, o[..., 0] * .4, o[..., 0], (1, 1)
def tekstury():
    col = np.zeros((TY, TX, 3)) + enc(grafit); nor = np.zeros((TY, TX, 3)) + [.5, .5, 1]; orm = np.ones((TY, TX, 3)) * [1, .5, 0]; emi = np.zeros((TY, TX, 3))
    for r, q in ((PL1, plyta(PL1, 1)), (PL2, plyta(PL2, 2)), (BRZ, brzuch(BRZ)), (NOGA, noga(NOGA)), (ROG, noga(ROG, True)), (GLOWA, glowa(GLOWA)), (OKO, oko(OKO)), (ZAR, zar_(ZAR))):
        x, y, w, h = r; ht, c, m, ro, z, (du, dv) = q; cav = zaglebienia(ht, False); s = (slice(y, y + h), slice(x, x + w)); z = np.clip(z, 0, 1)
        col[s] = enc(c * (.4 + .6 * cav)[..., None]); nor[s] = normalne(ht, du, dv, False, .55); orm[s] = np.stack([cav, np.clip(ro, .1, 1), np.clip(m, 0, 1)], -1); emi[s] = enc(z[..., None] ** 1.4 * (bursztyn * (1 - .35 * z[..., None]) + .35 * z[..., None] * lin('#ffe2a0')))
    return {n: obraz('wij_' + n, a, W, n in ('kolor', 'emisja')) for n, a in dict(kolor=col, normalne=nor, orm=orm, emisja=emi).items()}
# ---------- szkielet Lewiatana ----------
def szkielet():
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets/forge/leviathan/leviathan.glb'), bone_heuristic='BLENDER')
    ar = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    for o in list(bpy.data.objects):
        if o is not ar: bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    if ar.animation_data: ar.animation_data_clear()
    for b in ar.pose.bones: b.matrix_basis = Matrix.Identity(4); b.custom_shape = None; b.rotation_mode = 'QUATERNION'
    return ar
B2G = A([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)          # Blender -> gra
def main():
    czysto(); ar = szkielet(); mw = np.array(ar.matrix_world)[:3, :3]; assert np.allclose(mw, np.eye(3), atol=1e-5), mw
    P = A([B2G @ np.array(ar.data.bones['Spine%02d' % i].head_local) for i in range(26)]); R = [B2G @ np.array(ar.data.bones['Spine%02d' % i].matrix_local)[:3, :3] for i in range(26)]
    # krzywa ciała (Catmull-Rom przez stawy) i układ: t w stronę głowy, d grzbiet, b bok (+x)
    def krz(s):
        s = max(-.999, min(22, s))
        if s < 0: return P[0] + (P[0] - P[1]) * -s
        i = min(21, int(s)); f = s - i; q = [P[max(0, i - 1)], P[i], P[i + 1], P[min(22, i + 2)]]
        return .5 * (2 * q[1] + (q[2] - q[0]) * f + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * f * f + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * f ** 3)
    def uk(s): t = n_(krz(s + .35) - krz(s - .35)); b = n_(A([1., 0, 0]) - t * t[0]); return krz(s), t, np.cross(t, b), b
    KR = [(-.6, .012), (0, .03), (1.5, .046), (3, .06), (4.5, .078), (6, .088), (8, .092), (10, .1), (12, .114), (14, .122), (16, .132), (18, .142), (19.3, .148), (20.5, .138), (21.5, .118), (22, .1)]
    w_ = lambda s: float(np.interp(s, *zip(*KR)))                     # półszerokość ≈ promień kapsuły
    def wagi(s):
        c = min(21.5, max(0, s)) - .5; i = math.floor(c); f = c - i; r = {}
        for k, a in ((i, 1 - f), (i + 1, f)): k = max(0, min(22, k)); r['Spine%02d' % k] = r.get('Spine%02d' % k, 0) + a
        return {k: a for k, a in r.items() if a > 1e-4}
    M = Siatka()
    def rura(pk, rect, wg, n=8, vs=None, zamk=True):
        """pk: lista (środek, oś1, oś2, r1, r2); przekrój eliptyczny; wg(j) -> wagi"""
        L = len(pk); rz = []
        for j, (c, e1, e2, r1, r2) in enumerate(pk): rz.append([M.v(c + e1 * r1 * math.cos(2 * math.pi * i / n) + e2 * r2 * math.sin(2 * math.pi * i / n), wg(j)) for i in range(n)])
        for j in range(L - 1):
            va, vb = (vs[j], vs[j + 1]) if vs else (j / (L - 1), (j + 1) / (L - 1))
            for i in range(n): k = (i + 1) % n; M.f([rz[j][i], rz[j][k], rz[j + 1][k], rz[j + 1][i]], [uv(rect, i / n, va), uv(rect, (i + 1) / n, va), uv(rect, (i + 1) / n, vb), uv(rect, i / n, vb)])
        if zamk:
            for j, od in ((0, True), (L - 1, False)):
                c = M.v(pk[j][0], wg(j))
                for i in range(n): k = (i + 1) % n; q = [rz[j][k], rz[j][i], c] if od else [rz[j][i], rz[j][k], c]; M.f(q, [uv(rect, .5, 0 if od else 1)] * 3)
        return rz
    def luk(pts, prom, plask, up, rect, wg, st=10, n=6, tyl=None):
        """zakrzywiony, zwężający się kształt przez punkty; prom(t), plask = grubość / szerokość"""
        pts = [A(p, float) for p in pts]; K = len(pts) - 1
        def cr(t):
            x = t * K; i = min(K - 1, int(x)); f = x - i; q = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(K, i + 2)]]; return .5 * (2 * q[1] + (q[2] - q[0]) * f + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * f * f + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * f ** 3)
        pk = []
        for j in range(st):
            t = j / (st - 1); c = cr(t); T = n_(cr(min(1, t + .03)) - cr(max(0, t - .03))); e1 = n_(up - T * up.dot(T)); e2 = np.cross(T, e1); r = max(prom(t), .0006); pk.append((c, e1, e2, r, r * plask))
        return rura(pk, rect, lambda j: wg(j / (st - 1)), n)
    # ----- rdzeń: miękki brzuch i boki, pod płytami -----
    N, rz = 20, []; ST = [-.6 + k * 22.6 / 66 for k in range(67)]
    for s in ST:
        c, t, d, b = uk(s); w = w_(s) * .86; q = []
        for i in range(N + 1):
            a = 2 * math.pi * i / N - math.pi / 2; x, y = math.cos(a), math.sin(a); h = .74 if y > 0 else .66 * (1 - .12 * abs(math.sin(s * math.pi)) ** 6); q.append(M.v(c + b * w * x + d * w * h * y, wagi(s)))
        rz.append(q)
    for j in range(len(ST) - 1):
        for i in range(N): g = lambda a, k: uv(BRZ, a / N, (ST[k] / 2 + .4) - math.floor(ST[j] / 2 + .4) if (ST[k] / 2 + .4) - math.floor(ST[j] / 2 + .4) <= 1 else 1); M.f([rz[j][i], rz[j][i + 1], rz[j + 1][i + 1], rz[j + 1][i]], [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)])
    # ----- płyty grzbietu: tylny brzeg zachodzi na następną (w stronę ogona) -----
    kolce = []
    for i in range(0, 22):
        U, H = 22, 7; dl = 1.42 if i % 2 else 1.22; rect = PL1 if i % 2 else PL2; bn = {'Spine%02d' % i: 1.}; dz = 1 if i % 2 else .94; siat = []
        for j in range(H + 2):
            v = min(j, H) / H; s = i + 1.06 - v * dl; c, t, d, b = uk(s); w = w_(max(0, min(21.6, s))) * dz; warga = j == H + 1; q = []
            for k in range(U + 1):
                a = math.pi * (-.09 + 1.18 * k / U); x, y = math.cos(a), math.sin(a); bok = abs(2 * k / U - 1); r = (.9 + .15 * v ** 1.6) * (.93 if warga else 1)
                cof = (.10 * bok ** 3 + (.12 * (1 - min(1, bok / .12)) if bok < .12 else 0)) * v * w * 1.2           # boki i środek płyty wyciągnięte ku tyłowi
                q.append(M.v(c + b * w * r * x * (1.02 + .04 * bok ** 4) + d * w * r * y * (.82 + .05 * (1 - bok)) - t * cof, bn))
            siat.append(q)
        for j in range(H + 1):
            for k in range(U):
                va, vb = min(j, H) / H, min(j + 1, H) / H; va, vb = (va, vb) if j < H else (.99, .95); M.f([siat[j][k + 1], siat[j][k], siat[j + 1][k], siat[j + 1][k + 1]], [uv(rect, (k + 1) / U, va), uv(rect, k / U, va), uv(rect, k / U, vb), uv(rect, (k + 1) / U, vb)])
        # kolce boczne płyty i róg na kilu
        c, t, d, b = uk(i + 1.0 - dl * .72); w = w_(max(0, i + .3))
        for sg in (1, -1):
            p = c + b * sg * w * .96 * dz + d * w * .02; e = p + b * sg * w * .2 - t * w * .62 - d * w * .1; luk([p + t * w * .1 - b * sg * w * .08, (p + e) / 2 + b * sg * w * .1, e], lambda q: w * .13 * (1 - q) ** .8, .55, d, ROG, lambda q: bn, 6, 6)
        if i > 2: p = c + d * w * .84 * dz; hh = w * (.34 if i % 2 else .2); luk([p + t * w * .12 - d * w * .06, p + d * hh * .7 - t * w * .16, p + d * hh - t * w * .55], lambda q: w * .12 * (1 - q) ** .8, .6, t, ROG, lambda q: bn, 6, 6)
    # ----- odnóża: 18 par; każda na własnej kości -----
    NG = []; dodane = []
    for i in range(3, 21):
        s = i + .45; c, t, d, b = uk(s); w = w_(s); L = w * (1.02 if i < 18 else .86) + .03
        for sg, zn in ((1, 'L'), (-1, 'R')):
            o = b * sg; p0 = c + o * w * .74 - d * w * .3; p1 = p0 + o * L * .42 + d * L * .1; p2 = p0 + o * L * .8 - d * L * .32 - t * L * .12; p3 = p0 + o * L * .82 - d * L * .95 - t * L * .42; nm = 'Noga%02d%s' % (i, zn)
            dodane.append((nm, 'Spine%02d' % i, p0, p0 + o * L * .5, d)); NG.append((nm, i, sg, o, d, t))
            r0 = w * .15; luk([p0 - o * w * .16, p1, p2, p3], lambda q: r0 * (1 - .55 * q - .42 * q ** 4) * (1 + .22 * (math.exp(-((q - .33) / .06) ** 2) + math.exp(-((q - .64) / .06) ** 2))), .62, d, NOGA, lambda q: {nm: 1.}, 14, 8)
            # ostroga na kolanie
            luk([p1 + o * L * .12, p1 + o * L * .3 + d * L * .16], lambda q: r0 * .45 * (1 - q), .6, t, ROG, lambda q: {nm: 1.}, 4, 5)
    # ----- głowa: tarcza z rogami policzkowymi, oczy po bokach, ustnik -----
    GL = {'Spine22': 1.}; ng, kat = A([0, -.092, .285]), math.radians(12); F_ = A([0, math.sin(kat), math.cos(kat)]); G_ = A([0, math.cos(kat), -math.sin(kat)]); X_ = A([1., 0, 0]); HW, HL, HH = .146, .19, .094
    hp = lambda x, y, z: ng + X_ * x + G_ * y + F_ * z
    RA, KA = 14, 40; gora, dol = [], []
    for a in range(RA + 1):
        r = a / RA; wg_, wd = [], []
        for k in range(KA):
            th = 2 * math.pi * k / KA; cx, cz = math.cos(th), math.sin(th); kr = 1 / (abs(cx) ** 2.5 + abs(cz) ** 2.5) ** (1 / 2.5); x, z = HW * r * kr * cx, HL * r * kr * cz
            wc = .028 * math.exp(-(x / .03) ** 2) * sm(.02, .19, z); z2 = z - (float(wc)) - (.03 * (abs(x) / HW) ** 3 if z < 0 else 0)
            y = HH * (max(0, 1 - r ** 2.3)) ** .62 + .014 * math.exp(-(x / .014) ** 2) * (1 - r) - .02 * abs(x / HW) ** 3; wg_.append(M.v(hp(x, y, z2), GL)); wd.append(M.v(hp(x * .95, -.05 * (max(0, 1 - r ** 3)) ** .5 - .02 * abs(x / HW) ** 3 - .006, z2 * .95), GL))
        gora.append(wg_); dol.append(wd)
    def tuv(a, k): th = 2 * math.pi * k / KA; r = a / RA; return uv(GLOWA, min(1, abs(math.cos(th)) * r), .5 - .5 * math.sin(th) * r)
    for a in range(RA):
        for k in range(KA):
            q = (k + 1) % KA; f = [gora[a][k], gora[a][q], gora[a + 1][q], gora[a + 1][k]]; u = [tuv(a, k), tuv(a, k + 1), tuv(a + 1, k + 1), tuv(a + 1, k)]; g = [dol[a][k], dol[a + 1][k], dol[a + 1][q], dol[a][q]]; ug = [uv(BRZ, .3 + .4 * k / KA, a / RA * .4)] * 0 + [uv(BRZ, .3 + .4 * (abs(math.cos(2 * math.pi * kk / KA))) * aa / RA, .05 + .4 * aa / RA) for aa, kk in ((a, k), (a + 1, k), (a + 1, k + 1), (a, k + 1))]
            if a == 0: f, u, g, ug = f[1:], u[1:], g[:3], ug[:3]
            M.f(f[::-1], u[::-1]); M.f(g[::-1], ug[::-1])
    for k in range(KA): q = (k + 1) % KA; M.f([gora[RA][k], gora[RA][q], dol[RA][q], dol[RA][k]][::-1], [uv(GLOWA, .97, .2), uv(GLOWA, .97, .25), uv(GLOWA, .99, .25), uv(GLOWA, .99, .2)])
    for sg in (1, -1):
        luk([hp(sg * HW * .8, -.01, -.07), hp(sg * HW * 1.06, .0, -.15), hp(sg * HW * 1.1, .012, -.27)], lambda q: .03 * (1 - q) ** .7, .5, G_, ROG, lambda q: GL, 8, 7)       # róg policzkowy
        luk([hp(sg * .05, .055, .1), hp(sg * .062, .088, .13), hp(sg * .066, .125, .1)], lambda q: .014 * (1 - q) ** .7, .8, F_, ROG, lambda q: GL, 6, 6)
        # oko złożone: kopuła na krawędzi tarczy
        oc, oy = hp(sg * HW * .74, .03, .085), n_(X_ * sg * .8 + G_ * .55 + F_ * .5); e1 = n_(np.cross(oy, G_)); e2 = np.cross(e1, oy); kop = []
        for a in range(7):
            f = a / 6 * math.pi * .56; kop.append([M.v(oc + oy * .03 * math.cos(f) + (e1 * 1.35 * math.cos(2 * math.pi * k / 16) + e2 * math.sin(2 * math.pi * k / 16)) * .034 * math.sin(f), GL) for k in range(16)])
        for a in range(6):
            for k in range(16):
                q = (k + 1) % 16; z = lambda aa, kk: uv(OKO, .5 + .48 * aa / 6 * math.cos(2 * math.pi * kk / 16), .5 + .48 * aa / 6 * math.sin(2 * math.pi * kk / 16)); f = [kop[a][k], kop[a][q], kop[a + 1][q], kop[a + 1][k]]; u = [z(a, k), z(a, k + 1), z(a + 1, k + 1), z(a + 1, k)]
                if a == 0: f, u = f[1:], u[1:]
                M.f(f, u)
        for m, (x, z) in enumerate(((.03, .125), (.047, .098))): c0 = hp(sg * x, .066, z); luk([c0, c0 + G_ * .014], lambda q: .008 * math.sqrt(max(0, 1 - q * q)), 1, F_, ZAR, lambda q: GL, 5, 8)
        # żuwaczka (kość Zuw) i chwytak z kolcami (Chw1, Chw2)
        z0 = hp(sg * .085, -.05, .13); nm = 'Zuw' + ('L' if sg > 0 else 'R'); dodane.append((nm, 'Spine22', z0, z0 + F_ * .07, G_)); luk([z0 - F_ * .03, z0 + F_ * .035 + X_ * sg * .02, z0 + F_ * .07 - X_ * sg * .012, z0 + F_ * .082 - X_ * sg * .062], lambda q: .021 * (1 - q) ** .6, .7, G_, ROG, lambda q: {nm: 1.}, 12, 8)
        for m in range(3): p = z0 + F_ * (.045 + .014 * m) + X_ * sg * (.004 - .014 * m); luk([p, p - X_ * sg * .028 - F_ * .004], lambda q: .006 * (1 - q), .8, G_, ROG, lambda q: {nm: 1.}, 4, 5)
        c0, c1, c2 = hp(sg * .06, -.075, .02), hp(sg * .118, -.115, .1), hp(sg * .05, -.105, .2); n1, n2 = 'Chw1' + nm[-1], 'Chw2' + nm[-1]; dodane += [(n1, 'Spine22', c0, c1, G_), (n2, n1, c1, c2, G_)]
        luk([c0, (c0 + c1) / 2 + X_ * sg * .012, c1], lambda q: .021 - .004 * q, .8, G_, NOGA, lambda q: {n1: 1.}, 8, 8); luk([c1, c1 * .45 + c2 * .55 + X_ * sg * .028, c2 - X_ * sg * .015], lambda q: .021 * (1 - q) ** .5, .7, G_, NOGA, lambda q: {n2: 1.}, 11, 8)
        for m in range(4): q = .2 + .18 * m; p = c1 * (1 - q) + c2 * q + X_ * sg * .014 * math.sin(q * 3); luk([p, p - X_ * sg * .036 + F_ * .01], lambda q: .0065 * (1 - q), .8, G_, ROG, lambda q: {n2: 1.}, 4, 5)
        # czułek z trzech kości, odgięty nad grzbietem
        a_ = [hp(sg * .035, .035, .155), hp(sg * .085, .11, .2), hp(sg * .15, .19, .12), hp(sg * .19, .23, -.04)]; prev = 'Spine22'
        for m in range(3): dodane.append(('Czul%d' % (m + 1) + nm[-1], prev, a_[m], a_[m + 1], X_)); prev = 'Czul%d' % (m + 1) + nm[-1]
        def wcz(q, z=nm[-1]): c = min(2.5, max(.5, q * 3)) - .5; i = min(1, int(c)); f = c - i; return {'Czul%d' % (i + 1) + z: 1 - f, 'Czul%d' % (i + 2) + z: f}
        luk(a_, lambda q: .0095 * (1 - .8 * q) * (1 + .18 * math.sin(q * 90)), 1, X_, ROG, wcz, 40, 6)
        # widły ogona
        c, t, d, b = uk(-.2); p = c + b * sg * .016; nw = 'Widla' + nm[-1]; q1, q2 = p - t * .06 + b * sg * .045, p - t * .16 + b * sg * .03 + d * .03; dodane.append((nw, 'Spine00', p, q1, d)); luk([p + t * .02, q1, q2], lambda q: .015 * (1 - q) ** .6, .6, d, ROG, lambda q: {nw: 1.}, 10, 7)
    c, t, d, b = uk(-.4); luk([c + t * .03, c - t * .05 + d * .015, c - t * .1], lambda q: .014 * (1 - q) ** .7, .8, d, ROG, lambda q: {'Spine00': 1.}, 7, 7)
    # ----- materiał, siatka, kości -----
    IM = tekstury(); mat = material('wij_prozni', {k: IM[k] for k in ('kolor', 'normalne', 'orm')}); nt = mat.node_tree; bs = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); te = nt.nodes.new('ShaderNodeTexImage'); te.image = IM['emisja']; nt.links.new(te.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1; mat.use_backface_culling = False
    ob = M.obiekt('Wij', mat); g2b = lambda p: Vector((p[0], -p[2], p[1]))
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ar; ar.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb = ar.data.edit_bones
    for nm, par, h, tl, up in dodane: e = eb.new(nm); e.head, e.tail = g2b(h), g2b(tl); e.parent = eb[par]; e.align_roll(g2b(up)); e.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT'); ob.parent = ar; md = ob.modifiers.new('Szkielet', 'ARMATURE'); md.object = ar
    for b in ar.pose.bones: b.rotation_mode = 'QUATERNION'
    # ---------- klipy ----------
    te_ = [math.atan2(*(P[i + 1] - P[i])[1:3]) for i in range(25)]; te_.append(te_[-1])
    for i in range(1, 26):
        while te_[i] - te_[i - 1] > math.pi: te_[i] -= 2 * math.pi
        while te_[i] - te_[i - 1] < -math.pi: te_[i] += 2 * math.pi
    def rx(a): c, s = math.cos(a), math.sin(a); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
    def ry(a): c, s = math.cos(a), math.sin(a); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    def os_(v, a): return np.array(Quaternion(Vector(v), a).to_matrix())
    DL = np.linalg.norm(P[1:] - P[:-1], axis=1)
    def krega(k, fala, bok, srodek=True):
        """świat: pochylenie odcinka i = spoczynek * k(i) + fala(i), odchylenie w bok; zwraca lokalne delty i przesunięcie korzenia"""
        Q = [ry(bok(i)) @ rx(-((k(i) - 1) * te_[i] + fala(i))) @ R[i] for i in range(26)]; D = []
        for i in range(26): D.append(R[i].T @ Q[i] if i == 0 else (R[i - 1].T @ R[i]).T @ Q[i - 1].T @ Q[i])
        p = [np.zeros(3)]
        for i in range(25): p.append(p[-1] + Q[i][:, 1] * DL[i])
        p = A(p); shift = (P[:23].mean(0) if srodek else P[0]) - p[:23].mean(0); return D, shift, p + shift
    akcje = {}
    def klip(nazwa, T, fn, kl=25):
        ac = bpy.data.actions.new(nazwa); ar.animation_data_create(); ar.animation_data.action = ac; pop = {}
        for f in range(kl):
            u = f / (kl - 1); D, sh, ps = fn(u); fr = 1 + u * T * 24; X = dict(D)
            for nm, q in X.items():
                b = ar.pose.bones[nm]; qq = Matrix(q.tolist()).to_quaternion() if isinstance(q, np.ndarray) else q
                if nm in pop and pop[nm].dot(qq) < 0: qq.negate()
                pop[nm] = qq.copy(); b.rotation_quaternion = qq; b.keyframe_insert('rotation_quaternion', frame=fr, group=nm)
            b = ar.pose.bones['Spine00']; b.location = Vector((R[0].T @ (sh - P[0])).tolist()); b.keyframe_insert('location', frame=fr, group='Spine00')
            if f % 6 == 0: print('KROK', nazwa, f, 'z %.2f..%.2f y %.2f..%.2f' % (ps[:, 2].min(), ps[:, 2].max(), ps[:, 1].min(), ps[:, 1].max()), 'glowa', ps[22].round(2))
        for fc in kanaly(ac):
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        akcje[nazwa] = ac
        for b in ar.pose.bones: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0)
    def kanaly(ac):
        if hasattr(ac, 'fcurves'): return list(ac.fcurves)
        return [fc for l in ac.layers for s in l.strips for cb in s.channelbags for fc in cb.fcurves]
    RL = {b.name: (B2G @ np.array(b.matrix_local)[:3, :3]) for b in ar.data.bones}
    def obr(nm, *osie):     # obrót kości wokół osi podanych w spoczynkowym układzie gry
        q = np.eye(3)
        for v, a in osie: q = os_(n_(v), a) @ q
        return RL[nm].T @ q @ RL[nm]
    def nogi(cykl, zam, rozst, zloz, fazy=.62):
        """zam zamach przód-tył, rozst uniesienie, zloz 0..1 złożenie wzdłuż ciała; fala biegnie od ogona do głowy"""
        r = {}
        for nm, i, sg, o, d, t in NG:
            f = 2 * math.pi * cykl - i * fazy + (0 if sg > 0 else .35); a = zam * math.sin(f); up = rozst + .55 * zam * max(0, math.cos(f)); r[nm] = obr(nm, (d, sg * (a + 1.12 * zloz)), (t, -sg * -1 * (up * (1 - zloz) - .12 * zloz)))
        return r
    def glowne(zuw, chw, czul, widl, faza=0):
        r = {}
        for z, sg in (('L', 1), ('R', -1)):
            r['Zuw' + z] = obr('Zuw' + z, (G_, sg * zuw)); r['Chw1' + z] = obr('Chw1' + z, (G_, sg * .7 * chw), (X_, .35 * chw)); r['Chw2' + z] = obr('Chw2' + z, (G_, sg * 1.0 * chw))
            for m in range(3): r['Czul%d' % (m + 1) + z] = obr('Czul%d' % (m + 1) + z, (X_, -czul * (.5 + .3 * m) + .1 * math.sin(faza - m * .8 + sg * .4)), (F_, .08 * math.cos(faza - m + sg)))
            _, t, d, b = uk(-.2); r['Widla' + z] = obr('Widla' + z, (d, -sg * widl))
        return r
    pi2 = 2 * math.pi; ku = lambda i, k: k + (1 - k) * float(sm(16, 21, i))
    def zloz_(kr, *r): D = {'Spine%02d' % i: q for i, q in enumerate(kr[0])}; [D.update(x) for x in r]; return D, kr[1], kr[2]
    # obwiednia: przy głowie (kość 22 i dalej) fala gaśnie, żeby pysk patrzył do przodu
    ob_ = lambda i: float(1 - .75 * sm(17, 22, i))
    klip('Idle', 3.2, lambda u: zloz_(krega(lambda i: ku(i, .84), lambda i: ob_(i) * .1 * math.sin(pi2 * u - i * .4), lambda i: .05 * ob_(i) * math.sin(pi2 * u - i * .25)), nogi(u, .2, .05 + .06 * math.sin(pi2 * u), .12, .5), glowne(.1 + .1 * math.sin(pi2 * u), .12 + .1 * math.sin(pi2 * u + 1), .0, .1 * math.sin(pi2 * u), pi2 * u)))
    klip('Swim', 1.4, lambda u: zloz_(krega(lambda i: ku(i, .66), lambda i: ob_(i) * .2 * math.sin(pi2 * u - i * .52), lambda i: .07 * ob_(i) * math.sin(pi2 * u - i * .3)), nogi(u * 2, .5, .08, .18, .62), glowne(.05, .05, .25, .16 * math.sin(pi2 * u), pi2 * u)), 29)
    def wsciek(u):
        k = float(sm(0, .35, u)); dr = .05 * math.sin(u * 60) * k; k2 = float(sm(.62, 1, u)); return zloz_(krega(lambda i: ku(i, .84) + (.16 - .0) * k * float(1 - sm(16, 21, i)) , lambda i: dr * (i / 22) * ob_(i) + .16 * k * (1 - k2) * float(sm(9, 15, i) * (1 - sm(16, 20, i))), lambda i: dr * .6 * ob_(i)), nogi(u * 3, .12 + .1 * k, .62 * k * (1 - k2), .12 + .5 * k2, .9), glowne(.75 * k, 1.05 * k, -.35 * k, .5 * k, u * 14))
    klip('Rage', 1.25, wsciek, 31)
    def skok(u):
        a = float(sm(0, .12, u)); chw = float(sm(.38, .5, u)); po = float(sm(.62, .95, u)); return zloz_(krega(lambda i: 1 + .1 * po * float(1 - sm(16, 21, i)), lambda i: .05 * a * math.sin(u * 16 - i * .5) * ob_(i), lambda i: 0), nogi(u * 2, .08, .05, .62 + .38 * a * (1 - .5 * po), .4), glowne(.85 * (1 - chw) - .12 * chw, 1.1 * (1 - chw) - .1 * chw, .55 * a, .1, u * 10))
    klip('Lunge', 1.5, skok, 31)
    # ścieżki NLA -> osobne klipy
    ar.animation_data.action = None
    for n, ac in akcje.items(): tr = ar.animation_data.nla_tracks.new(); tr.name = n; st = tr.strips.new(n, 1, ac); st.name = n; tr.mute = False
    bpy.context.scene.render.fps = 24; ar.name = 'WijArm'; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(W, 'wij.blend')); bpy.ops.object.select_all(action='DESELECT'); ar.select_set(True); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(W, 'wij_raw.glb'), export_format='GLB', use_selection=True, export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_image_format='AUTO', export_def_bones=False, export_rest_position_armature=True); print('ZAPIS wij')
main()
