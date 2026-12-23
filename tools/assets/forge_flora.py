# FORGE2: proceduralne drzewa (Blender 5.2, bpy, tryb -b). Szkielet rekurencyjny (pien -> konary -> galezie -> galazki),
# rury z transportem rownoleglym ramek i kora w atlasie, przypory i korzenie powierzchniowe, kepki lisci na kartach z alfa,
# liany (karty), epifity; kolor wierzcholkow (AO, mech, odcien kepki) i atrybut _WIND (waga wiatru 0..1).
# Jeden szkielet -> trzy LOD (geometria budowana od nowa z mniejsza liczba bokow i kart, nie decymacja).
#
# blender -b --factory-startup --python tools/assets/forge_flora.py -- --species ancient --atlas atlas.png
#         --blend assets/forge/tree_ancient/tree_ancient.blend --out WORK/tree_ancient [--seed 11]
# Wynik: WORK/tree_ancient_lod0_raw.glb, _lod1_raw.glb, _lod2_raw.glb (+ .blend z trzema obiektami i spakowanym atlasem).
#
# Uklad osi (Blender): Z w gore; eksport glTF +Y w gore. Jednostka: metr, drzewo ok. 30 m (gra i tak normalizuje wysokosc do 1).
# Wymogi gry (motion/cast.js): jedna siatka, jeden material, pozycje float; obwiednia w XZ wysrodkowana na pniu
# (cast.js centruje po obwiedni), najnizszy punkt ok. 0.4 m pod gruntem (gra wsuwa drzewo o 0.85 j.).
import bpy, sys, os, math, json, random
from mathutils import Vector, Matrix, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

A = {}
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for i in range(0, len(argv), 2):
    A[argv[i]] = argv[i + 1]
SPECIES = A.get('--species', 'ancient')
SEED = int(A.get('--seed', '11'))
rng = random.Random(SEED)
UP = Vector((0, 0, 1))

# ---------------------------------------------------------------- parametry gatunkow
# poziom: 0 pien, 1 konary, 2 galezie, 3 galazki
P = {
    'ancient': dict(
        H=31.0, trunk_h=0.52, trunk_r=1.5, lean=0.04, flare=0.30,
        fins=7, fin_h=0.20, fin_out=0.085, fin_w=0.13,
        kids=[0, 6, 6, 5], kid_t0=[0.80, 0.25, 0.25, 0.0], angle=[0, 1.2, 0.8, 0.75],
        length=[0, 0.50, 0.45, 0.42], rratio=[0, 0.42, 0.42, 0.45], taper=[0.5, 0.72, 0.75, 0.85],
        up=[0.0, 0.06, 0.02, 0.025], wobble=[0.03, 0.10, 0.14, 0.18], seg=[1.2, 1.4, 1.1, 0.9],
        sides=[[44, 12, 7, 3], [16, 6, 4, 0], [10, 5, 3, 0]],
        leaf_per=[0, 0, 2, 4], card=3.6, card_k=[1.0, 1.95, 3.4], card_keep=[1.0, 0.26, 0.07], crossed=0.35,
        leaf_regions=['A', 'A', 'B', 'C'], lianas=12, liana_len=(0.18, 0.42), epiphytes=14,
        roots=8, root_len=(0.09, 0.17), droop=0.012, crown_flat=0.55,
        bark_col=(1.0, 0.98, 0.94), moss=(0.42, 0.55, 0.22),
    ),
    'canopy': dict(
        H=24.0, trunk_h=0.30, trunk_r=0.85, lean=0.09, flare=0.5,
        fins=0, fin_h=0.0, fin_out=0.0, fin_w=0.2,
        kids=[0, 3, 6, 5], kid_t0=[0.86, 0.15, 0.25, 0.0], angle=[0, 0.62, 0.85, 0.8],
        length=[0, 0.62, 0.48, 0.42], rratio=[0, 0.72, 0.45, 0.45], taper=[0.3, 0.72, 0.78, 0.85],
        up=[0.0, 0.03, 0.03, 0.02], wobble=[0.09, 0.14, 0.15, 0.2], seg=[0.9, 1.0, 0.9, 0.7],
        sides=[[28, 12, 6, 3], [12, 6, 4, 0], [8, 5, 3, 0]],
        leaf_per=[0, 0, 2, 4], card=2.5, card_k=[1.0, 1.95, 3.2], card_keep=[1.0, 0.26, 0.08], crossed=0.4,
        leaf_regions=['B', 'D', 'D', 'C'], lianas=4, liana_len=(0.12, 0.3), epiphytes=5,
        roots=7, root_len=(0.08, 0.14), droop=0.008, crown_flat=0.9,
        bark_col=(1.0, 1.0, 1.0), moss=(0.36, 0.48, 0.2),
    ),
    # akacja sawannowa (PIASKOWA): niski, krzywy pien, 3 rozlozyste konary, plaski parasol drobnych lisci, bez lian
    'desert': dict(
        H=15.0, trunk_h=0.34, trunk_r=0.62, lean=0.12, flare=0.35,
        fins=0, fin_h=0.0, fin_out=0.0, fin_w=0.2,
        kids=[0, 3, 5, 5], kid_t0=[0.82, 0.30, 0.25, 0.0], angle=[0, 1.0, 0.95, 0.85],
        length=[0, 0.80, 0.52, 0.40], squash=0.42, rratio=[0, 0.66, 0.45, 0.45], taper=[0.35, 0.74, 0.8, 0.85],
        up=[0.0, 0.02, 0.0, 0.0], wobble=[0.14, 0.18, 0.2, 0.22], seg=[0.7, 0.8, 0.7, 0.5],
        sides=[[22, 10, 6, 3], [10, 6, 4, 0], [7, 5, 3, 0]],
        leaf_per=[0, 0, 1, 3], card=2.1, card_k=[1.0, 1.95, 3.2], card_keep=[1.0, 0.28, 0.09], crossed=0.15,
        leaf_regions=['B', 'D', 'D', 'C'], lianas=0, liana_len=(0.1, 0.2), epiphytes=0,
        roots=5, root_len=(0.07, 0.12), droop=0.004, crown_flat=1.6,
        bark_col=(1.0, 1.0, 1.0), moss=(0.5, 0.45, 0.28),
    ),
}[SPECIES]

