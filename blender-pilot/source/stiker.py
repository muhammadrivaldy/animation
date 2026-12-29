"""Paints the tank's capacity sticker (system python with PIL; Blender has none). python3 stiker.py <out.jpg>"""
import math
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

W, H = 1024, 512
rnd = random.Random(4)
font = lambda n, s: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{n}.ttf", s)
img = Image.new("RGB", (W, H), "#F1EDE2")
d = ImageDraw.Draw(img)
wave = [(x, 388 + math.sin(x / 60) * 16 + math.sin(x / 23 + 1) * 4) for x in range(0, W + 8, 8)]
d.polygon([*wave, (W, H), (0, H)], fill="#2F6FB4")
d.polygon([*((x, y + 30 + math.sin(x / 41) * 9) for x, y in wave), (W, H), (0, H)], fill="#24578F")
drop = [(140 + 82 * math.sin(a) * math.sin(a / 2) ** 1.6, 196 - 122 * math.cos(a)) for a in [i / 60 * math.tau for i in range(61)]]
d.polygon(drop, fill="#2F6FB4")
d.arc((92, 190, 176, 288), 100, 170, fill="#CFE3F2", width=9)
d.text((262, 66), "1050 L", font=font("DejaVuSans-Bold", 128), fill="#20242A")
d.text((268, 218), "TANDON AIR", font=font("DejaVuSans-Bold", 56), fill="#20242A")
d.text((268, 292), "3 lapis · anti lumut · food grade", font=font("DejaVuSans", 35), fill="#3A4048")
d.text((40, 456), "Tutup rapat. Kuras tiap 6 bulan.", font=font("DejaVuSans", 27), fill="#DCE8F2")
d.rectangle((9, 9, W - 10, H - 10), outline="#2F6FB4", width=5)
# sun, dust and handling
fade = Image.linear_gradient("L").resize((W, H)).point(lambda v: int(26 * (1 - v / 255)))
img = Image.composite(Image.new("RGB", (W, H), "#F4EBD2"), img, fade)
wear = Image.new("L", (W, H), 0)
w = ImageDraw.Draw(wear)
for _ in range(150):
    x, y, a, n = rnd.random() * W, rnd.random() * H, rnd.gauss(0.2, 0.5), rnd.randint(8, 80)
    w.line((x, y, x + math.cos(a) * n, y + math.sin(a) * n), fill=rnd.randint(40, 150), width=1)
for _ in range(34):
    x, y, r = rnd.choice([rnd.random() * W, 0, W]), rnd.choice([0, H, rnd.random() * H]), rnd.uniform(1, 9)
    w.ellipse((x - r * 2, y - r, x + r * 2, y + r), fill=rnd.randint(70, 200))
img = Image.composite(Image.new("RGB", (W, H), "#DDD5C4"), img, wear.filter(ImageFilter.GaussianBlur(0.8)))
grime = Image.effect_noise((W // 24, H // 12), 70).resize((W, H), Image.BICUBIC).point(lambda v: max(0, v - 150) // 2)
img = Image.composite(Image.new("RGB", (W, H), "#8D8066"), img, ImageChops.multiply(grime, Image.linear_gradient("L").resize((W, H))))
img.save(sys.argv[1], quality=92)
