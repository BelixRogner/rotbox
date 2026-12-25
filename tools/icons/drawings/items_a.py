"""Items, first half"""
import math

from kit import Icon, blob, box, ell, icon, poly, tube


@icon('item-steak')
def steak():
    k = Icon('item-steak')
    slab = 'M8,58C4,34 24,20 48,22C72,24 84,32 102,38C122,45 124,68 110,82C96,95 86,84 72,92C56,102 40,112 25,103C9,94 12,76 8,58Z'
    with k.at(2, 14):
        k.part(slab, 'red-')
        k.on('M0,80C20,110 50,110 74,90C90,80 94,94 130,60L130,130L0,130Z', 'blood-')
    k.part(slab, 'skin+')
    k.on('M0,80C20,104 40,104 66,86C84,76 92,88 106,74C114,66 114,56 112,50L130,40L130,120L0,120Z', 'skin')
    # Meat, left and right of the T-bone
    k.part('M17,58C15,45 24,33 36,31C41,31 42,38 43,46C44,60 41,80 34,93C28,97 23,93 21,86C18,78 18,70 17,58Z', 'red', line=2.8)
    k.lo('M10,72C18,84 28,82 35,70C39,62 40,50 39,38L60,40L50,110L10,110Z')
    k.part('M66,34C78,35 90,42 101,47C112,52 112,64 104,72C95,81 86,74 74,79C66,83 58,89 53,90C58,78 61,62 61,46C61,39 62,34 66,34Z', 'red', line=2.8)
    k.lo('M50,88C60,72 78,72 90,66C98,62 102,56 102,46L130,50L110,100L50,100Z')
    k.line('M70,43C76,43 80,46 84,50M70,55C76,54 80,56 83,59M26,46C29,49 31,53 31,59M25,66C28,68 29,72 29,77', 'pink', 2.8)
    # T-bone
    k.part('M43,18C48,14 60,15 66,20C69,24 64,29 58,30C57,50 56,74 48,95C45,99 40,97 40,93C46,72 47,50 46,30C40,28 38,22 43,18Z', 'bone', lo=5, line=3)
    # Mould
    k.on(blob([(89, 54), (96, 50), (104, 51), (109, 57), (106, 67), (98, 66), (92, 70), (86, 63)]), 'green', free=True)
    k.on(blob([(93, 56), (99, 54), (103, 58), (98, 62), (93, 61)]), 'green+', free=True)
    k.on(blob([(74, 71), (80, 68), (84, 72), (79, 77), (74, 76)]), 'green', free=True).on(ell(68, 98, 4, 3), 'green', free=True)
    # Fly
    with k.at(102, 20, 24):
        k.part(ell(-6, -8, 5, 8.5), 'glass', line=3).part(ell(6, -8, 5, 8.5), 'glass', line=3)
        k.part(ell(0, 1, 7, 8), 'gun', lo=4, line=3)
        k.on(ell(-3, 7, 2.4), 'red').on(ell(3, 7, 2.4), 'red')
    return k


@icon('item-clover')
def clover():
    k = Icon('item-clover')
    k.limb('M62,60C70,82 64,102 86,120', 9, 'green', lo=4)
    leaf = 'M0,3L-22,-19C-36,-34 -26,-56 -11,-54C-4,-53 0,-48 0,-42C0,-48 4,-53 11,-54C26,-56 36,-34 22,-19Z'
    for a, s in ((136, .88), (226, .93), (-45, 1.04), (44, .98)):
        with k.at(62, 58, a, s):
            k.part(leaf, 'green', lo=8)
            k.line('M-20,-34C-12,-32 -5,-27 0,-19C5,-27 12,-32 20,-34', '+', 5)
    # Plaster: even luck gets hurt
    with k.at(94, 30, -38):
        k.part(box(-16, -7, 32, 14, 5), 'skin', lo=4, line=3)
        k.on(box(-5, -8, 10, 16, 0), 'skin+').line('M-10.5,-2L-10.5,-2M-10.5,2.5L-10.5,2.5M10.5,-2L10.5,-2M10.5,2.5L10.5,2.5', '-', 2)
    return k