H = P['H']

# ---------------------------------------------------------------- szkielet
def nz(p, s=1.0, off=0.0):
    return Vector((noise.noise(p * s + Vector((off, 0, 0))), noise.noise(p * s + Vector((0, off + 17.3, 0))), noise.noise(p * s + Vector((0, 0, off + 41.9)))))


def perp(d):
    a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    return d.cross(a).normalized()


branches = []  # dict(pts, rad, level, parent, t_in_parent)


def grow(p0, d0, length, r0, level, parent=None, tpar=0.0):
    seg = P['seg'][level]
    n = max(3, int(length / seg))
    pts = [p0.copy()]
    d = d0.normalized()
    for i in range(n):
        t = i / n
        w = nz(pts[-1], 0.15, level * 7.1 + len(branches)) * P['wobble'][level]
        d = (d + w + UP * P['up'][level] - UP * P['droop'] * level * t * 2).normalized()
        pts.append(pts[-1] + d * (length / n))
    rad = []
    rend = max(0.03, r0 * (1 - P['taper'][level]))
    for k in range(n + 1):
        t = k / n
        rad.append(r0 + (rend - r0) * (t ** 0.8))
    br = dict(pts=pts, rad=rad, level=level, parent=parent, tpar=tpar, length=length)
    branches.append(br)
    if level < 3:
        cnt = P['kids'][level + 1] if level >= 0 else 0
        cnt = max(1, int(round(cnt * rng.uniform(0.8, 1.2))))
        for k in range(cnt):
            if level == 0:
                t = P['kid_t0'][0] + (1 - P['kid_t0'][0]) * (k + rng.random()) / cnt
            else:
                t = P['kid_t0'][level + 1] + (0.97 - P['kid_t0'][level + 1]) * (k + rng.random()) / cnt
            f = t * n
            i0 = min(n - 1, int(f))
            fr = f - i0
            p = pts[i0].lerp(pts[i0 + 1], fr)
            tan = (pts[i0 + 1] - pts[i0]).normalized()
            rp = rad[i0] + (rad[i0 + 1] - rad[i0]) * fr
            az = k * 2.39996 + rng.uniform(-0.4, 0.4) + level * 1.3
            ang = P['angle'][level + 1] * rng.uniform(0.8, 1.2)
            ax = perp(tan)
            ax.rotate(Matrix.Rotation(az, 3, tan))
            dch = tan.copy()
            dch.rotate(Matrix.Rotation(ang, 3, ax))
            if level == 0:
                # konary olbrzyma: na zewnatrz i w gore (parasol); korona splaszczona
                hor = Vector((dch.x, dch.y, 0))
                if hor.length < 1e-3:
                    hor = Vector((math.cos(az), math.sin(az), 0))
                hor.normalize()
                dch = (hor * math.sin(ang) + UP * math.cos(ang)).normalized()
            L = (H if level == 0 else length) * P['length'][level + 1] * rng.uniform(0.8, 1.15) * (1 - 0.35 * t if level > 0 else 1)
            r = max(0.035, rp * P['rratio'][level + 1] * rng.uniform(0.9, 1.1))
            # start wewnatrz rodzica (ukrywa szew polaczenia)
            grow(p - dch * rp * 0.6, dch, L, r, level + 1, br, t)


