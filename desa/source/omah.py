# bagian: limasan1 limasan2 limasan3 kampung1 kampung2 kampung3 joglo1 joglo2 modern1 modern2 tingkat jaga
"""The houses of the desa, all with rooms inside. Same footprints as HOUSE_TYPES in layout.ts, at scale 1."""
import kit
from kit import *
from perabot import *
from bangun import *

mulai()
Y0 = 0.3


def kamar_tidur(a, x, z, rot=0, w=1.5):
    """Bed with its head at -z, wardrobe and lamp around (x, z)."""
    with a.di((x, Y0, z), rot):
        dipan(a, w, 2.0, ("kain-batik", "kain-merah", "kain-hijau")[kit.rng.integers(3)])


def dapur(a, x, z, rot=0, L=2.6):
    """Kitchen along a wall at -z: tiled counter, stove, gas, pans, rack."""
    with a.di((x, Y0, z), rot):
        a.box((-L / 2, 0, 0), (-L / 2 + 0.1, 0.8, 0.55), "keramik-putih", ink=0.005)
        a.box((L / 2 - 0.1, 0, 0), (L / 2, 0.8, 0.55), "keramik-putih", ink=0.005)
        a.box((0.1, 0, 0), (0.2, 0.8, 0.55), "keramik-putih", ink=0.005)
        a.box((-L / 2, 0.8, 0), (L / 2, 0.87, 0.58), "keramik-putih", 0.006, ink=0.006)
        with a.di((-L / 4 - 0.1, 0.87, 0.28)):
            kompor(a)
            with a.di((-0.18, 0.045, -0.01)):
                wajan(a)
            with a.di((0.18, 0.045, -0.01)):
                panci(a)
        with a.di((-L / 4 - 0.3, 0.0, 0.3)):
            tabung_gas(a)
        with a.di((L / 4, 0.87, 0.25)):
            a.box((-0.25, 0.0, -0.18), (0.25, 0.012, 0.2), "alumunium", 0.004, ink=0.003)
            a.box((-0.2, 0.012, -0.14), (0.2, 0.014, 0.16), "besi", ink=0)
        a.add(S.tube(S.bend([(L / 4, 1.15, 0.0), (L / 4, 1.15, 0.16), (L / 4, 1.08, 0.18)], 0.03), 0.011, 8), "krom", ink=0.002)
        for i, k in enumerate(("panci", "wajan", "panci")):
            with a.di((-L / 2 + 0.45 + i * 0.5, 1.55, 0.03), turn=S.facing((0, 0, 1))):
                (wajan if k == "wajan" else lambda b: panci(b, 0.11, 0.08, "alumunium", False))(a)
        with a.di((0.55, 0, 0.32)):
            ember(a, "plastik-merah")


def kamar_mandi(a, x, z, rot=0):
    with a.di((x, Y0, z), rot):
        kloset(a)
        with a.di((0.95, 0, -0.1)):
            bak_mandi(a, 0.7, 0.8)


def ruang_tamu(a, x, z, rot=0, kayu=False):
    with a.di((x, Y0, z), rot):
        a.box((-1.2, 0, -0.9), (1.2, 0.008, 1.0), "kain-batik", ink=0.003)
        with a.di((0, 0, -1.2)):
            sofa(a, 1.9) if not kayu else kursi_jati(a, 1.7)
        for s in (-1, 1):
            with a.di((s * 1.55, 0, 0.1), -s * 90):
                sofa(a, 0.95) if not kayu else kursi_jati(a, 0.7)
        meja(a, 1.0, 0.5, 0.42)
        with a.di((0.1, 0.42, 0)):
            a.lathe([(0, 0), (0.05, 0), (0.06, 0.05), (0.03, 0.12), (0.035, 0.14), (0.028, 0.14), (0, 0.1)], "keramik-putih", sides=14, ink=0.002)
            for i in range(9):
                daun_(a, A(0, 0.12, 0), unit(UP + kit.rng.normal(0, 0.5, 3)), 0.14, 0.03, ("bunga-merah", "daun", "bunga-kuning")[i % 3], 0.3)


def kursi_jati(a, w):
    """Slatted teak settee."""
    for x in (-w / 2, w / 2):
        for z, h in ((0.3, 0.62), (-0.3, 0.95)):
            a.add(balok((x, 0, z), (x, h, z - (0.06 if z < 0 else 0)), 0.05, 0.05), "jati", ink=0.004)
        a.add(balok((x, 0.62, 0.34), (x, 0.64, -0.36), 0.07, 0.035), "jati", ink=0.004)
    a.box((-w / 2, 0.38, -0.3), (w / 2, 0.42, 0.32), "jati", 0.006, ink=0.004)
    a.box((-w / 2 + 0.04, 0.42, -0.27), (w / 2 - 0.04, 0.49, 0.3), "kain-merah", 0.03, ink=0.004)
    for x in np.arange(-w / 2 + 0.1, w / 2 - 0.02, 0.11):
        a.add(balok((x, 0.42, -0.3), (x, 0.92, -0.36), 0.04, 0.015, (0, 0, 1)), "jati", ink=0.002)
    a.add(balok((-w / 2 - 0.02, 0.94, -0.365), (w / 2 + 0.02, 0.94, -0.365), 0.05, 0.08), "jati", ink=0.004)


def depan_rumah(a, x0, x1, z, y=0.0, n=4):
    """Pots, bench, broom and sandals along the front."""
    kinds = ["lidah", "bunga", "puring", "palem"]
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n + kit.rng.normal(0, 0.12)
        with a.di((x, y, z + kit.rng.normal(0, 0.06)), kit.rng.random() * 360):
            pot(a, rr(0.12, 0.19), rr(0.18, 0.3), ("genteng", "plastik-hitam", "semen", "plastik-putih")[kit.rng.integers(4)], kinds[kit.rng.integers(4)])


def anyaman(a, p0, p1, H, y0, bukaan=(), dirt=0.2):
    """Wall of woven bamboo between bamboo battens, on both sides."""
    f = sisi(a, p0, p1, H, bukaan, y0, luar="gedhek", dalam="gedhek", t=0.05, dirt=dirt)
    L = np.hypot(p1[0] - p0[0], p1[1] - p0[1])
    holes = [(u - w / 2, v, u + w / 2, v + h) for _, u, w, h, v, *_ in bukaan]
    for u in np.arange(0.04, L, 0.85):
        if not any(h[0] < u < h[2] for h in holes):
            with f.di(u, 0):
                a.add(bar((0, 0, 0.012), (0, H, 0.012), 0.05, 0.022, (0, 0, 1)), "bambu-tua", ink=0.003, dirt=0.2)
    for v in (0.05, H * 0.5, H - 0.05):
        for x0, x1 in zip([0] + [h[2] for h in holes if h[1] < v < h[3]], [h[0] for h in holes if h[1] < v < h[3]] + [L]):
            if x1 - x0 > 0.1:
                with f.di((x0 + x1) / 2, v):
                    a.add(bar((-(x1 - x0) / 2, 0, 0.03), ((x1 - x0) / 2, 0, 0.03), 0.022, 0.05), "bambu-tua", ink=0.003, dirt=0.2)
    return f


