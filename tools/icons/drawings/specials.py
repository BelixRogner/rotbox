"""Abilities: specials"""
import math

from kit import HEART, Icon, blob, box, ell, polar, poly, star, tube, icon


@icon('ability-turret')
def turret():
    k = Icon('ability-turret')
    # Tripod
    k.part(poly([(55, 84, 3), (75, 84, 3), (78, 118, 4), (52, 118, 4)]), 'gun', lo=6)
    k.part(poly([(38, 78, 4), (58, 88, 4), (32, 119, 4), (8, 119, 4), (11, 108, 4)]), 'steel')
    k.lo('M58,84L24,122L60,122Z')
    k.part(poly([(92, 78, 4), (72, 88, 4), (98, 119, 4), (122, 119, 4), (119, 108, 4)]), 'steel')
    k.lo('M100,80L122,112L122,122L96,122L74,90L90,90Z')
    k.part(poly([(36, 70, 6), (92, 70, 6), (88, 94, 8), (42, 94, 8)]), 'gun', lo=6)
    k.hi('M48,84L70,84L70,87.5L48,87.5Z')
    with k.at(60, 48, -13):
        # Barrels
        for y in (-17, 5):
            k.part(box(20, y, 44, 14, 3), 'steel', lo=6, hi=2.6)
            k.part(box(54, y - 3.5, 14, 21, 5), 'gun', lo=6, hi=2.8)
        # Housing
        k.part(poly([(-50, -16, 8), (-38, -32, 8), (24, -32, 7), (33, -18, 7), (33, 20, 8), (24, 30, 8), (-40, 30, 9), (-50, 20, 8)]), 'gold')
        k.lo('M-60,18L16,18L23,6L23,-40L50,-40L50,50L-60,50Z').hi('M-35,-28L-6,-28L-8,-22L-39,-22Z')
        for x in (-46, -32, -18, -4, 10):
            k.on(f'M{x},18L{x + 7},18L{x - 1},34L{x - 8},34Z', 'ink')
        k.line('M-39,-13L-39,8M-31,-13L-31,8', 'ink', 3.2)
        # Eye
        k.part(ell(3, -5, 16), 'gun', lo=6, line=3.4)
        k.part(ell(3, -5, 9), 'red', lo=4, line=3)
        k.on(ell(0, -8, 3), 'red+')
        # Aerial
        k.limb('M-34,-30L-42,-46', 6.5, 'steel', line=3)
        k.part(ell(-44, -50, 6.5), 'red', lo=4, line=3)
    return k


@icon('ability-grenade')
def grenade():
    k = Icon('ability-grenade')
    with k.at(60, 70, 20):
        # Egg with deep grooves
        k.part('M0,-36C26,-36 40,-18 40,6C40,32 22,50 0,50C-22,50 -40,32 -40,6C-40,-18 -26,-36 0,-36Z', 'green')
        k.lo('M10,-50C30,-20 30,18 -2,32C-14,38 -30,34 -44,22L-44,60L60,60L60,-50Z')
        k.hi('M-31,0C-31,-14 -24,-24 -14,-27C-9,-28 -8,-23 -12,-20C-19,-15 -22,-8 -22,0C-22,5 -31,5 -31,0Z')
        k.line('M-42,-6C-16,2 16,2 42,-6M-40,20C-16,28 16,28 40,20M-14,-38C-20,-10 -20,24 -12,52M14,-38C20,-10 20,24 12,52', 'ink', 3.6, clip=True)
        # Lever, sprung open
        k.part('M-6,-62L16,-64C38,-64 52,-48 57,-24C59,-15 47,-12 45,-21C40,-39 32,-48 14,-48L-6,-46Z', 'steel', lo=4, hi=2.6)
        # Neck
        k.part(poly([(-19, -44, 4), (19, -44, 4), (21, -28, 4), (-21, -28, 4)]), 'gun', lo=6, hi=2.8)
        k.part(poly([(-14, -66, 5), (12, -66, 5), (12, -42, 3), (-14, -42, 3)]), 'steel', lo=6, hi=2.8)
    # The pin is already out
    with k.at(26, 16, -20):
        k.part(ell(0, 0, 15) + 'M7.5,0A7.5,7.5 0 1 0 -7.5,0A7.5,7.5 0 1 0 7.5,0Z', 'gold', lo=4)
    return k