trunk_top = Vector((H * P['lean'] * rng.uniform(-1, 1), H * P['lean'] * rng.uniform(-1, 1), H * P['trunk_h']))
grow(Vector((0, 0, -0.45)), (trunk_top - Vector((0, 0, -0.45))).normalized(), (trunk_top - Vector((0, 0, -0.45))).length, P['trunk_r'], 0)
# plaska korona (akacja): ciagle sciesnienie Z powyzej szczytu pnia; jedno odwzorowanie dla wszystkich punktow
# szkieletu, wiec polaczenia galezi z rodzicami zostaja nienaruszone
if P.get('squash', 1.0) != 1.0:
    z0 = trunk_top.z
    for b_ in branches:
        for q in b_['pts']:
            if q.z > z0:
                q.z = z0 + (q.z - z0) * P['squash']

# srodek korony (do normalnych kart i AO)
leafy = [b for b in branches if b['level'] >= 2]
cc = Vector((0, 0, 0))
for b in leafy:
    cc += b['pts'][-1]
cc /= max(1, len(leafy))
crown_r = max((b['pts'][-1] - cc).length for b in leafy)

fin_az = [i * 2 * math.pi / max(1, P['fins']) + rng.uniform(-0.25, 0.25) for i in range(P['fins'])]
fin_k = [rng.uniform(0.7, 1.25) for _ in range(P['fins'])]


def ang_d(a, b):
    d = (a - b + math.pi) % (2 * math.pi) - math.pi
    return abs(d)


def trunk_radius(theta, z, r):
    """Promien pnia z bruzdami, rozszerzeniem podstawy i przyporami (deskowe korzenie)."""
    zz = max(0.0, z)
    out = r * (1 + P['flare'] * math.exp(-zz / (0.05 * H)))
    out *= 1 + 0.05 * noise.noise(Vector((math.cos(theta) * 2.5, math.sin(theta) * 2.5, z * 0.35))) + 0.025 * math.sin(theta * 9 + z * 0.4)
    hb = P['fin_h'] * H
    for a, k in zip(fin_az, fin_k):
        if zz > hb * k:
            continue
        e = P['fin_out'] * H * k * (1 - zz / (hb * k)) ** 2.4
        g = max(0.0, 1 - ang_d(theta, a) / (P['fin_w'] * (1 + 0.6 * (1 - zz / (hb * k)))))
        out += e * g ** 1.4
    return out


# ---------------------------------------------------------------- budowa siatki
REG = {'bark': (0.02, 0.0, 0.23, 1.0), 'A': (0.25, 0.625, 0.625, 1.0), 'B': (0.625, 0.625, 1.0, 1.0),
       'C': (0.25, 0.25, 0.625, 0.625), 'D': (0.625, 0.25, 1.0, 0.625), 'vine': (0.25, 0.0, 1.0, 0.25)}