def bubble_cross(x, y, r, w):
    """Fat cross for medical things"""
    return poly([(x - w, y - r), (x + w, y - r), (x + w, y - w), (x + r, y - w), (x + r, y + w), (x + w, y + w), (x + w, y + r), (x - w, y + r), (x - w, y + w), (x - r, y + w), (x - r, y - w), (x - w, y - w)], 2)


def strip(k, x, y, rot, length=52, wide=27):
    """A plaster, standing upright"""
    with k.at(x, y, rot):
        k.part(box(-wide / 2, -length / 2, wide, length, 9), 'skin', lo=5, line=3)
        k.on(box(-wide, -11, wide * 2, 18, 0), 'bone+')
        for px, py in ((-5.5, -20), (5.5, -20), (-5.5, 14), (5.5, 14)):
            k.on(ell(px, py, 2.6), '-')


@icon('item-boots')
def boots():
    k = Icon('item-boots')
    with k.at(64, 64, -10):
        # Tongue and inside of the shoe
        k.part('M-22,-24L-14,-47C-11,-55 4,-56 9,-49L20,-24Z', 'gold', lo=6, hi=3)
        k.part('M-48,-36C-40,-46 -14,-46 -2,-36L-6,-14L-44,-14Z', 'red-', line=3)
        # Body
        k.part('M-52,-40C-50,-48 -42,-48 -38,-40C-32,-26 -16,-24 -8,-34C-4,-42 4,-44 9,-37C16,-22 28,-12 44,-7C57,-3 62,6 60,20L-52,24C-58,6 -56,-20 -52,-40Z', 'red')
        k.lo('M-70,10C-30,18 20,16 34,6C44,0 48,-4 50,-14L80,-10L80,40L-70,40Z')
        k.hi('M-47,-34C-46,-40 -43,-39 -41,-35C-44,-22 -46,-10 -45,0C-49,1 -51,-20 -47,-34Z')
        # Toe cap
        k.part('M34,-10C54,-6 64,4 61,22L31,22C27,10 28,-2 34,-10Z', 'bone', lo=7, line=3)
        # Lightning, for the speed
        k.part(poly([(-20, -19), (2, -14), (-6, -4), (8, -1), (-24, 20), (-17, 3), (-32, 0)], 1.5), 'gold', line=3)
        # Laces
        for x, y in ((9, -30), (20, -16)):
            with k.at(x, y, 40):
                k.part(box(-10, -4.5, 22, 9, 4.5), 'bone', line=3)
        # Sole, much too thick
        k.part('M-58,14C-40,20 -26,16 -10,18C16,22 40,18 62,12C70,16 68,34 56,36L-46,38C-60,38 -66,24 -58,14Z', 'bone', lo=6)
        k.line('M-36,30L-36,38M-14,30L-14,38M8,30L8,38M30,29L30,38', 'ink', 3.4)
    return k


@icon('item-scope')
def scope():
    k = Icon('item-scope')
    with k.at(64, 64, -40):
        # Mount
        for x in (-32, 4):
            k.part(poly([(x - 8, 8), (x + 8, 8), (x + 11, 34), (x - 11, 34)], 4), 'gun', lo=5, hi=3)
        # Knob
        k.part(box(-24, -37, 26, 24, 5), 'orange', lo=7)
        k.line('M-16,-33L-16,-24M-7,-33L-7,-24', '-', 3.4)
        # Eyepiece, tube, bell
        k.part(box(-44, -18, 72, 36, 4), 'steel', lo=13, hi=4)
        k.part(poly([(-66, -23), (-42, -20), (-42, 20), (-66, 23)], 6), 'gun', lo=12, hi=5)
        k.part(poly([(10, -18, 5), (32, -36, 6), (46, -38, 4), (46, 38, 4), (32, 36, 6), (10, 18, 5)]), 'gun', lo=14, hi=5)
        # Lens, much too big
        k.part(ell(48, 0, 29, 39), 'gun', lo=6, hi=4)
        k.part(ell(49, 0, 21, 30.5), 'glass', lo=8, line=3)
        k.on('M34,-14L44,-34L58,-34L32,14Z', 'glass+')
    # Crosshair, upright
    with k.at(64, 64, -40), k.at(49, 0, 40):
        k.line('M0,-16L0,-9M0,16L0,9M-16,0L-9,0M16,0L9,0', 'red', 5)
        k.on(ell(0, 0, 4.5), 'red')
    return k