@icon('ability-knives')
def knives():
    k = Icon('ability-knives')
    for a in (-88, -2, -66, -24, -45):
        with k.at(rot=a):
            k.part(poly([(56, -7, 2), (68, -13, 4), (92, -11, 8), (118, 0, 1.5), (92, 11, 8), (68, 13, 4), (56, 7, 2)]), 'steel')
            k.lo('M50,0L130,0L130,30L50,30Z' if a > -50 else 'M50,0L130,0L130,-30L50,-30Z')
            k.hi('M66,-8L92,-7L106,-1L68,-1Z' if a > -50 else 'M66,8L92,7L106,1L68,1Z')
            k.part(box(24, -6, 32, 12, 4), 'red', lo=4, line=3.2)
            k.line('M35,-6L32,6M45,-6L42,6', 'ink', 2.4)
    return k


@icon('ability-shockwave')
def shockwave():
    k = Icon('ability-shockwave')
    # The wave runs outwards over the ground
    def ring(x, y, w, h):
        return ell(64, 98, x, y) + f'M{64 + x - w},98A{x - w},{y - h} 0 1 0 {64 - x + w},98A{x - w},{y - h} 0 1 0 {64 + x - w},98Z'
    k.part(ring(67, 33, 16, 11), 'glass', lo=4)
    k.part(ell(64, 98, 43, 18), 'blue', lo=4, hi=2.6)
    # Stones fly up
    for x, y, a, r in ((12, 56, 10, 10), (114, 48, 40, 11), (100, 20, 15, 7)):
        with k.at(x, y, a):
            k.part(poly([(-r, -r * .5, 2), (r * .2, -r, 2), (r, r * .2, 2), (-r * .2, r, 2)]), 'steel', lo=5, line=3.2)
    # A rubber boot, stamped down with full force
    with k.at(58, 60, 3, 1.05):
        k.part(poly([(-29, -62, 5), (17, -62, 5), (16, -22, 5), (-27, -22, 5)]), 'blue', lo=12, hi=3.4)
        k.part(poly([(-31, -30, 7), (19, -30, 7), (20, -4, 9), (44, 4, 14), (50, 20, 8), (49, 32, 4), (-33, 32, 4), (-33, 8, 8)]), 'gold')
        k.lo('M10,-40L40,-40L60,40L-40,40L-40,20L22,22C32,20 12,0 10,-14Z')
        k.hi(poly([(-26, -14, 2), (-19, -14, 2), (-21, 10, 2), (-28, 10, 2)], 2))
        k.part(poly([(-36, -34, 5), (23, -34, 5), (23, -20, 5), (-36, -20, 5)]), 'gold', lo=5, hi=2.8)
        k.part(poly([(-37, 28, 4), (54, 28, 5), (54, 42, 4), (0, 42, 3), (-4, 38, 2), (-10, 42, 3), (-37, 42, 4)]), 'gun', lo=5, hi=2.8)
    return k


