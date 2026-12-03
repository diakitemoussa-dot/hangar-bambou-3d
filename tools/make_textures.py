"""Génère les textures PBR (couleur / relief / rugosité) du mode « haute qualité » (PC).
   python tools/make_textures.py [chemin_de_la_natte.png]
   Sortie : assets/tex/*.jpg et *.png  (toutes tileables)"""
import os, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
os.makedirs(OUT, exist_ok=True)


# ----------------------------------------------------------------- outils
def gauss(a, sy, sx):                                   # flou gaussien circulaire (=> tileable)
    fy = np.fft.fftfreq(a.shape[0])[:, None]; fx = np.fft.fftfreq(a.shape[1])[None, :]
    k = np.exp(-2 * np.pi ** 2 * ((sy * fy) ** 2 + (sx * fx) ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * k))

def nrm(a):
    a = a - a.min(); return a / (a.max() + 1e-9)

def noise(shape, sy, sx, seed):
    return nrm(gauss(np.random.default_rng(seed).random(shape), sy, sx))

def fbm(shape, base, seed, octaves=5):
    h = np.zeros(shape); amp = 1.0
    for o in range(octaves):
        h += amp * noise(shape, max(base / 2 ** o, 0.6), max(base / 2 ** o, 0.6), seed + o); amp *= 0.55
    return nrm(h)

def normal_map(h, s):                                   # convention OpenGL (celle de three.js)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    n = np.stack([-dx * s, dy * s, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5

def mix(c1, c2, t):
    c1 = np.array(c1, float) / 255; c2 = np.array(c2, float) / 255
    return c1 * (1 - t[..., None]) + c2 * t[..., None]

def save(name, arr, q=88):
    a = (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)
    img = Image.fromarray(a); p = os.path.join(OUT, name)
    img.save(p, quality=q, optimize=True) if name.endswith('.jpg') else img.save(p, optimize=True)
    print(f'{name:22s} {a.shape[1]}x{a.shape[0]}  {os.path.getsize(p) // 1024} Ko')


# ----------------------------------------------------------------- bambou (u = tour de la perche, v = 1 m de long)
W, H = 512, 1024
fib = noise((H, W), 110, 1.7, 1); fin = noise((H, W), 16, 0.9, 2); grn = noise((H, W), 2.5, 2.5, 3)
band = noise((H, W), 260, 70, 4)
bam_h = 0.55 * fib + 0.30 * fin + 0.15 * grn
t = nrm(0.5 * fib + 0.3 * fin + 0.2 * grn)
dark = np.clip((0.22 - fin) * 4, 0, 1) * 0.35                       # fines stries sombres entre les fibres
for name, c1, c2, green in (('bamboo_dore', (128, 82, 32), (222, 168, 86), 0.0), ('bamboo_creme', (176, 154, 100), (238, 222, 170), 0.35),
                            ('bamboo_sec', (78, 48, 22), (176, 124, 66), 0.0)):
    col = mix(c1, c2, t) * (1 - dark[..., None])
    col = col * (1 - 0.10 * band[..., None]) + np.array([0.02, 0.05, -0.02]) * green * band[..., None]
    save(name + '.jpg', col, 90)
save('bamboo_n.png', normal_map(bam_h, 5.0))
save('bamboo_r.jpg', np.clip(0.36 + 0.24 * noise((H, W), 30, 1.2, 5) + 0.1 * grn, 0, 1), 85)

# ----------------------------------------------------------------- carrelage imitation bois (1,2 m x 1,2 m : 2 rangées de planches 1,2 x 0,6)
S = 1024; Y, X = np.mgrid[0:S, 0:S].astype(float)
floor_c = np.zeros((S, S, 3)); floor_h = np.zeros((S, S)); floor_r = np.zeros((S, S))
rng = np.random.default_rng(11)
for row in range(2):
    y0, y1 = row * 512, (row + 1) * 512
    n1 = noise((512, S), 7, 160, 20 + row); n2 = noise((512, S), 22, 320, 30 + row); n3 = noise((512, S), 1.5, 40, 40 + row)
    yy = Y[y0:y1] - y0
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * (yy / rng.uniform(34, 52) + 2.4 * n1 + 0.8 * n2))
    t = np.clip(0.5 * rings + 0.35 * n2 + 0.15 * n3, 0, 1)
    tint = rng.uniform(0.9, 1.08)
    floor_c[y0:y1] = mix((124, 82, 50), (196, 146, 96), t) * tint
    floor_h[y0:y1] = 0.05 * rings + 0.03 * n3
    floor_r[y0:y1] = 0.26 + 0.10 * n3
