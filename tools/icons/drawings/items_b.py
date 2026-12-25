"""Items, second half"""
import math

from kit import Icon, blob, box, cartridge, ell, icon, poly


@icon('item-glass')
def glass():
    k = Icon('item-glass')
    # Carriage
    k.part(poly([(44, 74, 5), (70, 66, 5), (74, 84, 6), (16, 118, 5), (8, 104, 5)]), 'wood', lo=8)
    with k.at(58, 50, -28):
        k.part(ell(-51, 0, 8), 'gold', lo=4)
        # Barrel
        k.part('M-30,-29C-8,-29 20,-23 46,-21L46,21C20,23 -8,29 -30,29C-56,27 -56,-27 -30,-29Z', 'glass')
        k.lo('M-60,11C-30,17 10,13 60,9L60,34L-60,34Z')
        # The ball can be seen inside
        k.on(ell(-25, 1, 15), 'gun').on(ell(-30, -5, 4.6), 'gun+')
        k.on('M-32,-24C-10,-24 10,-20 36,-17.5L36,-12C10,-14 -10,-17 -34,-17C-39,-18 -38,-24 -32,-24Z', 'glass+')
        # One crack, wide enough for 24 px
        k.line('M46,3L31,-7L22,6L9,-2M31,-7L27,-22', 'ink', 5, clip=True)
        # Muzzle with a piece missing
        k.part(poly([(42, -29, 4), (60, -30, 5), (60, -13, 1), (50, -6, 1), (56, 2, 1), (48, 9, 1), (60, 17, 1), (60, 30, 5), (42, 29, 4)]), 'glass', lo=7, hi=4)
        k.part(poly([(-9, -30, 2), (2, -29, 2), (2, 29, 2), (-9, 30, 2)]), 'gold', lo=7, line=3)
    # Wheel
    k.part(ell(50, 90, 28), 'gold', lo=6, hi=3)
    k.part(ell(50, 90, 17), 'wood-', line=3, solid=False)
    k.line('M50,75L50,105M35,90L65,90', 'gold', 7)
    k.part(ell(50, 90, 8), 'gold+', line=3)
    return k


@icon('item-brain')
def brain():
    k = Icon('item-brain')
    with k.at(64, 64, 4):
        # Jar and fluid
        k.part(poly([(-38, -42, 6), (38, -42, 6), (38, -36, 6), (54, -22, 16), (52, 56, 18), (-52, 56, 18), (-54, -22, 16), (-38, -36, 6)]), 'glass')
        k.on('M-46,-18C-24,-13 4,-23 46,-16L46,38C45,47 40,50 32,50L-32,50C-40,50 -45,47 -46,38Z', 'green')
        k.lo('M60,-40L46,-40L46,-16L54,-16L54,60L60,60Z')
        k.on('M-46,34C-20,44 24,40 34,26L38,-17L46,-16L46,38C45,47 40,50 32,50L-32,50C-40,50 -45,47 -46,38Z', 'green-')
        # Eyeball on its nerve
        k.line('M4,30C6,42 14,42 20,38', 'ink', 6.4).line('M4,30C6,42 14,42 20,38', 'pink-', 3)
        # Brain
        k.part(blob([(-38, 8), (-37, -6), (-26, -15), (-13, -21), (1, -21), (14, -21), (28, -14), (37, -4), (37, 10), (29, 20), (14, 23), (6, 25), (4, 36), (-6, 36), (-9, 25), (-26, 23), (-36, 17)], .55), 'pink', lo=9, line=3.4)
        k.line('M-1,-20C4,-10 -5,-2 0,8C3,14 -1,18 0,24M-24,-13C-17,-12 -13,-6 -19,-1C-23,2 -28,0 -28,-4M-36,8C-28,3 -18,6 -15,14M-26,21C-24,14 -18,14 -14,18M15,-18C10,-12 13,-6 20,-7M36,3C29,-1 20,0 16,5C13,10 18,14 22,12M12,20C16,16 22,17 27,19', 'pink-', 3)
        k.hi('M-31,-4C-30,-10 -25,-13 -20,-13C-22,-10 -27,-8 -28,-3C-29,-1 -31,-2 -31,-4ZM6,-16C10,-17 13,-17 15,-16C12,-14 9,-12 6,-12C4,-13 4,-15 6,-16Z')
        k.part(ell(25, 36, 9.5), 'bone', lo=4, line=3.2)
        k.on(ell(26, 37, 5), 'blue').on(ell(26.5, 37.5, 2.6), 'ink')
        # Bubbles and reflections
        k.on(ell(-30, 34, 3.6), 'green+', free=True).on(ell(-22, 41, 2.4), 'green+', free=True).on(ell(41, 20, 2.6), 'green+', free=True)
        k.on(poly([(-49, -14), (-43, -14), (-43, 30), (-49, 30)], 3), 'glass+', free=True)
        # Lid
        k.part(poly([(-44, -60, 7), (44, -60, 7), (46, -36, 6), (-46, -36, 6)]), 'gold', lo=7)
        k.hi('M-39,-56L-12,-56L-12,-52L-39,-52Z').line('M-24,-47L-24,-41M-8,-47L-8,-41M8,-47L8,-41M24,-47L24,-41', '-', 3)
    return k


