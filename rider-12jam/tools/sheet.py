import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; out = sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
fs = sorted(glob.glob(d + '/t_*.png'), key=lambda f: float(os.path.basename(f)[2:-4]))
w, h = 300, 533
sh = Image.new('RGB', (w * cols, (h + 22) * ((len(fs) + cols - 1) // cols)), 'white'); dr = ImageDraw.Draw(sh)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((w, h)); x, y = (i % cols) * w, (i // cols) * (h + 22)
    sh.paste(im, (x, y)); dr.text((x + 4, y + h + 4), os.path.basename(f), fill='black')
sh.save(out, quality=88)
