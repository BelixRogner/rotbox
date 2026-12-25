"""Guns and fire weapons"""
from kit import FLAME, Icon, box, ell, flame, poly, star, icon


@icon('weapon-pistol')
def pistol():
    k = Icon('weapon-pistol')
    with k.at(rot=-24):
        # Trigger guard
        k.limb('M-8,10C-6,34 24,34 24,8', 7, 'gun', line=3.2)
        k.limb('M6,8C7,14 6,17 3,20', 5, 'gun+', line=2.4)
        # Grip
        k.part(poly([(-46, 0, 6), (-8, 0, 4), (-14, 26, 8), (-20, 56, 7), (-58, 52, 8), (-50, 22, 8)]), 'wood')
        k.lo('M-22,-4L10,-4L0,70L-70,70L-60,45L-34,45Z').hi('M-41,13L-34,13L-39,34L-46,33Z')
        # Frame
        k.part(box(-46, -8, 92, 18, 5), 'gun', lo=6)
        # Muzzle and sights
        k.part(box(44, -30, 26, 19, 4), 'gun', lo=5, hi=3)
        k.part(box(38, -47, 11, 16, 3), 'gun', line=3).part(box(-51, -47, 13, 16, 3), 'gun', line=3)
        # Slide, much too big
        k.part(poly([(-54, -38, 8), (52, -38, 6), (56, -32, 5), (56, 0, 5), (-54, 0, 6)]), 'steel')
        k.lo('M-60,-13L62,-13L62,10L-60,10Z').hi('M-14,-32L40,-32L40,-26L-14,-26Z')
        k.line('M-43,-27L-43,-10M-33,-27L-33,-10M-23,-27L-23,-10', 'ink', 3.4)
    return k


@icon('weapon-smg')
def smg():
    k = Icon('weapon-smg')
    with k.at(rot=-36):
        # Wire stock
        k.limb('M-34,-12L-72,-12L-72,20L-40,8', 9, 'steel', line=3.4)
        # Grip
        k.part(poly([(-34, 4, 4), (-12, 4, 4), (-20, 40, 6), (-42, 36, 6)]), 'gun', lo=6)
        # Barrel in a fat jacket
        k.part(box(52, -16, 22, 19, 4), 'gun', lo=6, hi=3)
        k.part(box(20, -23, 40, 33, 7), 'steel', lo=9, hi=3.6)
        k.line('M43,-12L43,-1', 'ink', 4.5)
        # Body
        k.part(poly([(-42, -26, 7), (24, -26, 6), (24, 12, 6), (-42, 12, 6)]), 'gun', lo=8)
        k.hi('M-34,-20L10,-20L10,-14L-34,-14Z')
        # Drum
        k.part(ell(8, 20, 28), 'blue', lo=9)
        k.hi('M-14,16C-12,4 -4,-3 8,-3L8,3C0,3 -7,8 -8,17Z')
        k.part(ell(8, 20, 9), 'steel', lo=4, line=3.2)
    return k


@icon('weapon-shotgun')
def shotgun():
    k = Icon('weapon-shotgun')
    with k.at(rot=-37, sx=1, sy=1.1):
        # Barrel
        k.part(box(-6, -25, 86, 24, 3), 'steel')
        k.lo('M-10,-10L90,-10L90,4L-10,4Z').hi('M14,-20L56,-20L56,-15L14,-15Z')
        k.part(box(68, -29, 17, 32, 5), 'gun', lo=6, hi=3)
        # Pump
        k.part(poly([(16, -7, 5), (50, -7, 5), (54, 4, 6), (49, 21, 7), (18, 21, 7), (13, 6, 5)]), 'wood', lo=8)
        k.hi('M21,-3L44,-3L44,2L21,2Z')
        k.line('M28,8L28,14M40,8L40,14', '-', 3.4)
        # Trigger guard
        k.limb('M-28,10C-28,34 0,34 0,10', 6.5, 'steel', line=3.2)
        # Stock with a grip
        k.part('M-26,-19C-36,-19 -40,-13 -50,-11L-74,-9C-79,-8 -80,-4 -79,0L-73,31C-72,36 -67,37 -63,35L-46,23C-42,21 -41,23 -39,27C-36,33 -28,32 -27,26C-26,20 -24,15 -21,12Z', 'wood')
        k.lo('M-86,24L-70,29C-62,22 -52,13 -39,11C-33,10 -28,10 -20,6L-10,40L-86,50Z')
        k.hi('M-42,-9L-66,-5C-69,-4 -68,1.5 -65,1.5L-41,-3C-38,-4 -38,-9 -42,-9Z')
        k.part(poly([(-83, -11, 4), (-71, -12, 3), (-62, 35, 3), (-75, 38, 4)]), 'gun', lo=5)
        # Receiver with one fat shell in the port
        k.part(poly([(-33, -17, 7), (-26, -28, 6), (6, -28, 5), (9, 14, 5), (-27, 17, 6), (-33, 9, 6)]), 'steel', lo=8)
        k.hi('M-22,-23L0,-23L0,-19L-24,-19Z')
        k.part(box(-28, -15, 34, 20, 4), 'red', lo=5, line=2.6)
        k.on(box(-30, -17, 13, 26, 0), 'gold')
    return k