@icon('item-gloves')
def gloves():
    k = Icon('item-gloves')
    with k.at(64, 64, 14):
        # Cuff
        k.part(poly([(-27, 26), (29, 26), (34, 60), (-32, 60)], 7), 'bone', lo=10)
        # Fist
        k.part('M-27,36C-34,22 -38,8 -38,-14C-38,-42 -16,-56 10,-55C38,-54 53,-36 51,-10C50,8 38,20 33,36C16,43 -12,43 -27,36Z', 'red')
        k.lo('M-50,26C-20,38 20,28 31,4C37,-12 36,-32 28,-50L36,-74L80,-40L56,54L-50,54Z')
        k.hi('M-28,-20C-26,-36 -14,-46 2,-47C7,-47 7,-41 2,-40C-10,-38 -19,-30 -21,-18C-22,-13 -28,-14 -28,-20Z')
        # Thumb sticks out on the left
        k.part('M-52,-8C-52,-22 -34,-26 -26,-14L-14,0C-6,8 8,2 14,10C20,20 10,31 -6,30C-32,30 -52,14 -52,-8Z', 'red', lo=8)
        k.hi('M-45,-8C-45,-15 -38,-17 -34,-12C-38,-9 -40,-4 -39,1C-42,2 -45,-3 -45,-8Z')
        # Laces
        k.line('M-9,46L10,54M10,46L-9,54', 'red', 5)
    # A tooth of the last opponent
    with k.at(121, 15, 28, .95):
        k.part('M-10,-9C-6,-13 -3,-9 0,-9C3,-9 6,-13 10,-9C14,-4 9,2 8,9C7,14 3,14 2,8C1,5 -1,5 -2,8C-3,14 -7,14 -8,9C-9,2 -14,-4 -10,-9Z', 'bone', lo=4, line=3)
    return k


@icon('item-coffee')
def coffee():
    k = Icon('item-coffee')
    with k.at(60, 64, -4):
        k.limb('M36,-12C66,-20 68,26 34,24', 13, 'blue', lo=5, hi=2.6)
        k.part('M-44,-26L40,-26L36,38C35,48 28,52 18,52L-22,52C-32,52 -39,48 -40,38Z', 'blue')
        k.lo('M60,-40L22,-40L22,24C20,38 8,42 -50,42L-50,70L60,70Z')
        k.part(ell(-2, -27, 43, 16), 'blue+')
        k.part(ell(-2, -26, 34, 10.5), 'hair', line=3)
        k.on('M-40,-24C-24,-34 14,-36 34,-26L34,-40L-40,-40Z', 'hair-')
        # Ice cubes
        with k.at(-16, -36, -16):
            k.part(box(-13, -14, 26, 25, 4), 'glass', lo=6, hi=4, line=3)
        with k.at(14, -34, 20):
            k.part(box(-10, -11, 20, 19, 4), 'glass', lo=5, hi=3, line=3)
        # Frost and icicles hanging from the rim
        k.part('M-45,-24C-30,-12 24,-12 41,-24L40,-4C39,4 33,4 31,-2C28,-8 24,-6 23,0L20,20C19,25 14,25 13,20L10,2C8,-5 3,-4 1,2C-1,8 -7,8 -9,2C-11,-4 -15,-4 -16,2L-20,30C-21,36 -27,36 -28,30L-32,4C-33,-2 -36,-2 -38,2C-41,6 -44,4 -44,-2Z', 'glass', line=3, lo=4)
        k.hi('M-39,-16C-30,-11 -20,-9 -10,-8L-10,-4C-22,-5 -32,-8 -39,-12Z')
    return k


@icon('item-magnet')
def magnet():
    k = Icon('item-magnet')
    with k.at(56, 70, 40):
        # Opening upwards
        u = 'M-46,-44L-18,-44L-18,2C-18,26 18,26 18,2L18,-44L46,-44L46,4C46,64 -46,64 -46,4Z'
        k.part(u, 'red', lo=9)
        k.hi('M-40,-14L-34,-14L-34,4C-34,20 -26,31 -14,36C-18,42 -40,28 -40,4Z')
        for x in (-46, 18):
            k.part(box(x - 1, -48, 30, 28, 3), 'steel', lo=8, hi=4)
        # A coin on its way
        k.part(ell(0, -56, 15), 'gold', lo=5)
        k.line('M0,-63L0,-49', '-', 4)
    return k


