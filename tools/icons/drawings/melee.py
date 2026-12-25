"""Melee weapons and shields"""
import math

from kit import Icon, ell, poly, icon


@icon('weapon-bat')
def bat():
    k = Icon('weapon-bat')
    with k.at(rot=-46):
        # Barrel, much too fat, with a dent at the top
        k.part('M-60,-6.5C-44,-6.5 -34,-7 -22,-9.5C-6,-13 4,-20 20,-22L36,-23.5L41,-18.5L47,-19.5L50,-23.5L58,-23.5C68,-22 73,-14 73,0C73,14 68,22 58,23.5C44,24.5 32,24 20,22C4,19 -6,13 -22,9C-34,6.5 -44,6.5 -60,6.5Z', 'wood')
        k.lo('M-60,2C-30,2 -14,4 2,9C20,14 44,15 56,12C64,9 67,-2 67,-14L90,-10L80,40L-60,30Z')
        k.hi('M-18,-5.5C-4,-8 6,-15 20,-17.5L30,-18.5C34,-18.5 34,-14.5 30,-14C16,-12.5 4,-6 -14,-2C-20,-1 -22,-4.5 -18,-5.5Z')
        k.line('M-8,3C4,3 10,7 22,7M10,13C18,15 24,15 30,14M-16,-.5L-8,-1.5', '-', 2.4)
        # Blood: a splash on the side, running down
        k.on('M49,-34L48,-17C44,-15 47,-10 42,-8C38,-6 33,-10 30,-6C28,-1 35,0 33,4C31,9 24,10 27,14C30,17 37,9 41,10C45,12 38,20 42,23C47,25 48,14 53,12C58,11 58,17 62,14C66,10 60,5 62,0C64,-5 70,-6 67,-11C64,-14 61,-10 59,-14L60,-34Z', 'blood')
        k.on('M49,-13C54,-14 57,-9 56,-4C53,-8 49,-8 46,-7C43,-8 45,-12 49,-13Z', 'blood+')
        k.on(ell(21, -4, 3, 2.4), 'blood').on(ell(12, -7, 2, 1.6), 'blood').on(ell(18, 4, 1.8), 'blood')
        # Grip tape with a loose end
        k.part(poly([(-28, 5, 3), (-16, 7, 3), (-9, 18, 4), (-18, 21, 3), (-22, 13, 4), (-31, 11, 2)]), 'red', lo=4)
        k.part(poly([(-62, -8.5), (-20, -10.5), (-19, 10.5), (-62, 8.5)], 4), 'red', lo=6)
        k.hi(poly([(-54, -5.5), (-28, -6.5), (-28, -3), (-54, -2)], 1.6))
        k.line('M-49,-8.5L-55,8.5M-39,-9L-45,9M-29,-9.5L-35,9.5')
        k.part(poly([(-73, -12), (-61, -12), (-60, 12), (-73, 12)], 5), 'wood', lo=5)
    return k


