"""Abilities: utilities. All of them move or protect, so each one has its own kind of picture."""
from kit import Icon, blob, box, cross, ell, mul, poly, star, sweep, tube, DETAIL, LINE, icon


def head(k, x, y, a=0, s=1., mouth='M12,18L22,17', tails=True):
    """The survivor from the side, looking to the right"""
    with k.at(x, y, a, s):
        if tails:
            k.part('M-24,-14C-34,-24 -42,-14 -54,-22L-55,-11C-44,-3 -34,-12 -24,-4Z', 'bone', lo=4, line=3)
        k.part(poly([(-26, -28, 11), (26, -28, 11), (27, 18, 10), (18, 27, 10), (-16, 27, 10), (-26, 18, 10)]), 'skin', lo=8)
        k.on('M-40,-40L40,-40L40,-12L-10,-12L-13,10L-20,14L-40,14Z', 'hair').on('M-18,-23L4,-23L2,-18L-19,-17Z', 'hair+')
        k.part('M-28,-17C-10,-14 10,-14 28,-17L28,-5C10,-2 -10,-2 -28,-5Z', 'bone', lo=4, line=3)
        k.on(ell(15, 6, 4, 5.6), 'ink', free=True).line('M8,-1L23,1', 'hair-', 3.6)
        k.line(mouth, 'ink', 3)


@icon('ability-dash')
def dash():
    k = Icon('ability-dash')
    # Jet of air out of the heel
    k.part(blob([(52, 78), (40, 66), (28, 72), (18, 68), (2, 80), (16, 86), (6, 98), (22, 100), (32, 110), (46, 102), (56, 98)]), 'glass', lo=6)
    k.on(blob([(54, 84), (40, 76), (24, 82), (36, 88), (28, 95), (44, 96), (56, 94)]), 'bone+')
    k.part(tube([(40, 47, 12), (24, 48, 11), (4, 52, 5)]), 'glass', line=3).part(tube([(42, 24, 11), (32, 25, 10), (16, 28, 5)]), 'glass', line=3)
    with k.at(76, 62, -14):
        k.part('M-22,-46L18,-46C18,-26 18,-14 22,-8C32,0 50,4 52,20L52,30L-26,30C-28,10 -20,-10 -22,-46Z', 'rust')
        k.lo('M60,40L60,18C40,20 10,24 -40,18L-40,40ZM4,-60L30,-60L30,0C14,-6 8,-20 4,-60Z').hi('M-15,-34L-9,-34C-9,-18 -13,-6 -16,6L-20,6C-17,-8 -15,-20 -15,-34Z')
        k.line('M6,-18L20,-20M8,-7L22,-12M16,2L29,-4', 'bone', 5)
        k.part(poly([(-29, -54, 6), (24, -54, 6), (24, -38, 6), (-29, -38, 6)]), 'wood', lo=5)
        k.part(poly([(-31, 24, 5), (54, 24, 6), (56, 38, 6), (4, 38, 3), (0, 33, 2), (-8, 33, 2), (-12, 40, 3), (-31, 40, 5)]), 'bone', lo=5)
        # Nozzle on the heel
        k.part(poly([(-42, 2, 4), (-20, 6, 4), (-20, 22, 4), (-42, 26, 4)]), 'steel', lo=6)
    return k


@icon('ability-roll')
def roll():
    k = Icon('ability-roll')
    # Head over heels: the trail comes over his back and ends in an arrow
    k.part(sweep(62, 62, 60, 150, 292, 3, 15, 7), 'glass', line=3)
    k.part(poly([(82, -16, 3), (116, 18, 3), (72, 26, 3)]), 'glass', lo=5, line=3)
    # Round back, down to the seat
    k.part(tube([(80, 48, 32), (56, 44, 42), (38, 66, 46), (44, 94, 38)]), 'blue', lo=8, hi=5)
    head(k, 94, 66, 38, 1.08, 'M12,17L22,16', tails=False)
    # Knee pulled up to the chin, boot below
    k.part(tube([(46, 96, 30), (66, 86, 28), (78, 98, 25), (64, 112, 20)]), 'steel', lo=6)
    k.part(poly([(38, 102, 5), (62, 102, 5), (70, 124, 5), (30, 124, 8), (26, 114, 6)]), 'rust', lo=6)
    # Arm around the knee
    k.part(tube([(54, 62, 17), (58, 80, 16), (72, 93, 14)]), 'blue', lo=4)
    k.part(ell(77, 97, 9), 'skin', lo=4)
    return k