@icon('ability-mine')
def mine():
    k = Icon('ability-mine')
    with k.at(60, 74, -4):
        # Fuse
        k.limb('M-6,-46C-8,-74 14,-72 26,-64', 9, 'bone', line=3.2)
        # Barrel
        k.part('M-34,-46L34,-46C48,-20 48,24 34,50C20,55 -20,55 -34,50C-48,24 -48,-20 -34,-46Z', 'red')
        k.lo('M24,-60C36,-20 36,24 20,60L60,60L60,-60Z')
        k.hi('M-34,-24C-38,-8 -38,10 -34,26L-27,26C-31,10 -31,-8 -27,-24Z')
        k.line('M-14,-44C-20,-12 -20,16 -14,50M14,-44C20,-12 20,16 14,50', '-', 3, clip=True)
        # Lid
        k.part('M-35,-49C-20,-57 20,-57 35,-49C37,-43 36,-40 34,-38C16,-32 -16,-32 -34,-38C-36,-40 -37,-43 -35,-49Z', 'wood', lo=4)
        # Hoops
        for y, w in ((-26, 42), (28, 42)):
            k.part(f'M{-w},{y}C{-w / 2},{y + 7} {w / 2},{y + 7} {w},{y}L{w - (y > 0) * 2},{y + 12}C{w / 2},{y + 19} {-w / 2},{y + 19} {-w + (y > 0) * 2},{y + 12}Z', 'steel', line=3.2)
            k.lo('M22,-60L60,-60L60,60L22,60Z')
        # Sign: a flame
        k.part('M-20,14C-22,0 -10,-4 -10,-15C-4,-12 -2,-8 0,-4C4,-8 4,-16 2,-20C16,-14 24,2 19,14C14,24 -15,24 -20,14Z', 'gold', line=3.2)
        k.on('M-9,14C-10,7 -4,5 -2,0C4,5 9,9 8,14C5,19 -6,19 -9,14Z', 'red')
    with k.at(96, 14, 10):
        k.part(star(8, [24, 16], 9), 'orange', line=3.2)
        k.on(star(8, [15, 9], 6), 'gold+')
    return k


@icon('ability-rage')
def rage():
    k = Icon('ability-rage')
    with k.at(rot=-42):
        # Needle with a drop
        k.part(poly([(48, -5.5, 1), (84, -4.5, 1), (94, 4.5, 1), (48, 5.5, 1)]), 'steel', line=3)
        k.part(poly([(38, -13, 3), (52, -9, 3), (52, 9, 3), (38, 13, 3)]), 'gun', lo=6)
        # Plunger
        k.part(box(-74, -5.5, 34, 11, 2), 'steel', lo=4)
        k.part(box(-84, -22, 13, 44, 5), 'steel', lo=5, hi=3)
        # Barrel full of fury
        k.part(poly([(-46, -23, 6), (32, -23, 9), (41, -14, 6), (41, 14, 6), (32, 23, 9), (-46, 23, 6)]), 'glass')
        k.on('M-28,-40L60,-40L60,40L-28,40Z', 'red')
        k.on('M-28,12L30,12L38,-30L60,-30L60,40L-28,40Z', 'red-')
        k.on(box(-22, -17.5, 34, 5.5, 2.5), 'red+')
        k.on(box(-32, -30, 7, 60, 0), 'gun')
        k.part(box(-54, -32, 12, 64, 5), 'steel', lo=5, hi=3)
    # Angry eyes in the red
    with k.at(6, -4, -8):
        for x, t in ((-13, 1), (13, -1)):
            k.on(poly([(x - 10, -5 - 4 * t, 2), (x + 10, -5 + 4 * t, 2), (x + 8, 10, 6), (x - 8, 10, 6)]), 'bone+', free=True)
            k.on(ell(x + 3 * t, 3, 3.6), 'ink', free=True)
            k.line(f'M{x - 12},{-6 - 5 * t}L{x + 12},{-6 + 5 * t}', 'ink', 4.6)
    return k


