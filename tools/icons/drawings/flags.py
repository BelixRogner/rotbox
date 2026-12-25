"""Flags of the languages, flag-<language>. Both wave the same way and have been through something: the free edge is torn."""
from kit import Icon, icon, poly

# A cloth of 120 x 84 that waves once
CLOTH = 'M4,14C24,4 42,6 62,14C82,22 100,22 124,12L118,30L126,40L116,56L124,68L122,92C100,102 82,102 62,94C42,86 24,84 4,94Z'


def band(y0, y1):
    """A stripe that follows the wave, heights count from the upper edge"""
    return (f'M-4,{18 + y0}C20,{2 + y0} 42,{6 + y0} 62,{14 + y0}C82,{22 + y0} 104,{22 + y0} 132,{8 + y0}'
            f'L132,{8 + y1}C104,{22 + y1} 82,{22 + y1} 62,{14 + y1}C42,{6 + y1} 20,{2 + y1} -4,{18 + y1}Z')


@icon('flag-de')
def german():
    k = Icon('flag-de')
    k.part(CLOTH, 'red', line=4)
    k.on(band(-20, 27), 'gun-')
    k.on(band(-20, 7), 'gun')
    k.on(band(54, 110), 'gold')
    k.on(band(72, 110), 'gold-')
    return k


@icon('flag-en')
def british():
    k = Icon('flag-en')
    k.part(CLOTH, 'blue-', line=4)
    for w, c in ((22, 'bone+'), (8, 'red')):
        h = w * .62
        k.on(poly([(-8, 6 - h), (134, 100 - h), (134, 100 + h), (-8, 6 + h)], 0), c)
        k.on(poly([(-8, 102 - h), (134, 4 - h), (134, 4 + h), (-8, 102 + h)], 0), c)
    k.on(poly([(44, -10), (80, -10), (80, 120), (44, 120)], 0), 'bone+')
    k.on(band(22, 58), 'bone+')
    k.on(poly([(52, -10), (72, -10), (72, 120), (52, 120)], 0), 'red')
    k.on(band(30, 50), 'red')
    return k