@icon('ability-ram')
def ram():
    k = Icon('ability-ram')
    k.part(star(8, [46, 36], 21, 8, x=102, y=72), 'gold').on(star(8, [31, 25], 14, 8, x=102, y=72), 'gold+')
    k.part(tube([(46, 92, 26), (34, 108, 24), (18, 108, 20)]), 'steel', lo=5)
    k.part(poly([(2, 92, 6), (18, 96, 4), (18, 120, 4), (8, 122, 5), (-2, 110, 5)]), 'rust', lo=5)
    k.part(tube([(20, 80, 40), (42, 72, 54), (62, 74, 44)]), 'blue', lo=10, hi=6)
    with k.at(76, 58, 18, 1.16):
        k.part(poly([(-26, -26, 11), (26, -26, 11), (27, 16, 9), (18, 25, 9), (-16, 25, 10), (-26, 16, 10)]), 'skin', lo=8)
        k.on(ell(17, 3, 3.8, 5), 'ink', free=True)
        k.part(poly([(8, 11, 3), (25, 10, 3), (25, 19, 3), (8, 19, 3)]), 'bone', line=2.6).line('M14,11L14,19M20,11L20,18', 'ink', 1.8)
        k.part('M-30,-4C-32,-28 -20,-36 0,-36C22,-36 32,-24 30,-6L6,-4L-2,10L-16,10C-26,10 -30,4 -30,-4Z', 'gun', lo=8, hi=5)
        # The horn
        k.part(tube([(0, -26, 22), (-22, -34, 21), (-42, -18, 19), (-42, 6, 16), (-24, 17, 12), (-12, 6, 7), (-16, -2, 3)], 3), 'bone', lo=5)
        k.line('M-10,-40L-11,-24M-28,-41L-22,-26M-47,-28L-35,-18M-51,-6L-37,-4M-46,14L-35,6M-27,22L-25,12', '-', 3.4)
    return k


@icon('ability-blink')
def blink():
    k = Icon('ability-blink')
    with k.at(38, 64, 4):
        k.part(ell(0, 0, 38, 60), 'violet', lo=7, hi=6)
        k.part(ell(3, 0, 25, 46), 'violet-', solid=False)
        k.on(sweep(3, 0, 19, 70, 300, 8, 3, 6), 'violet+').on(sweep(3, 0, 36, 130, 225, 7, 3, 6), 'violet+')
    k.part(tube([(48, 88, 24), (70, 98, 22), (74, 112, 17)]), 'steel', lo=6)
    k.part(poly([(64, 108, 5), (82, 106, 5), (100, 114, 6), (100, 124, 4), (64, 124, 5)]), 'rust', lo=5)
    k.part(tube([(44, 80, 34), (58, 76, 36), (72, 78, 32)]), 'blue', lo=7)
    head(k, 78, 42, -4, 1.08, 'M11,16C15,20 20,20 23,15', tails=False)
    k.part(tube([(66, 78, 17), (86, 86, 15), (104, 78, 14)]), 'blue', lo=5)
    k.part(ell(111, 75, 9.5), 'skin', lo=5)
    return k


@icon('ability-vanish')
def vanish():
    k = Icon('ability-vanish')
    # What is left of him: a dashed line, a bandage and a look
    k.part('M22,124L24,104C28,94 36,92 42,90C24,86 20,74 20,58L20,34C20,16 32,8 62,8C92,8 104,16 104,34L104,58C104,74 100,86 82,90C90,92 98,94 101,104L104,124Z', 'gun-', line=9)
    k.line('M22,124L24,106C27,98 32,95 38,92M24,79C20,72 20,66 20,56M20,40C20,24 26,15 38,11M54,8L74,8M90,12C100,17 104,26 104,40M104,56C104,66 104,72 100,79M86,92C93,95 98,98 101,106L104,124M44,124L82,124', 'glass', 7)
    for x in (46, 76):
        k.part(ell(x, 61, 9, 11), 'bone+', line=3)
        k.on(ell(x + 3, 62, 4.6, 6), 'ink')
    with k.at(62, 36, -4):
        k.part('M44,-6C56,-14 60,-2 74,-8L72,6C60,10 54,2 44,6Z', 'bone', lo=4)
        k.part('M-48,-10C-20,-5 20,-5 48,-10L48,8C20,13 -20,13 -48,8Z', 'bone', lo=6)
        k.on('M-34,-14C-35,-2 -31,2 -28,2C-25,2 -26,-2 -22,-2C-19,-2 -20,7 -16,7C-12,7 -14,-2 -10,-4L-8,-14Z', 'red')
    return k


