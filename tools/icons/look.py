"""Contact sheet for judging: python tools/icons/look.py out.png [name ...]   (names like in build.py)
Per icon: large, black silhouette, 48, 24 and 14 px (as in the game) and the 24 px picture magnified 5 times. Needs Google Chrome.
With --row all icons side by side at 96, 48, 32, 24 and 14 px, to compare a family."""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build  # noqa: E402
from kit import ALL  # noqa: E402


def shot(body, w, h, out):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / 'page.html'
        page.write_text(f'<!doctype html><meta charset="utf-8"><style>*{{margin:0;padding:0}}body{{width:{w}px;height:{h}px;overflow:hidden;background:#101217}}svg,div{{position:absolute;display:block}}</style>{body}')
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={tmp}/profile',
                        f'--window-size={w},{h}', f'--screenshot={out}', page.as_uri()], check=True, capture_output=True, timeout=120)
    return Image.open(out).convert('RGB')


def place(svg, x, y, size):
    return svg.replace('<svg ', f'<svg style="left:{x}px;top:{y}px" width="{size}" height="{size}" ', 1)


def block(x, y, w, h, c):
    return f'<div style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;background:{c}"></div>'


def rows(svgs, out):
    cols, body, y = 12, '', 10
    for i in range(0, len(svgs), cols):
        for size, bg in ((96, None), (48, '#2a2f3a'), (32, None), (24, None), (14, None)):
            if bg:
                body += block(0, y - 4, cols * 108, size + 8, bg)
            for j, s in enumerate(svgs[i:i + cols]):
                body += place(s, j * 108 + (108 - size) // 2, y, size)
            y += size + 12
        y += 14
    shot(body, cols * 108, y, out).save(out)


def main():
    args = [a for a in sys.argv[1:] if a != '--row']
    out, names = args[0], build.pick(args[1:])
    svgs = [ALL[n]().svg() for n in names]
    if '--row' in sys.argv:
        return rows(svgs, out)
    big = 440 if len(names) <= 4 else 300
    cols = min(len(names), 4 if big == 300 else 2 if len(names) in (2, 4) else 3)
    cw, ch = big + 130, big + 10
    body, small = '', []
    for i, s in enumerate(svgs):
        x, y, k = i % cols * cw, i // cols * ch, 116 if big == 440 else 82
        body += block(x + big + 2, y + 4, 124, k + 8, '#8a90a0') + block(x + 2, y + 2, big - 2, big + 4, '#1d212b')
        body += place(s, x + 4, y + 4, big) + place(re.sub(r'#[0-9a-f]{6}', '#000', s), x + big + 6, y + 8, k)
        body += place(s, x + big + 6, y + k + 24, 48) + place(s, x + big + 62, y + k + 24, 24) + place(s, x + big + 100, y + k + 29, 14)
        small.append((x + big + 62, y + k + 24, x + big + 4, y + k + 80))
    im = shot(body, cols * cw, -(-len(names) // cols) * ch, out)
    for a, b, c, d in small:
        im.paste(im.crop((a, b, a + 24, b + 24)).resize((120, 120), Image.NEAREST), (c, d))
    im.save(out)


if __name__ == '__main__':
    main()