class MB:
    def __init__(s):
        s.v, s.col, s.wind, s.nrm, s.f, s.uv = [], [], [], [], [], []

    def vert(s, co, col, w, n=None):
        s.v.append(tuple(co)); s.col.append(tuple(col)); s.wind.append(w); s.nrm.append(n)
        return len(s.v) - 1

    def face(s, idx, uvs):
        s.f.append(tuple(idx)); s.uv.append([tuple(u) for u in uvs])


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def bark_color(co, nrm, level, theta_concave=0.0):
    z = co[2] / H
    base = Vector(P['bark_col'])
    ao = 0.55 + 0.45 * smooth(-0.02, 0.25, z)                        # przyziemie ciemniejsze
    ao *= 1 - 0.35 * theta_concave
    moss = smooth(0.25, 0.85, nrm.z) * (0.9 if level <= 1 else 0.4) + 0.5 * (1 - smooth(0.0, 0.12, z))
    moss = min(1, moss * (0.6 + 0.6 * max(0, noise.noise(Vector(co) * 0.4))))
    c = base.lerp(Vector(P['moss']) * 1.7, moss * 0.6) * ao
    # wnetrze korony w cieniu
    dc = (Vector(co) - cc).length / crown_r
    if z > P['trunk_h'] * 0.8:
        c *= 0.65 + 0.35 * smooth(0.2, 1.0, dc)
    return c


def wind_of(co, level, extra=0.0):
    z = max(0.0, co[2] / H)
    return min(1.0, (z ** 1.6) * (0.08 + 0.22 * level) + extra)


def tube(mb, br, sides, trunk=False):
    pts, rad, level = br['pts'], br['rad'], br['level']
    n = len(pts)
    if sides < 3:
        return
    tans = []
    for i in range(n):
        a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
        tans.append((b - a).normalized())
    nrm0 = perp(tans[0])
    frames = []
    nn = nrm0
    for i in range(n):
        if i > 0:
            # transport rownolegly
            axis = tans[i - 1].cross(tans[i])
            if axis.length > 1e-6:
                ang = math.acos(max(-1, min(1, tans[i - 1].dot(tans[i]))))
                nn = nn.copy(); nn.rotate(Matrix.Rotation(ang, 3, axis.normalized()))
        bn = tans[i].cross(nn).normalized()
        nn = bn.cross(tans[i]).normalized()
        frames.append((nn.copy(), bn))
    u0, v0, u1, v1 = REG['bark']
    circ = 2 * math.pi * rad[0]
    arc = 0.0
    rings = []
    for i in range(n):
        if i > 0:
            arc += (pts[i] - pts[i - 1]).length
        ring = []
        for j in range(sides + 1):
            th = 2 * math.pi * (j % sides) / sides
            dirr = frames[i][0] * math.cos(th) + frames[i][1] * math.sin(th)
            if trunk:
                # kat wzgledem osi swiata (przypory w stalych azymutach)
                thw = math.atan2(dirr.y, dirr.x)
                r = trunk_radius(thw, pts[i].z, rad[i])
                conc = 0.0
                if P['fins']:
                    near = min(ang_d(thw, a) for a in fin_az)
                    conc = smooth(P['fin_w'] * 1.2, P['fin_w'] * 3, near) * (1 - smooth(0, P['fin_h'] * H, pts[i].z))
            else:
                r = rad[i] * (1 + 0.04 * noise.noise(pts[i] * 0.8 + dirr))
                conc = 0.0
            co = pts[i] + dirr * r
            col = bark_color(co, dirr, level, conc)
            w = wind_of(co, level)
            idx = mb.vert(co, col, w)
            ring.append((idx, u0 + (u1 - u0) * j / sides, arc / circ * 0.22 * (u1 - u0) / 0.25 * 1.0))
        rings.append(ring)
    for i in range(n - 1):
        a, b = rings[i], rings[i + 1]
        for j in range(sides):
            mb.face((a[j][0], a[j + 1][0], b[j + 1][0], b[j][0]),
                    ((a[j][1], a[j][2]), (a[j + 1][1], a[j + 1][2]), (b[j + 1][1], b[j + 1][2]), (b[j][1], b[j][2])))