@icon('ability-bash')
def bash():
    k = Icon('ability-bash')
    # The one who was in the way
    k.part(star(9, [57, 47], 32, 14, x=78, y=52), 'gold').on(star(9, [45, 37], 26, 14, x=78, y=52), 'gold+')
    with k.at(97, 57, 24, 1.12):
        k.part(poly([(-28, -28, 10), (26, -28, 11), (27, 16, 9), (18, 27, 9), (-28, 27, 10)]), 'zombie', lo=8)
        k.line('M3,-11L14,0M14,-11L3,0', 'ink', 4.6)
        k.part('M0,10L22,8L21,20L2,21Z', 'blood', line=3).on('M4,8L11,8L8,15ZM14,8L21,8L18,15Z', 'bone+')
    # Shield, slightly turned, with the whole man behind it. Steel and red, or it would be the kite shield again
    k.part(tube([(4, 92, 20), (24, 82, 22), (44, 72, 20)]), 'blue', lo=6)
    with k.at(44, 66, 10):
        k.part('M-30,-46C-14,-46 4,-50 16,-58C24,-50 30,-46 34,-44C38,-6 32,30 4,56C-20,38 -34,2 -30,-46Z', 'steel', lo=5, hi=4)
        k.part('M-21,-37C-8,-38 6,-41 16,-47C20,-42 24,-39 26,-37C28,-6 22,22 3,43C-14,26 -23,-4 -21,-37Z', 'red', line=3)
        k.lo('M8,-60L40,-60L40,60L0,60C10,20 12,-20 8,-60Z')
        k.part(ell(4, -7, 14, 15), 'steel', lo=5, hi=3)
    return k


@icon('ability-wall')
def wall():
    k = Icon('ability-wall')
    with k.at(64, 66, -3):
        # Somebody wants over it
        k.part(poly([(6, -70, 11), (50, -70, 11), (50, -10), (6, -10)]), 'zombie', lo=6)
        k.on('M0,-80L60,-80L60,-60L40,-62L34,-56L26,-62L16,-57L0,-62Z', 'zombie-')
        for x in (18, 38):
            k.part(ell(x, -46, 8, 9), 'bone+', line=3)
            k.on(ell(x - 2, -44, 3.6, 4.4), 'ink')
        k.part(box(-62, -30, 124, 74, 4), 'bone-')
        for row, cuts in enumerate(((-62, -20, 22, 62), (-62, -41, 1, 43, 62), (-62, -20, 22, 62))):
            y = -30 + row * 25
            for i in range(len(cuts) - 1):
                c = 'rust' if (row + i) % 3 == 1 else 'red'
                k.part(box(cuts[i], y, cuts[i + 1] - cuts[i], 25, 4), c, lo=5, hi=4, line=4.4)
        for x in (-10, 0, 54):
            k.part(box(x - 5.5, -38, 11, 21, 5), 'zombie', lo=3, line=3)
    return k


