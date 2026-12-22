import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im0 = Image.open(src).convert("RGBA"); bg = Image.new("RGBA", im0.size, (255, 255, 255, 255)); bg.alpha_composite(im0)
a = np.asarray(bg.convert("RGB")).astype(float)
mx, mn = a.max(2), a.min(2); sat = mx - mn
green = np.median(a[(sat > 120) & (a[..., 1] > 170)], axis=0)        # the lime of the mark
black = np.median(a[mx < 70], axis=0)                                 # the near-black of mark + text
print("green", green, "black", black)

def alpha_for(F):
    d = 255 - F; c = int(np.argmax(d))                                # most sensitive channel
    return np.clip((255 - a[..., c]) / d[c], 0, 1)

is_green = sat > 25
alpha = np.where(is_green, alpha_for(green), alpha_for(black))
alpha = np.where(alpha < 0.04, 0, np.where(alpha > 0.96, 1, alpha))   # clean edges, no halo

def render(black_rgb):
    rgb = np.where(is_green[..., None], green, np.array(black_rgb, float))
    img = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    return Image.fromarray(img, "RGBA")

def crop(im, box=None, pad=6):
    al = np.asarray(im)[..., 3]; ys, xs = np.where(al > 12)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), x1 + pad + 1, y1 + pad + 1))

dark, light = render(black), render((250, 246, 241))
dark_c, light_c = crop(dark), crop(light)
dark_c.save(f"{out}/logo.png", optimize=True); light_c.save(f"{out}/logo-light.png", optimize=True)

# mark only = everything left of the first empty column after the mark
al = np.asarray(dark_c)[..., 3]; cols = (al > 12).any(0)
# the mark ends at the first empty run wider than 25px (thin gaps inside the mark are narrower)
x, run, start = 0, 0, None
for i, c in enumerate(cols):
    if c:
        run = 0
    else:
        run += 1
        if run > 25 and i - run > 20: start = i - run + 1; break
x = start
mark = crop(dark_c.crop((0, 0, x, dark_c.height)))
mark_l = crop(light_c.crop((0, 0, x, light_c.height)))
mark.save(f"{out}/logo-mark.png", optimize=True); mark_l.save(f"{out}/logo-mark-light.png", optimize=True)
# square favicon (mark centred, transparent)
s = max(mark.size) + 24; fav = Image.new("RGBA", (s, s), (0, 0, 0, 0)); fav.paste(mark, ((s - mark.width) // 2, (s - mark.height) // 2), mark)
fav.resize((256, 256), Image.LANCZOS).save(f"{out}/favicon.png", optimize=True)
print("sizes", dark_c.size, mark.size)