@icon('item-plate')
def plate():
    k = Icon('item-plate')
    # Corrugated iron, ripped off a roof
    n, w = 3, 37
    with k.at(64, 64, 11):
        top = ''.join(f'C{-49 + i * w},{-57 + i % 2} {-26 + i * w},{-57 + i % 2} {-19 + i * w},-43' for i in range(n))
        d = 'M-56,-43' + top + 'L57,8L46,14L54,24L39,26L37,43L18,42C11,56 -12,56 -19,42C-26,56 -49,56 -56,42L-53,2Z'
        k.part(d, 'steel')
        for i in range(n):
            x = -56 + i * w
            k.on(box(x + 23, -70, 16, 140, 0), '-').on(box(x + 5, -70, 8, 140, 0), '+')
        # Rust eats the corner
        k.on('M-70,10C-54,6 -48,18 -40,18C-32,18 -32,30 -22,31C-13,32 -14,44 -6,48L-6,70L-70,70Z', 'rust')
        k.on('M-70,28C-52,26 -48,36 -38,37C-32,38 -32,46 -28,60L-70,70Z', 'rust-')
        k.line('M-19,-42L-19,41M18,-42L18,41', 'ink', 3.2)
        # The bullet that it has stopped
        k.line('M4,-10L-13,-20M4,-10L-10,4M4,-10L20,-25M4,-10L23,0M4,-10L4,11', 'ink', 3)
        k.part(ell(4, -10, 12.5), 'gold', lo=5, hi=3)
        # Nail through the top edge
        k.part(ell(-38, -34, 7), 'rust', lo=3, line=3)
    return k


@icon('item-plaster')
def plaster():
    k = Icon('item-plaster')
    with k.at(64, 68, 4):
        # Open lid
        k.part(poly([(-42, -8), (-36, -34), (40, -34), (42, -8)], 4), 'green-')
        strip(k, 22, -39, 24, 66, 30)
        strip(k, -18, -42, -13, 70, 30)
        k.part(box(-44, -16, 88, 66, 6), 'green', lo=9)
        k.hi(box(-38, -11, 40, 5, 2))
        k.part(bubble_cross(0, 19, 23, 8.5), 'bone', lo=4, line=3)
    return k


@icon('item-dice')
def dice():
    k = Icon('item-dice')

    def die(c, s, top, left, right):
        """A cube from above: three rhombic faces, pips in the coordinates of the face (-1..1)"""
        w, h, t = 34 * s, 17 * s, 37 * s
        k.part(poly([(0, -h - t / 2), (w, -t / 2), (w, t / 2), (0, h + t / 2), (-w, t / 2), (-w, -t / 2)], 6), c)
        k.on(poly([(-w, -t / 2), (0, h - t / 2), (0, 90), (-90, 90), (-90, -t / 2)], 0), c)
        k.on(poly([(0, h - t / 2), (w, -t / 2), (90, -t / 2), (90, 90), (0, 90)], 0), '-')
        k.on(poly([(0, -h - t / 2), (w + 4, -t / 2 - 2), (0, h - t / 2), (-w - 4, -t / 2 - 2)], 0), '+')
        ink = 'ink' if c == 'bone' else 'bone'
        for u, v in top:
            k.on(ell((u - v) * w / 2, -t / 2 + (u + v) * h / 2, 8.4 * s, 5.2 * s), ink)
        for (us, side) in ((left, -1), (right, 1)):
            for u, v in us:
                x = side * w / 2 + u * w / 2
                k.on(ell(x, h / 2 - side * u * h / 2 + v * t / 2, 5.8 * s, 7.6 * s), ink)
    with k.at(90, 40, 14):
        die('red', .95, [(0, 0)], [(-.42, -.42), (.42, .42)], [(0, 0)])
    with k.at(48, 76, -8):
        die('bone', 1.3, [(-.52, .52), (.52, -.52), (0, 0)], [(0, 0)], [(-.42, .42), (.42, -.42)])
    return k