@icon('item-apbullets')
def apbullets():
    k = Icon('item-apbullets')
    with k.at(64, 64, 45):
        # Steel core
        k.part('M-15,0C-15,-34 -7,-58 0,-72C7,-58 15,-34 15,0Z', 'steel+')
        k.on('M2,-80L30,-80L30,10L5,10Z', 'steel')
        # Copper jacket, peeled open like a banana
        k.part(poly([(-23, 22, 3), (-24, -6, 6), (-37, -25, 1.5), (-17, -21, 5), (-9, -6, 2), (0, -25, 1.5), (9, -6, 2), (17, -21, 5), (37, -25, 1.5), (24, -6, 6), (23, 22, 3)]), 'orange', lo=11)
        k.hi('M-27,-19L-20,-17L-14,-6L-14,14L-19,14L-19,-7Z')
        # Case
        k.part(box(-26, 14, 52, 42, 4), 'gold', lo=13).hi('M-20,19L-12,19L-12,51L-20,51Z')
        k.part(box(-22, 52, 44, 9, 2), 'gold-', line=3)
        k.part(box(-29, 58, 58, 12, 4), 'gold', lo=6)
    return k


@icon('item-energy')
def energy():
    k = Icon('item-energy')
    with k.at(64, 70, 5):
        # Fizz
        k.part(blob([(-22, -46), (-28, -58), (-18, -66), (-10, -62), (-4, -76), (10, -76), (13, -64), (24, -64), (27, -52), (20, -44)], .6), 'green', lo=7)
        k.hi(ell(-17, -58, 4)).hi(ell(3, -69, 4.5))
        k.part(ell(33, -72, 5.5), 'green+', line=3)
        # Can
        k.part(poly([(-26, -48, 4), (26, -48, 4), (34, -34, 5), (34, 42, 5), (26, 54, 5), (-26, 54, 5), (-34, 42, 5), (-34, -34, 5)]), 'steel', lo=8)
        k.part(box(-34, -32, 68, 72, 3), 'blue', lo=12)
        k.hi('M-28,-28L-20,-28L-20,35L-28,35Z')
        k.part(poly([(10, -44), (-24, 8), (-4, 8), (-12, 48), (25, -9), (5, -9), (20, -44)], 2), 'gold', lo=5, line=3.4)
    return k


HEART = 'M0,44C-20,30 -46,10 -46,-14C-46,-32 -34,-42 -21,-42C-11,-42 -3,-36 0,-27C3,-36 11,-42 21,-42C34,-42 46,-32 46,-14C46,10 20,30 0,44Z'


@icon('item-heart')
def heart():
    k = Icon('item-heart')
    with k.at(54, 54, -7, 1.08):
        k.part(HEART, 'red', lo=11)
        k.hi('M-36,-13C-38,-26 -30,-34 -20,-34C-16,-33 -17,-28 -21,-28C-27,-27 -29,-21 -29,-14C-30,-8 -35,-8 -36,-13Z')
    # The spare one, sewn on
    with k.at(88, 86, 12, .8):
        k.part(HEART, 'pink', lo=11)
        k.hi('M-20,-12C-22,-23 -17,-29 -9,-29C-6,-28 -7,-24 -10,-23C-14,-21 -14,-17 -14,-12C-15,-8 -19,-8 -20,-12Z')
    for d, w in (('ink', 12.5), ('bone+', 7)):
        k.line('M42,80L62,86M50,56L69,69M74,40L81,61', d, w)
    return k