@icon('ability-wraith')
def wraith():
    k = Icon('ability-wraith')
    robe = 'M70,4C96,2 112,24 110,52C110,64 104,76 100,90C94,108 66,120 46,116C30,114 18,118 4,126C6,112 10,104 18,98C12,98 8,100 2,104C4,86 18,76 28,64C34,54 34,40 38,28C44,12 56,5 70,4Z'
    k.part(robe, 'violet', lo=9, hi=6)
    k.line('M40,82C34,94 28,102 18,108M62,90C58,100 48,106 38,107', '-', 4)
    k.part('M76,18C94,18 102,36 100,52C98,66 88,74 76,72C62,70 54,58 56,42C57,28 64,18 76,18Z', 'violet-')
    # Skull in the dark of the hood
    k.part('M80,28C92,28 98,38 97,48C96,54 94,56 94,60L92,68L74,68L73,62C66,60 63,54 63,46C63,34 70,28 80,28Z', 'bone', lo=4, line=3)
    k.on(ell(73, 48, 6, 7.4), 'ink', free=True).on(ell(89, 48, 5, 7.4), 'ink', free=True)
    k.on(ell(74, 49, 3.2, 4), 'soul', free=True).on(ell(89.5, 49, 3, 4), 'soul', free=True)
    k.line('M79,62L79,68M86,62L86,68', 'ink', 2.4)
    # Hand of bones reaching out of a wide sleeve
    for d in ([(98, 84, 11), (112, 76, 9), (120, 66, 8)], [(98, 88, 11), (114, 86, 9), (125, 82, 8)], [(98, 92, 11), (112, 97, 9), (120, 98, 8)]):
        k.part(tube(d), 'bone', line=3)
    k.part('M52,80C64,78 82,76 98,68C106,78 106,96 100,108C86,102 70,102 58,98C50,94 48,84 52,80Z', 'violet', lo=7, hi=4)
    return k


@icon('ability-hop')
def hop():
    k = Icon('ability-hop')
    # The way over the wall
    k.part(sweep(64, 92, 78, 186, 262, 3, 13, 6), 'glass', line=3)
    # A piece of wall, seen from the side
    k.part(poly([(34, 74, 3), (94, 74, 3), (94, 128, 3), (34, 128, 3)]), 'rust', lo=7, hi=4)
    k.line('M34,92L94,92M34,110L94,110M64,76L64,92M48,92L48,110M80,92L80,110M64,110L64,127', 'bone-', 4, clip=True)
    # Legs pulled up, boots ahead
    k.part(tube([(66, 50, 26), (88, 58, 22), (104, 50, 18)]), 'blue', lo=5)
    k.part(poly([(98, 36, 5), (112, 38, 4), (112, 50, 4), (126, 56, 6), (122, 68, 5), (96, 62, 4)]), 'rust', lo=5)
    # Orange vest
    k.part(tube([(56, 26, 30), (64, 50, 32)]), 'gold', lo=6, hi=4)
    k.line('M42,36L76,28', 'bone+', 5, clip=True)
    k.part(tube([(60, 32, 14), (78, 38, 12), (94, 26, 10)]), 'gold', lo=3)
    k.part(ell(96, 24, 8), 'skin', lo=3)
    # Hard hat on a head that looks ahead
    with k.at(62, 12, 8, .72):
        k.part(poly([(-22, -20, 10), (24, -20, 10), (25, 16, 9), (16, 24, 9), (-14, 24, 9), (-22, 14, 9)]), 'skin', lo=7)
        k.on(ell(14, 4, 4, 5.6), 'ink', free=True)
        k.line('M10,16L20,15', 'ink', 3)
        k.part('M-29,-8C-30,-40 28,-42 28,-10L38,-8L38,-1L-29,-1Z', 'bone+', lo=6)
    return k


@icon('ability-leap')
def leap():
    k = Icon('ability-leap')
    # Seen from where he was: soles first, away from the spikes
    for m in (-1, 1):
        with k.at(64, 0, 0, m):
            k.part(tube([(18, 56, 20), (42, 46, 18), (52, 26, 16)], 1), 'blue')
            k.part(ell(54, 17, 11.5), 'skin')
    k.part(poly([(40, 48, 8), (88, 48, 8), (84, 92, 8), (44, 92, 8)]), 'blue')
    with k.at(64, 32, -5):
        k.part(poly([(-30, -29, 11), (30, -29, 11), (30, 18, 10), (21, 29, 10), (-21, 29, 10), (-30, 18, 10)]), 'skin', lo=7)
        k.on('M-40,-40L40,-40L40,-10L-40,-10Z', 'hair').on('M-20,-24L4,-24L2,-19L-21,-18Z', 'hair+')
        k.part('M-32,-17C-10,-13 10,-13 32,-17L32,-5C10,-1 -10,-1 -32,-5Z', 'bone', lo=4, line=3)
        for x in (-11, 11):
            k.on(ell(x, 7, 4.6, 6.4), 'ink', free=True)
        k.part(ell(0, 20, 7, 5), 'blood', line=3)
    for m in (-1, 1):
        with k.at(64, 0, 0, m):
            k.part(tube([(12, 84, 22), (30, 80, 23)], 1), 'steel')
            with k.at(32, 90, 16):
                k.part('M-3,-29C11,-31 20,-19 19,-6C18,4 13,8 13,14C14,28 8,32 0,32C-8,32 -13,28 -12,14C-12,8 -18,2 -18,-8C-18,-20 -13,-28 -3,-29Z', 'rust', lo=5)
                k.line('M-8,-12L9,-12M-5,19L6,19', '-', 6)
    for x, y, a, s in ((64, 134, 4, 1.), (18, 138, -8, .85), (110, 138, 8, .85)):
        with k.at(x, y, a, s):
            k.part(poly([(0, -30, 1), (10, -5, 2), (26, 14, 1), (-26, 14, 1), (-10, -5, 2)]), 'steel+').on('M1,-40L40,-40L40,20L8,20Z', 'steel')
    return k