@icon('ability-storm')
def storm():
    k = Icon('ability-storm')
    # Muzzle flash
    k.part(star(6, 47, 26, 2), 'red', line=3)
    k.on(star(6, 40, 22, 2), 'orange')
    # Bullets, thrown out in a whirl
    for i in range(6):
        with k.at(*polar(47, 60 * i + 32), 60 * i + 52):
            k.part('M-19,-11.5L7,-11.5C21,-10 29,-4 32,0C29,4 21,10 7,11.5L-19,11.5Z', 'gold', line=3.4)
            under = 1 if math.cos(math.radians(60 * i + 52 + 53)) < .3 and i not in (3,) else -1
            k.on(f'M-30,{3 * under}L7,{3 * under}L7,{30 * under}L-30,{30 * under}Z', 'gold-')
            k.on('M7,-20L40,-20L40,20L7,20Z', 'rust+').on(f'M7,{3 * under}L40,{3 * under}L40,{30 * under}L7,{30 * under}Z', 'rust')
            k.line('M7,-11L7,11', 'ink', 2.4, clip=True)
    # Barrels of the minigun, from the front
    k.part(ell(0, 0, 29), 'steel', lo=7, hi=3)
    for i in range(6):
        k.on(ell(*polar(17.5, 60 * i + 30), 6.4), 'ink')
    k.on(ell(0, 0, 5), 'gun')
    return k


@icon('ability-taunt')
def taunt():
    k = Icon('ability-taunt')
    # Banner on its cord
    k.part(poly([(26, 88, 2), (74, 84, 2), (74, 128, 2), (62, 118, 2), (50, 130, 2), (38, 118, 2), (26, 128, 2)]), 'red', lo=8)
    k.on(poly([(50, 90, 1), (59, 101, 1), (50, 112, 1), (41, 101, 1)], 1), 'gold')
    # Horn
    k.part(tube([(8, 44, 11), (12, 66, 17), (30, 85, 27), (58, 82, 38), (78, 58, 50)], 3), 'bone')
    k.lo('M8,62C20,92 54,96 74,80C88,70 94,60 100,50L120,80L70,130L0,110Z')
    with k.at(80, 55, -52):
        k.part(poly([(-6, -31, 5), (12, -36, 5), (12, 36, 5), (-6, 31, 5)]), 'gold', lo=8, hi=3)
        k.part(ell(12, 0, 12, 36), 'gold', line=3.4)
        k.on(ell(13, 0, 7.5, 29), 'hair-')
        # The blast
        for a, r0, r1 in ((-34, 36, 62), (0, 32, 64), (34, 36, 62)):
            with k.at(8, 0, a):
                k.part(poly([(r0, -4, 2), (r1, -9, 3), (r1, 9, 3), (r0, 4, 2)]), 'gold', line=3)
    with k.at(8, 42, -4):
        k.part(poly([(-10, -12, 5), (10, -12, 5), (7, 6, 3), (-7, 6, 3)]), 'gold', lo=5)
    with k.at(24, 80, 38):
        k.part(box(-6, -17, 12, 34, 4), 'gold', lo=5)
    return k


def ninja(k, coat, band, real):
    """Ninja from the front around (0, 0). The copy has no skin, only glowing eyes."""
    k.part(poly([(-46, 74, 6), (-42, 40, 16), (-18, 28, 10), (18, 28, 10), (42, 40, 16), (46, 74, 6)]), coat)
    k.lo('M12,20L60,20L60,90L20,90Z')
    if real:
        k.part(poly([(-34, 30, 3), (-22, 25, 3), (24, 74, 3), (6, 74, 3)]), band, lo=4, line=3)
    # Loose end of the band
    if real:
        k.part('M30,-20C40,-34 46,-20 56,-32L62,-19C54,-6 42,-13 30,-8Z', band, lo=4, line=3.2)
    k.part(poly([(-36, -36, 17), (-12, -46, 12), (12, -46, 12), (36, -36, 17), (36, 24, 13), (22, 36, 12), (-22, 36, 12), (-36, 24, 13)]), coat)
    k.lo('M22,-60C22,-10 26,10 18,22C10,30 -20,28 -40,24L-40,60L60,60L60,-60Z').hi('M-30,-26C-28,-36 -18,-40 -8,-41L-9,-35C-18,-34 -23,-30 -24,-24C-26,-21 -30,-22 -30,-26Z')