@icon('item-berserk')
def berserk():
    k = Icon('item-berserk')
    with k.at(64, 66, -3):
        for s in (-1, 1):
            with k.at(0, 0, 0, s, 1):
                k.part('M20,-24C32,-28 40,-36 38,-60C56,-46 60,-20 40,-4Z', 'bone', lo=6 if s > 0 else 0)
                k.line('M36,-37L48,-29', '-', 3, clip=True)
        # Face
        k.part(poly([(-38, -26, 10), (-14, -34, 6), (0, -27, 4), (14, -34, 6), (38, -26, 10), (47, 6, 8), (38, 32, 8), (20, 52, 8), (-20, 52, 8), (-38, 32, 8), (-47, 6, 8)]), 'red', lo=10)
        k.hi(poly([(-34, -20), (-16, -27), (-13, -22), (-31, -14)], 2))
        # Mouth and fangs
        k.on(poly([(-30, 18, 5), (0, 23, 5), (30, 18, 5), (24, 42, 6), (-24, 42, 6)]), 'ink')
        k.on(poly([(-9, 21), (9, 21), (8, 28), (-8, 28)], 1.5), 'bone')
        for s in (-1, 1):
            with k.at(0, 0, 0, s, 1):
                k.part(poly([(14, 45), (28, 45), (27, 12)], 2), 'bone', line=2.6)
                # Eye below a heavy brow
                k.on(poly([(5, 4), (38, -12), (35, 11), (14, 16)], 3), 'ink', free=True)
                k.on(poly([(10, 7), (34, -5), (31, 8), (16, 12.5)], 2), 'gold+', free=True)
                k.part(poly([(2, -5), (38, -23), (40, -14), (6, 5)], 3), 'blood', line=2.6)
        k.part(poly([(-7, 4), (7, 4), (12, 15), (-12, 15)], 3), 'red', lo=3, line=2.6)
    return k


@icon('item-mask')
def mask():
    k = Icon('item-mask')
    face = 'M-32,-37C-14,-29 14,-29 32,-37C37,-38 40,-35 40,-30C42,6 32,34 0,48C-32,34 -42,6 -40,-30C-40,-35 -37,-38 -32,-37Z'
    # Tragedy looks on from behind
    with k.at(88, 48, 15, .92):
        k.part(face, 'violet', lo=11)
        k.on('M3,-11C11,-16 21,-17 27,-10C25,-2 9,0 3,-11Z', 'ink').on('M-2,30C4,12 24,8 28,20C22,18 12,20 4,34Z', 'ink')
    # Comedy
    with k.at(48, 66, -9, 1.08):
        k.part(face, 'bone', lo=9)
        k.on('M-31,-6C-28,-20 -12,-20 -8,-6C-14,-11 -24,-11 -31,-6Z', 'ink').on('M31,-6C28,-20 12,-20 8,-6C14,-11 24,-11 31,-6Z', 'ink')
        k.on('M-28,6C-14,14 14,14 28,6C26,26 14,36 0,36C-14,36 -26,26 -28,6Z', 'ink')
        k.on('M-14,30C-8,23 8,23 14,30C8,36 -8,36 -14,30Z', 'red')
        k.on(ell(-28, 3, 5.5, 4.5), 'pink').on(ell(28, 3, 5.5, 4.5), 'pink')
    return k


@icon('item-sniper')
def sniper():
    k = Icon('item-sniper')
    with k.at(62, 64, -5):
        k.part(box(-42, -44, 84, 90, 3), 'skin+')
        k.on('M30,-60L60,-60L60,60L30,60Z', 'skin')
        # Target with a perfect shot
        k.part(ell(-2, -4, 29), 'red', line=3)
        k.on(ell(-2, -4, 19.5), 'bone').on(ell(-2, -4, 11), 'red')
        k.on(ell(-2, -4, 5.6), 'ink')
        k.line('M-30,37L4,37', 'wood', 4.5)
        # Curled ends
        k.part(box(-50, -55, 100, 17, 8), 'skin', lo=6).hi('M-42,-51L20,-51L20,-47L-42,-47Z')
        # Seal
        k.part(poly([(20, 36), (13, 66), (23, 61), (31, 68), (34, 40)], 1.5), 'blue', line=3)
        k.part(poly([(34, 40), (39, 67), (45, 59), (55, 60), (46, 34)], 1.5), 'blue', lo=4, line=3)
        k.part(ell(34, 33, 17), 'gold', lo=6)
        k.hi(ell(29, 27, 5))
    return k