def card(mb, p, up, nrm, size, region, tint, w, bend=0.25, normal_from=None, aspect=1.0, segs=2):
    """Karta z alfa: dol w p, gora wzdluz up; zgieta w segs segmentach (opadanie)."""
    side = up.cross(nrm).normalized()
    nrm = side.cross(up).normalized()
    u0, v0, u1, v1 = REG[region]
    rows = []
    pos = p.copy()
    d = up.copy()
    for k in range(segs + 1):
        t = k / segs
        row = []
        for s_ in (-0.5, 0.5):
            co = pos + side * (s_ * size * aspect)
            if normal_from is not None:
                rn = (co - normal_from).normalized()
                n = (nrm * 0.3 + rn * 0.7).normalized()
            else:
                n = nrm
            dc = (co - cc).length / crown_r
            ao = 0.5 + 0.55 * smooth(0.15, 1.0, dc) * (0.85 + 0.15 * smooth(-0.5, 0.5, rn.z if normal_from is not None else 0))
            col = Vector(tint) * ao
            idx = mb.vert(co, col, min(1.0, w + 0.25 * t), n)
            row.append((idx, u0 + (u1 - u0) * (s_ + 0.5), v0 + (v1 - v0) * t))
        rows.append(row)
        if k < segs:
            d = d.copy(); d.rotate(Matrix.Rotation(-bend / segs, 3, side))
            pos = pos + d * (size / segs)
    for k in range(segs):
        a, b = rows[k], rows[k + 1]
        mb.face((a[0][0], a[1][0], b[1][0], b[0][0]), ((a[0][1], a[0][2]), (a[1][1], a[1][2]), (b[1][1], b[1][2]), (b[0][1], b[0][2])))


def ribbon(mb, path, width, region, w0, tint):
    """Zwisajaca liana: wstega wzdluz sciezki, dlugosc wzdluz u atlasu."""
    u0, v0, u1, v1 = REG[region]
    n = len(path)
    L = sum((path[i + 1] - path[i]).length for i in range(n - 1))
    acc = 0.0
    for rot in (0.0, math.pi / 2):
        rows = []
        acc = 0.0
        for i in range(n):
            if i:
                acc += (path[i] - path[i - 1]).length
            t = acc / L
            sd = Vector((math.cos(rot + i * 0.15), math.sin(rot + i * 0.15), 0))
            row = []
            for s_ in (-0.5, 0.5):
                co = path[i] + sd * s_ * width
                col = Vector(tint) * (0.75 + 0.25 * (1 - t))
                idx = mb.vert(co, col, min(1, w0 + 0.7 * t), Vector((sd.y, -sd.x, 0.2)).normalized())
                row.append((idx, u0 + (u1 - u0) * t * min(1, L / (0.4 * H)), v0 + (v1 - v0) * (s_ + 0.5)))
            rows.append(row)
        for i in range(n - 1):
            a, b = rows[i], rows[i + 1]
            mb.face((a[0][0], a[1][0], b[1][0], b[0][0]), ((a[0][1], a[0][2]), (a[1][1], a[1][2]), (b[1][1], b[1][2]), (b[0][1], b[0][2])))


# punkty lisci (wspolne dla LOD; LOD1/2 wybieraja podzbior z wiekszymi kartami)
leaf_pts = []
for b in branches:
    lv = b['level']
    per = P['leaf_per'][lv]
    if not per:
        continue
    pts = b['pts']
    n = len(pts) - 1
    for k in range(per + 1):
        t = 1.0 if k == per else 0.35 + 0.6 * (k + rng.random()) / per
        f = t * n
        i0 = min(n - 1, int(f)); fr = f - i0
        p = pts[i0].lerp(pts[i0 + 1], fr)
        tan = (pts[i0 + 1] - pts[i0]).normalized()
        out = (p - cc)
        out.z *= 0.6
        out = out.normalized() if out.length > 1e-4 else UP
        up = (tan * 0.6 + out * 0.5 + UP * 0.35 + nz(p, 0.7, k) * 0.35).normalized()
        nrm = (out * 0.7 + nz(p, 1.3, 3) * 0.6).normalized()
        if abs(nrm.dot(up)) > 0.95:
            nrm = perp(up)
        reg = P['leaf_regions'][rng.randrange(len(P['leaf_regions']))]
        hue = rng.uniform(-1, 1)
        tint = (0.92 + 0.10 * hue, 1.0 + 0.04 * rng.uniform(-1, 1), 0.88 - 0.12 * hue)
        bri = rng.uniform(0.85, 1.12)
        leaf_pts.append(dict(p=p, up=up, nrm=nrm, reg=reg, tint=tuple(c * bri for c in tint), w=wind_of(p, 3, 0.25),
                             cross=rng.random() < P['crossed'], key=rng.random(), size=rng.uniform(0.8, 1.2)))