@icon('item-watch')
def watch():
    k = Icon('item-watch')
    with k.at(64, 72, 5):
        # Ring, crown and side button
        k.limb(ell(0, -58, 12, 10), 7, 'gold', lo=3)
        with k.at(0, 0, 42):
            k.part(box(-7, -60, 14, 16, 3), 'steel', lo=4)
        k.part(box(-11, -58, 22, 18, 4), 'gold', lo=6)
        k.line('M-4,-54L-4,-49M4,-54L4,-49', '-', 3)
        k.part(ell(0, 0, 47), 'gold', lo=8, hi=4)
        k.part(ell(0, 0, 34), 'bone', line=3.2)
        # Time that is saved
        k.on('M0,0L0,-60L60,-60L60,18Z', 'red')
        k.line('M0,-29L0,-25M0,29L0,25M-29,0L-25,0', 'ink', 4)
        k.line('M0,0L0,-21', 'ink', 6).line('M0,0L21,6.5', 'ink', 6)
        k.on(ell(0, 0, 6), 'ink')
    return k


@icon('item-leech')
def leech():
    k = Icon('item-leech')
    # Fat body: tail at the bottom right, S up to the mouth
    body = tube([(116, 88, 10), (100, 104, 22), (74, 104, 34), (52, 88, 40), (48, 62, 42), (58, 42, 42)], 3)
    k.part(body, 'violet', lo=11)
    k.hi('M36,50C31,62 31,76 37,88C40,92 45,90 43,86C38,76 38,64 42,53C43,48 38,46 36,50Z')
    k.line('M106,92C109,98 108,106 104,112M88,88C93,96 93,108 87,118M69,86C73,96 70,110 62,117M64,78C58,86 48,96 38,101M68,66C58,70 42,74 30,73', 'ink', 3, clip=True)
    # Sucker full of teeth
    with k.at(66, 34, 24):
        k.part(ell(0, 0, 33, 28), 'pink', lo=6, hi=3)
        k.part(ell(1, 1, 22, 18), 'blood-', line=3)
        for i in range(7):
            a = math.radians(i * 360 / 7 - 90)
            x, y, q = math.cos(a), math.sin(a), .3
            k.on(poly([(1 + 24 * math.cos(a - q), 1 + 20 * math.sin(a - q)), (1 + 24 * math.cos(a + q), 1 + 20 * math.sin(a + q)), (1 + 10 * x, 1 + 8 * y)], .5), 'bone')
    # Blood
    k.part('M106,42C114,54 118,60 116,67C113,76 99,76 97,67C95,60 100,52 106,42Z', 'red', lo=5, hi=0, line=3)
    return k


@icon('item-piggy')
def piggy():
    k = Icon('item-piggy')
    with k.at(64, 68, -3):
        k.limb('M-46,-4C-60,-4 -62,-20 -52,-20', 7, 'pink')
        for x in (-20, 38):
            k.part(box(x - 9, 24, 19, 24, 5), 'pink-')
        # Coin on its way in
        k.part(ell(-4, -46, 17), 'gold', lo=5, hi=3)
        k.line('M-4,-54L-4,-40', '-', 4.4)
        k.part('M-50,4C-50,-26 -26,-37 0,-37C26,-37 46,-26 48,2C49,28 28,40 0,40C-30,40 -50,28 -50,4Z', 'pink')
        k.lo('M-60,14C-30,34 14,32 34,10L70,0L60,60L-60,60Z')
        k.hi('M-42,-4C-40,-16 -32,-24 -22,-27C-17,-28 -16,-23 -20,-21C-28,-17 -33,-11 -35,-3C-36,1 -42,1 -42,-4Z')
        k.line('M-20,-32L12,-32', 'ink', 6)
        for x in (-34, 22):
            k.part(box(x - 10, 28, 21, 24, 5), 'pink', lo=5)
        # Ear, eye, snout
        k.part('M18,-24C22,-36 34,-42 46,-40C48,-28 42,-16 30,-12Z', 'pink-', line=3.2)
        k.on(ell(23, -3, 6, 7), 'ink', free=True).on(ell(21, -5.6, 2.4), 'bone', free=True)
        k.part(ell(48, 8, 14, 15), 'pink+', lo=4)
        k.line('M44,5L44,11M52,5L52,11', 'pink-', 5)
        # Somebody has already tried it with a hammer
        k.line('M-14,-24L-20,-13L-10,-6L-17,3L-8,9L-13,18M-10,-6L-1,-10M-17,3L-28,6', 'ink', 3)
    return k