@icon('weapon-chainsaw')
def chainsaw():
    k = Icon('weapon-chainsaw')
    with k.at(rot=-40):
        # Rear handle
        k.limb('M-46,-8C-74,-14 -78,22 -48,22', 12, 'gun', lo=5, hi=2.6)
        # Chain: teeth and links
        x1, r, cy = 50, 21, 3
        spots = [(x, cy - r, -90) for x in (16, 33, 50)] + [(x1 + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)), a) for a in (-40, 6, 52)] + [(x, cy + r, 90) for x in (50, 33, 16)]
        k.part(f'M-6,{cy - r}L{x1},{cy - r}A{r},{r} 0 0 1 {x1},{cy + r}L-6,{cy + r}Z', 'gun', line=3.2)
        for x, y, a in spots:
            with k.at(x, y, a + 90):
                k.part(poly([(-8, 4, 2), (-7, -4, 2), (7, -11, 1.6), (8, 4, 2)]), 'steel', line=3)
                k.hi('M-9,-4L9,-14L9,-5L-8,1Z')
        k.part(f'M-6,{cy - 14}L{x1},{cy - 14}A14,14 0 0 1 {x1},{cy + 14}L-6,{cy + 14}Z', 'steel', line=2.8)
        k.lo('M0,8L44,8C54,8 58,2 58,-12L80,-12L80,24L0,24Z').hi('M20,-7.5L40,-7.5L40,-3.5L20,-3.5Z')
        k.on('M80,-30L44,-30L45,-8C48,-5 44,0 48,2C51,3 51,-2 54,-1C57,1 52,7 47,7C42,7 44,12 39,12C34,12 36,20 31,24L40,40L80,40Z', 'blood')
        k.on('M52,-8C58,-7 61,-2 60,3C57,0 55,-4 51,-4C48,-5 49,-8 52,-8Z', 'blood+')
        k.on(ell(33, 3, 2.4, 2), 'blood').on(ell(37, -3, 1.8), 'blood')
        # Front handle
        k.limb('M6,14C16,-6 10,-33 -8,-36C-26,-39 -36,-30 -37,-12', 10.5, 'gun', lo=4, hi=2.6)
        # Body
        k.part(poly([(-54, -10, 10), (-40, -23, 9), (4, -21, 8), (11, -9, 6), (11, 20, 8), (2, 31, 8), (-44, 31, 10), (-54, 20, 8)]), 'orange')
        k.lo('M-70,21L-20,21L-4,16L2,0L4,-30L20,-30L20,40L-70,40Z').hi('M-37,-18.5L-12,-17.5L-12,-13L-39,-14Z')
        k.part(ell(-27, 6, 15), 'gun', lo=5, line=3.4)
        k.line('M-34,1L-20,1M-37,7L-17,7M-33,13L-21,13', 'steel', 2.8)
        k.line('M-5,-1L4,-1M-5,7L4,7M-5,15L4,15', 'ink', 3.2)
    return k


def handle(k, x0, x1, w, c, wraps=0, lean=5):
    """Grip along the x axis with slanted grooves"""
    k.part(poly([(x0, -w * .5), (x1, -w * .46), (x1, w * .46), (x0, w * .5)], 4), c, lo=w * .3)
    k.hi(poly([(x0 + 6, -w * .32), (x1 - 5, -w * .3), (x1 - 5, -w * .1), (x0 + 6, -w * .1)], 1.6))
    for i in range(wraps):
        x = x0 + (x1 - x0) * (i + 1) / (wraps + 1)
        k.line(f'M{x + lean / 2},{-w * .5}L{x - lean / 2},{w * .5}', clip=True)


@icon('weapon-machete')
def machete():
    k = Icon('weapon-machete')
    with k.at(rot=-46):
        # Blade: no guard, straight back, heavy belly at the end, two nicks in the edge
        k.part('M-24,-11L46,-18L60,-19C66,-10 76,-6 84,2C80,16 66,25 50,24C43,23.5 39,23 35,22L30,15L23,19.5C6,16 -10,13 -24,12Z', 'steel')
        k.lo('M-30,3C0,4 24,9 44,12C58,13 66,8 72,-12L100,0L80,50L-30,50Z')
        k.on('M-30,8C0,9 24,14 44,17.5C60,18 70,10 77,-8L100,0L80,50L-30,50Z', '+')
        k.hi('M-15,-8L36,-15.5L36,-10.5L-15,-4Z')
        k.on('M34,-40L36,-14C38,-9 42,-13 44,-8C46,-2 40,4 45,6C50,7 49,-3 54,-3C59,-2 55,7 60,8C64,8 64,3 72,4L100,-20L60,-40Z', 'blood')
        k.on(poly([(46, -16), (54, -17), (57, -10), (49, -10)], 3), 'blood+')
        # Wooden grip with a hooked end and rivets
        k.part('M-70,-9C-62,-13 -54,-8 -46,-9L-22,-13.5C-19,-13.5 -18,-12 -18,-10L-18,11C-18,13 -19,14 -22,14L-46,10C-54,10 -58,20 -68,19C-75,17 -76,-5 -70,-9Z', 'wood', lo=6)
        k.hi('M-64,-6C-56,-6 -52,-4 -46,-4.5L-28,-7.5L-28,-3.5L-46,0C-54,0 -58,-2 -64,-2Z')
        k.on(ell(-29, 2, 3.6), 'ink').on(ell(-47, 3, 3.6), 'ink')
    return k