# liany z konarow (sciezki wspolne dla LOD)
lianas = []
limbs = [b for b in branches if b['level'] == 1]
for i in range(P['lianas']):
    b = limbs[i % len(limbs)]
    t = rng.uniform(0.35, 0.95)
    pts = b['pts']; n = len(pts) - 1; f = t * n; i0 = min(n - 1, int(f))
    p = pts[i0].lerp(pts[i0 + 1], f - i0)
    L = H * rng.uniform(*P['liana_len'])
    path = []
    sway = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 0)) * 0.08
    for k in range(9):
        tt = k / 8
        path.append(p + Vector((0, 0, -L * tt)) + sway * L * math.sin(tt * math.pi) + Vector((0, 0, 0.6 * L * 0.1 * math.sin(tt * math.pi))))
    lianas.append(dict(path=path, w=wind_of(p, 2), width=rng.uniform(0.55, 0.85)))

# epifity (bromelie) na gornej stronie konarow przy pniu
epis = []
for i in range(P['epiphytes']):
    b = limbs[rng.randrange(len(limbs))]
    t = rng.uniform(0.05, 0.6)
    pts = b['pts']; n = len(pts) - 1; f = t * n; i0 = min(n - 1, int(f))
    p = pts[i0].lerp(pts[i0 + 1], f - i0)
    r = b['rad'][i0]
    epis.append(dict(p=p + UP * r * 0.8, az=rng.uniform(0, 6.28), w=wind_of(p, 1)))

# korzenie powierzchniowe: wychodza z pnia (przy przyporach z ich konca), szybko schodza do gruntu i biegna tuz pod
# powierzchnia, zwezajac sie; czesciowo zakopane (gorna polowa widoczna)
roots = []
for i in range(P['roots']):
    az = (fin_az[i % len(fin_az)] if fin_az else i * 2 * math.pi / P['roots']) + rng.uniform(-0.15, 0.15)
    d = Vector((math.cos(az), math.sin(az), 0))
    side = Vector((-d.y, d.x, 0))
    r_tr = trunk_radius(az, 0.0, P['trunk_r'])
    L = H * rng.uniform(*P['root_len'])
    R0 = P['trunk_r'] * (0.42 if P['fins'] else 0.55) * rng.uniform(0.8, 1.1)
    pts, rr = [], []
    for k in range(9):
        t = k / 8
        dist = r_tr * (0.55 if P['fins'] else 0.5) + L * t
        rad = max(0.07, R0 * (1 - 0.85 * t ** 0.8))
        z = (R0 * 1.6) * (1 - t) ** 3 + rad * 0.25 - 0.08 * t       # z pnia w dol, potem tuz pod powierzchnia
        pts.append(d * dist + side * math.sin(t * 3.2 + i * 1.7) * 0.07 * L + Vector((0, 0, z)))
        rr.append(rad)
    roots.append(dict(pts=pts, rad=rr, level=1, parent=None, tpar=0, length=L))


def build(lod):
    mb = MB()
    sides = P['sides'][lod]
    for b in branches:
        s = sides[b['level']]
        if s >= 3:
            tube(mb, b, s, trunk=(b['level'] == 0))
    for r in roots:
        tube(mb, r, [8, 5, 4][lod])
    keep = P['card_keep'][lod]
    k = P['card_k'][lod]
    for L in leaf_pts:
        if L['key'] > keep:
            continue
        sz = P['card'] * k * L['size']
        card(mb, L['p'] - L['up'] * sz * 0.12, L['up'], L['nrm'], sz, L['reg'], L['tint'], L['w'], normal_from=cc, segs=2 if lod < 2 else 1)
        if L['cross'] and lod < 2:
            card(mb, L['p'] - L['up'] * sz * 0.12, L['up'], L['up'].cross(L['nrm']), sz * 0.9, L['reg'], L['tint'], L['w'], normal_from=cc, segs=2 if lod == 0 else 1)
    for i, li in enumerate(lianas):
        if lod == 1 and i % 2:
            continue
        if lod == 2:
            break
        path = li['path'] if lod == 0 else li['path'][::2]
        ribbon(mb, path, li['width'], 'vine', li['w'], (0.9, 1.0, 0.85))
    if lod == 0:
        for e in epis:
            for q in range(3):
                a = e['az'] + q * 2.094
                up = Vector((math.cos(a) * 0.7, math.sin(a) * 0.7, 1)).normalized()
                card(mb, e['p'], up, perp(up), 1.1, 'D', (0.95, 1.05, 0.8), e['w'], bend=0.6)
    return mb