@icon('ability-clone')
def clone():
    k = Icon('ability-clone')
    # The copy, all shadow, frays into smoke
    with k.at(32, 46, -8, 1.06):
        ninja(k, 'violet', 'violet', False)
        for x in (-17, 13):
            k.on(poly([(x - 10, -11, 2), (x + 10, -5, 2), (x + 8, 7, 4), (x - 8, 6, 4)] if x < 0 else [(x - 10, -5, 2), (x + 10, -11, 2), (x + 8, 6, 4), (x - 8, 7, 4)]), 'bone+', free=True)
    k.part(''.join(ell(*c) for c in ((4, 110, 15), (24, 122, 17), (-4, 128, 11), (42, 128, 13))), 'violet', lo=6, merge=True)
    # The real one in front
    with k.at(84, 72, 4, 1.12):
        ninja(k, 'night', 'red', True)
        k.part(poly([(-31, -9, 6), (31, -9, 6), (31, 12, 7), (-31, 12, 7)]), 'skin', lo=6, line=3.2)
        for x in (-13, 13):
            k.on(ell(x, 1.5, 4.8, 6.8), 'ink', free=True)
        k.part('M-38,-25C-14,-21 14,-21 38,-25L38,-9C14,-5 -14,-5 -38,-9Z', 'red', lo=5, line=3.2)
        k.part(poly([(-13, -28, 3), (13, -28, 3), (12, -5, 3), (-12, -5, 3)]), 'steel', lo=4, line=3)
    return k


@icon('ability-trap')
def trap():
    k = Icon('ability-trap')

    def spike(x, y, h, w, bloody=False, lean=0):
        with k.at(x, y, lean):
            k.part(f'M{-w},0L0,{-h}L{w},0C{w * .5},{w * .5} {-w * .5},{w * .5} {-w},0Z', 'steel+')
            k.on(f'M2,{-h - 9}L{w * .1},20L60,20L60,{-h}Z', 'steel')
            if bloody:
                k.on(f'M-30,{-h - 10}L30,{-h - 10}L30,{-h * .5}C{w * .5},{-h * .25} {w * .35},{-h * .55} {w * .1},{-h * .47}C0,{-h * .25} {-w * .25},{-h * .3} {-w * .25},{-h * .5}L-30,{-h * .55}Z', 'red')
    # Round plate, seen from the front at an angle. Few, fat, bright spikes on it
    k.part('M2,86L2,97C2,138 126,138 126,97L126,86Z', 'gun', lo=6, hi=3)
    k.part(ell(64, 86, 62, 31), 'rust', lo=5)
    spike(38, 80, 70, 17, lean=-5)
    spike(90, 80, 70, 17, lean=5)
    spike(64, 108, 88, 22, True)
    # One is used up
    k.part(poly([(93, 104, 3), (98, 82, 2), (104, 89, 2), (111, 78, 2), (119, 101, 3), (107, 109, 5)]), 'steel')
    return k


