"""Levels of the turret: Flame Tower, Rocket Tower, Storm Tower, Bastion"""
from kit import Icon, box, ell, flame, icon, poly, star


def tripod(k, a='gun', b='steel'):
    k.part(poly([(55, 84, 3), (75, 84, 3), (78, 118, 4), (52, 118, 4)]), a, lo=6)
    k.part(poly([(38, 78, 4), (58, 88, 4), (32, 119, 4), (8, 119, 4), (11, 108, 4)]), b)
    k.lo('M58,84L24,122L60,122Z')
    k.part(poly([(92, 78, 4), (72, 88, 4), (98, 119, 4), (122, 119, 4), (119, 108, 4)]), b)
    k.lo('M100,80L122,112L122,122L96,122L74,90L90,90Z')
    k.part(poly([(36, 70, 6), (92, 70, 6), (88, 94, 8), (42, 94, 8)]), a, lo=6)


@icon('ability-turret-2')
def flame_tower():
    k = Icon('ability-turret-2')
    tripod(k, 'gun', 'rust')
    with k.at(48, 50, -13):
        # The jet out of the nozzle
        flame(k, 54, -6, 82, 1.0)
        # Two tanks on the back
        for x in (-46, -24):
            k.part(box(x, -44, 22, 52, 10), 'red', lo=6, hi=4)
        k.part(poly([(-42, -8, 8), (22, -20, 7), (30, -10, 6), (30, 18, 7), (20, 28, 8), (-34, 28, 9)]), 'rust')
        k.lo('M-50,14L16,14L24,0L40,0L40,40L-50,40Z')
        k.part(poly([(26, -14, 3), (50, -22, 4), (50, 20, 4), (26, 12, 3)]), 'gun', lo=6, hi=3)
        k.part(ell(0, 5, 13), 'gun', line=3.4).on(ell(0, 5, 8.6), 'gold').on(ell(-2, 3, 3), 'gold+')
    return k


@icon('ability-turret-3')
def rocket_tower():
    k = Icon('ability-turret-3')
    tripod(k, 'gun', 'steel')
    with k.at(58, 46, -16):
        # Two rockets look out of the box
        for y in (-22, 12):
            k.part(poly([(36, y - 12, 3), (54, y - 12, 4), (76, y, 2), (54, y + 12, 4), (36, y + 12, 3)]), 'red', lo=6, hi=4)
            k.on(box(34, y - 14, 10, 28, 0), 'bone')
        k.part(poly([(-52, -42, 7), (40, -42, 6), (40, 32, 6), (-52, 32, 7)]), 'green')
        k.lo('M-60,18L30,18L30,-50L50,-50L50,50L-60,50Z').hi('M-42,-37L14,-37L14,-31L-42,-31Z')
        k.line('M-46,-5L36,-5', 'ink', 3.6)
        k.part(ell(-24, -5, 14), 'gun', line=3.4).on(ell(-24, -5, 8.6), 'red').on(ell(-27, -8, 3), 'red+')
        k.line('M4,-23L22,-23M4,13L22,13', 'green+', 4)
    return k


@icon('ability-turret-4')
def storm_tower():
    k = Icon('ability-turret-4')
    tripod(k, 'night', 'steel')
    # Lightning to both sides
    for s in (-1, 1):
        with k.at(64, 34, 0, s, 1):
            k.part(poly([(18, -14, 1), (44, -26, 1), (38, -8, 1), (62, -10, 1), (30, 26, 1), (36, 6, 1), (16, 8, 1)]), 'glass', line=3)
    # Coil with three rings
    k.part(box(54, 40, 20, 40, 4), 'night', lo=5)
    for y, w in ((72, 27), (60, 23), (48, 19)):
        k.part(box(64 - w, y - 5, 2 * w, 11, 5.5), 'orange', lo=4, hi=2, line=3)
    k.part(ell(64, 24, 20), 'blue', lo=8)
    k.on(ell(60, 19, 10), 'glass').on(ell(58, 16, 5), 'glass+')
    return k


@icon('ability-turret-5')
def bastion():
    k = Icon('ability-turret-5')
    # Walls instead of legs
    k.part(poly([(12, 78, 4), (116, 78, 4), (124, 118, 5), (4, 118, 5)]), 'steel')
    k.lo('M0,104L130,104L130,124L0,124Z').hi('M20,83L62,83L62,88L18,88Z')
    for x in (8, 48, 88):
        k.part(box(x, 64, 32, 24, 4), 'gun', lo=5, hi=3)
    k.part(poly([(52, 118, 0), (52, 102, 10), (76, 102, 10), (76, 118, 0)]), 'ink', line=0)
    k.on(star(4, 9, 4, 45, x=64, y=110), 'glass')
    # Rockets on the shoulders
    for x in (20, 90):
        k.part(poly([(x, 20, 4), (x + 9, 2, 2), (x + 18, 20, 4), (x + 18, 60, 3), (x, 60, 3)]), 'red', lo=5, hi=3)
        k.on(box(x - 2, 26, 24, 8, 0), 'bone')
    with k.at(64, 42):
        for x in (-19, 4):
            k.part(box(x, -46, 15, 40, 4), 'gun', lo=4, hi=3).on(box(x, -46, 15, 9, 0), 'glass')
        k.part(poly([(-30, -14, 9), (30, -14, 9), (34, 26, 7), (-34, 26, 7)]), 'gold')
        k.lo('M-40,14L20,14L24,-20L40,-20L40,40L-40,40Z').hi('M-20,-9L4,-9L4,-4L-22,-4Z')
        k.part(ell(0, 6, 14), 'gun', line=3.4).on(ell(0, 6, 9), 'glass').on(ell(-3, 3, 3.6), 'glass+')
    return k