@icon('weapon-rifle')
def rifle():
    k = Icon('weapon-rifle')
    with k.at(rot=-40):
        # Barrel
        k.part(box(20, -9, 68, 12, 2), 'steel', lo=5)
        k.part(box(78, -13, 13, 20, 4), 'gun', lo=4, hi=2.4)
        # Trigger guard
        k.limb('M-26,10C-26,29 -2,29 -2,10', 6, 'steel', line=3)
        # One long piece of wood
        k.part('M46,-6C50,-4 50,8 44,11L-12,14C-22,15 -24,18 -27,25C-30,31 -39,30 -40,23L-42,19L-76,33C-81,35 -84,32 -85,28L-89,2C-89,-3 -86,-5 -82,-6L-38,-10Z', 'rust')
        k.lo('M-92,24L-46,9L-20,6L60,2L60,40L-92,50Z').hi('M-46,-4L-76,0C-79,1 -78,6 -75,6L-46,1Z')
        k.part(poly([(-93, -8, 4), (-82, -9, 3), (-75, 34, 3), (-86, 37, 4)]), 'gun', lo=4)
        # Mounts and scope, the size of a telescope
        k.part(box(-24, -22, 11, 18, 2), 'gun', line=3).part(box(14, -22, 11, 18, 2), 'gun', line=3)
        k.part(box(-34, -41, 66, 23, 4), 'steel', lo=8, hi=3.4)
        k.part(poly([(-46, -44, 4), (-32, -42, 3), (-32, -17, 3), (-46, -15, 4)]), 'gun', lo=5, hi=2.6)
        k.part(poly([(18, -41, 3), (40, -54, 4), (40, -5, 4), (18, -18, 3)]), 'gun', lo=8, hi=3)
        k.part(ell(42, -29.5, 12, 24), 'glass', lo=5)
        k.on(ell(39, -38, 4, 7), 'glass+')
    return k


@icon('weapon-launcher')
def launcher():
    k = Icon('weapon-launcher')
    with k.at(rot=-36):
        # Shoulder stock
        k.part(poly([(-72, -14, 5), (-38, -14, 3), (-38, 6, 3), (-60, 28, 6), (-74, 28, 5)]), 'steel', lo=6)
        # Grips
        k.part(poly([(-34, 10, 3), (-14, 10, 3), (-20, 46, 6), (-42, 43, 6)]), 'steel', lo=6)
        # Barrel, as fat as a bucket
        k.part(poly([(14, -21, 3), (54, -25, 3), (54, 23, 3), (14, 19, 3)]), 'green', lo=11, hi=4)
        # Drum with grenades
        k.part(poly([(-42, -24, 7), (-34, -32, 7), (14, -32, 7), (22, -24, 7), (22, 22, 7), (14, 30, 7), (-34, 30, 7), (-42, 22, 7)]), 'green', lo=11)
        k.hi('M-30,-26L6,-26L6,-20.5L-30,-20.5Z')
        k.on(box(-29, -13, 37, 10, 5), '-').on(box(-29, 3, 37, 10, 5), '-')
        # Muzzle with the next grenade
        k.part(ell(54, -1, 15, 36), 'green', hi=4)
        k.part(ell(59, -1, 12, 29), 'ink', line=0)
        k.part('M60,-19C78,-19 90,-10 90,-1C90,8 78,17 60,17C55,8 55,-10 60,-19Z', 'gold', lo=8, hi=3)
    return k