@icon('ability-raise')
def raise_dead():
    k = Icon('ability-raise')
    # Light from the grave
    k.part(poly([(8, 108, 3), (2, 74, 3), (20, 84, 3), (64, 60, 3), (84, 84, 3), (124, 72, 3), (118, 108, 3)]), 'soul-', line=3)
    k.on(poly([(12, 112, 3), (9, 86, 3), (24, 94, 3), (64, 60, 3), (84, 92, 3), (117, 83, 3), (112, 112, 3)]), 'soul')
    # Arm with a grasping hand
    k.part(tube([(104, 110, 15), (105, 76, 11), (106, 44, 14)]), 'bone', lo=5)
    for x, y, a in ((-13, -2, -34), (-4, -8, -10), (7, -8, 12), (15, 0, 38)):
        with k.at(106 + x, 30 + y, a):
            k.part(poly([(-5, 6, 4), (-5.5, -24, 5), (5.5, -24, 5), (5, 6, 4)]), 'bone', lo=3, line=3)
    k.part(poly([(89, 20, 7), (123, 20, 7), (117, 44, 7), (95, 44, 7)]), 'bone', lo=6)
    # Skull
    with k.at(46, 62, -9):
        k.part(poly([(-20, 16, 4), (22, 16, 4), (20, 42, 6), (-18, 42, 6)]), 'bone', lo=6)
        k.line('M-7,24L-7,40M3,24L3,40M13,24L13,40', 'ink', 3)
        k.part('M0,-44C28,-44 40,-26 39,-4C38,12 30,22 20,24L-20,24C-32,20 -39,10 -39,-6C-39,-28 -26,-44 0,-44Z', 'bone')
        k.lo('M20,-60C32,-20 28,8 8,14L-40,14L-40,40L60,40L60,-60Z')
        for x in (-16, 17):
            k.on(ell(x, -4, 11.5, 12.5), 'ink')
            k.on(ell(x, -3, 5.6), 'soul')
        k.on('M1,6L6,16L-4,16Z', 'ink')
    # Heap of earth
    k.part('M0,122C0,108 12,106 18,100C26,94 36,102 46,100C56,96 66,96 74,101C86,96 94,96 104,101C114,100 126,110 126,122C100,128 26,128 0,122Z', 'hair')
    k.lo('M-10,115C30,122 90,120 118,102L140,140L-10,140Z').hi('M12,109C18,102 24,102 30,104C26,108 18,110 12,112Z')
    k.on(ell(52, 110, 5, 3.6), '+').on(ell(86, 107, 5, 3.6), '+')
    return k


@icon('ability-sic')
def sic():
    k = Icon('ability-sic')
    with k.at(rot=-14):
        # Tail and far legs
        k.part(tube([(20, 58, 13), (4, 46, 12), (-2, 26, 7)]), 'wood', lo=4)
        k.part(tube([(30, 72, 19), (10, 82, 13), (-8, 82, 11)]), 'wood-')
        k.part(tube([(82, 78, 16), (102, 98, 13), (122, 100, 12)]), 'wood-')
        # Body
        k.part(tube([(26, 66, 34), (50, 64, 34), (80, 60, 44)]), 'wood')
        k.lo('M0,76C30,82 60,76 80,72L110,60L110,110L0,110Z')
        # Near legs
        k.part(tube([(28, 70, 27), (20, 92, 16), (0, 104, 12)]), 'wood', lo=7)
        k.part(tube([(74, 80, 21), (84, 106, 14), (102, 120, 13)]), 'wood', lo=6)
    # Collar
    k.limb('M58,20C56,42 68,59 92,58', 15, 'green', line=3.2)
    k.part(ell(77, 63, 7.5), 'gold', line=3)
    with k.at(97, 22, -6):
        # Lower jaw, mouth, tongue
        k.part(poly([(-10, 6, 6), (8, 10, 3), (40, 32, 6), (30, 42, 7), (-4, 34, 10)]), 'wood', lo=6)
        k.part(poly([(-2, 4, 3), (40, 4, 3), (35, 30, 5), (6, 22, 6)]), 'blood-', line=3)
        k.on('M4,20C14,12 26,18 34,30L30,40L4,30Z', 'pink')
        k.part(poly([(28, 32, 1), (33, 17, 1), (40, 32, 1)]), 'bone', line=2.4)
        for x in (18, 36):
            k.part(poly([(x - 6, 4, 1), (x + 6, 4, 1), (x + 1, 20, 1)]), 'bone', line=2.4)
        # Head
        k.part('M-34,2C-38,-18 -26,-34 -6,-34C6,-34 12,-26 16,-18L40,-16C50,-15 53,-8 51,0C50,7 46,9 40,9L8,10C2,24 -10,30 -20,26C-30,22 -33,12 -34,2Z', 'wood')
        k.lo('M60,2L14,2C6,2 4,14 -6,18C-14,20 -26,16 -38,8L-38,40L60,40Z').hi('M-18,-24C-12,-30 -2,-30 4,-26C2,-22 -10,-20 -16,-17C-20,-17 -21,-21 -18,-24Z')
        k.part(ell(47, -14, 8, 7), 'gun', lo=3, line=3)
        k.on(ell(3, -10, 7, 7.5), 'bone+', free=True).on(ell(5.5, -9, 3.8), 'ink', free=True)
        k.line('M-8,-21L13,-12', 'ink', 4.6)
        # Ear flying back
        k.part('M-14,-30C-30,-44 -50,-42 -62,-28C-54,-14 -36,-6 -20,-10C-12,-14 -10,-24 -14,-30Z', 'hair', lo=6, hi=3)
    return k