@icon('item-exo')
def exo():
    k = Icon('item-exo')
    # Upper arm
    k.part(poly([(4, 78, 8), (30, 70, 10), (84, 78, 8), (92, 108, 10), (60, 118, 14), (8, 112, 8)]), 'steel', lo=11, hi=4)
    k.part(poly([(4, 74, 5), (22, 72, 5), (24, 116, 5), (4, 114, 5)]), 'orange', lo=6)
    # Piston
    k.limb('M34,72L62,46', 7, 'steel+', line=3).limb('M30,76L46,61', 13, 'orange', lo=4, line=3)
    # Fist
    k.part(blob([(58, 34), (52, 20), (58, 8), (72, 3), (92, 5), (102, 14), (102, 32), (94, 42), (70, 43)], .6), 'skin', lo=8)
    k.line('M67,5L68,19M79,4L80,20M91,6L91,28', 'ink', 2.8)
    k.part(blob([(50, 24), (58, 18), (78, 20), (83, 26), (77, 33), (56, 34)], .6), 'skin', lo=3, line=3)
    # Forearm
    k.part(poly([(60, 38, 5), (102, 36, 5), (114, 90, 10), (100, 104, 10), (74, 90, 8)]), 'steel', lo=10, hi=4)
    k.part(poly([(56, 34, 4), (104, 31, 4), (106, 46, 4), (59, 49, 4)]), 'orange', lo=5)
    # Elbow
    k.part(ell(93, 93, 18), 'orange', lo=6)
    k.part(ell(93, 93, 7), 'gun', line=3)
    return k


@icon('item-cactus')
def cactus():
    k = Icon('item-cactus')
    with k.at(64, 64, 3):
        k.limb('M-8,18L-30,18C-37,18 -39,14 -39,6L-39,-10', 19, 'green', lo=6)
        k.limb('M8,6L30,6C37,6 39,2 39,-6L39,-26', 19, 'green', lo=6)
        k.part('M-20,40L-20,-34C-20,-62 20,-62 20,-34L20,40Z', 'green', lo=11)
        k.hi('M-14,-32C-13,-42 -7,-47 -5,-45C-7,-38 -7,-20 -7,30L-14,30Z')
        # Spines
        spines = 'M-20,-22L-29,-27M-20,-4L-28,-1M20,-32L29,-37M20,-14L27,-19M-48,-6L-57,-10M-46,18L-54,23M48,-20L57,-24M46,6L54,11'
        k.line(spines, 'ink', 6.8).line(spines, 'bone', 3.2)
        k.line('M4,-26L9,-30M2,-6L7,-10M5,14L10,10', 'bone', 3)
        # Flower
        for a in (-80, -40, 0, 40, 80):
            with k.at(2, -52, a):
                k.part(ell(0, -9, 6, 9), 'pink', line=2.8)
        k.part(ell(2, -52, 6), 'gold', line=2.8)
        # Pot
        k.part(poly([(-29, 34, 3), (29, 34, 3), (22, 64, 6), (-22, 64, 6)]), 'rust', lo=9)
        k.part(box(-35, 28, 70, 14, 4), 'rust', lo=5, hi=3)
    return k


@icon('item-feather')
def feather():
    k = Icon('item-feather')
    with k.at(60, 66, 42):
        k.limb('M-6,66C-3,50 0,40 0,20', 7, 'bone')
        k.part(poly([(0, 40, 8), (-16, 32, 6), (-24, 14, 3), (-14, 10, 1), (-28, 2, 3), (-30, -26, 14), (-20, -52, 14), (8, -74, 5), (24, -48, 14), (28, -20, 8), (16, -14, 1), (28, -6, 3), (24, 18, 10), (12, 36, 8)]), 'bone')
        k.on('M0,60C3,20 2,-30 8,-80L60,-80L60,60Z', 'glass')
        k.on(poly([(-50, -46), (4, -28), (50, -48), (50, -90), (-50, -90)], 1), 'blue')
        k.on('M4,-28L50,-48L50,-90L8,-80Z', 'blue-')
        k.line('M0,38C1,10 1,-22 5,-50', 'ink', 3)
        # Lucky charm
        k.part(box(-10, 38, 18, 11, 4), 'red', lo=3, line=3)
    return k