@icon('ability-firedash')
def firedash():
    k = Icon('ability-firedash')
    flame = 'M-30,22C-36,2 -26,-8 -28,-26C-18,-22 -14,-16 -12,-10C-12,-30 -4,-42 8,-54C8,-40 14,-34 18,-24C22,-28 23,-32 23,-38C34,-22 36,0 31,18C27,38 14,46 0,46C-15,46 -26,38 -30,22Z'
    core = 'M-23,22C-27,6 -21,-4 -21,-12C-16,-10 -12,-6 -10,-2C-9,-18 -2,-28 6,-37C8,-24 14,-14 19,-8C27,6 26,20 21,30C13,43 -15,42 -23,22Z'
    for x, y, s in ((34, 78, .92), (88, 56, 1.12)):
        with k.at(x, y, 10, s):
            k.part(flame, 'orange', lo=6)
            k.on(core, 'gold')
            with k.at(0, 13, 8, 1.12):
                # Boot print
                k.on('M-3,-25C8,-27 15,-16 14,-6C13,2 10,5 9,10L-9,10C-13,2 -15,-4 -14,-12C-13,-19 -9,-24 -3,-25Z', 'ink').on(box(-9, 14, 18, 13, 5), 'ink')
                k.line('M-6,-11L6,-13M-6,0L6,-2', 'gold', 3.6)
    return k


def bat(k, x, y, a, s, big=False):
    line = LINE if big else 3
    with k.at(x, y, a, s):
        for side in (-1, 1):
            with k.at(0, 0, 0, side):
                k.part('M6,-2C16,-10 22,-24 26,-46C46,-42 60,-20 62,14C54,4 48,4 42,14C38,4 30,6 26,18C22,10 14,10 6,16Z', 'red', lo=7 if big else 0, line=line)
                if big:
                    k.line('M29,-37C33,-22 38,-6 41,6', '-', 4, clip=True)
        k.part('M-19,-20L-19,-42L-6,-29L6,-29L19,-42L19,-20C24,-4 18,16 0,25C-18,16 -24,-4 -19,-20Z', 'gun', lo=5 if big else 0, hi=3 if big else 0, line=line)
        for side in (-1, 1):
            k.on(f'M{side * 2},-9L{side * 17},-19C{side * 19},-4 {side * 6},2 {side * 2},-9Z', 'gold+' if big else 'gold', free=True)
        if big:
            k.on('M-9,5L9,5L6.5,15L3,8L-3,8L-6.5,15Z', 'bone+', free=True)


@icon('ability-bats')
def bats():
    k = Icon('ability-bats')
    bat(k, 26, 26, -18, .6)
    bat(k, 100, 22, 16, .52)
    bat(k, 64, 88, -6, 1.02, True)
    return k


@icon('ability-medpack')
def medpack():
    k = Icon('ability-medpack')
    # The place where it helps
    k.part(ell(64, 104, 60, 22), 'green', lo=4, hi=3)
    k.part(ell(64, 104, 42, 12.5), 'green-', solid=False, line=3)
    # Dropped: a soft pack, tilted. Red, because the first aid kit of the shop is white
    with k.at(64, 56, -14):
        k.limb('M-13,-34C-13,-50 13,-50 13,-34', 9, 'gun', hi=2.6)
        k.part(poly([(-42, -32, 12), (42, -32, 12), (46, 34, 14), (-46, 34, 14)]), 'red', lo=9, hi=4)
        k.part(cross(0, 1, 25, 9), 'bone+', lo=4, line=3)
    return k