@icon('weapon-katana')
def katana():
    k = Icon('weapon-katana')
    with k.at(rot=-43):
        # Blade: long and curved, but wide enough to stay a blade at 24 px; bright edge
        k.part('M-22,-10C14,-9 54,-13 92,-32C87,-8 54,14 -22,15Z', 'steel')
        k.on('M-30,5C-10,3 -4,7 8,4C20,0 28,4 40,0C54,-5 66,-7 96,-36L110,40L-30,40Z', 'bone+')
        k.hi('M-14,-5C14,-4 44,-7 68,-16L68,-12C44,-2 14,0 -14,0Z')
        # Guard and grip with bright diamonds
        k.part(poly([(-86, 0, 4), (-32, -9, 2), (-32, 13, 2), (-83, 21, 4)]), 'red', lo=6)
        for x, y in ((-73, 8.8), (-58, 6.4), (-43, 4)):
            k.on(poly([(x - 6.4, y), (x, y - 7), (x + 6.4, y), (x, y + 7)], .5), 'bone')
        k.part(poly([(-35, -21), (-22, -21), (-21, 25), (-34, 25)], 6), 'gold', lo=5, hi=3)
    return k


@icon('weapon-sword')
def sword():
    k = Icon('weapon-sword')
    with k.at(rot=-46):
        # Blade: broad, straight, two edges
        k.part(poly([(-22, -13, 1), (64, -13, 5), (86, 0, 2), (64, 13, 5), (36, 13, 1), (30, 8, 1), (24, 13, 1), (-22, 13, 1)]), 'steel')
        k.hi('M-30,-30L90,-30L90,0L-30,0Z').lo('M-30,7L62,7L88,0L90,40L-30,40Z')
        k.on(poly([(-30, -4), (46, -3), (52, 0), (46, 3), (-30, 4)], 2), '-')
        # Grip, pommel with a stone, guard
        handle(k, -56, -26, 15, 'blue', 2)
        k.part(ell(-63, 0, 11.5), 'gold', lo=5, hi=2)
        k.on(ell(-63, 0, 5.4), 'ink').on(ell(-63, 0, 3.6), 'red')
        k.part('M-33,-28C-33,-34 -21,-37 -16,-32C-18,-24 -20,-16 -20,0C-20,16 -18,24 -16,32C-21,37 -33,34 -33,28C-31,18 -31,-18 -33,-28Z', 'gold', lo=5, hi=2)
    return k


@icon('weapon-sledge')
def sledge():
    k = Icon('weapon-sledge')
    with k.at(rot=-46):
        # Long shaft with tape, through the head
        k.part(poly([(-78, -7), (67, -7), (67, 7), (-78, 7)], 4), 'wood', lo=4)
        k.hi('M-34,-3.6L8,-3.2L8,-.4L-34,-.4Z')
        k.part(poly([(-80, -9), (-42, -8.5), (-42, 8.5), (-80, 9)], 4), 'gold', lo=5)
        for x in (-74, -61, -48):
            k.on(poly([(x, -12), (x + 6, -12), (x, 12), (x - 6, 12)], 0), 'ink')
        # Head: a block of iron as big as a bucket
        k.part(poly([(12, -29, 3), (54, -29, 3), (54, 29, 3), (12, 29, 3)]), 'gun', lo=9)
        k.hi('M17,-22L23,-22L23,20L17,20Z')
        k.line('M54,2L45,-1L41,6L33,4')
        for s in (-1, 1):
            k.part(poly([(8, s * 26, 4), (58, s * 26, 4), (58, s * 44, 7), (8, s * 44, 7)]), 'steel', lo=7, hi=3)
        k.on('M0,38C14,36 14,31 20,33C26,35 25,28 31,30C37,32 36,38 42,36C48,33 50,38 49,60L0,60Z', 'blood')
    return k


