"""Thrown weapons, magic and bows"""
from kit import Icon, box, ell, icon, poly, sweep, tube


# --- Thrown ---------------------------------------------------------------------------------------------
@icon('weapon-shuriken')
def shuriken():
    k = Icon('weapon-shuriken')
    # It spins: two streaks around a compact star made of one piece
    for a in (100, 280):
        k.part(sweep(0, 0, 60, a, a + 58, 2, 11), 'glass', line=2.6)
    with k.at(rot=14):
        star = []
        for x, y in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            star += [(x * 56, y * 56, 2), ((x - y) * 17, (y + x) * 17, 5)]
        k.part(poly(star), 'steel')
        for a in range(4):  # every point has a ground edge: one side light, one dark
            with k.at(rot=a * 90):
                k.on('M0,0L0,-70L-17,-17Z' if a in (0, 3) else 'M0,0L0,-70L17,-17Z', '+' if a in (0, 3) else '-')
        k.part(ell(0, 0, 11), 'gun', line=3.4)
        k.on(ell(0, 0, 5.5), 'ink')
    return k


@icon('weapon-kunai')
def kunai():
    k = Icon('weapon-kunai')
    blade = poly([(0, -72, 2), (20, -24, 5), (8, 0, 3), (-8, 0, 3), (-20, -24, 5)])
    with k.at(rot=42):
        # Three at once: one whole knife, of the others only the blades
        for a in (-46, 46):
            with k.at(0, 4, a, .92):
                k.part(blade, 'steel').lo('M0,-90L40,-24L8,4L0,4Z')
        with k.at(sx=1.2):
            k.part('M0,30A13,13 0 1 1 -.1,30ZM0,37A6,6 0 1 0 .1,37Z', 'steel', lo=3)
            k.part(box(-7.5, -6, 15, 40, 3), 'red', lo=5)
            k.line('M-8,7L8,2M-8,18L8,13M-8,29L8,24', 'ink', 2.8, clip=True)
            k.part(blade, 'steel')
            k.lo('M0,-90L40,-24L8,4L0,4Z').hi('M0,-90L-8,-24L0,4L-40,-24Z')
    return k


@icon('weapon-axe')
def axe():
    k = Icon('weapon-axe')
    with k.at(rot=42):
        # Handle, thicker at the end
        k.part('M-6,-52L7,-52C7,-20 6,10 12,48C13,56 9,60 2,60L-6,60C-12,59 -13,54 -11,48C-6,20 -6,-10 -6,-52Z', 'wood', lo=5)
        k.hi(poly([(-3, -8), (0, -8), (-1, 18), (-5, 24)], 1.5))
        k.part(poly([(-10, 24, 3), (9, 24, 3), (12, 46, 3), (-12, 46, 3)]), 'red', lo=6)
        k.line('M-10,34L10,29M-11,42L11,37', 'ink', 2.6)
        # Head: a huge beard on one side, a spike on the other
        k.part(poly([(-8, -46, 3), (-8, -26, 3), (-30, -33, 2)]), 'gun', lo=5)
        k.part('M-10,-50L10,-50C20,-51 28,-56 36,-66C54,-46 56,-14 38,10C32,-6 24,-18 10,-20L-10,-20C-12,-20 -13,-21 -13,-23L-13,-47C-13,-49 -12,-50 -10,-50Z', 'steel', lo=7)
        k.hi(box(-7, -46, 16, 4, 2))
        k.on('M24,-80C39,-50 39,-20 24,16L80,16L80,-80Z', 'steel+')
        k.on('M60,-24L42,-28C36,-28 36,-22 30,-22C25,-21 26,-14 32,-13C36,-12 33,-6 37,-3L40,20L60,20Z', 'blood')
        k.part(ell(-1, -34, 5), 'gun', line=2.8)
    return k


@icon('weapon-fuma')
def fuma():
    k = Icon('weapon-fuma')
    with k.at(rot=20):
        # Four hooked blades, folded out of the hub, each with a broad ground edge
        for a in range(4):
            with k.at(rot=a * 90):
                k.part('M-9,-6C-19,-26 -16,-54 16,-69C11,-54 14,-43 24,-32C26,-26 18,-14 9,-6Z', 'gun')
                k.on('M14,-70C6,-50 8,-38 18,-26L8,0L50,0L50,-70Z', '-')
                k.on('M-9,0C-10,-28 -4,-46 20,-74L-30,-74L-30,0Z', 'steel+' if a in (0, 3) else 'steel')
        k.part(ell(0, 0, 20), 'red', lo=6, hi=3)
        k.part(ell(0, 0, 9), 'ink', line=3)
    return k


