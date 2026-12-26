"""The spring plate of the tinkerer and its levels: Domino Plate, Quake Plate, Clay Pigeons, Launch Pad"""
from kit import Icon, box, ell, icon, poly, star


def spring(k, x0=36, x1=92, top=66, bottom=102, n=3):
    """A fat coil, seen from the side"""
    h = (bottom - top) / n
    for i in range(n):
        y = top + h * i
        k.part(poly([(x0, y + h * .1, 5), (x1, y + h * .55, 5), (x1, y + h * 1.05, 5), (x0, y + h * .6, 5)]), 'steel', lo=4, hi=2, line=3)


def ground(k, ramp='gun', y=100):
    k.part(poly([(16, y, 5), (112, y, 5), (118, y + 20, 5), (10, y + 20, 5)]), ramp, lo=7, hi=4)


def lid(k, x, y, angle, ramp, stripes='gold', w=52):
    """The plate itself, thrown open"""
    with k.at(x, y, angle):
        k.part(box(-w, -9, 2 * w, 18, 6), ramp, lo=6, hi=4)
        if stripes:
            for i in (-34, -8, 18):
                k.on(poly([(i, -14, 0), (i + 13, -14, 0), (i + 5, 14, 0), (i - 8, 14, 0)]), stripes)


def flyer(k, x, y, angle, s=1.0):
    """A zombie that did not see it coming: arms and legs everywhere"""
    with k.at(x, y, angle, s, s):
        for path in ('M-10,8L-28,20', 'M8,10L16,30', 'M-14,-8L-32,-20', 'M12,-8L32,-14'):
            k.limb(path, 10, 'zombie')
        k.part(box(-17, -14, 34, 30, 9), 'violet', lo=6)
        k.part(poly([(-17, -44, 9), (17, -44, 9), (18, -14, 9), (-18, -14, 9)]), 'zombie', lo=6, hi=4)
        k.on(ell(-7, -30, 5), 'bone').on(ell(8, -30, 6), 'bone').on(ell(-6, -29, 2), 'ink').on(ell(9, -31, 2.2), 'ink')
        k.on(ell(1, -19, 5, 3.6), 'ink')


@icon('ability-springplate')
def plate():
    k = Icon('ability-springplate')
    ground(k)
    spring(k, 34, 82, 68, 104)
    lid(k, 60, 62, -16, 'steel')
    flyer(k, 78, 34, 24, .92)
    return k


@icon('ability-springplate-2')
def domino():
    k = Icon('ability-springplate-2')
    # One after the other goes over
    for x, a, ramp in ((92, 50, 'bone'), (70, 30, 'bone'), (48, 12, 'bone')):
        with k.at(x, 104, a):
            k.part(box(-12, -86, 24, 86, 5), ramp, lo=6, hi=4)
            k.line('M-9,-46L9,-46', 'ink', 3)
            k.on(ell(0, -66, 5), 'ink').on(ell(-4.5, -34, 4), 'ink').on(ell(4.5, -22, 4), 'ink')
    ground(k, 'rust', 102)
    with k.at(22, 70, -64):
        k.part(box(-34, -9, 68, 19, 6), 'orange', lo=6, hi=4)
        for i in (-20, 6):
            k.on(poly([(i, -14, 0), (i + 11, -14, 0), (i + 4, 14, 0), (i - 7, 14, 0)]), 'gold+')
    return k


@icon('ability-springplate-3')
def quake():
    k = Icon('ability-springplate-3')
    # Two boots come down, and the ground breaks
    k.part(star(9, 62, 40, 10, x=64, y=92), 'blue', lo=0)
    k.part(poly([(4, 96, 4), (40, 88, 3), (52, 104, 2), (64, 90, 2), (76, 104, 2), (88, 88, 3), (124, 96, 4), (114, 122, 5), (14, 122, 5)]), 'gun', lo=8, hi=4)
    k.line('M52,104L46,120M76,104L84,120M64,92L65,120', 'ink', 3.4)
    for s in (-1, 1):
        with k.at(64 + s * 22, 0, s * 6, s, 1):
            k.part(box(-13, 6, 25, 46, 6), 'night', lo=6, hi=4)
            k.part(poly([(-15, 42, 5), (13, 42, 5), (28, 62, 9), (28, 80, 5), (-15, 80, 5)]), 'rust', lo=7, hi=4)
            k.part(box(-18, 76, 48, 12, 4), 'gold', lo=4)
    return k


@icon('ability-springplate-4')
def clay():
    k = Icon('ability-springplate-4')
    # The disc bursts in the sights
    for x, y, a in ((22, 34, -30), (100, 28, 25), (106, 92, 60), (26, 100, 200)):
        with k.at(x, y, a):
            k.part(poly([(-13, 7, 2), (0, -13, 2), (14, 5, 2), (2, 10, 2)]), 'orange', lo=4, line=3)
    k.part(ell(64, 64, 42), 'bone', lo=7, hi=4)
    k.on(ell(64, 64, 32), 'red').on(ell(64, 64, 20), 'bone')
    k.line('M64,13L64,37M64,91L64,115M13,64L37,64M91,64L115,64', 'gun', 8)
    with k.at(64, 68, 14, .62, .62):
        k.part(poly([(-24, -26, 11), (24, -26, 11), (26, 20, 12), (-26, 20, 12)]), 'zombie', lo=7, hi=5)
        k.on(ell(-10, -5, 8), 'bone').on(ell(11, -5, 9), 'bone').on(ell(-9, -4, 3.4), 'ink').on(ell(12, -6, 3.6), 'ink').on(ell(1, 12, 7, 4), 'ink')
    return k


@icon('ability-springplate-5')
def pad():
    k = Icon('ability-springplate-5')
    # Fireworks above, and one on the way there
    for x, y, r, c in ((26, 32, 25, 'gold'), (103, 27, 22, 'glass')):
        k.part(star(8, r, r * .42, 8, x=x, y=y), c, lo=0, line=3)
        k.on(ell(x, y, r * .28), c + '+')
    k.part(poly([(8, 106, 5), (120, 106, 5), (124, 124, 4), (4, 124, 4)]), 'steel', lo=6, hi=4)
    for x in (22, 56, 90):
        k.on(poly([(x, 100, 0), (x + 13, 100, 0), (x + 5, 130, 0), (x - 8, 130, 0)]), 'pink')
    k.part(poly([(50, 78, 4), (78, 78, 4), (86, 96, 6), (76, 95, 2), (64, 112, 2), (52, 95, 2), (42, 96, 6)]), 'orange', lo=0)
    k.on(poly([(56, 80, 2), (72, 80, 2), (64, 101, 2)]), 'gold+')
    for s in (-1, 1):
        with k.at(64, 0, 0, s, 1):
            k.part(poly([(14, 56, 3), (32, 76, 3), (30, 88, 3), (14, 80, 3)]), 'pink', lo=5)
    flyer(k, 64, 62, 0, 1.02)
    return k
