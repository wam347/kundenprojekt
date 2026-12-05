# Erzeugt die App-Icons aus dem Pizza-Emoji 🍕 (Noto Color Emoji, Apache-2.0)
import os
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
BG = (27, 31, 59, 255)
font = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)
e = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
ImageDraw.Draw(e).text((80, 80), '\U0001F355', font=font, embedded_color=True, anchor='mm')
e = e.crop(e.getbbox())
def icon(size, bg=True, scale=0.72, rounded=False):
    im = Image.new('RGBA', (size, size), BG if bg else (0, 0, 0, 0))
    s = round(size * scale); p = e.resize((s, s), Image.LANCZOS)
    im.alpha_composite(p, ((size - s) // 2, (size - s) // 2))
    if rounded:
        m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=size // 5, fill=255)
        o = Image.new('RGBA', (size, size), (0, 0, 0, 0)); o.paste(im, (0, 0), m); im = o
    return im
icon(512, scale=0.62).save(f'{OUT}/icon-512.png')       # maskable: Rand lassen
icon(192, scale=0.62).save(f'{OUT}/icon-192.png')
icon(180).save(f'{OUT}/apple-touch-icon.png')
icon(64, bg=False, scale=1).save(f'{OUT}/favicon.png')
icon(64, bg=False, scale=1).save(f'{OUT}/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