def symmetric_pad(mb):
    """cast.js centruje drzewo po obwiedni XZ: dodaj zdegenerowany trojkat w lustrzanym punkcie, by srodek obwiedni byl na pniu."""
    xs = [v[0] for v in mb.v]; ys = [v[1] for v in mb.v]
    mx = max(abs(min(xs)), abs(max(xs))); my = max(abs(min(ys)), abs(max(ys)))
    z = H * 0.6
    a = mb.vert((-mx if abs(min(xs)) < abs(max(xs)) else mx, 0, z), (0, 0, 0), 0)
    b = mb.vert((0, -my if abs(min(ys)) < abs(max(ys)) else my, z), (0, 0, 0), 0)
    c = mb.vert((mb.v[a][0], mb.v[a][1], z + 0.001), (0, 0, 0), 0)
    mb.face((a, b, c), ((0.1, 0.5), (0.1, 0.5), (0.1, 0.5)))


def to_object(mb, name, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.v, [], mb.f)
    me.validate(clean_customdata=False)
    me.update()
    uv = me.uv_layers.new(name='UVMap')
    li = 0
    for fi, poly in enumerate(me.polygons):
        for k, l in enumerate(poly.loop_indices):
            uv.data[l].uv = mb.uv[fi][k]
    ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
    for i, c in enumerate(mb.col):
        ca.data[i].color = (c[0], c[1], c[2], 1.0)
    me.color_attributes.active_color = ca
    wa = me.attributes.new(name='_WIND', type='FLOAT', domain='POINT')
    wa.data.foreach_set('value', mb.wind)
    # normalne: kora gladka (z geometrii), karty z korony
    me.shade_smooth() if hasattr(me, 'shade_smooth') else None
    for p in me.polygons:
        p.use_smooth = True
    vn = [v.normal.copy() for v in me.vertices]
    custom = [tuple(mb.nrm[i]) if mb.nrm[i] is not None else tuple(vn[i]) for i in range(len(mb.v))]
    me.normals_split_custom_set_from_vertices(custom)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(atlas):
    m = bpy.data.materials.new('flora_' + SPECIES)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes.get('Principled BSDF')
    img = bpy.data.images.load(os.path.abspath(atlas))
    img.pack()
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
    nt.links.new(tex.outputs['Color'], mul.inputs[6]); nt.links.new(vc.outputs['Color'], mul.inputs[7])
    nt.links.new(mul.outputs[2], bs.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bs.inputs['Alpha'])
    bs.inputs['Roughness'].default_value = 0.85
    m.use_backface_culling = False
    try:
        m.surface_render_method = 'DITHERED'
    except Exception:
        pass
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
mat = material(A['--atlas'])
outbase = A['--out']
stats = {}
objs = []
for lod in range(3):
    mb = build(lod)
    symmetric_pad(mb)
    ob = to_object(mb, 'tree_%s_lod%d' % (SPECIES, lod), mat)
    objs.append(ob)
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    stats['lod%d' % lod] = dict(tri=tris, verts=len(mb.v))
    print('KROK lod', lod, 'tri', tris, 'verts', len(mb.v))
for i, ob in enumerate(objs):
    ob.location.x = 0
    for o in objs:
        o.select_set(o is ob)
    bpy.context.view_layer.objects.active = ob
    path = os.path.abspath('%s_lod%d_raw.glb' % (outbase, i))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_normals=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_attributes=True,
                              export_image_format='AUTO', export_materials='EXPORT', export_apply=False)
    print('ZAPIS', path)
# .blend: LOD obok siebie do podgladu
for i, ob in enumerate(objs):
    ob.location.x = i * H * 1.4
os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
skel = dict(species=SPECIES, seed=SEED, H=H, branches=len(branches), per_level=[sum(1 for b in branches if b['level'] == l) for l in range(4)],
            leaf_clusters=len(leaf_pts), lianas=len(lianas), roots=len(roots), epiphytes=len(epis), crown_r=round(crown_r, 2), lods=stats)
with open(os.path.abspath(outbase + '_stats.json'), 'w') as f:
    json.dump(skel, f, indent=1)
print('ZAPIS stats', json.dumps(skel))
