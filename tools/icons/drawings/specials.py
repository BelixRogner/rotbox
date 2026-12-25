"""Abilities: specials"""
from kit import Icon, box, ell, poly, icon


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
