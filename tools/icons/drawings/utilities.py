"""Abilities: utilities"""
from kit import Icon, ell, poly, sweep, tube, DETAIL, icon


@icon('ability-roll')
def roll():
    k = Icon('ability-roll')
    # Motion trail: the circle that the body describes, frayed at its end
    k.part(''.join(sweep(68, 62, r, a, b, w, 3) for r, a, b, w in ((62, 196, 66, 11), (53, 187, 104, 9))), 'glass', line=3, merge=True)
    k.on(sweep(68, 62, 64, 196, 70, 6, 1.6), '+')
    # Far leg, stretched, and far arm
    k.part(tube([(54, 38, 22), (36, 25, 19), (20, 20, 15)]), 'steel-')
    k.part(poly([(4, 6, 6), (22, 9, 4), (20, 31, 4), (13, 31, 5), (1, 20, 6)]), 'rust-')
    k.part(tube([(88, 66, 13), (106, 84, 13), (118, 98, 12)]), 'blue-')
    k.part(ell(121, 103, 9), 'skin-')
    # Torso
    k.part(tube([(46, 36, 32), (60, 33, 37), (76, 42, 38), (88, 58, 32)]), 'blue')
    k.lo('M24,62C48,54 66,46 78,58C84,64 84,76 84,90L34,90Z').hi('M48,26C56,20 66,19 74,23C77,25 75,28 72,28C64,25 57,26 51,30C47,32 45,28 48,26Z')
    # Near leg, knee drawn up
    k.part('M32,24C42,20 54,26 58,36C61,46 66,56 70,64C74,74 68,86 58,87L38,87C34,84 34,74 38,70L46,69C38,60 30,46 28,34C28,29 29,26 32,24Z', 'steel')
    k.lo('M70,50C66,60 64,74 52,78L24,77L24,100L84,100Z').line('M49,70C53,70 56,69 58,66', 'ink', DETAIL)
    k.hi('M35,29C39,27 44,28 47,31C42,31 39,33 37,38C35,38 33,32 35,29Z')
    k.part(poly([(24, 65, 5), (42, 68, 4), (42, 90, 4), (32, 91, 5), (22, 80, 6)]), 'rust', lo=6)
    # Head with the bandage flying behind
    with k.at(97, 55, 36):
        k.part('M-24,-14C-34,-24 -42,-14 -54,-22L-55,-11C-44,-3 -34,-12 -24,-4Z', 'bone', lo=4, line=3)
        k.part(poly([(-26, -28, 11), (26, -28, 11), (27, 18, 10), (18, 27, 10), (-16, 27, 10), (-26, 18, 10)]), 'skin', lo=8)
        k.on('M-40,-40L40,-40L40,-12L-10,-12L-13,10L-20,14L-40,14Z', 'hair').on('M-18,-23L4,-23L2,-18L-19,-17Z', 'hair+')
        k.part('M-28,-17C-10,-14 10,-14 28,-17L28,-5C10,-2 -10,-2 -28,-5Z', 'bone', lo=4, line=3)
        k.on(ell(17, 6, 3.4, 5), 'ink', free=True).line('M10,0L23,1', 'hair-', 3.6)
        k.line('M12,18L22,17', 'ink', 3)
    # Near arm
    k.part(tube([(78, 58, 18), (87, 82, 16), (100, 106, 14)]), 'blue', lo=6)
    k.part(ell(103, 112, 10), 'skin', lo=6)
    return k