@icon('weapon-minigun')
def minigun():
    k = Icon('weapon-minigun')
    with k.at(rot=-34):
        # Handle on top
        k.limb('M-46,-28L-42,-50L-10,-50L-6,-28', 11, 'gun', hi=2.6)
        # Bundle of barrels, bright, with dark mouths
        for y in (-24, 24, 0):
            k.part(box(6, y - 12, 84, 24, 4), 'steel', lo=5)
            k.hi(box(0, y - 8, 90, 7, 0)).on(box(78, y - 7, 20, 14, 4), 'ink')
        k.part(box(46, -42, 15, 84, 5), 'gun', lo=5, hi=3)
        # Body with the motor
        k.part(poly([(-66, -20, 9), (-54, -36, 9), (8, -42, 6), (20, -34, 6), (20, 34, 6), (8, 42, 6), (-54, 30, 9), (-66, 15, 9)]), 'gun', lo=10)
        k.hi('M-53,-29L-30,-31.5L-30,-23L-56,-20Z')
        # Belt of cartridges, running into the body
        for x, y, a in ((-16, 62, 12), (-12, 34, 5), (-12, 5, 0)):
            with k.at(x, y, a):
                k.part(poly([(-26, -14, 3), (9, -14, 4), (30, 0, 5), (9, 14, 4), (-26, 14, 3)]), 'gold', lo=7, line=3)
                k.on('M8,-20L40,-20L40,20L8,20Z', 'orange').line('M8,-20L8,20', 'ink', 2.4, clip=True)
    return k


@icon('weapon-flamer')
def flamer():
    k = Icon('weapon-flamer')
    with k.at(rot=-37):
        # Flame, licking upwards
        flame(k, 60, -6, 40, .9)
        # Lance and nozzle
        k.part(box(6, -16, 30, 22, 4), 'steel', lo=8, hi=3)
        k.part(poly([(26, -18, 3), (46, -27, 4), (46, 17, 4), (26, 8, 3)]), 'gun', lo=8, hi=3)
        # Hose from the tank to the body
        k.limb('M-40,30C-72,30 -72,-10 -38,-10', 10, 'steel', line=3.4, lo=3)
        # Body
        k.part(poly([(-46, -14, 7), (-36, -26, 6), (12, -26, 6), (17, 8, 5), (-46, 8, 6)]), 'gun', lo=8)
        k.hi('M-32,-20L2,-20L2,-14.5L-35,-14.5Z')
        # Tank
        k.part(poly([(-46, 0, 14), (12, 0, 14), (20, 22, 12), (12, 44, 14), (-46, 44, 14), (-54, 22, 12)]), 'red', lo=11)
        k.hi('M-36,7L-22,7C-19,7.5 -19,13 -22,13.5L-36,13.5C-39,13 -39,7.5 -36,7Z')
        k.on(poly([(-8, 7, 3), (9, 36, 3), (-25, 36, 3)]), 'gold')
    return k


@icon('weapon-torch')
def torch():
    k = Icon('weapon-torch')
    flame(k, 25, -34, 8, 1.35)
    with k.at(rot=28):
        # Stick
        k.part(poly([(-11, -20, 2), (11, -20, 2), (10, 64, 6), (-10, 64, 6)]), 'wood', lo=7, hi=3.4)
        # Head wrapped in rags
        k.part(poly([(-24, -36, 6), (24, -36, 6), (17, 12, 6), (-17, 12, 6)]), 'bone', lo=9)
        k.line('M-26,-7L26,-19', 'ink', 3.6, clip=True)
        k.part(poly([(10, 0, 2), (22, -4, 3), (34, 17, 3), (22, 23, 3)]), 'bone', lo=4, line=3)
    return k


@icon('weapon-flaregun')
def flaregun():
    k = Icon('weapon-flaregun')
    with k.at(rot=-26):
        # Flare: a burning star
        k.part(star(8, [38, 28], 17, 0, 2, 66, -16), 'red')
        k.on(ell(66, -16, 17), 'pink+').on(ell(66, -16, 11.5), 'bone+')
        # Trigger guard
        k.limb('M-12,8C-12,32 14,32 14,8', 7, 'gun', line=3.2)
        # Grip
        k.part(poly([(-46, -8, 8), (-10, -4, 4), (-18, 24, 6), (-24, 50, 8), (-54, 46, 8), (-46, 20, 8)]), 'orange', lo=9)
        # Hammer
        k.part(poly([(-46, -30, 3), (-34, -30, 3), (-32, -14, 2), (-44, -12, 2)]), 'gun', line=3.2)
        # Barrel like a drainpipe
        k.part(box(-34, -36, 66, 42, 7), 'orange', lo=11)
        k.hi('M-24,-30L14,-30L14,-24L-24,-24Z')
        k.part(box(24, -42, 17, 54, 6), 'gun', lo=6).hi(box(28, -36, 4.5, 22, 1.5))
    return k