@icon('item-phoenix')
def phoenix():
    k = Icon('item-phoenix')
    with k.at(64, 64, -14):
        k.limb('M16,74C8,62 3,52 1,36', 8, 'gold+')
        # The vane burns: every barb is a flame that licks upwards
        k.part('M3,50C-14,48 -27,38 -35,20C-28,23 -24,22 -23,19C-32,8 -36,-6 -35,-22C-30,-15 -26,-14 -24,-17C-27,-34 -20,-50 -2,-60C6,-65 9,-72 7,-82'
               'C22,-70 28,-54 23,-40C28,-41 31,-45 32,-51C40,-34 38,-18 28,-6C32,-5 36,-7 39,-11C39,10 28,44 3,50Z', 'red', lo=8)
        k.on('M2,42C-8,38 -15,30 -18,20C-14,19 -13,15 -15,11C-20,2 -23,-8 -21,-16C-17,-16 -15,-19 -16,-24C-16,-36 -8,-46 3,-51C9,-54 12,-58 14,-62C19,-50 16,-40 13,-32C17,-29 22,-30 26,-34C27,-20 22,-10 15,-3C18,2 23,3 28,1C24,20 16,36 2,42Z', 'orange')
        k.on('M2,30C-8,18 -13,2 -10,-12C-8,-24 0,-32 6,-38C9,-24 12,-14 9,0C8,12 6,22 2,30Z', 'gold')
        k.line('M3,46C1,26 -1,6 2,-18', 'ink', 3.4)
        k.part(ell(-37, -46, 5.5), 'orange', line=3)
    return k


@icon('item-pouch')
def pouch():
    k = Icon('item-pouch')
    with k.at(64, 66, -4):
        for x, y, a in ((-26, -14, -7), (0, -19, 0), (26, -14, 7)):
            with k.at(x, y, a):
                cartridge(k, 0, 0, 23, 42, neck=1, case=.45, line=3.2)
        k.part(poly([(-42, -18, 5), (42, -18, 5), (48, 38, 14), (38, 52, 12), (-38, 52, 12), (-48, 38, 14)]), 'wood', lo=11)
        k.line('M-39,24L-37,40L-30,43L30,43L37,40L39,24', '-', 2.8)
        # Flap
        k.part(poly([(-46, -24, 6), (46, -24, 6), (46, 2, 8), (12, 24, 10), (-12, 24, 10), (-46, 2, 8)]), 'hair', lo=8, hi=4)
        k.part(ell(0, 9, 9), 'gold', lo=4, line=3)
    return k


@icon('item-battery')
def battery():
    k = Icon('item-battery')
    with k.at(64, 70, -3):
        # Terminals
        k.part(box(-40, -42, 24, 22, 4), 'red', lo=6).part(box(16, -42, 24, 22, 4), 'blue', lo=6)
        # Arc
        k.part(poly([(-36, -44), (-18, -76), (-3, -60), (12, -80), (36, -44), (13, -61), (0, -42), (-15, -58)], 1.5), 'gold+', line=3)
        k.part(box(-50, -10, 100, 58, 6), 'gun', lo=10, hi=4)
        k.part(box(-54, -26, 108, 22, 5), 'steel', lo=7, hi=4)
        # Label
        k.part(box(-42, 1, 84, 38, 4), 'gold', lo=5, line=3)
        k.line('M-33,20L-11,20M-22,10.5L-22,29.5M11,20L33,20', 'ink', 7.5)
    return k


@icon('item-supply')
def supply():
    """An ammunition box without a bottom"""
    k = Icon('item-supply')
    with k.at(64, 64, -4):
        # Lid, thrown open, and the belt that comes out
        k.part(poly([(-52, -34, 5), (-46, -58, 6), (34, -58, 6), (40, -34, 5)]), 'zombie-', hi=3)
        k.part(poly([(-54, -36, 5), (42, -36, 5), (42, 46, 7), (-54, 46, 7)]), 'zombie', lo=9)
        k.on(box(-60, -36, 110, 13, 0), '+').line('M-60,-22L50,-22', 'ink', 3, clip=True)
        # Endless
        inf = 'M-14,12C-24,-8 -44,-5 -44,12C-44,29 -24,32 -14,12C-4,-8 16,-5 16,12C16,29 -4,32 -14,12Z'
        k.line(inf, 'bone+', 7)
        for x, y, a in ((44, 46, 8), (41, 22, 2), (40, -2, -4), (36, -27, -12)):
            with k.at(x, y, a):
                k.part(poly([(-20, -12, 3), (8, -12, 4), (28, 0, 5), (8, 12, 4), (-20, 12, 3)]), 'gold', lo=6, line=3)
                k.on('M7,-20L40,-20L40,20L7,20Z', 'orange').line('M7,-20L7,20', 'ink', 2.4, clip=True)
    return k