# --- Magic ----------------------------------------------------------------------------------------------
def skull(k, eyes='soul+'):
    """A skull from the front, about 60 wide, around the origin"""
    k.part('M-31,-6C-32,-28 -18,-39 0,-39C18,-39 32,-28 31,-6C31,3 28,9 21,12L20,24C20,28 17,30 13,30L-13,30C-17,30 -20,28 -20,24L-21,12C-28,9 -31,3 -31,-6Z', 'bone')
    k.lo('M-40,14L-14,15C12,14 22,2 20,-40L50,-40L50,40L-40,40Z').line('M-18,-27C-22,-23 -24,-19 -24,-14', 'bone+', 5)
    for s in (-1, 1):
        k.on(ell(s * 13.5, -4, 10.5, 11.5), 'ink')
        k.on(ell(s * 12.5, -3, 6, 7), 'soul').on(ell(s * 11.5, -4, 3, 3.6), eyes)
    k.on(poly([(0, 6), (5, 14), (-5, 14)], 1.5), 'ink')
    k.line('M-8,21L-8,29M0,21L0,29M8,21L8,29', 'ink', 2.6)


def soul(k, a):
    """A lost soul circling the origin, head at angle a, its tail trailing behind"""
    with k.at(rot=a):
        k.part('M64,2C64,-24 42,-46 8,-51C26,-40 33,-22 32,2C32,23 64,23 64,2Z', 'soul', line=3.2)
        k.on('M80,-10L58,-14C60,4 54,12 30,10L30,30L80,30Z', '-').line('M14,-46C27,-39 36,-27 38,-13', '+', 5, clip=True)
        k.on(ell(41, 1, 4.8, 6.6), 'ink').on(ell(54.5, 1, 4.8, 6.6), 'ink')


@icon('weapon-wand')
def wand():
    k = Icon('weapon-wand')
    with k.at(rot=45):
        # Soul fire over the forked end of a bone
        k.part('M0,-6C-18,-6 -27,-18 -24,-34C-22,-44 -14,-48 -15,-62C-6,-59 -1,-53 1,-46C5,-51 6,-57 4,-66C18,-58 27,-42 25,-26C23,-12 13,-6 0,-6Z', 'soul-')
        k.on('M0,-4C-15,-6 -21,-18 -17,-31C-15,-38 -9,-42 -10,-52C-2,-47 1,-42 3,-36C8,-41 10,-46 10,-54C20,-42 22,-26 18,-16C14,-8 8,-4 0,-4Z', 'soul')
        k.on('M0,-6C-9,-8 -11,-17 -6,-23C-2,-27 0,-30 0,-35C9,-28 13,-18 9,-12C6,-8 3,-6 0,-6Z', 'soul+')
        k.part('M-8,-2C-7,8 -7,30 -8,40C-18,38 -22,50 -14,55C-14,64 -3,66 0,59C3,66 14,64 14,55C22,50 18,38 8,40C7,30 7,8 8,-2C13,-1 21,-4 21,-13C21,-20 11,-21 9,-14C6,-10 -6,-10 -9,-14C-11,-21 -21,-20 -21,-13C-21,-4 -13,-1 -8,-2Z', 'bone', lo=6)
        k.part(poly([(-10, 10, 3), (10, 10, 3), (10, 24, 3), (-10, 24, 3)]), 'violet', lo=5, line=3.2)
        k.line('M-9,19L9,15', 'ink', 2.4)
    return k


@icon('weapon-skullstaff')
def skullstaff():
    k = Icon('weapon-skullstaff')
    with k.at(rot=38):
        k.part('M-8,-20L8,-20L7,30L10,46L7,70L-6,72L-9,50L-6,30Z', 'wood', lo=6)
        k.line('M0,42L1,58', '-', 2.4)
        k.part(poly([(-17, -4, 4), (17, -4, 4), (11, 13, 4), (-11, 13, 4)]), 'gold', lo=6)
    with k.at(24, -32, 8, 1.12):
        for s in (-1, 1):  # horns
            with k.at(sx=s, sy=1):
                k.part('M18,-32C29,-32 34,-40 30,-58C50,-48 54,-18 28,-8Z', 'violet', lo=4)
        skull(k)
        k.line('M10,-37L6,-29L12,-25L9,-19', 'ink', 2.4)
    return k