def gebyok(a, p0, p1, H, y0, pintu_=(), ukir=True):
    """Carved teak partition: framed panels with louvred or panelled door leaves. pintu_: indexes of the fields that are doors."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    L = np.linalg.norm(p1 - p0)
    n = max(2, round(L / 0.95))
    w = L / n
    f = Bingkai(a, (p0, (p1 - p0) / L, A(-(p1 - p0)[1], (p1 - p0)[0]) / L, y0, 0.08))
    for i in range(n + 1):
        with f.di(i * w, 0):
            a.box((-0.05, 0, -0.09), (0.05, H, 0.015), "jati", 0.008, ink=0.005)
    for v, h in ((0, 0.12), (0.78, 0.09), (2.05, 0.1), (H - 0.1, 0.1)):
        for i in range(n):
            if i in pintu_ and v == 0.78:
                continue
            with f.di((i + 0.5) * w, v):
                a.box((-w / 2 + 0.05, 0, -0.08), (w / 2 - 0.05, h if i not in pintu_ or v else 0.03, 0.005), "jati", 0.005, ink=0.004)
    for i in range(n):
        with f.di((i + 0.5) * w, 0):
            q = w / 2 - 0.05
            if i in pintu_:
                for s in (-1, 1):
                    with a.di((s * q, 0.03, -0.04), turn=S.spin(s * 0.0) @ (np.eye(3) if s < 0 else np.diag([-1.0, 1, -1]))):
                        daun_krepyak(a, q - 0.002, 2.0, "kusen", 0.034, 0.055, 1)
            else:
                for v0, v1 in ((0.12, 0.78), (0.87, 2.05)):
                    a.box((-q, v0, -0.05), (q, v1, -0.03), "jati", ink=0.003)
                    a.box((-q + 0.07, v0 + 0.07, -0.032), (q - 0.07, v1 - 0.07, -0.014), "jati", 0.01, ink=0.003)
                    if ukir:  # raised lozenge with four leaves
                        c, h2, w2 = (v0 + v1) / 2, (v1 - v0) * 0.3, q * 0.5
                        a.add(S.move(S.prism([(-w2, 0), (0, -h2), (w2, 0), (0, h2)], -0.014, 0.0, 0.006), (0, c, 0)), "jati-tua", ink=0.002)
                        a.add(S.move(S.prism([(-w2 * 0.5, 0), (0, -h2 * 0.5), (w2 * 0.5, 0), (0, h2 * 0.5)], 0.0, 0.008, 0.004), (0, c, 0)), "jati", ink=0.002)
            # pierced band on top
            top0, top1 = 2.15, H - 0.1
            if top1 - top0 > 0.15:
                k = max(3, round(2 * q / 0.12))
                for j in range(k):
                    x = -q + (j + 0.5) * 2 * q / k
                    a.add(bar((x, top0, -0.035), (x, top1, -0.035), 0.022, 0.022), "jati", ink=0.002)
                for y in np.arange(top0 + 0.12, top1, 0.14):
                    a.add(bar((-q, y, -0.035), (q, y, -0.035), 0.018, 0.018), "jati", ink=0.002)
    return f


# ---- limasan: 9 x 9 with a veranda in front ----------------------------------------------------------------------------
def limasan(name, seed, gaya):
    a = Aset(name, seed)
    x0, x1, z0, z1, H = -4.5, 4.5, -5.7, 3.3, 3.0
    h = H - Y0
    lantai_ = {"tembok": "keramik-putih", "kayu": "tegel", "bata": "semen"}[gaya]
    alas(a, x0, x1, z0, z1, Y0, "semen", lantai_)
    kw = {"tembok": dict(band=(0.75, "dinding2")), "kayu": dict(luar="dinding", band=(0.75, "dinding2")), "bata": dict(luar="tembok-bata", dirt=0.2)}[gaya]
    win = {"tembok": ("kaca", {"buka": 0.55, "angin": 0.32}), "kayu": ("krepyak", {"buka": 0.7}), "bata": ("krepyak", {"buka": 0.35})}[gaya]
    a.grup("dinding")
    if gaya == "kayu":
        gebyok(a, (x0, z1), (x1, z1), h, Y0, (2, 4, 6) if False else (4,))
    else:
        sisi(a, (x0, z1), (x1, z1), h, [("j", 1.75, 1.3, 1.45, 0.85, *win), ("p", 4.5, 1.35, 2.35, 0, "panel", {"buka": 0.55, "angin": 0.3}), ("j", 7.25, 1.3, 1.45, 0.85, *win)], Y0, **kw)
    sisi(a, (x1, z1), (x1, z0), h, [("j", 1.7, 1.2, 1.4, 0.9, *win), ("j", 5.2, 1.2, 1.4, 0.9, *win), ("r", 8.0, 0.8, 0.27, 1.9)], Y0, **kw)
    sisi(a, (x1, z0), (x0, z0), h, [("r", 1.0, 0.5, 0.25, 1.95), ("j", 4.2, 1.0, 0.95, 1.2, "nako", {}), ("p", 7.4, 0.85, 2.05, 0, "papan", {"buka": 0.4})], Y0, **kw)
    sisi(a, (x0, z0), (x0, z1), h, [("j", 1.8, 1.0, 1.1, 1.1, "nako", {}), ("j", 4.4, 1.2, 1.4, 0.9, *win), ("j", 7.3, 1.2, 1.4, 0.9, *win)], Y0, **kw)
    if gaya == "bata":
        rangka_bata(a, x0, x1, z0, z1, Y0, H, ((x0, -1.2), (x1, -1.2), (0.95, z0)))
    a.grup("sekat")
    d2 = dict(luar="dalam", dalam="dalam", t=0.12, dirt=0.05)
    # front room | two bedrooms and a passage | kitchen and bathroom
    sisi(a, (x0, 0.0), (x1, 0.0), h, [("p", 1.9 + 0.95, 0.85, 2.1, 0, "panel", {"buka": 0.6}), ("k", 4.5, 1.0, 2.2, 0), ("p", 6.15, 0.85, 2.1, 0, "panel", {"buka": 0.0})], Y0, **d2)
    sisi(a, (-0.75, -2.7), (-0.75, 0.0), h, (), Y0, **d2)
    sisi(a, (0.75, -2.7), (0.75, 0.0), h, (), Y0, **d2)
    sisi(a, (x0, -2.8), (x1, -2.8), h, [("k", 4.5, 1.1, 2.2, 0)], Y0, **d2)
    sisi(a, (2.6, z0), (2.6, -2.8), h, [("p", 1.9, 0.7, 1.95, 0, "panel", {"buka": 0.4})], Y0, **d2)
    a.grup("isi")
    ruang_tamu(a, -2.2, 1.75, 0, gaya != "tembok")
    with a.di((3.0, Y0, 0.36)):
        lemari(a, 1.4, 0.45, 0.6)
        with a.di((0, 0.64, 0)):
            tv(a, 0.9)
    with a.di((0.9, Y0 + 1.9, 0.075)):
        kalender(a)
    with a.di((-3.6, Y0 + 1.85, 0.07)):
        bingkai(a, 0.5, 0.38, "kain-batik")
    with a.di((-1.0, Y0 + 2.15, 0.07)):
        jam(a)
    kamar_tidur(a, -3.0, -1.35, 90), kamar_tidur(a, 2.9, -1.45, -90, 1.2)
    with a.di((-1.15, Y0, -1.4), -90):
        lemari(a, 1.1, 0.5, 1.8)
    with a.di((1.12, Y0, -1.9), 90):
        lemari(a, 0.9, 0.45, 1.7, "kayu-cat")
    dapur(a, -2.6, z0 + 0.08), kamar_mandi(a, 3.2, -4.8, 90)
    with a.di((0.7, Y0, -4.0)):
        meja(a, 1.2, 0.75)
        for i, (x, z, t) in enumerate(((-0.3, 0.6, 180), (0.3, 0.62, 175), (0, -0.6, 0))):
            with a.di((x, 0, z), t):
                kursi(a, "kayu-cat")
        with a.di((0.2, 0.75, 0.05)):
            panci(a, 0.1, 0.09)
        with a.di((-0.25, 0.75, 0)):
            a.lathe([(0, 0), (0.05, 0), (0.12, 0.05), (0.115, 0.052), (0, 0.01)], "keramik-putih", sides=16, ink=0.002)
    with a.di((-4.0, Y0, -3.3), 90):
        lemari(a, 0.8, 0.42, 1.5, "kayu-hijau" if False else "kayu-cat", True)
    with a.di((-0.9, Y0, -5.4)):
        galon(a, True)
    for x, z in ((0, 1.7), (-2.6, -1.3), (2.6, -1.3), (-1.2, -4.2), (3.5, -4.2)):
        with a.di((x, Y0, z)):
            lampu(a, h - 0.12, 0.25)
    a.grup("plafon")
    langit(a, x0, x1, z0, z1, H - 0.08)
    # veranda
    a.grup("teras")
    pelat(a, (-3.7, 0, z1 + 0.1), (3.7, Y0 - 0.06, 5.55), "semen", {"tembok": "keramik-merah", "kayu": "tegel", "bata": "semen"}[gaya], dirt=0.2)
    pelat(a, (-1.1, 0, 5.55), (1.1, 0.13, 5.95), "semen", dirt=0.3)
    for x in (-3.4, -1.25, 1.25, 3.4):
        if gaya == "tembok":
            tiang_beton(a, x, 5.3, Y0 - 0.06, 2.42, 0.2)
        else:
            soko(a, x, 5.3, Y0 - 0.06, 2.42, 0.13)
    a.add(balok((-3.7, 2.48, 5.3), (3.7, 2.48, 5.3), 0.12, 0.15), "jati-tua" if gaya != "tembok" else "putih", ink=0.005)
    if gaya == "tembok":  # low wall between the posts
        for s in (-1, 1):
            for lo, hi in (((s * 1.35, 0.24, 5.24), (s * 3.3, 0.75, 5.36)),):
                a.box(lo, hi, "dinding", 0.01, ink=0.006, dirt=0.2)
                a.box((s * 1.33, 0.75, 5.2), (s * 3.32, 0.8, 5.4), "dinding2", 0.01, ink=0.005)
    with a.di((-2.35, Y0 - 0.06, 3.85)):
        bangku(a, 1.7) if gaya != "tembok" else [kursi_plastik(a)]
    if gaya == "tembok":
        with a.di((-1.6, Y0 - 0.06, 3.9), -12):
            kursi_plastik(a)
    with a.di((2.5, Y0 - 0.06, 3.85), 4):
        meja(a, 0.8, 0.5, 0.5, "jati-tua")
    with a.di((-0.5, Y0 - 0.06, 4.6)):
        sandal(a, 3)
    with a.di((x1 - 1.0, Y0, z1 + 0.12)):
        sapu(a)
    with a.di((1.35, 1.55, z1 + 0.066)):
        meteran(a)
    with a.di((0, 2.35, 4.5)):
        lampu(a, 0.1, 0.12)
    a.grup("halaman")
    depan_rumah(a, -4.4, -1.4, 5.95, 0, 4), depan_rumah(a, 1.4, 4.4, 5.95, 0, 4)
    with a.di((x0 - 0.35, 0, -3.5), 90):
        kayu_bakar(a, 1.6, 0.9, 0.4) if gaya != "tembok" else drum(a, "plastik-biru", "air")
    with a.di((-2.0, 0, z0 - 0.7), 10):
        ember(a, "plastik-hitam", 0.18, 0.3)
    a.grup("atap")
    kind = "genteng-tua" if gaya == "kayu" else "genteng"
    atap_limasan(a, x0, x1, z0, z1, H, 2.7, 0.8, kind, sel=(-1.6, 1.6, -1.2, -1.2))
    atap_sandar(a, -3.6, 3.6, z1 + 0.02, 5.95, 2.98 - 0.02, 2.42, kind)
    simpan(a, reach=1.8, n_rays=22)


# ---- kampung: 7.5 x 10 under a gable roof, kitchen lean-to on the right --------------------------------------------------
def kampung(name, seed, gaya):
    a = Aset(name, seed)
    x0, x1, z0, z1, H, T = -4.75, 2.75, -5.8, 4.2, 3.0, 2.4
    h, D = H - Y0, z1 - z0
    lantai_ = {"tembok": "tegel-abu", "gedhek": "tanah", "bata": "semen"}[gaya]
    alas(a, x0, x1, z0, z1, Y0, "semen" if gaya != "gedhek" else "batu", lantai_)
    kw = {"tembok": dict(band=(0.75, "dinding2")), "gedhek": dict(luar="tembok-bata", dalam="plester", dirt=0.25), "bata": dict(luar="tembok-bata", dirt=0.2)}[gaya]
    gable = dict(puncak=gunungan(h, T, D), rata=h)
    a.grup("dinding")
    doors = lambda buka: ("panel" if gaya != "gedhek" else "papan", {"buka": buka, **({"angin": 0.28} if gaya == "tembok" else {})})
    if gaya == "gedhek":  # brick to the sill, woven bamboo above
        for p0, p1, holes in (((x0, z1), (x1, z1), [("p", 3.75, 1.3, 2.1, 0, "papan", {"buka": 0.6}), ("j", 1.4, 1.1, 1.05, 0.9, "krepyak", {"buka": 0.8}), ("j", 6.1, 1.1, 1.05, 0.9, "krepyak", {"buka": 0.5})]), ((x1, z1), (x1, z0), [("j", 2.6, 1.0, 1.0, 0.95, "krepyak", {"buka": 0.6})]), ((x1, z0), (x0, z0), [("p", 5.4, 0.8, 2.0, 0, "papan", {})]), ((x0, z0), (x0, z1), [("j", 3.0, 1.0, 1.0, 0.95, "krepyak", {"buka": 0.4}), ("j", 7.2, 1.0, 1.0, 0.95, "krepyak", {"buka": 0.7})])):
            dinding(a, p0, p1, 0.7, Y0, 0.12, [(u - w / 2, 0, u + w / 2, 0.7) for t, u, w, *_ in holes if t == "p"], **kw)
            L = np.hypot(p1[0] - p0[0], p1[1] - p0[1])
            up = [(t, u, w, hh - (0.7 if t == "p" else 0), v - 0.7 if t != "p" else 0) for t, u, w, hh, v, *_ in holes]
            f = anyaman(a, p0, p1, h - 0.7, Y0 + 0.7, [("k", u, w, hh, v) for t, u, w, hh, v in up])
            f2 = Bingkai(a, (f.p0, f.d, f.n, Y0, 0.12))
            for t, u, w, hh, v, g, o in holes:
                with f2.di(u, v):
                    jendela(a, w, hh, g, **o) if t == "j" else pintu(a, w, hh, g, daun="papan-lapuk", **o)
            if p0[0] == p1[0]:  # gables of woven bamboo
                s = 1 if p0[0] > 0 else -1
                n = 13
                zs = np.linspace(z0, z1, n)
                top = [H + T * (1 - abs(z - (z0 + z1) / 2) / (D / 2)) - 0.04 for z in zs]
                for sgn in (1, -1):
                    P = np.array([(p0[0] + s * sgn * 0.02, H, z) for z in zs] + [(p0[0] + s * sgn * 0.02, t, z) for z, t in zip(zs, top)])
                    F = [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)]
                    if (s * sgn) > 0:
                        F = [q[::-1] for q in F]
                    a.add((P, F, S.unwrap(P, F)), "gedhek", sheet=True, ink=0.003, dirt=0.2)
        for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, -0.8), (x1, -0.8)):
            a.add(balok((x, Y0, z), (x, H, z), 0.13, 0.13), "jati-tua", ink=0.006, dirt=0.15)
    else:
        win = ("kaca", {"buka": 0.6, "angin": 0.3}) if gaya == "tembok" else ("nako", {})
        sisi(a, (x0, z1), (x1, z1), h, [("j", 1.35, 1.25, 1.45, 0.8, *win), ("p", 3.75, 1.3, 2.3, 0, *doors(0.55)), ("j", 6.15, 1.25, 1.45, 0.8, *win)], Y0, **kw)
        sisi(a, (x1, z1), (x1, z0), h + T, [("j", 2.0, 1.1, 1.3, 0.95, *win), ("p", 8.3, 0.8, 2.05, 0, "panel", {"buka": 0.0}), ("r", 5.0, 0.6, 0.3, h + 1.2)], Y0, **kw, **gable)
        sisi(a, (x1, z0), (x0, z0), h, [("j", 2.0, 1.0, 0.9, 1.2, "nako", {}), ("r", 6.6, 0.5, 0.25, 1.95)], Y0, **kw)
        sisi(a, (x0, z0), (x0, z1), h + T, [("j", 3.4, 1.1, 1.3, 0.95, *win), ("j", 8.0, 1.1, 1.3, 0.95, *win), ("r", 5.0, 0.6, 0.3, h + 1.2)], Y0, **kw, **gable)
        if gaya == "bata":
            rangka_bata(a, x0, x1, z0, z1, Y0, H, ((x0, -0.8), (x1, -0.8)))
    a.grup("sekat")
    d2 = dict(luar="dalam", dalam="dalam", t=0.12, dirt=0.05) if gaya != "gedhek" else dict(luar="gedhek", dalam="gedhek", t=0.05, dirt=0.15)
    sisi(a, (x0, 0.7), (x1, 0.7), h, [("k", 3.75, 1.0, 2.1, 0)], Y0, **d2)
    sisi(a, (-1.55, -5.8), (-1.55, 0.7), h, [("p", 5.4, 0.8, 2.0, 0, "panel", {"buka": 0.5}), ("p", 2.6, 0.8, 2.0, 0, "panel", {})], Y0, **d2)
    sisi(a, (x0, -2.5), (-1.55, -2.5), h, (), Y0, **d2)
    sisi(a, (0.6, -5.8), (0.6, -3.4), h, (), Y0, **d2)
    sisi(a, (0.6, -3.4), (x1, -3.4), h, [("p", 1.4, 0.7, 1.95, 0, "panel", {"buka": 0.35})], Y0, **d2)
    a.grup("isi")
    ruang_tamu(a, -2.6, 2.6, 0, gaya != "tembok")
    with a.di((1.7, Y0, 1.05)):
        lemari(a, 1.3, 0.45, 0.6, "jati-tua")
        with a.di((0, 0.64, 0)):
            tv(a, 0.8)
    with a.di((2.62, Y0 + 1.75, 2.8), -90):
        kalender(a)
    kamar_tidur(a, -3.6, -0.6, 90), kamar_tidur(a, -3.55, -4.4, 90, 1.2)
    with a.di((-3.0, Y0, -2.15), 0):
        lemari(a, 1.2, 0.5, 1.8)
    with a.di((-1.9, Y0, -4.9), -90):
        lemari(a, 0.9, 0.42, 1.7, "kayu-cat")
    with a.di((0.6, Y0, -1.6), 90):
        a.box((-1.4, 0, -0.9), (1.4, 0.01, 0.9), "kasur" if False else "bambu", ink=0.003)
        meja(a, 1.1, 0.7, 0.35)
    kamar_mandi(a, 1.3, -4.9, 0)
    for x, z in ((-1, 2.4), (-3.2, -1), (-3.2, -4), (0.6, -1.5)):
        with a.di((x, Y0, z)):
            lampu(a, h - 0.02, 0.5)
    if gaya == "tembok":
        a.grup("plafon")
        langit(a, x0, x1, z0, z1, H - 0.08)
    a.grup("dapur")  # lean-to with the wood stove
    X0, X1, Z0, Z1 = x1, 5.8, -6.0, -2.0
    pelat(a, (X0 + 0.1, 0, Z0), (X1, 0.14, Z1), "semen", dirt=0.4)
    kd = dict(luar="tembok-bata", dalam="tembok-bata", t=0.12, dirt=0.35)
    sisi(a, (X0 + 0.1, Z1), (X1, Z1), 2.2, [("p", 1.4, 0.85, 1.95, 0, "papan", {"buka": 0.5, "daun": "papan-lapuk"})], 0.14, **kd)
    sisi(a, (X1, Z1), (X1, Z0), 1.95, [("k", 2.0, 1.5, 0.7, 1.0)], 0.14, **kd)
    sisi(a, (X1, Z0), (X0 + 0.1, Z0), 2.2, [("r", 1.4, 0.8, 0.25, 1.6)], 0.14, **kd)
    for z in np.linspace(-4.7, -3.3, 9):
        a.add(bambu((X1, 1.1, z), (X1, 1.9, z), 0.015, 6), "bambu-tua", ink=0.002)
    with a.di((X0 + 1.3, 0.14, Z0 + 0.5)):  # tungku
        a.box((-0.7, 0, -0.32), (0.7, 0.42, 0.32), "tembok-bata", 0.02, ink=0.006, dirt=0.5)
        for x in (-0.33, 0.33):
            a.box((x - 0.12, 0.02, 0.3), (x + 0.12, 0.24, 0.325), "tanah-gelap", ink=0.003)
            with a.di((x, 0.42, 0)):
                panci(a, 0.17, 0.2, "besi")
    with a.di((X1 - 0.45, 0.14, Z0 + 1.6), 90):
        kayu_bakar(a, 1.0, 0.8, 0.4)
    with a.di((X0 + 0.55, 0.14, Z1 - 0.8)):
        gentong(a)
    a.grup("halaman")
    depan_rumah(a, x0, -2.0, z1 + 0.45, 0, 4), depan_rumah(a, -0.1, x1, z1 + 0.45, 0, 3)
    pelat(a, (-1.9, 0, z1 + 0.1), (-0.1, 0.14, z1 + 0.55), "semen", dirt=0.3)
    with a.di((-3.6, 0, z1 + 1.0)):
        bangku(a, 1.6) if gaya == "gedhek" else sandal(a, 1)
    with a.di((-0.4, 0, z1 + 0.75)):
        sandal(a, 2)
    with a.di((x1 - 0.35, 0.02, z1 + 0.14)):
        sapu(a, gaya == "gedhek")
    with a.di((0.2, 1.6, z1 + 0.066)):
        meteran(a)
    if gaya == "gedhek":
        with a.di((x0 - 0.35, 0, -3), 90):
            kayu_bakar(a, 2.2, 1.0, 0.45)
        with a.di((x0 - 0.1, 0, 1.5), 90):
            pass
    if gaya == "bata":
        with a.di((x0 - 0.9, 0, -4.6)):
            toren(a, 2.6)
    a.grup("atap")
    kind = "genteng-tua" if gaya == "gedhek" else "genteng"
    atap_pelana(a, x0, x1, z0, z1, H, T, 0.75, kind, lis="kusen" if gaya == "tembok" else "jati-tua")
    with a.di(((X0 + X1) / 2, 0, (Z0 + Z1) / 2), 90):
        atap_sandar(a, -(Z1 - Z0) / 2, (Z1 - Z0) / 2, -(X1 - X0) / 2 + 0.06, (X1 - X0) / 2 + 0.45, 2.62, 2.05, "seng-karat" if gaya != "tembok" else "asbes", lis="jati-tua")
    if gaya == "tembok":
        with a.di((-3.6, H + 0.75, -3.4)):
            parabola(a, 1.0)
    simpan(a, reach=1.8, n_rays=22)


# ---- joglo: 10 x 10, tall centre on four main posts, open veranda in front, teak screen behind it -----------------------
def joglo(name, seed, warna):
    a = Aset(name, seed)
    W, D, zc, H = 10.0, 10.0, -0.6, 2.8
    x0, x1, z0, z1 = -W / 2, W / 2, zc - D / 2, zc + D / 2
    alas(a, x0, x1, z0, z1, Y0, "batu", "tegel", 0.25)
    pelat(a, (-1.3, 0, z1 + 0.25), (1.3, 0.14, z1 + 0.65), "batu", dirt=0.3)
    zf = z1 - 3.0
    h = 2.95
    a.grup("dinding")
    n = round(W / 0.95)
    gebyok(a, (x0 + 0.35, zf), (x1 - 0.35, zf), h, Y0, (1, 4, 5, 8) if False else (2, 4, 5, 7) if n > 9 else (1, 4, 7))
    kw = dict(band=(0.7, "dinding2")) if warna == "tembok" else dict(luar="tembok-bata", dirt=0.2)
    sisi(a, (x1 - 0.35, zf), (x1 - 0.35, z0 + 0.35), h, [("j", 1.6, 1.1, 1.35, 0.85, "krepyak", {"buka": 0.6}), ("j", 4.7, 1.1, 1.35, 0.85, "krepyak", {"buka": 0.4})], Y0, **kw)
    sisi(a, (x1 - 0.35, z0 + 0.35), (x0 + 0.35, z0 + 0.35), h, [("r", 1.5, 0.75, 0.25, 1.95), ("p", 4.65, 0.9, 2.05, 0, "papan", {"buka": 0.3}), ("j", 7.4, 1.0, 0.9, 1.2, "krepyak", {"buka": 0.3})], Y0, **kw)
    sisi(a, (x0 + 0.35, z0 + 0.35), (x0 + 0.35, zf), h, [("j", 1.95, 1.1, 1.35, 0.85, "krepyak", {"buka": 0.5}), ("j", 5.0, 1.1, 1.35, 0.85, "krepyak", {"buka": 0.7})], Y0, **kw)
    # structure: four main posts with stacked beams, outer posts
    a.grup("rangka")
    g, gz = 1.75, 1.75
    yt = 4.75
    for x in (-g, g):
        for z in (zc - gz, zc + gz):
            soko(a, x, z, Y0, yt - 0.35, 0.2)
    for x in (x0 + 0.25, -g, g, x1 - 0.25):
        soko(a, x, z1 - 0.25, Y0, H, 0.14)
    for z in (zc + gz,):
        for x in (x0 + 0.25, x1 - 0.25):
            soko(a, x, z, Y0, H, 0.14)
    for x in (x0 + 0.25, x1 - 0.25):
        a.add(balok((x, H + 0.05, zf), (x, H + 0.05, z1 - 0.1), 0.1, 0.14), "jati", ink=0.005)
    a.add(balok((x0 + 0.1, H + 0.05, z1 - 0.25), (x1 - 0.1, H + 0.05, z1 - 0.25), 0.11, 0.15), "jati", ink=0.005)
    for i in range(4):  # tumpang sari: rings of beams stepping inwards and upwards
        k, y = g + 0.22 - i * 0.24 if False else g + 0.1 + i * 0.0 - 0.24 * i, yt - 0.3 + i * 0.13
        for s in (-1, 1):
            a.add(balok((-k - 0.18, y, zc + s * k), (k + 0.18, y, zc + s * k), 0.13, 0.12), "jati" if i % 2 else "jati-tua", ink=0.004)
            a.add(balok((s * k, y, zc - k - 0.18), (s * k, y, zc + k + 0.18), 0.13, 0.12), "jati" if i % 2 else "jati-tua", ink=0.004)
    for s in (-1, 1):  # lower tie beams
        a.add(balok((-g, yt - 0.75, zc + s * gz), (g, yt - 0.75, zc + s * gz), 0.09, 0.15), "jati", ink=0.004)
        a.add(balok((s * g, yt - 0.75, zc - gz), (s * g, yt - 0.75, zc + gz), 0.09, 0.15), "jati", ink=0.004)
    a.grup("isi")
    with a.di((0, Y0 + yt - 0.3, zc)):
        a.add(S.tube([(0, 0, 0), (0, -1.6, 0)], 0.008, 6), "kuningan", ink=0.001)
        a.lathe([(0, -2.05), (0.1, -2.02), (0.16, -1.9), (0.13, -1.72), (0.05, -1.62), (0, -1.6)], "lampu", sides=16, ink=0.003)
        a.lathe([(0.17, -1.9), (0.3, -1.84), (0.3, -1.82), (0.16, -1.87)], "kuningan", sides=20, ink=0.003)
    d2 = dict(luar="dalam", dalam="dalam", t=0.12, dirt=0.05)
    sisi(a, (-1.95, z0 + 0.35), (-1.95, zf), h, [("p", 5.2, 0.8, 2.0, 0, "panel", {"buka": 0.5}), ("p", 1.7, 0.8, 2.0, 0, "panel", {})], Y0, **d2)
    sisi(a, (x0 + 0.35, -2.2), (-1.95, -2.2), h, (), Y0, **d2)
    sisi(a, (1.95, z0 + 0.35), (1.95, zf), h, [("k", 5.0, 1.0, 2.1, 0), ("p", 1.6, 0.8, 2.0, 0, "panel", {})], Y0, **d2)
    sisi(a, (1.95, -2.9), (x1 - 0.35, -2.9), h, (), Y0, **d2)
    kamar_tidur(a, -3.5, -0.4, 90), kamar_tidur(a, -3.5, -3.9, 90, 1.3)
    ruang_tamu(a, 0, -0.2, 0, True)
    with a.di((0, Y0, -4.9)):
        lemari(a, 1.6, 0.5, 1.9, "jati-tua")
    dapur(a, 3.3, -2.78, 0, 2.3)
    kamar_mandi(a, 2.9, -4.6, 0)
    with a.di((0.9, Y0 + 1.8, z0 + 0.42)):
        bingkai(a, 0.7, 0.5, "kain-batik")
    # veranda furniture
    with a.di((-2.6, Y0, z1 - 1.5), 0):
        kursi_jati(a, 1.5)
        with a.di((0, 0, 0.75)):
            meja(a, 0.9, 0.45, 0.42)
    with a.di((-4.0, Y0, z1 - 1.0), 70):
        kursi_jati(a, 0.6)
    with a.di((2.9, Y0, z1 - 1.7), -4):  # amben: low bamboo platform
        for x in (-0.85, 0.85):
            for z in (-0.5, 0.5):
                a.add(balok((x, 0, z), (x, 0.42, z), 0.07, 0.07), "jati-tua")
        for z in np.arange(-0.55, 0.56, 0.055):
            a.add(bar((-0.95, 0.44, z), (0.95, 0.44, z), 0.048, 0.018), "bambu", ink=0.002)
    with a.di((-0.5, 0.14, z1 + 0.4)):
        sandal(a, 3)
    a.grup("halaman")
    depan_rumah(a, x0, -1.6, z1 + 0.6, 0, 4), depan_rumah(a, 1.6, x1, z1 + 0.6, 0, 4)
    with a.di((x1 + 0.5, 0, z0 + 1.2)):
        gentong(a, 0.3, 0.62)
    a.grup("atap")
    ov = 0.7
    lo, mid, top = (x0 - ov, x1 + ov, z0 - ov, z1 + ov), (-g - 0.75, g + 0.75, zc - gz - 0.75, zc + gz + 0.75), (-0.85, 0.85, zc, zc)
    y0_, ym, yt2 = H + 0.03 - ov * 0.36, H + 0.03 + (W / 2 - g - 0.75) * 0.52 + 0.42, H + 4.65
    k = "genteng-tua"
    for p in perisai(lo, y0_, mid, ym):
        genteng(a, p, k), kaso(a, p, "jati", usuk=0.4, bawah="jati-tua"), lisplang(a, p[0], p[1], "jati-tua")
    for p in perisai((mid[0] - 0.12, mid[1] + 0.12, mid[2] - 0.12, mid[3] + 0.12), ym - 0.02, top, yt2):
        genteng(a, p, k), kaso(a, p, "jati", usuk=0.4, bawah="jati-tua")
    for p, q in (*jurai(lo, y0_, mid, ym), *jurai((mid[0] - 0.12, mid[1] + 0.12, mid[2] - 0.12, mid[3] + 0.12), ym - 0.02, top, yt2)):
        bubungan(a, p, q, k)
    bubungan(a, (top[0], yt2, zc), (top[1], yt2, zc), k)
    for s in (-1, 1):  # terracotta crown at the ridge ends
        a.add(S.move(S.prism([(-0.06, 0), (0.1, 0), (0.13, 0.16), (0.06, 0.12), (0.05, 0.3), (-0.02, 0.17), (-0.09, 0.2)], -0.035, 0.035, 0.01), (s * top[1], yt2 + 0.08, zc), np.diag([s * 1.0, 1, s])), k, ink=0.005)
    simpan(a, reach=2.0, n_rays=22)


# ---- modern single storey, carport on the right -----------------------------------------------------------------------------
def modern(name, seed, v):
    a = Aset(name, seed)
    x0, x1, z0, z1, H = -5.0, 2.0, -6.2, 3.8, 3.2
    h = H - 0.25
    global Y0
    keep, Y0 = Y0, 0.25
    alas(a, x0, x1, z0, z1, Y0, "semen", "keramik-putih")
    kw = dict(dirt=0.08)
    al = {"kind": "alumunium"}
    a.grup("dinding")
    sisi(a, (x0, z1 - 1.4), (-2.2, z1 - 1.4), h, [("p", 1.4, 1.0, 2.3, 0, "panel", {"buka": 0.4})], Y0, **kw)
    sisi(a, (-2.2, z1 - 1.4), (-2.2, z1), h, (), Y0, **kw) if False else sisi(a, (-2.2, z1), (-2.2, z1 - 1.4), h, (), Y0, luar="dalam", dalam="dinding", dirt=0.08)
    sisi(a, (-2.2, z1), (x1, z1), h, [("j", 2.1, 1.9, 1.75, 0.55, "alum", {"buka": 0.35, "angin": 0.4, "bagi": (1, 1)})], Y0, **kw)
    sisi(a, (x1, z1), (x1, z0), h, [("p", 2.3, 0.9, 2.1, 0, "panel", {"buka": 0.0}), ("j", 5.2, 1.0, 1.2, 1.0, "alum", {"buka": 0.3}), ("j", 8.4, 0.6, 0.5, 1.8, "alum", {"buka": 0.4})], Y0, **kw)
    sisi(a, (x1, z0), (x0, z0), h, [("p", 1.6, 0.85, 2.1, 0, "panel", {"buka": 0.2}), ("j", 4.8, 1.2, 1.0, 1.1, "alum", {"buka": 0.4})], Y0, **kw)
    sisi(a, (x0, z0), (x0, z1 - 1.4), h, [("j", 1.7, 1.1, 1.3, 0.9, "alum", {"buka": 0.4}), ("j", 5.0, 1.1, 1.3, 0.9, "alum", {"buka": 0.2})], Y0, **kw)
    # facade: stone panel, framed box around the window, canopy slab
    a.add(R.rough(S.box((1.25, Y0, z1 + 0.05), (1.95, H - 0.05, z1 + 0.13), 0.01, 1, (3, 12, 1)), 0.018, kit.rng, 8), "batu-gelap", ink=0.006, dirt=0.1)
    for lo, hi in (((-1.35, 0.62, z1 + 0.06), (-1.2, 2.95, z1 + 0.42)), ((1.0, 0.62, z1 + 0.06), (1.15, 2.95, z1 + 0.42)), ((-1.35, 2.85, z1 + 0.06), (1.15, 2.98, z1 + 0.42)), ((-1.35, 0.58, z1 + 0.06), (1.15, 0.7, z1 + 0.42))):
        a.box(lo, hi, "dinding2", 0.008, ink=0.007, dirt=0.12)
    a.grup("teras")
    pelat(a, (x0, 0, z1 - 1.3), (-2.27, Y0 - 0.04, z1 + 0.3), "semen", "keramik-merah" if v == 2 else "granit", dirt=0.12)
    pelat(a, (x0 + 0.3, 0, z1 + 0.3), (-2.6, 0.11, z1 + 0.65), "semen", "granit", dirt=0.15)
    tiang_beton(a, x0 + 0.12, z1 + 0.1, Y0 - 0.04, H, 0.24, "dinding2", False)
    a.box((x0, H - 0.42, z1 - 1.35), (-2.2, H - 0.2, z1 + 0.25), "dinding", 0.01, ink=0.008, dirt=0.1)
    with a.di((-4.45, Y0 - 0.04, z1 - 0.95), 20):
        kursi_plastik(a, "plastik-putih")
    with a.di((-3.3, H - 0.42, z1 - 0.6)):
        a.lathe([(0, -0.05), (0.09, -0.045), (0.1, 0), (0, 0)], "lampu", sides=18, ink=0.003)
    with a.di((-3.9, 0.11, z1 + 0.45)):
        sandal(a, 2)
    a.grup("sekat")
    d2 = dict(luar="dalam", dalam="dalam", t=0.12, dirt=0.03)
    sisi(a, (x0, -1.4), (x1, -1.4), h, [("p", 2.5, 0.85, 2.1, 0, "panel", {"buka": 0.5}), ("k", 3.95, 0.95, 2.3, 0)], Y0, **d2)
    sisi(a, (-1.6, z0), (-1.6, -1.4), h, [("p", 1.8, 0.8, 2.1, 0, "panel", {"buka": 0.0})], Y0, **d2)
    sisi(a, (x0, -4.0), (-1.6, -4.0), h, (), Y0, **d2)
    sisi(a, (0.1, -4.0), (x1, -4.0), h, [("p", 0.6, 0.7, 2.0, 0, "panel", {"buka": 0.4})], Y0, **d2)
    sisi(a, (0.1, z0 + 0.0), (0.1, -4.0), h, (), Y0, **d2)
    a.grup("isi")
    ruang_tamu(a, -0.1, 1.9, 0)
    with a.di((-3.6, Y0, -1.08)):
        lemari(a, 1.6, 0.42, 0.5, "putih")
        with a.di((0, 0.54, 0)):
            tv(a, 1.15)
    kamar_tidur(a, -3.8, -2.7, 90), kamar_tidur(a, -3.8, -5.1, 90, 1.2)
    with a.di((-1.95, Y0, -2.9), -90):
        lemari(a, 1.3, 0.5, 2.0, "kayu-putih")
    with a.di((-1.95, Y0, -5.3), -90):
        lemari(a, 1.0, 0.5, 1.9, "kayu-putih")
    dapur(a, 1.55 + 0.33, -2.6, -90, 2.2)
    with a.di((-0.4, Y0, -2.7), 90):
        meja(a, 1.2, 0.75)
        for x in (-0.35, 0.35):
            for z, t in ((0.55, 180), (-0.55, 0)):
                with a.di((x, 0, z), t):
                    kursi(a, "kayu-putih")
    kamar_mandi(a, 0.75, -5.2, 0)
    with a.di((-2.27, Y0 + 1.6, 1.0), 0):
        pass
    a.grup("plafon")
    langit(a, x0, x1, z0, z1, H - 0.1)
    a.grup("carport")
    pelat(a, (x1 + 0.12, 0, -1.2), (5.6, 0.1, 4.5), "beton", "paving" if False else "beton", dirt=0.25)
    for z in (-1.0, 4.2):
        a.box((5.35, 0.1, z - 0.05), (5.45, 2.6, z + 0.05), "hitam-cat", 0.006, ink=0.006)
    for z in np.linspace(-1.0, 4.2, 6):
        a.add(bar((x1 + 0.05, 2.78, z), (5.55, 2.62, z), 0.05, 0.1), "hitam-cat", ink=0.004)
    for x, y in ((x1 + 0.1, 2.83), (3.7, 2.76), (5.5, 2.67)):
        a.add(bar((x, y, -1.15), (x, y, 4.35), 0.05, 0.06), "hitam-cat", ink=0.004)
    if v == 1:
        a.box((x1 + 0.05, 2.0, -1.2), (x1 + 0.051, 2.0, -1.2), "kaca", ink=0)
    p = (A(5.7, 2.72, 4.5), A(5.7, 2.72, -1.3), A(x1 + 0.06, 2.9, -1.3), A(x1 + 0.06, 2.9, 4.5))
    gelombang(a, p, "seng-biru" if v == 1 else "galvanis", "seng", off=0.03)
    with a.di((2.45, 0.1, -0.5), 90):
        lemari(a, 0.9, 0.35, 0.9, "kayu-putih")
    a.grup("halaman")
    depan_rumah(a, -2.1, 1.1, z1 + 0.85, 0, 4)
    with a.di((x0 - 0.9, 0, -5.2)):
        toren(a, 3.0, "plastik-oranye" if v == 1 else "plastik-biru")
    with a.di((x1 - 0.25, 1.5, z1 + 0.0), 0):
        pass
    with a.di((-2.6, 1.5, z1 - 1.4 + 0.066)):
        meteran(a)
    a.box((1.0, 1.9, z0 - 0.42), (1.8, 2.45, z0 - 0.1), "plastik-putih", 0.02, ink=0.005)  # air conditioner outside
    a.lathe([(0, 0), (0.2, 0), (0.2, 0.012), (0, 0.012)], "plastik-hitam", (1.32, 2.17, z0 - 0.42), 20, S.facing((0, 0, -1)), ink=0.002)
    a.grup("atap")
    atap_limasan(a, x0, x1, z0, z1, H, 2.2, 0.65, "genteng" if v == 2 else "genteng-tua", lis="putih")
    Y0 = keep
    simpan(a, reach=1.8, n_rays=22)


# ---- two storeys with a balcony ------------------------------------------------------------------------------------------------
def tingkat():
    global Y0
    a = Aset("rumah-tingkat", 61)
    x0, x1, z0, z1, H1, H = -5.0, 2.2, -6.3, 3.9, 3.35, 6.4
    keep, Y0 = Y0, 0.25
    alas(a, x0, x1, z0, z1, Y0, "semen", "granit")
    a.grup("dinding")
    h = H1 - Y0
    lebar = {"buka": 0.35, "angin": 0.4, "bagi": (1, 1)}
    sisi(a, (x0, z1), (x1, z1), h, [("p", 2.0, 1.5, 2.45, 0, "panel", {"buka": 0.5, "angin": 0.35}), ("j", 5.1, 2.0, 1.75, 0.6, "alum", lebar)], Y0)
    sisi(a, (x1, z1), (x1, z0), h, [("j", 2.0, 1.1, 1.3, 1.0, "alum", {"buka": 0.3}), ("p", 6.0, 0.9, 2.1, 0, "panel", {}), ("j", 8.8, 0.6, 0.5, 1.9, "alum", {})], Y0)
    sisi(a, (x1, z0), (x0, z0), h, [("p", 1.2, 0.85, 2.1, 0, "panel", {}), ("j", 4.5, 1.3, 1.0, 1.1, "alum", {"buka": 0.4})], Y0)
    sisi(a, (x0, z0), (x0, z1), h, [("j", 2.0, 1.1, 1.3, 1.0, "alum", {"buka": 0.4}), ("j", 5.6, 1.1, 1.3, 1.0, "alum", {"buka": 0.2})], Y0)
    pelat(a, (x0 - 0.1, H1, z0 - 0.1), (x1 + 0.1, H1 + 0.13, z1 + 0.1), "dinding", "keramik-putih", dirt=0.1)
    a.grup("dinding2")
    h2, Y2 = H - H1 - 0.13, H1 + 0.13
    zb = z1 - 1.5
    sisi(a, (x0, zb), (x1, zb), h2, [("p", 1.8, 1.3, 2.3, 0, "kaca", {"buka": 0.6}), ("j", 5.0, 1.9, 1.5, 0.75, "alum", lebar)], Y2)
    sisi(a, (x1, zb), (x1, z0), h2, [("j", 2.2, 1.2, 1.3, 0.95, "alum", {"buka": 0.4}), ("j", 6.4, 1.2, 1.3, 0.95, "alum", {"buka": 0.2})], Y2)
    sisi(a, (x1, z0), (x0, z0), h2, [("j", 1.8, 1.2, 1.3, 0.95, "alum", {}), ("j", 5.4, 1.2, 1.3, 0.95, "alum", {"buka": 0.4})], Y2)
    sisi(a, (x0, z0), (x0, zb), h2, [("j", 2.2, 1.2, 1.3, 0.95, "alum", {}), ("j", 6.0, 1.2, 1.3, 0.95, "alum", {"buka": 0.3})], Y2)
    # balcony on two columns, railing of glass and steel
    a.grup("balkon")
    pelat(a, (x0, H1 - 0.02, z1), (x1, H1 + 0.12, z1 + 1.1), "dinding2", "keramik-putih", dirt=0.12)
    for x in (x0 + 0.15, x1 - 0.15):
        tiang_beton(a, x, z1 + 0.95, 0, H1, 0.26, "dinding2", False)
    for x in np.linspace(x0 + 0.05, x1 - 0.05, 7):
        a.box((x - 0.025, H1 + 0.12, z1 + 1.0), (x + 0.025, H1 + 1.05, z1 + 1.05), "alumunium", 0.004, ink=0.004)
    a.add(S.tube([(x0, H1 + 1.08, z1 + 1.025), (x1, H1 + 1.08, z1 + 1.025)], 0.032, 10), "alumunium", ink=0.004)
    for x in np.linspace(x0 + 0.05, x1 - 0.05, 7)[:-1]:
        a.box((x + 0.06, H1 + 0.22, z1 + 1.02), (x + 1.12, H1 + 0.98, z1 + 1.03), "kaca", ink=0.002)
    for s, x in ((-1, x0 + 0.04), (1, x1 - 0.04)):
        a.box((x - 0.04, H1 + 0.12, zb + 0.06), (x + 0.04, H1 + 1.05, z1 + 1.05), "dinding", 0.008, ink=0.006, dirt=0.12)
    for x in (x0 + 0.12, x1 - 0.12):
        tiang_beton(a, x, z1 + 0.9, H1 + 0.12, H, 0.2, "dinding", False)
    with a.di((-0.6, Y2, z1 - 0.2), 15):
        kursi_plastik(a, "plastik-putih")
    with a.di((1.4, Y2, z1 + 0.5)):
        pot(a, 0.17, 0.3, "putih", "palem")
    a.add(R.rough(S.box((1.45, Y0, z1 + 0.055), (2.15, H1 - 0.05, z1 + 0.14), 0.01, 1, (3, 13, 1)), 0.018, kit.rng, 8), "batu-gelap", ink=0.006)
    a.grup("sekat")
    d2 = dict(luar="dalam", dalam="dalam", t=0.12, dirt=0.03)
    sisi(a, (x0, -1.6), (-1.4, -1.6), h, [("p", 2.6, 0.85, 2.1, 0, "panel", {"buka": 0.4})], Y0, **d2)
    sisi(a, (-1.4, z0), (-1.4, -1.6), h, (), Y0, **d2)
    sisi(a, (0.2, -4.5), (x1, -4.5), h, [("p", 0.6, 0.7, 2.0, 0, "panel", {"buka": 0.4})], Y0, **d2)
    for p0, p1, o in (((x0, -2.0), (x1, -2.0), [("p", 2.2, 0.85, 2.1, 0, "panel", {"buka": 0.4}), ("p", 5.2, 0.85, 2.1, 0, "panel", {})]), ((-1.4, z0), (-1.4, -2.0), [])):
        sisi(a, p0, p1, h2, o, Y2, **d2)
    a.grup("isi")
    ruang_tamu(a, -0.2, 1.7, 0)
    with a.di((-3.8, Y0, -1.28)):
        lemari(a, 1.5, 0.4, 0.5, "putih")
        with a.di((0, 0.54, 0)):
            tv(a, 1.2)
    kamar_tidur(a, -3.6, -4.2, 90, 1.7)
    dapur(a, 1.55 + 0.52, -1.9, -90, 2.4), kamar_mandi(a, 0.9, -5.4, 0)
    with a.di((-0.3, Y0, -2.6), 90):
        meja(a, 1.3, 0.8)
        for x in (-0.35, 0.35):
            for z, t in ((0.58, 180), (-0.58, 0)):
                with a.di((x, 0, z), t):
                    kursi(a, "kayu-putih")
    for i in range(13):  # stairs up along the left wall
        a.box((x0 + 0.08, Y0, 3.0 - (i + 1) * 0.27), (x0 + 0.98, Y0 + (i + 1) * 0.247, 3.0 - i * 0.27), "granit", 0.004, ink=0.005)
    dy = Y2 - Y0
    with a.di((0, dy, 0)):
        kamar_tidur(a, -3.7, -4.2, 90, 1.7), kamar_tidur(a, 0.6, -4.2, -90, 1.4)
        with a.di((-3.2, Y0, -2.35), 180):
            lemari(a, 1.4, 0.5, 2.0, "kayu-putih")
        with a.di((0.6, Y0, 0.6), -90):
            sofa(a, 1.7, "kain-biru")
    a.grup("plafon")
    langit(a, x0, x1, z0, z1, H1 - 0.02), langit(a, x0, x1, z0, z1 + 1.0, H - 0.08)
    a.grup("carport")
    pelat(a, (x1 + 0.12, 0, -1.2), (5.7, 0.1, 4.9), "beton", dirt=0.25)
    for z in (-0.9, 4.6):
        a.box((5.45, 0.1, z - 0.06), (5.57, 2.62, z + 0.06), "hitam-cat", 0.006, ink=0.006)
    for z in np.linspace(-0.9, 4.6, 6):
        a.add(bar((x1 + 0.05, 2.75, z), (5.65, 2.68, z), 0.05, 0.12), "hitam-cat", ink=0.004)
    for x in np.linspace(x1 + 0.3, 5.5, 5):
        a.add(bar((x, 2.83, -1.1), (x, 2.83, 4.8), 0.04, 0.04), "hitam-cat", ink=0.003)
    a.box((x1 + 0.05, 2.86, -1.15), (5.7, 2.872, 4.85), "kaca-buram", ink=0.004)
    a.grup("halaman")
    depan_rumah(a, -1.6, 1.8, z1 + 1.5, 0, 5)
    with a.di((-3.6, Y0 - 0.2, z1 + 0.5)):
        sandal(a, 2)
    pelat(a, (x0, 0, z1 + 0.1), (x1, 0.12, z1 + 1.25), "semen", "granit", dirt=0.1)
    with a.di((-3.9 + 1.9, 1.5, z1 + 0.066)):
        meteran(a)
    for z, y in ((-3.5, 5.0), (-5.2, 2.0)):
        a.box((x1 + 0.1, y, z - 0.4), (x1 + 0.4, y + 0.55, z + 0.4), "plastik-putih", 0.02, ink=0.005)
        a.lathe([(0, 0), (0.2, 0), (0.2, 0.012), (0, 0.012)], "plastik-hitam", (x1 + 0.4, y + 0.27, z - 0.08), 20, S.facing((1, 0, 0)), ink=0.002)
    a.grup("atap")
    atap_limasan(a, x0, x1, z0, z1 + 1.1, H, 2.1, 0.7, "genteng", lis="putih")
    with a.di((x0 - 0.9, 0, -5.5)):
        toren(a, 5.2)
    Y0 = keep
    simpan(a, reach=1.8, n_rays=22)


# ---- 6 x 5 keeper's house at the farms -------------------------------------------------------------------------------------------
def jaga():
    a = Aset("rumah-jaga", 71)
    x0, x1, z0, z1, H, T = -3.0, 3.0, -2.5, 2.5, 2.7, 1.35
    h = H - Y0
    alas(a, x0, x1, z0, z1, Y0, "semen", "semen")
    a.grup("dinding")
    kw = dict(band=(0.6, "dinding2"), dirt=0.2)
    g = dict(puncak=gunungan(h, T, 5.0), rata=h)
    sisi(a, (x0, z1), (x1, z1), h, [("p", 1.6, 0.9, 2.05, 0, "panel", {"buka": 0.5}), ("j", 4.2, 1.2, 1.1, 0.95, "nako", {})], Y0, **kw)
    sisi(a, (x1, z1), (x1, z0), h + T, [("j", 2.5, 1.0, 1.0, 1.0, "nako", {})], Y0, **kw, **g)
    sisi(a, (x1, z0), (x0, z0), h, [("j", 3.0, 0.9, 0.8, 1.2, "nako", {})], Y0, **kw)
    sisi(a, (x0, z0), (x0, z1), h + T, [("j", 2.5, 1.0, 1.0, 1.0, "nako", {})], Y0, **kw, **g)
    a.grup("isi")
    kamar_tidur(a, 1.9, -1.3, 0, 1.2)
    with a.di((-2.0, Y0, -2.0)):
        meja(a, 1.1, 0.6)
        with a.di((0, 0.75, 0)):
            kompor(a)
    with a.di((-1.0, Y0, 0.4), 30):
        kursi_plastik(a)
    with a.di((-2.6, Y0, 0.3), 90):
        lemari(a, 0.9, 0.42, 1.6, "kayu-cat")
    with a.di((0, Y0, 0)):
        lampu(a, h, 0.4)
    a.grup("halaman")
    pelat(a, (x0, 0, z1 + 0.1), (x1, 0.18, z1 + 1.1), "semen", dirt=0.35)
    with a.di((1.4, 0.18, z1 + 0.55)):
        bangku(a, 1.6)
    with a.di((-1.5, 0.18, z1 + 0.7)):
        sandal(a, 2)
    with a.di((x1 - 0.3, 0.2, z1 + 0.13)):
        sapu(a, True)
    a.grup("atap")
    atap_pelana(a, x0, x1, z0, z1, H, T, 0.8, "genteng-tua", lis="jati-tua")
    simpan(a)


jalankan({"limasan1": lambda: limasan("rumah-limasan-1", 31, "tembok"), "limasan2": lambda: limasan("rumah-limasan-2", 32, "kayu"), "limasan3": lambda: limasan("rumah-limasan-3", 33, "bata"),
          "kampung1": lambda: kampung("rumah-kampung-1", 41, "tembok"), "kampung2": lambda: kampung("rumah-kampung-2", 42, "gedhek"), "kampung3": lambda: kampung("rumah-kampung-3", 43, "bata"),
          "joglo1": lambda: joglo("rumah-joglo-1", 51, "tembok"), "joglo2": lambda: joglo("rumah-joglo-2", 52, "bata"), "modern1": lambda: modern("rumah-modern-1", 53, 1), "modern2": lambda: modern("rumah-modern-2", 54, 2), "tingkat": tingkat, "jaga": jaga})
