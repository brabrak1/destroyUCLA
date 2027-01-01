# Turns pictures of the game into the leaflet's inked ones: a few flat colours with black lines. uv run --with pillow --with numpy --with scipy python ink.py <folder with pv-*.jpg and plan.png> <research/characters.png>
import sys, numpy as np; from PIL import Image, ImageFilter; from scipy import ndimage as nd
src, people = sys.argv[1:3]; hexes = lambda *c: np.array([[int(h[i:i+2], 16) for i in (1, 3, 5)] for h in c], float)
INKS = {'usc': (hexes('#1a0508', '#7d0f16', '#c4311c', '#ee8a2a', '#fbe3ae'), '#f2b23a'), 'ucla': (hexes('#050b1c', '#10386b', '#1f6fb5', '#63b4ec', '#f4edc8'), '#ffd100')}
def ink(name, box, size, cuts=(.2, .37, .53, .7), line=34):
    im = Image.open(f'{src}/pv-{name}.jpg').convert('RGB').crop(box).resize((size[0] * 2, size[1] * 2), Image.LANCZOS).filter(ImageFilter.MedianFilter(5)); a = np.asarray(im, float); g = a @ [.3, .59, .11] / 255
    sky = (a[..., 2] > a[..., 0] + 6) & (g > .62); lab, n = nd.label(sky); top = set(np.unique(lab[:6])) - {0}; sky = np.isin(lab, list(top)); edge = np.hypot(nd.sobel(nd.gaussian_filter(g, 1.1), 0), nd.sobel(nd.gaussian_filter(g, 1.1), 1)) * 100 > line
    lo, hi = np.percentile(g[~sky], [2, 98]); t = np.digitize((g - lo) / (hi - lo), cuts)
    for ed, (pal, back) in INKS.items():
        o = pal[t]; o[sky] = hexes(back)[0]; o[edge | (nd.binary_dilation(sky, iterations=2) & ~sky)] = pal[0]; Image.fromarray(o.astype('uint8')).resize(size, Image.LANCZOS).save(f'{ed}-{name}.webp', quality=88)
for n, box in dict(royce=(180, 0, 820, 540), powell=(330, 80, 830, 680), pauley=(0, 150, 1000, 800), kerckhoff=(150, 80, 800, 760), bunche=(0, 120, 700, 640)).items(): ink(n, box, (260, 200))
ink('fire', (0, 0, 1000, 560), (800, 448))
im = Image.open(f'{src}/plan.png').convert('RGB'); im.resize((1000, round(1000 * im.height / im.width)), Image.LANCZOS).save('plan-usc.webp', quality=86)
a = np.asarray(im).astype(int).copy(); b = a.copy(); near = lambda h, t=70: np.abs(a - hexes(h)[0]).sum(-1) < t
b[near('#c4141f')] = hexes('#ffd100')[0]; b[near('#e9a92c')] = hexes('#123f78')[0]; b[near('#2b6fae')] = hexes('#2f83cc')[0]; Image.fromarray(b.astype('uint8')).resize((1000, round(1000 * im.height / im.width)), Image.LANCZOS).save('plan-ucla.webp', quality=86)
im = Image.open(people).convert('RGB'); W, H = im.size; print(W, H); k = W / 900
for n, (x0, y0, x1, y1) in dict(trojan=(165, 18, 270, 120), raider=(165, 130, 270, 226), bear=(168, 240, 262, 332), builder=(172, 348, 262, 436)).items():
    c = im.crop([round(v * k) for v in (x0, y0, x1, y1)]); a = np.asarray(c).astype(int); grey = (a.max(-1) - a.min(-1) < 16) & (a.mean(-1) > 105); lab, m = nd.label(~nd.binary_dilation(~grey, iterations=3)); rim = set(np.unique(np.concatenate([lab[3], lab[-4], lab[:, 3], lab[:, -4]]))) - {0}; out = nd.binary_dilation(np.isin(lab, list(rim)), iterations=5) & grey; mask = nd.gaussian_filter((~out).astype(float), .7)
    r = Image.fromarray(np.dstack([a, np.clip(mask * 1.6 - .5, 0, 1) * 255]).astype('uint8'), 'RGBA'); r = r.crop(r.getbbox()); r = r.resize((round(r.width * 2), round(r.height * 2)), Image.LANCZOS); r.save(f'fig-{n}.webp', quality=92); print(n, r.size)
