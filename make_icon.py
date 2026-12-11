import math
from PIL import Image, ImageDraw, ImageFilter

S = 256
img = Image.new("RGBA", (S * 4, S * 4), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
W = S * 4

pad = int(W * 0.04)
radius = int(W * 0.22)
d.rounded_rectangle([pad, pad, W - pad, W - pad], radius=radius, fill=(13, 20, 45, 255))

glow_layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
gd = ImageDraw.Draw(glow_layer)

cx = cy = W // 2
outer_r = int(W * 0.30)
ring_w = int(W * 0.075)

steps = 60
for i in range(steps):
    t = i / steps
    angle = t * math.pi * 1.5 - math.pi / 2
    r1 = (80, 190, 255)
    r2 = (160, 90, 255)
    col = tuple(int(r1[j] + (r2[j] - r1[j]) * t) for j in range(3))
    a = int(180 + 75 * math.sin(t * math.pi))
    gd.arc([cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r],
           start=math.degrees(angle), end=math.degrees(angle) + (360 / steps) * 1.4,
           fill=col + (a,), width=ring_w)

glow = glow_layer.filter(ImageFilter.GaussianBlur(radius=int(W * 0.025)))
img.alpha_composite(glow)
img.alpha_composite(glow_layer)
inner_glow = Image.new("RGBA", img.size, (0, 0, 0, 0))
igd = ImageDraw.Draw(inner_glow)
for i in range(steps):
    t = i / steps
    angle = t * math.pi * 1.5 - math.pi / 2
    r1 = (140, 230, 255)
    r2 = (200, 150, 255)
    col = tuple(int(r1[j] + (r2[j] - r1[j]) * t) for j in range(3))
    igd.arc([cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r],
            start=math.degrees(angle), end=math.degrees(angle) + (360 / steps) * 1.4,
            fill=col + (255,), width=max(2, ring_w // 3))
img.alpha_composite(inner_glow)

dot_r = int(W * 0.045)
dot = Image.new("RGBA", img.size, (0, 0, 0, 0))
dd = ImageDraw.Draw(dot)
dd.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill=(120, 200, 255, 230))
dot = dot.filter(ImageFilter.GaussianBlur(radius=int(W * 0.012)))
img.alpha_composite(dot)

img = img.resize((S, S), Image.LANCZOS)
sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
img.save("icon.ico", sizes=sizes)
print("icon.ico saved")