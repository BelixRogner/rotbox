"""Guns and fire weapons"""
from kit import Icon, box, ell, poly, icon


@icon('weapon-shotgun')
def shotgun():
    k = Icon('weapon-shotgun')
    with k.at(rot=-38):
        # Barrel over magazine tube
        k.part(box(0, -3, 63, 14, 6), 'gun', lo=6, hi=2.6)
        k.part(box(-6, -23, 78, 20, 3), 'steel')
        k.lo('M-10,-11L80,-11L80,4L-10,4Z').hi('M12,-19L50,-19L50,-15L12,-15Z')
        k.part(box(60, -27, 15, 27, 5), 'gun', lo=6, hi=3)
        # Pump
        k.part(poly([(16, -8, 4), (48, -8, 4), (53, -2, 5), (50, 17, 7), (17, 17, 7), (13, 5, 5)]), 'wood')
        k.lo('M0,10L38,10L46,5L48,-12L64,-12L64,30L0,30Z').hi('M20,-4L42,-4L42,-.5L20,-.5Z')
        k.line('M22,4L22,12M31,4L31,12M40,4L40,12', 'ink', 3)
        # Trigger guard
        k.limb('M-28,10C-30,35 -2,35 -2,10', 6.5, 'steel', line=3.2)
        k.limb('M-17,10C-17,16 -17,18 -20,21', 4, 'gun+', line=2.4)
        # Stock with a grip
        k.part('M-26,-19C-36,-19 -40,-13 -50,-11L-74,-9C-79,-8 -80,-4 -79,0L-73,31C-72,36 -67,37 -63,35L-46,23C-42,21 -41,23 -39,27C-36,33 -28,32 -27,26C-26,20 -24,15 -21,12Z', 'wood')
        k.lo('M-86,22L-70,27C-62,20 -52,10 -39,8C-33,7 -28,8 -20,4L-10,40L-86,50Z')
        k.hi('M-54,-7L-69,-5C-72,-4 -71,.5 -68,.5L-53,-2C-50,-3 -50,-7 -54,-7Z')
        # Notches, one per boss
        k.line('M-62,4L-60,13M-54,2L-52,11M-46,0L-44,9', 'wood-', 2.8)
        k.part(poly([(-83, -11, 4), (-73, -12, 3), (-64, 35, 3), (-75, 38, 4)]), 'gun', lo=5)
        # Receiver with three shells at the side
        k.part(poly([(-33, -15, 7), (-26, -26, 6), (5, -26, 4), (8, 12, 5), (-27, 15, 6), (-33, 8, 6)]), 'steel')
        k.lo('M-40,7L-2,5L2,-30L20,-30L20,30L-40,30Z').hi('M-22,-22L-2,-22L-2,-18.5L-22,-18.5Z')
        for x in (-23, -12.5, -2):
            k.part(box(x - 4.4, -13, 8.8, 21, 2.4), 'red', line=2.6)
            k.on(box(x - 5, 1, 10, 9, 0), 'gold').on(box(x - 2.6, -10, 2.2, 9, .8), 'red+')
    return k


@icon('weapon-flamer')
def flamer():
    k = Icon('weapon-flamer')
    with k.at(rot=-37):
        # Flame, licking upwards
        k.part('M52,-11C54,-23 66,-25 62,-40C72,-38 78,-31 81,-24C86,-29 87,-35 85,-41C99,-33 105,-14 99,-1C93,13 76,17 64,12C56,9 52,1 52,-11Z', 'red')
        k.on('M57,-6C60,-17 69,-19 69,-29C74,-25 77,-18 80,-14C86,-17 90,-23 90,-30C97,-17 97,-4 90,3C81,11 60,9 57,-6Z', 'orange')
        k.on('M59,-4C65,-12 73,-10 75,-17C79,-12 81,-8 85,-9C89,-4 86,2 79,5C71,8 61,4 59,-4Z', 'gold')
        k.on('M62,-3C67,-7 72,-4 76,-7C79,-4 79,-1 75,2C70,4 64,2 62,-3Z', 'gold+')
        # Foregrip: the end of a broomstick
        k.part(poly([(20, 0, 3), (32, 0, 3), (35, 24, 6), (22, 26, 6)]), 'wood', lo=6)
        # Lance and nozzle
        k.part(box(6, -15, 44, 20, 4), 'steel', lo=8, hi=3)
        k.part(poly([(39, -18, 3), (56, -24, 4), (56, 14, 4), (39, 8, 3)]), 'gun', lo=8, hi=3)
        k.line('M47,-13L47,4', 'ink', 3)
        # Hose from the tank to the body
        k.limb('M-44,28C-68,28 -68,-10 -42,-10', 9, 'steel', line=3.2, lo=3)
        k.line('M-55,19L-52,31M-64,11L-55,10M-61,-3L-53,3', 'ink', 2.2)
        # Tank
        k.part(poly([(-46, 6, 14), (8, 6, 14), (15, 25, 10), (8, 44, 14), (-46, 44, 14), (-52, 25, 10)]), 'red')
        k.lo('M-66,32L-20,34L2,30L8,0L40,0L40,60L-66,60Z').hi('M-22,12L-4,12C-1,12.5 -1,17 -4,17.5L-22,17.5C-25,17 -25,12.5 -22,12Z')
        k.part(poly([(-8, 20, 2), (2, 37, 2), (-18, 37, 2)]), 'gold', line=2.8)
        # Tape around the tank
        k.part(poly([(-38, 0, 2), (-29, 0, 2), (-28, 46.5, 2), (-37, 46.5, 2)]), 'steel', lo=4, line=3)
        # Body
        k.part(poly([(-48, -14, 7), (-38, -24, 6), (12, -24, 6), (15, 5, 5), (-36, 10, 6), (-48, 4, 6)]), 'rust')
        k.lo('M-60,1L6,-1L8,-30L30,-30L30,30L-60,30Z').hi('M-34,-19.5L-20,-19.5L-20,-15.5L-37,-15.5Z')
        k.on(ell(-38, -5, 2.6), 'ink').line('M-14,-9L-14,-2M-22,-9L-22,-2', 'ink', 3)
        # Patched with tape
        k.part(poly([(-4, -26, 2), (7, -26, 2), (9, 8, 2), (-3, 8, 2)]), 'bone', lo=4, line=3)
        k.line('M2,-21L3,3', '-', 2.2)
    return k
