"""Rotbox icon kit: the design system as code.

An icon is a list of parts on a 128 grid. The kit does what has to be identical in every icon:
outline weights, colour ramps, light direction, clipping of light and shadow to the part, centring and
size. Everything is baked into plain paths, so the finished SVG has no ids, clip paths, transforms or CSS.
"""
import math
from contextlib import contextmanager

import pathops
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path

# --- Design system ------------------------------------------------------------------------------------
INK = '#120e18'      # the only outline colour
OUTER = 2.4          # extra contour around the whole silhouette
LINE = 3.6           # contour of every part (half of it lies inside)
DETAIL = 2.4         # folds, cracks, grooves
FILL = 108           # longest side of the parts; with the outer contour 116 = 90 %
LIGHT = (-.6, -.8)   # direction towards the light: top left

# name: (highlight, base, shadow). Shadows lean to violet, highlights to yellow.
RAMP = {
    'steel':  ('#d3dde8', '#8e9db0', '#59627b'),
    'gun':    ('#77839a', '#4b5468', '#2e3246'),
    'wood':   ('#f0bd73', '#c9853f', '#8b4c2d'),
    'hair':   ('#94603a', '#643b24', '#40231f'),
    'skin':   ('#ffe0b8', '#f0b787', '#c27a5c'),
    'bone':   ('#ffffff', '#e8e4d8', '#aaa5b4'),
    'red':    ('#ff8463', '#dc4031', '#97233a'),
    'blood':  ('#d8333a', '#a51f30', '#6c1530'),
    'rust':   ('#e2794a', '#b14a2a', '#742b2c'),
    'orange': ('#ffb95a', '#ee7a26', '#ae4427'),
    'gold':   ('#fff0a6', '#f8c03c', '#c37a22'),
    'green':  ('#b4e060', '#63b043', '#2f7147'),
    'blue':   ('#8fcbff', '#4a90e2', '#2d579f'),
    'glass':  ('#effdff', '#a3deee', '#5597c4'),
    'pink':   ('#ffc6bd', '#f08a8c', '#b4506f'),
    'violet': ('#d2a8f8', '#8f5fcb', '#533283'),  # magic, robes, the undead
    'soul':   ('#d8ffe8', '#4fee9c', '#178a72'),  # soul fire and souls, as in the game. Cold: never next to poison, that is 'green'
    'zombie': ('#bfd494', '#86a35f', '#4c6848'),  # their skin
    # Skin, hair and cloth of the cast
    'pale':    ('#ffffff', '#dcd6ea', '#9c8fba'),
    'ruddy':   ('#ffc4a4', '#ee9577', '#b85a55'),
    'tan':     ('#f7c58d', '#d99a63', '#a0603f'),
    'umber':   ('#cf8a5a', '#a4623e', '#6c3a30'),
    'ginger':  ('#ffb066', '#de6b2c', '#9a3c2a'),
    'leather': ('#b98a5c', '#80583a', '#4e3230'),
    'plum':    ('#d583b6', '#934681', '#5c2b57'),
    'soot':    ('#8d7b9e', '#51435f', '#32283f'),
    'night':   ('#8493cc', '#4b588e', '#2d3460'),
}
HI, BASE, LO = 0, 1, 2


def colour(name, tone=BASE):
    """'wood', 'wood+' (highlight), 'wood-' (shadow), 'ink' or a hex value"""
    if name == 'ink':
        return INK
    if name[0] == '#':
        return name
    if name[-1] in '+-':
        return RAMP[name[:-1]][HI if name[-1] == '+' else LO]
    return RAMP[name][tone]


# --- Shapes: every helper returns an SVG path string ----------------------------------------------------
def poly(pts, r=5):
    """Polygon with soft corners. Points are (x, y) or (x, y, radius). The one corner family of the set."""
    n, out = len(pts), []
    for i, p in enumerate(pts):
        x, y = p[0], p[1]
        rad = p[2] if len(p) > 2 else r
        a, b = pts[i - 1], pts[(i + 1) % n]
        da, db = math.hypot(a[0] - x, a[1] - y), math.hypot(b[0] - x, b[1] - y)
        c = min(rad, da * .5, db * .5)
        ax, ay = x + (a[0] - x) / da * c, y + (a[1] - y) / da * c
        bx, by = x + (b[0] - x) / db * c, y + (b[1] - y) / db * c
        k = .42
        out.append(f"{'L' if i else 'M'}{ax:.2f},{ay:.2f}")
        if c > .01:
            out.append(f"C{ax + (x - ax) * (1 - k):.2f},{ay + (y - ay) * (1 - k):.2f} {bx + (x - bx) * (1 - k):.2f},{by + (y - by) * (1 - k):.2f} {bx:.2f},{by:.2f}")
    return ''.join(out) + 'Z'