def flames(base, close):
    """Wall of flames. base: valley, tip, valley, tip ... valley; close: path from the last valley back to the first"""
    d = f'M{base[0][0]},{base[0][1]}'
    for i in range(0, len(base) - 2, 2):
        (ax, ay), (tx, ty), (bx, by) = base[i:i + 3]
        h = min(ay, by) - ty
        d += f'C{ax - 4},{ay - h * .4} {tx + 5},{ty + h * .5} {tx},{ty}C{tx + 11},{ty + h * .25} {bx + 3},{by - h * .45} {bx},{by}'
    return d + close + 'Z'


@icon('ability-inferno')
def inferno():
    k = Icon('ability-inferno')
    def wall(tips, low, close):
        for c, f, dy in (('red', 1, 0), ('orange', .68, 5), ('gold', .3, 9)):
            pts = [(x, y if i % 2 == 0 else low + (y - low) * f) for i, (x, y) in enumerate(tips)]
            pts = [(x, y + dy) for x, y in pts]
            (k.part if c == 'red' else k.on)(flames(pts, close), c)
    # Behind him
    wall([(4, 78), (8, 26), (24, 62), (30, 6), (46, 54), (60, -8), (76, 54), (92, 4), (102, 62), (120, 24), (124, 78)], 70, 'L124,100L4,100')
    # The burnt ground and the pyromaniac, quite at ease
    k.on(ell(64, 96, 50, 26), 'ink')
    k.part(poly([(32, 114, 6), (36, 86, 12), (92, 86, 12), (96, 114, 6)]), 'rust', lo=8)
    with k.at(64, 62, -4):
        k.part(poly([(-29, -26, 14), (29, -26, 14), (29, 18, 10), (18, 30, 10), (-18, 30, 10), (-29, 18, 10)]), 'gun', lo=8, hi=3)
        for x in (-13, 13):
            k.part(ell(x, -4, 11), 'gold', line=3.4)
            k.on(f'M{x - 12},-2L{x + 1},-18L{x - 12},-18Z', 'gold+')
        k.part(poly([(-11, 10, 5), (11, 10, 5), (9, 28, 5), (-9, 28, 5)]), 'steel', lo=5, line=3.2)
    # In front of him
    wall([(0, 82), (2, 52), (20, 98), (26, 68), (42, 106), (54, 78), (68, 108), (80, 78), (90, 104), (106, 66), (110, 96), (130, 50), (128, 82)], 104, 'C126,108 104,122 64,122C24,122 2,108 0,82')
    return k


