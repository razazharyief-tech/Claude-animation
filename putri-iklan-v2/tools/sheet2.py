import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
ts = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
files = sorted(glob.glob(os.path.join(d, 't_*.jpg')), key=lambda f: float(os.path.basename(f)[2:-4]))
if ts: files = [f for f in files if float(os.path.basename(f)[2:-4]) in ts]
W, H = 640, 360; cols = 3; rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (W * cols, H * rows), 'black'); dr = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).resize((W, H)); sheet.paste(im, ((i % cols) * W, (i // cols) * H))
    dr.text(((i % cols) * W + 8, (i // cols) * H + 6), os.path.basename(f)[2:-4], fill='yellow')
sheet.save(out, quality=88)