def box(x, y, w, h, r=5):
    return poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], r)


def ell(x, y, rx, ry=None):
    ry = rx if ry is None else ry
    return f'M{x - rx},{y}A{rx},{ry} 0 1 1 {x + rx},{y}A{rx},{ry} 0 1 1 {x - rx},{y}Z'


def sweep(x, y, r, a0, a1, w0, w1, n=4):
    """Motion streak: arc around (x, y) from angle a0 to a1 (degrees, clockwise from the right) that thins from w0 to w1."""
    def at(i, side):
        t = i / n
        a, q = math.radians(a0 + (a1 - a0) * t), r + side * (w0 + (w1 - w0) * t) / 2
        return round(x + q * math.cos(a), 2), round(y + q * math.sin(a), 2)
    return blob([at(i, 1) for i in range(n + 1)] + [at(i, -1) for i in range(n, -1, -1)])


def tube(pts, n=2):
    """Limb of varying thickness through the points (x, y, width), round at both ends: arms, legs, torsos"""
    c = []
    for i in range(len(pts) - 1):  # Catmull-Rom samples of centre line and width
        p = [pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]]
        for j in range(n + (i == len(pts) - 2)):
            t = j / n
            c.append([.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t
                            + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3) for a in range(3)])
    left, right = [], []
    for i, (x, y, w) in enumerate(c):
        a, b = c[max(i - 1, 0)], c[min(i + 1, len(c) - 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = -(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2
        left.append((round(x + nx, 2), round(y + ny, 2)))
        right.append((round(x - nx, 2), round(y - ny, 2)))
    ends = []
    for (x, y, w), (a, b, _) in ((c[-1], c[-2]), (c[0], c[1])):
        d = math.hypot(x - a, y - b)
        ends.append((round(x + (x - a) / d * w / 2, 2), round(y + (y - b) / d * w / 2, 2)))
    return blob(left + [ends[0]] + right[::-1] + [ends[1]], .5)


def blob(pts, t=.5):
    """Smooth closed curve through the points (Catmull-Rom)"""
    n, out = len(pts), [f'M{pts[0][0]},{pts[0][1]}']
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        k = t / 1.5
        out.append(f'C{p1[0] + (p2[0] - p0[0]) * k / 2:.2f},{p1[1] + (p2[1] - p0[1]) * k / 2:.2f} {p2[0] - (p3[0] - p1[0]) * k / 2:.2f},{p2[1] - (p3[1] - p1[1]) * k / 2:.2f} {p2[0]},{p2[1]}')
    return ''.join(out) + 'Z'


def polar(r, a):
    """Point at distance r in direction a (degrees, clockwise from the right)"""
    return round(r * math.cos(math.radians(a)), 2), round(r * math.sin(math.radians(a)), 2)


def star(n, out, inner, turn=0, r=1.5, x=0, y=0):
    """Star or burst with n points around (x, y), r: corner radius. out and inner may be lists that repeat: uneven points."""
    out, inner = (v if isinstance(v, (list, tuple)) else [v] for v in (out, inner))
    pts = []
    for i in range(n):
        for d, a in ((out[i % len(out)], i), (inner[i % len(inner)], i + .5)):
            px, py = polar(d, turn + 360 * a / n)
            pts.append((x + px, y + py, r))
    return poly(pts)


def cross(x, y, r, w, soft=2):
    """Fat cross for medical things, r: half the length, w: half the width of the arms"""
    return poly([(x - w, y - r), (x + w, y - r), (x + w, y - w), (x + r, y - w), (x + r, y + w), (x + w, y + w), (x + w, y + r), (x - w, y + r), (x - w, y + w), (x - r, y + w), (x - r, y - w), (x - w, y - w)], soft)


FLAME = 'M0,16C-22,16 -31,1 -25,-15C-21,-25 -14,-29 -15,-42C-5,-38 -1,-32 0,-25C7,-33 8,-45 2,-58C20,-48 30,-25 28,-5C26,9 16,16 0,16Z'
HEART = 'M0,44C-20,30 -46,10 -46,-14C-46,-32 -34,-42 -21,-42C-11,-42 -3,-36 0,-27C3,-36 11,-42 21,-42C34,-42 46,-32 46,-14C46,10 20,30 0,44Z'
FIRE = ('red', 'orange', 'gold', 'gold+')
SOULFIRE = ('soul-', 'soul', 'soul+', 'bone+')


# --- Path plumbing --------------------------------------------------------------------------------------
def to_path(d, m):
    p = pathops.Path()
    parse_path(d, TransformPen(p.getPen(), m))
    return p


def mul(a, b):
    """a after b"""
    return (a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
            a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5])


def moved(p, m):
    q = pathops.Path()
    p.draw(TransformPen(q.getPen(), m))
    return q


def op(a, b, kind):
    r = pathops.op(a, b, kind, fix_winding=True)
    r.convertConicsToQuads()
    return r


def cut(a, b): return op(a, b, pathops.PathOp.DIFFERENCE)
def both(a, b): return op(a, b, pathops.PathOp.INTERSECTION)
def join(a, b): return op(a, b, pathops.PathOp.UNION)


def stroked(p, w):
    q = pathops.Path(p)
    q.stroke(w, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    q.convertConicsToQuads()
    return q


def inset(p, n):
    return cut(p, stroked(p, 2 * n)) if n > 0 else p


def num(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    s = s.replace('-0.', '-.') if s.startswith('-0.') else s[1:] if s.startswith('0.') else s
    return '0' if s in ('-0', '', '-') else s


def data(p, tiny=.35):
    """Relative path data with one decimal; drops slivers left over from clipping (tiny=0: keeps everything, for lines)."""
    out, cx, cy = [], 0., 0.

    def pts(ps):
        nonlocal cx, cy
        s = ''
        for x, y in ps:
            v = num(round(x, 1) - cx)
            s += (v if not s or v[0] == '-' else ' ' + v)
            v = num(round(y, 1) - cy)
            s += v if v[0] == '-' else ' ' + v
        cx, cy = round(ps[-1][0], 1), round(ps[-1][1], 1)
        return s
    for c in p.contours:
        x0, y0, x1, y1 = c.bounds
        segs = list(c.segments)
        if segs[0][0] == 'qCurveTo' and segs[0][1][-1] is None:  # only off-curve points, comes from circles: begin between two of them
            off = segs[0][1][:-1]
            on = (off[-1][0] + off[0][0]) / 2, (off[-1][1] + off[0][1]) / 2
            segs = [('moveTo', (on,)), ('qCurveTo', (*off, on)), *segs[1:]]
        closed = any(s[0] == 'closePath' for s in segs)
        if tiny and closed and (abs(c.area) < 1.2 or min(x1 - x0, y1 - y0) < tiny):
            continue
        if not closed and max(x1 - x0, y1 - y0) < .05:  # a line without length is a dot, thanks to the round ends
            out.append(f'M{num(x0)} {num(y0)}h0')
            continue
        start = None
        for kind, ps in segs:
            if kind == 'moveTo':
                start = (round(ps[0][0], 1), round(ps[0][1], 1))
                out.append('M' + num(start[0]) + ' ' + num(start[1]))
                cx, cy = start
            elif kind == 'lineTo':
                if (round(ps[0][0], 1), round(ps[0][1], 1)) != (cx, cy):
                    out.append('l' + pts(ps))
            elif kind == 'qCurveTo':
                # several off-curve points: TrueType style, insert the implied points
                off, on = ps[:-1], ps[-1]
                for i, q in enumerate(off):
                    e = on if i == len(off) - 1 else ((q[0] + off[i + 1][0]) / 2, (q[1] + off[i + 1][1]) / 2)
                    out.append('q' + pts([q, e]))
            elif kind == 'curveTo':
                out.append('c' + pts(ps))
            elif kind == 'closePath':
                out.append('z')
                cx, cy = start
    return ''.join(out)


# --- Motifs that several modules use ---------------------------------------------------------------------
def flame(k, x, y, rot=0, s=1., core=True, c=FIRE):
    """Fire with two tongues, burning upwards from (x, y). c: four colours from outside to inside, FIRE or SOULFIRE"""
    with k.at(x, y, rot, s):
        k.part(FLAME, c[0])
        with k.at(1, 3, 0, .72):
            k.on(FLAME, c[1])
        with k.at(1, 6, 0, .44):
            k.on(FLAME, c[2])
        if core:
            k.on(ell(1, 6, 6, 5), c[3])


def cartridge(k, x, y, w, h, tip='orange', neck=0, case=.62, line=LINE):
    """Standing cartridge, x/y: middle of the bottom. case: share of the height that is brass"""
    a, b, t = w / 2 - neck, y - h * (case - .07), y - h
    k.part(f'M{x - a},{b}C{x - a},{(b + 2 * t) / 3} {x - w * .1},{t} {x},{t}C{x + w * .1},{t} {x + a},{(b + 2 * t) / 3} {x + a},{b}Z', tip, lo=w * .2, line=line)
    k.part(box(x - w / 2, y - h * case, w, h * case, 4), 'gold', lo=w * .25, hi=w * .14, line=line)


# --- Register ---------------------------------------------------------------------------------------------
ALL = {}


def icon(name):
    """Registers a drawing under its file name, <kind>-<id>, e.g. weapon-bat"""
    def add(f):
        assert name not in ALL, f'{name} is drawn twice'
        ALL[name] = f
        return f
    return add


# --- The icon ---------------------------------------------------------------------------------------------
class Icon:
    def __init__(self, name, fill=FILL, shift=(0, 0)):
        self.name, self.fill, self.shift = name, fill, shift
        self.ops, self.m = [], (1, 0, 0, 1, 0, 0)

    @contextmanager
    def at(self, x=0, y=0, rot=0, sx=1, sy=None):
        """Draw in local coordinates: origin at (x, y), rotated, optionally scaled (line weights stay the same)."""
        old, a = self.m, math.radians(rot)
        sy = abs(sx) if sy is None else sy
        self.m = mul(old, mul((math.cos(a), math.sin(a), -math.sin(a), math.cos(a), x, y), (sx, 0, 0, sy, 0, 0)))
        yield self
        self.m = old

    def part(self, d, c, lo=0, hi=0, line=LINE, solid=True, merge=False):
        """A volume with contour. lo/hi: width of the automatic core shadow (away from the light) and rim light.
        solid=False: does not count for the outer contour. merge=True: overlapping pieces become one."""
        p = to_path(d, self.m)
        self.ops.append(dict(k='part', p=pathops.simplify(p, fix_winding=True) if merge else p, c=c, lo=lo, hi=hi, w=line, solid=solid))
        return self

    def limb(self, d, w, c, **kw):
        """A tube along an open path: arm, leg, hose, handle"""
        self.ops.append(dict(k='part', p=pathops.simplify(stroked(to_path(d, self.m), w), fix_winding=True), c=c, lo=kw.get('lo', 0), hi=kw.get('hi', 0),
                             w=kw.get('line', LINE), solid=kw.get('solid', True)))
        return self

    def on(self, d, c, free=False):
        """Flat shape on the last part, clipped to it. '+' / '-' alone: highlight / shadow of that part's own ramp."""
        self.ops.append(dict(k='on', p=to_path(d, self.m), c=c, free=free))
        return self

    def lo(self, d): return self.on(d, '-')
    def hi(self, d): return self.on(d, '+')

    def line(self, d, c='ink', w=DETAIL, clip=False):
        """Detail line. clip=True cuts it at the contour of the last part."""
        self.ops.append(dict(k='line', p=to_path(d, self.m), c=c, w=w, clip=clip))
        return self

    def svg(self):
        # Centre and scale the drawing; line weights stay constant
        solid = None
        for o in self.ops:
            if o['k'] == 'part' and o['solid']:
                solid = join(solid, o['p']) if solid else pathops.simplify(o['p'], fix_winding=True)
        x0, y0, x1, y1 = solid.bounds
        s = self.fill / max(x1 - x0, y1 - y0)
        m = (s, 0, 0, s, 64 + self.shift[0] - s * (x0 + x1) / 2, 64 + self.shift[1] - s * (y0 + y1) / 2)
        self.scale = s
        solid = moved(solid, m)
        self.box = solid.bounds
        out = [f'<path d="{data(solid)}" fill="{INK}" stroke="{INK}" stroke-width="{num(2 * OUTER)}"/>']
        clip = ramp = None
        for o in self.ops:
            p = moved(o['p'], m)
            if o['k'] == 'part':
                ramp = o['c']
                base = colour(ramp)
                stroke = f' stroke="{INK}" stroke-width="{num(o["w"])}"' if o['w'] else ''
                out.append(f'<path d="{data(p)}" fill="{base}"{stroke}/>')
                clip = inset(pathops.simplify(p, fix_winding=True), max(0, o['w'] / 2 - .3))
                if o['lo']:
                    n = o['lo'] * s
                    out.append(self.path(cut(clip, moved(clip, (1, 0, 0, 1, LIGHT[0] * n, LIGHT[1] * n))), colour(ramp, LO)))
                if o['hi']:
                    n = o['hi'] * s
                    rim = inset(clip, 1.6)
                    out.append(self.path(cut(rim, moved(rim, (1, 0, 0, 1, -LIGHT[0] * n, -LIGHT[1] * n))), colour(ramp, HI)))
            elif o['k'] == 'on':
                c = colour(ramp, LO if o['c'] == '-' else HI) if o['c'] in '+-' else colour(o['c'])
                out.append(self.path(p if o['free'] else both(pathops.simplify(p, fix_winding=True), clip), c))
            else:
                c = colour(ramp, LO if o['c'] == '-' else HI) if o['c'] in '+-' else colour(o['c'])
                if o['clip']:
                    out.append(self.path(both(pathops.simplify(stroked(p, o['w']), fix_winding=True), clip), c))
                else:
                    out.append(f'<path d="{data(p, 0)}" fill="none" stroke="{c}" stroke-width="{num(o["w"])}"/>')
        body = ''.join(x for x in out if x)
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round">{body}</svg>\n'

    @staticmethod
    def path(p, c):
        d = data(p)
        return f'<path d="{d}" fill="{c}"/>' if d else ''