@icon('weapon-hammer')
def hammer():
    k = Icon('weapon-hammer')
    with k.at(rot=-46):
        # Short, thick handle with a rubber grip
        k.part(poly([(-30, -8), (30, -7), (30, 7), (-30, 8)], 3), 'wood', lo=5)
        k.hi('M-14,-4.5L8,-4L8,-1L-14,-1Z')
        k.part('M-66,-12C-56,-14 -48,-9 -40,-10L-18,-12L-18,12L-40,11C-48,10 -56,16 -66,14C-73,10 -73,-8 -66,-12Z', 'blue', lo=7)
        k.hi('M-62,-7C-54,-8 -48,-4 -40,-5L-26,-6.5L-26,-2.5L-40,-1C-48,0 -54,-3 -62,-3Z')
        k.line('M-30,3L-30,14M-39,3L-39,14M-48,3L-48,14', clip=True)
        # Claw: two prongs, bent back
        k.part('M38,-10C40,-34 26,-50 -4,-50C6,-45 14,-36 16,-10Z', 'steel', lo=6)
        k.part('M46,-8C52,-36 38,-58 6,-60C22,-50 26,-34 20,-8Z', 'steel', lo=6)
        k.hi('M22,-54C32,-46 34,-34 31,-12L26,-12C30,-32 28,-44 16,-55Z')
        # Eye, neck and striking face
        k.part(poly([(19, 8), (43, 8), (45, 32), (17, 32)], 2), 'steel', lo=8)
        k.part(poly([(13, -14), (49, -14), (49, 14), (13, 14)], 6), 'steel', lo=8, hi=3)
        k.part(poly([(10, 27), (52, 27), (52, 43), (10, 43)], 6), 'steel', lo=7, hi=3)
    return k


@icon('weapon-claws')
def claws():
    k = Icon('weapon-claws')
    with k.at(rot=42):
        # Four huge claws on a gloved hand, fanned out
        for x, y, a, s in ((-25, -6, -27, .86), (25, -4, 27, .8), (-9, -12, -9, 1), (10, -12, 9, 1)):
            with k.at(x, y, a, s):
                k.part('M-11,-14C-14,-40 -6,-64 10,-82C13,-56 15,-34 11,-14Z', 'bone')
                k.lo('M3,-10C5,-34 6,-54 9,-90L40,-60L30,0Z')
                k.on('M-20,-58C-8,-54 -4,-62 1,-54C4,-49 6,-58 20,-54L30,-100L-20,-100Z', 'red')
                k.part(poly([(-11, 8), (-11, -20), (11, -20), (11, 8)], 8), 'violet', lo=6, hi=2.4)
        k.part('M-12,46C-30,36 -38,14 -32,-2C-26,-10 26,-10 32,0C38,16 28,38 12,46Z', 'violet', lo=10)
        k.line('M-14,8L-11,20M1,7L1,20M16,8L13,20', '-', 3.4)
        k.part(poly([(-24, 40, 6), (24, 40, 6), (30, 62, 5), (-30, 62, 5)]), 'red', lo=8, hi=3)
    return k


@icon('weapon-scythe')
def scythe():
    k = Icon('weapon-scythe')
    # Shaft with a grip
    k.limb('M22,120C40,92 62,74 84,24', 13, 'wood', lo=4, hi=2.4)
    k.limb('M51,84L67,97', 10, 'hair', lo=4, hi=2)
    # Blade: huge, wet on the inside
    k.part('M98,16C70,-8 14,-2 -10,58C16,34 48,28 84,42Z', 'steel')
    k.hi('M94,12C66,-4 24,4 0,42C24,14 58,8 92,24Z')
    k.on('M-14,62C12,28 50,18 90,33L84,60L-10,70Z', 'blood')
    k.on('M10,38C32,25 54,24 74,30L74,33C52,28 34,29 12,40Z', 'blood+')
    k.part('M20,54C28,65 31,71 26,78C20,84 9,80 9,71C9,65 16,62 20,54Z', 'red', lo=3, line=3)
    with k.at(88, 25, 24):
        k.part(poly([(-11, -18), (11, -18), (11, 18), (-11, 18)], 5), 'gold', lo=6, hi=2.4)
    return k