@icon('ability-bloodnova')
def bloodnova():
    k = Icon('ability-bloodnova')
    # Splash, turning inwards
    d = blob([polar(41, -45 * i) for i in range(8)], .55)
    for a, r, w in ((-84, 66, 17), (-46, 58, 13), (-8, 68, 18), (34, 58, 13), (72, 67, 17), (112, 57, 13), (150, 68, 18), (196, 58, 13), (236, 64, 16)):
        d += tube([(*polar(30, a - 14), 30), (*polar(48, a - 3), 12), (*polar(r, a + 6), w)])
    k.part(d, 'red', merge=True)
    k.lo('M60,-70C40,-30 44,10 24,28C4,44 -30,40 -70,30L-70,90L90,90L90,-70Z')
    k.hi('M-31,-6C-32,-20 -22,-31 -9,-33C-5,-33 -5,-28 -9,-27C-18,-25 -24,-17 -25,-7C-26,-3 -31,-3 -31,-6Z')
    # The mouth that drinks it all
    k.part('M-33,-8C-22,-20 -8,-20 0,-13C8,-20 22,-20 33,-8C30,16 16,28 0,28C-16,28 -30,16 -33,-8Z', 'blood-', line=3.6)
    k.on('M-18,24C-12,12 12,12 18,24L10,34L-10,34Z', 'pink-')
    for s in (-1, 1):
        k.part(poly([(s * 5, -11, 2), (s * 23, -11, 2), (s * 14, 19, 1.5)]), 'bone', lo=3.5, line=3)
    k.part(poly([(-7, -12, 2), (7, -12, 2), (5, 0, 2), (-5, 0, 2)]), 'bone', line=3)
    # Drops on their way
    for a, r in ((-64, 68), (54, 70), (174, 68)):
        k.part(ell(*polar(r, a), 6.5), 'red', lo=3, line=3)
    return k


@icon('ability-adrenaline')
def adrenaline():
    k = Icon('ability-adrenaline')
    # Speed streaks behind it
    for y, x, w in ((34, 4, 34), (56, -4, 32), (78, 6, 30)):
        k.limb(f'M{x},{y}L{x + w},{y}', 7, 'gold')
    # A heart that cannot sit still any more: it runs, in boots
    k.limb('M62,88L50,104L34,102', 11, 'pink', lo=3)
    k.part(poly([(38, 92, 4), (38, 114, 4), (20, 112, 5), (24, 92, 5)]), 'gun+', lo=4)
    k.limb('M80,88L94,98L92,112', 11, 'pink', lo=3)
    k.part(poly([(84, 106, 4), (100, 106, 4), (116, 116, 5), (112, 124, 4), (84, 124, 4)]), 'gun+', lo=4)
    with k.at(74, 52, 12):
        k.part(HEART, 'pink', lo=10, hi=6)
        # Its own heartbeat
        k.line('M-40,-4L-18,-4L-8,-24L6,18L16,-4L40,-4', 'bone+', 8, clip=True)
    return k


@icon('ability-defib')
def defib():
    k = Icon('ability-defib')
    with k.at(64, 64, -38):
        # The spark that brings them back
        k.part(poly([(-24, -40, 2), (-4, -22, 1), (4, -50, 2), (12, -24, 1), (24, -36, 2), (24, 36, 2), (6, 22, 1), (-4, 50, 2), (-10, 22, 1), (-24, 40, 2)]), 'glass')
        k.on(poly([(-26, -14), (-8, -20), (0, 0), (12, -18), (26, -8), (26, 12), (12, 2), (0, 24), (-10, 0), (-26, 12)], 1), 'bone+')
        # Two paddles, plates towards each other
        for s in (-1, 1):
            with k.at(sx=s, sy=1):
                k.limb('M40,-20L58,-20C66,-20 68,-16 68,-10L68,10C68,16 66,20 58,20L40,20', 16, 'red', lo=4, hi=3)
                k.part(box(30, -42, 20, 84, 7), 'red', lo=6, hi=4)
                k.part(box(16, -47, 16, 94, 5), 'steel+')
                k.on('M24,-60L60,-60L60,60L24,60Z' if s > 0 else 'M24,-60L0,-60L0,60L24,60Z', 'steel')
    return k