g = 6                                                                   # joints (6 mm) en creux
grout = np.zeros((S, S)); grout[:g // 2 + 1] = 1; grout[-g // 2:] = 1; grout[512 - g // 2:512 + g // 2 + 1] = 1; grout[:, :g // 2 + 1] = 1; grout[:, -g // 2:] = 1
grout = np.clip(gauss(grout, 0.9, 0.9) * 1.6, 0, 1)
floor_c = floor_c * (1 - grout[..., None]) + np.array([0.26, 0.23, 0.20]) * grout[..., None]
floor_h = floor_h - 0.65 * grout; floor_r = floor_r * (1 - grout) + 0.92 * grout
save('floor_c.jpg', floor_c, 90); save('floor_n.png', normal_map(floor_h, 6.0)); save('floor_r.jpg', floor_r, 85)

# ----------------------------------------------------------------- enduit (gris clair neutre : la teinte vient du matériau)
S = 512
ph = 0.6 * fbm((S, S), 40, 50) + 0.4 * noise((S, S), 1.1, 1.1, 60)
dirt = fbm((S, S), 120, 70, 3)
save('plaster_c.jpg', np.repeat(np.clip(0.90 + 0.10 * (ph - 0.5) - 0.06 * dirt, 0, 1)[..., None], 3, 2) * np.array([1.0, 0.99, 0.97]), 90)
save('plaster_n.png', normal_map(ph, 2.6))

# ----------------------------------------------------------------- bois sombre des portes (1 m x 1 m, 5 planches verticales)
W, H = 512, 1024; Y, X = np.mgrid[0:H, 0:W].astype(float)
wood_c = np.zeros((H, W, 3)); wood_h = np.zeros((H, W)); wood_r = np.zeros((H, W))
pw = W // 5
for p in range(5):
    x0, x1 = p * pw, (p + 1) * pw if p < 4 else W
    n1 = noise((H, x1 - x0), 140, 4, 80 + p); n2 = noise((H, x1 - x0), 24, 2, 90 + p); n3 = noise((H, x1 - x0), 3, 1.2, 100 + p)
    xx = X[:, x0:x1] - x0
    grain = 0.5 + 0.5 * np.sin(2 * np.pi * (xx / rng.uniform(9, 16) + 3.0 * n1 + 1.2 * n2))
    t = np.clip(0.55 * grain + 0.3 * n2 + 0.15 * n3, 0, 1) * rng.uniform(0.85, 1.1)
    wood_c[:, x0:x1] = mix((30, 19, 13), (96, 64, 42), np.clip(t, 0, 1)); wood_h[:, x0:x1] = 0.06 * grain + 0.04 * n3
    wood_r[:, x0:x1] = 0.5 + 0.18 * n3
gap = np.zeros((H, W))
for p in range(5): gap[:, p * pw: p * pw + 4] = 1
gap = np.clip(gauss(gap, 0.8, 0.8) * 1.5, 0, 1)
wood_c *= (1 - 0.8 * gap[..., None]); wood_h -= 0.7 * gap
save('wood_c.jpg', wood_c, 90); save('wood_n.png', normal_map(wood_h, 5.0)); save('wood_r.jpg', wood_r, 85)

# ----------------------------------------------------------------- cordage tressé (tuile de 18 cm)
S = 512; Y, X = np.mgrid[0:S, 0:S].astype(float)
wob = noise((S, S), 6, 6, 110)
strand = 0.5 + 0.5 * np.sin(2 * np.pi * (X / 64 + Y / 128 + 0.18 * wob))
strand2 = 0.5 + 0.5 * np.sin(2 * np.pi * (X / 64 - Y / 160 + 0.18 * wob))
rope_h = 0.65 * strand + 0.35 * strand2 + 0.12 * noise((S, S), 1.2, 1.2, 111)
t = np.clip(0.6 * nrm(rope_h) + 0.4 * noise((S, S), 2.0, 2.0, 112), 0, 1)
save('rope_c.jpg', mix((52, 34, 18), (140, 100, 58), t), 88); save('rope_n.png', normal_map(rope_h, 7.0))

# ----------------------------------------------------------------- bâche plastique argentée froissée (tuile de 1,4 m)
S = 512
r1 = 1 - np.abs(2 * noise((S, S), 34, 34, 120) - 1); r2 = 1 - np.abs(2 * noise((S, S), 13, 13, 121) - 1); r3 = 1 - np.abs(2 * noise((S, S), 5, 5, 122) - 1)
pl_h = 0.5 * r1 + 0.32 * r2 + 0.18 * r3
save('plastic_n.png', normal_map(pl_h, 7.0)); save('plastic_r.jpg', np.clip(0.20 + 0.30 * noise((S, S), 9, 9, 123), 0, 1), 85)

# ----------------------------------------------------------------- relief de la natte (à partir de l'image fournie)
src = sys.argv[1] if len(sys.argv) > 1 else None
if src and os.path.exists(src):
    g_ = np.asarray(Image.open(src).convert('L').resize((1024, 683), Image.LANCZOS), float) / 255
    h_ = gauss(g_, 0.7, 0.7) + 0.10 * noise(g_.shape, 1.2, 28, 130)
    save('natte_n.png', normal_map(h_, 4.5))
else:
    print('natte_n.png ignoré (donne le chemin de la natte en argument)')

S = 1024
from PIL import ImageDraw, ImageFilter
# ----------------------------------------------------------------- gazon : brins d'herbe vus de dessus (tuile de 1,2 m)
img = Image.new('RGB', (S, S), (30, 62, 22)); dr = ImageDraw.Draw(img); rg = np.random.default_rng(170)
dark, light = np.array((26, 74, 18)), np.array((150, 214, 66))
for _ in range(26000):
    x, y = int(rg.integers(0, S)), int(rg.integers(0, S)); ang = rg.uniform(0, 2 * np.pi); L = rg.uniform(16, 44)
    ex, ey = np.cos(ang) * L, np.sin(ang) * L; k = rg.random() ** 1.4
    col = tuple(int(v) for v in (dark * (1 - k) + light * k + np.array((rg.uniform(-4, 10), rg.uniform(-6, 6), rg.uniform(-4, 4)))).clip(0, 255))
    wd = int(rg.choice([2, 3, 3, 4]))
    for ox in (-S, 0, S):
        for oy in (-S, 0, S):
            if -40 < x + ox < S + 40 and -40 < y + oy < S + 40: dr.line([(x + ox, y + oy), (x + ox + ex, y + oy + ey)], fill=col, width=wd)
img = img.filter(ImageFilter.GaussianBlur(0.7))
la = np.asarray(img, float) / 255
shade = 0.68 + 0.55 * fbm((S, S), 90, 180, 3)[..., None]
la = la * shade
save('lawn_c.jpg', la, 88)
lum = (la[..., 1] * 0.7 + la[..., 0] * 0.3)
save('lawn_n.png', normal_map(gauss(lum, 0.8, 0.8), 6.0))

# ----------------------------------------------------------------- dallage de pierre grise irrégulière avec joints (tuile de 2,4 m), comme les dalles de la vidéo
S = 1024; rg = np.random.default_rng(210); G = 6; cell = S / G
ij = np.array([(i, j) for i in range(G) for j in range(G)], float)
pts = (ij + 0.5 + rg.uniform(-0.36, 0.36, ij.shape)) * cell; N = len(pts)
sh = [(dx, dy) for dx in (-S, 0, S) for dy in (-S, 0, S)]
allp = np.concatenate([pts + np.array(s_) for s_ in sh]).astype(np.float32); ids = np.tile(np.arange(N), len(sh))
F1 = np.empty((S, S), np.float32); F2 = np.empty((S, S), np.float32); ID = np.empty((S, S), np.int32)
Yg, Xg = np.mgrid[0:S, 0:S]
WX = (noise((S, S), 55, 55, 230) - 0.5) * 70; WY = (noise((S, S), 55, 55, 231) - 0.5) * 70      # bords ondulés : dalles irrégulières
for r0 in range(0, S, 64):
    px = (Xg[r0:r0 + 64] + WX[r0:r0 + 64]).reshape(-1, 1).astype(np.float32); py = (Yg[r0:r0 + 64] + WY[r0:r0 + 64]).reshape(-1, 1).astype(np.float32)
    d = np.sqrt((px - allp[:, 0]) ** 2 + (py - allp[:, 1]) ** 2); a1 = d.argmin(1); ar = np.arange(len(a1)); d1 = d[ar, a1].copy(); d[ar, a1] = 1e9
    F1[r0:r0 + 64] = d1.reshape(-1, S); F2[r0:r0 + 64] = d.min(1).reshape(-1, S); ID[r0:r0 + 64] = ids[a1].reshape(-1, S)
edge = F2 - F1
joint = np.clip(1 - edge / 10.0, 0, 1) ** 1.4                       # joints (mortier)
bevel = np.clip(edge / 26.0, 0, 1) ** 0.6
base = rg.uniform(0.46, 0.66, N); tint = rg.uniform(-1, 1, (N, 3)) * np.array([0.014, 0.007, -0.010]); off = rg.uniform(-0.05, 0.05, N)
cell_col = base[ID][..., None] + tint[ID]
stain = fbm((S, S), 70, 220, 4); fin2 = noise((S, S), 1.0, 1.0, 221); grain2 = noise((S, S), 2.6, 2.6, 222)
slab = cell_col * (0.84 + 0.30 * stain[..., None]) * (0.92 + 0.16 * fin2[..., None]) * (0.86 + 0.14 * bevel[..., None])
mortar = np.array([0.30, 0.285, 0.26]) * (0.9 + 0.2 * grain2[..., None])
stone = slab * (1 - joint[..., None]) + mortar * joint[..., None]
save('stone_c.jpg', stone, 88)
save('stone_n.png', normal_map(off[ID] + 0.07 * bevel + 0.025 * grain2 + 0.02 * fin2 - 0.55 * joint, 7.0))
print('terminé')