# --- Shields --------------------------------------------------------------------------------------------
@icon('weapon-buckler')
def buckler():
    k = Icon('weapon-buckler')
    with k.at(rot=-8):
        # Somebody bit into the rim
        a = [(50 * math.cos(math.radians(t)), 50 * math.sin(math.radians(t))) for t in (-64, -50, -36, -22)]
        k.part(f'M{a[3][0]},{a[3][1]}A50,50 0 1 1 {a[0][0]},{a[0][1]}' + ''.join(f'A6.6,6.6 0 0 0 {x},{y}' for x, y in a[1:]) + 'Z', 'steel', lo=7, hi=3)
        k.part(ell(0, 0, 38), 'wood', lo=8)
        k.line('M-13,-50L-13,50M13,-50L13,50', clip=True)
        k.hi('M-31,-12C-28,-20 -24,-25 -18,-29L-18,-20C-22,-17 -24,-13 -26,-8Z')
        k.line('M-29,12L-20,25M20,14L27,3', '-', 3.4)
        k.part(ell(0, 0, 18), 'steel', lo=7, hi=3)
    return k


@icon('weapon-kite')
def kite():
    k = Icon('weapon-kite')
    with k.at(rot=5):
        d = 'M0,-56C18,-56 36,-50 44,-42C48,-6 32,34 0,62C-32,34 -48,-6 -44,-42C-36,-50 -18,-56 0,-56Z'
        k.part(d, 'gold', lo=6, hi=3)
        with k.at(0, -1, 0, .77):
            k.part(d, 'blue')
            k.lo('M0,-70L60,-70L60,80L0,80Z')
        k.line('M-10,24L-2,40M0,20L8,36', 'blue+', 3)
        k.part(poly([(-22, 8, 2), (-27, -24, 3), (-12, -11, 2), (0, -32, 3), (12, -11, 2), (27, -24, 3), (22, 8, 2)]), 'gold', lo=6)
    return k


@icon('weapon-spiked')
def spiked():
    k = Icon('weapon-spiked')
    with k.at(rot=-4):
        for i in range(8):
            with k.at(rot=i * 45 + 22.5):
                k.part(poly([(-17, -36, 1), (0, -69, 1.5), (17, -36, 1)]), 'bone')
                k.lo('M1,-80L30,-80L30,0L1,0Z')
                if i == 1:
                    k.on('M-20,-52C-6,-47 -2,-56 3,-50C6,-46 8,-52 20,-52L20,-80L-20,-80Z', 'red')
        with k.at(rot=22.5):
            k.part(poly([(48 * math.cos(math.radians(a)), 48 * math.sin(math.radians(a))) for a in range(0, 360, 45)], 3), 'gun', lo=6, hi=3)
        k.part(ell(0, 0, 36), 'red', lo=8)
        with k.at(0, 0, 0, 1.25):  # Skull
            k.part('M-20,-4C-20,-28 20,-28 20,-4C20,4 17,8 12,9L12,19L-12,19L-12,9C-17,8 -20,4 -20,-4Z', 'bone', lo=5)
            k.on(ell(-8.5, -2, 5.8), 'ink').on(ell(8.5, -2, 5.8), 'ink')
            k.line('M-4,13L-4,22M4,13L4,22', w=2.8, clip=True)
    return k


@icon('weapon-tower')
def tower():
    k = Icon('weapon-tower')
    with k.at(rot=4):
        k.part('M-41,-54C-16,-63 16,-63 41,-54L41,54C16,63 -16,63 -41,54Z', 'steel', lo=6, hi=3)
        k.part('M-30,-45C-12,-51 12,-51 30,-45L30,45C12,51 -12,51 -30,45Z', 'steel', hi=3)
        k.lo('M5,-70L50,-70L50,70L5,70Z')
        k.on('M-8,-70L8,-70L8,-6L40,-6L40,10L8,10L8,70L-8,70L-8,10L-40,10L-40,-6L-8,-6Z', 'red')
        k.on('M4,-70L8,-70L8,-6L4,-6ZM-40,6L40,6L40,10L8,10L8,70L4,70L4,10L-40,10Z', 'red-')
        # Somebody peeps through the slit
        k.part(poly([(-23, -39), (23, -39), (23, -21), (-23, -21)], 4), 'ink', line=2)
        for x in (-9, 9):
            k.on(ell(x, -30, 6, 5.6), 'bone+').on(ell(x + 2, -29, 2.6), 'ink')
    return k
