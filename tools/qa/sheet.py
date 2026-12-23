# Arkusz kontaktowy 4x3 z klatek JPEG podanych na stdin (każda poprzedzona 4-bajtową długością big-endian).
# python -I sheet.py <plik.jpg> <tytuł> <liczba>
import sys, io, struct
from PIL import Image, ImageDraw, ImageFont
try:
    FONT = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 15)
except OSError:
    FONT = ImageFont.load_default()
out, title, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
data = sys.stdin.buffer.read()
imgs, i = [], 0
while i < len(data):
    (L,) = struct.unpack('>I', data[i:i+4]); i += 4
    imgs.append(Image.open(io.BytesIO(data[i:i+L])).convert('RGB')); i += L
if not imgs:
    sys.exit('brak klatek')
cols = 4; rows = (len(imgs) + cols - 1) // cols
tw = 480; th = int(imgs[0].height * tw / imgs[0].width)
sheet = Image.new('RGB', (cols * tw, rows * th + 26), (12, 14, 22))
d = ImageDraw.Draw(sheet)
d.text((8, 3), title, fill=(255, 231, 160), font=FONT)
for k, im in enumerate(imgs):
    t = im.resize((tw, th), Image.LANCZOS)
    x, y = (k % cols) * tw, 26 + (k // cols) * th
    sheet.paste(t, (x, y))
    d.text((x + 6, y + 2), str(k + 1), fill=(255, 255, 255), font=FONT)
sheet.save(out, quality=80)