@icon('item-gunpowder')
def gunpowder():
    k = Icon('item-gunpowder')
    # Fuse
    k.limb('M58,34C58,10 78,8 88,20', 7, 'bone', lo=2.4)
    with k.at(96, 24, 20):
        k.part(poly([(0, -24, 1), (6, -8, 2), (20, -12, 1), (12, 2, 2), (22, 14, 1), (6, 11, 2), (0, 24, 1), (-6, 11, 2), (-20, 14, 1), (-12, 1, 2), (-20, -12, 1), (-6, -8, 2)]), 'orange', line=3)
        k.on(ell(0, 1, 8), 'gold+')
    # Sack
    k.part('M36,40C30,26 44,24 58,28C70,22 86,28 78,42Z', 'wood', lo=5)
    k.part('M40,46C14,62 6,92 18,108C28,120 88,120 98,108C108,90 98,60 74,46Z', 'wood')
    k.lo('M0,98C40,112 76,104 82,80C84,66 78,54 70,44L120,40L120,130L0,130Z')
    k.hi('M34,58C24,68 19,80 20,92C21,97 26,97 26,92C26,80 31,70 38,62C41,58 37,55 34,58Z')
    k.part(box(35, 38, 45, 12, 6), 'red', lo=4)
    # Flame as a warning
    k.on('M52,98C38,96 34,82 42,73C44,77 46,78 48,77C46,68 50,61 58,57C57,66 70,71 70,83C70,92 64,98 52,98Z', 'ink', free=True)
    # Powder runs out of a hole
    k.part('M66,118C70,104 82,102 88,92C94,86 100,92 102,100C108,104 116,110 118,118C112,122 72,122 66,118Z', 'gun', lo=6, hi=3)
    for x, y in ((82, 113), (97, 109), (91, 100)):
        k.on(ell(x, y, 2.6), 'steel+')
    return k


@icon('item-spring')
def spring():
    k = Icon('item-spring')
    with k.at(64, 64, 14):
        n, w, gap = 3, 33, 30
        y0 = -40
        k.part(box(-38, 44, 76, 15, 5), 'red', lo=5, hi=3)
        # Back halves first
        for i in range(n):
            y = y0 + i * gap
            k.limb(f'M{w},{y}C{w},{y + 12} {-w},{y + 2} {-w},{y + 21}', 13, 'steel-')
        for i in range(n):
            y = y0 + i * gap - 9
            k.limb(f'M{-w},{y}C{-w},{y + 16} {w},{y + 20} {w},{y + 9}', 17, 'steel', lo=4, hi=3)
        k.part(box(-38, -66, 76, 15, 5), 'red', lo=5, hi=3)
    return k


@icon('item-vest')
def vest():
    k = Icon('item-vest')
    with k.at(64, 64, 3):
        # Back of the collar
        k.part(poly([(-24, -48), (24, -48), (20, -24), (-20, -24)], 4), 'zombie-')
        k.part('M-40,-54C-34,-58 -24,-58 -18,-54C-18,-34 -10,-28 0,-28C10,-28 18,-34 18,-54C24,-58 34,-58 40,-54C38,-36 40,-22 52,-14L50,48C34,56 -34,56 -50,48L-52,-14C-40,-22 -38,-36 -40,-54Z', 'zombie')
        k.lo('M28,-70L30,-30L34,40L-60,44L-60,70L70,70L70,-70Z')
        k.hi('M-34,-50L-25,-52L-25,-38L-33,-32Z')
        # Chest plate
        k.part(poly([(-27, -20), (27, -20), (30, 8), (-30, 8)], 5), 'steel', lo=7, hi=3, line=3)
        # Pouches
        for x in (-31, 5):
            k.part(box(x, 18, 26, 26, 4), 'zombie', lo=5, line=3)
            k.part(box(x - 1, 16, 28, 11, 3), 'zombie+', line=3)
        # Bullet that did not get through
        k.line('M10,-6L2,-13M10,-6L1,0M10,-6L20,-13M10,-6L19,2', 'ink', 2.6)
        k.part(ell(10, -6, 6), 'gold', lo=3, line=3)
    return k