@icon('weapon-soulstorm')
def soulstorm():
    k = Icon('weapon-soulstorm')
    with k.at(rot=45):
        k.part('M-9,20L9,20L8,84L-8,84Z', 'gun', lo=6, hi=3)
    # Three souls chase each other around the orb
    for a in (-128, -8, 100):
        soul(k, a)
    with k.at(rot=45):
        k.part(ell(0, 0, 23), 'violet', lo=7)
        k.on(ell(-1, -1, 12), 'violet+').on(ell(-2, -2, 6.5), 'bone+')
        for s in (-1, 1):  # claws
            with k.at(sx=s, sy=1):
                k.part('M0,40C-22,40 -36,22 -31,-8C-21,2 -20,20 0,23Z', 'bone', lo=4)
    return k


# --- Bows: the arrow flies along +x ---------------------------------------------------------------------
def arrow(k, x0, x1, fletch, w=8, head=11, shaft='wood+', tip='steel'):
    k.part(box(x0 + 4, -w / 2, x1 - x0 - 12, w, 1), shaft, line=3)
    for s in (-1, 1) if fletch else ():
        k.part(poly([(x0 - 6, s * 12, 2), (x0 + 13, s * 12, 2), (x0 + 22, s * 1, 1), (x0 + 2, s * 1, 1)]), fletch, line=3, lo=3 if s > 0 else 0)
    k.part(poly([(x1 + 8, 0, 1), (x1 - 15, -head, 2), (x1 - 10, 0, 2), (x1 - 15, head, 2)]), tip, line=3.2)
    k.hi(f'M{x1 + 12},0L{x1 - 22},0L{x1 - 22},-20Z')


def string(k, nock):
    k.limb(f'M-20,-56L{nock},0L-20,56', 6.5, 'bone', line=3)


def limbs(k, wood, fat=1):
    k.part(tube([(x, y, w * fat) for x, y, w in ((-24, -60, 8), (-10, -50, 10), (10, -28, 14), (17, 0, 15), (10, 28, 14), (-10, 50, 10), (-24, 60, 8))]), wood, lo=5, hi=3)


@icon('weapon-bow')
def bow():
    k = Icon('weapon-bow')
    with k.at(rot=-45):
        string(k, -40)
        limbs(k, 'wood')
        arrow(k, -42, 54, 'red')
        k.part(box(9, -11, 16, 22, 4), 'green', lo=5)
        k.line('M10,-3L24,-6M10,5L24,2', 'ink', 2.4)
    return k


@icon('weapon-tribow')
def tribow():
    k = Icon('weapon-tribow')
    with k.at(rot=-45):
        # Only the middle arrow lies on the string, the outer two come out from behind the bow: fewer lines, clearer fan
        k.limb('M-22,-58L-22,58', 6.5, 'bone', line=3)
        for a in (-36, 36):
            with k.at(-24, 0, a):
                arrow(k, 26, 96, None, 11, 19, 'bone', 'blue')
        arrow(k, -46, 82, 'blue', 11, 19, 'bone', 'blue')
        limbs(k, 'gold', 1.45)
        k.part(box(6, -13, 23, 26, 5), 'red', lo=6)
    return k


@icon('weapon-crossbow')
def crossbow():
    k = Icon('weapon-crossbow')
    with k.at(rot=-45):
        # Stock
        k.part('M-66,-8C-66,-14 -60,-15 -54,-14L-30,-12L44,-12L44,12L-30,12L-54,16C-60,17 -66,16 -66,10Z', 'wood', lo=7)
        k.hi('M-58,-9L-36,-6L-36,-2L-58,-4Z')
        k.limb('M14,-48L-10,0L14,48', 6.5, 'bone', line=3)
        # Steel limbs
        k.part(tube([(10, -54, 9), (26, -40, 13), (36, -18, 17), (38, 0, 18), (36, 18, 17), (26, 40, 13), (10, 54, 9)]), 'steel', lo=7, hi=3)
        arrow(k, -14, 62, 'red', 9, 14, 'bone')
        k.part(box(-32, -15, 16, 30, 4), 'gun', lo=5, hi=2.6)
    return k