@icon('weapon-sprayer')
def sprayer():
    k = Icon('weapon-sprayer')
    with k.at(rot=-5):
        # Fire from the nozzle
        flame(k, 42, -34, 68, .8)
        # Bottle
        k.part('M-34,-8L-14,-8C-12,6 4,8 6,24L8,58C8,64 4,68 -2,68L-46,68C-52,68 -56,64 -56,58L-54,24C-52,8 -36,6 -34,-8Z', 'red', lo=11)
        k.hi('M-44,24C-43,18 -38,15 -36,13L-33,17C-36,20 -38,22 -38,27L-39,44L-45,44Z')
        with k.at(-20, 47, 0, .52):
            k.on(FLAME, 'gold')
        # Trigger
        k.part('M0,-26L14,-26C12,-14 18,-6 24,2C20,8 14,6 10,2C2,-6 0,-14 0,-26Z', 'gun', lo=4, line=3.2)
        # Head
        k.part(box(-37, -18, 26, 15, 3), 'steel', lo=5)
        k.part(poly([(-54, -44, 9), (-34, -52, 8), (20, -52, 4), (20, -26, 4), (-8, -24, 5), (-10, -14, 3), (-38, -14, 3), (-42, -28, 5)]), 'steel', lo=8)
        k.hi('M-40,-45L6,-46L6,-40L-42,-38Z')
        k.part(box(16, -55, 14, 32, 4), 'gold', lo=5)
    return k


@icon('weapon-molotov')
def molotov():
    k = Icon('weapon-molotov')
    with k.at(rot=22, sx=1.16, sy=1):
        flame(k, 0, -50, -18, 1.08)
        # Rag
        k.part(poly([(-11, -52, 4), (11, -52, 4), (12, -28, 3), (32, -10, 4), (19, -2, 4), (6, -24, 3), (-12, -28, 3)]), 'bone', lo=5)
        # Bottle
        k.part('M-10,-34L10,-34L11,-14C12,-4 29,0 29,16L29,58C29,64 25,67 20,67L-20,67C-25,67 -29,64 -29,58L-29,16C-29,0 -12,-4 -11,-14Z', 'green', lo=11)
        k.hi('M-21,18C-20,12 -16,10 -12,7L-9,12C-13,15 -14,16 -14,21L-14,28L-21,28Z')
        k.part(box(-14, -36, 28, 11, 4), 'green', lo=4)
        # Label
        k.part(poly([(-31, 24, 2), (31, 24, 2), (31, 56, 2), (-31, 56, 2)]), 'bone', lo=6)
        k.on('M0,25C8,34 12,38 12,43C12,56 -12,56 -12,43C-12,38 -8,34 0,25Z', 'red')
    return k


@icon('weapon-dragon')
def dragon():
    k = Icon('weapon-dragon')
    with k.at(rot=-30):
        # Ball of fire between the jaws
        flame(k, 74, 12, 42, .95, False)
        # Tank
        k.part(box(-52, 6, 48, 36, 16), 'red', lo=9)
        # Barrel with an iron band
        k.part(box(-66, -24, 72, 40, 8), 'gold', lo=12)
        k.part(box(-50, -29, 15, 50, 4), 'gun', lo=5, hi=3)
        # Mouth
        k.part(poly([(0, -10, 2), (52, -14, 2), (46, 28, 2), (4, 26, 2)]), 'blood')
        # Lower jaw
        k.part(poly([(42, 24, 1), (60, 28, 1), (57, 8, 1)]), 'bone', line=3)
        k.part(poly([(-6, 10, 6), (18, 18, 6), (62, 24, 6), (58, 40, 7), (20, 42, 9), (-4, 30, 8)]), 'gold', lo=8)
        # Horn
        k.part('M14,-36C2,-58 -22,-64 -44,-58C-32,-48 -22,-36 -14,-16Z', 'bone', lo=8)
        # Upper jaw with teeth
        k.part(poly([(48, -18, 1), (67, -19, 1), (62, 4, 1)]), 'bone', line=3)
        k.part(poly([(-18, -22, 9), (4, -48, 9), (30, -46, 8), (40, -36, 6), (58, -36, 5), (68, -44, 7), (80, -30, 8), (74, -13, 6), (32, -8, 7), (20, 14, 8), (-10, 18, 9)]), 'gold', lo=9)
        k.hi('M-7,-23L7,-41L24,-40L24,-35L10,-35L-1,-20Z')
        k.on(poly([(10, -29, 1), (36, -21, 2), (24, -11, 6), (12, -15, 5)]), 'ink').on(ell(23, -18.5, 4.4), 'red+')
    return k
