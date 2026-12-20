import math, sys
# Amprentă desenată din arce eliptice concentrice, cu întreruperi, deschisă jos
cx, cy = 32, 35
def arc(rx, ry, a0, a1):
    p = lambda a: (cx + rx*math.cos(math.radians(a)), cy + ry*math.sin(math.radians(a)))
    x0,y0 = p(a0); x1,y1 = p(a1); large = 1 if (a1-a0) % 360 > 180 else 0
    return f'M{x0:.2f} {y0:.2f}A{rx:.2f} {ry:.2f} 0 {large} 1 {x1:.2f} {y1:.2f}'
import os
FAV = os.environ.get('FAV') == '1'
ridges = [
  (3.2, 4.2, [(-200, 10)]),
  (7.4, 8.8, [(-215, -105), (-80, 55)]),
  (11.6, 13.4, [(160, 250), (275, 400)]),
  (15.8, 18.0, [(-200, -120), (-100, 30)]),
  (20.0, 22.6, [(175, 265), (285, 375)]),
  (24.2, 27.2, [(200, 245), (262, 330)]),
]
if FAV:
    ridges = [(4.5, 6, [(-210, 20)]), (11, 13.2, [(160, 250), (275, 395)]), (18, 21, [(-200, -112), (-95, 30)]), (25, 28, [(190, 330)])]
d = ' '.join(arc(rx, ry, a0, a1) for rx, ry, segs in ridges for a0, a1 in segs)
d += f' M{cx:.2f} {cy+1:.2f}L{cx:.2f} {cy+10:.2f}'  # nucleul amprentei
sw = float(sys.argv[1]) if len(sys.argv) > 1 else 3
B, Y, R = '#002B7F', '#FCD116', '#CE1126'
# Dungile egale, calculate pe lățimea reală a amprentei
xmax = max(rx for rx, _, _ in ridges); x0 = cx - xmax - sw/2; w = (2*xmax + sw) / 3
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="brese.ro">
<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><path d="{d}" fill="none" stroke="#fff" stroke-width="{sw}" stroke-linecap="round"/></mask></defs>
<g mask="url(#m)"><rect x="0" y="0" width="{x0+w:.2f}" height="64" fill="{B}"/><rect x="{x0+w-0.01:.2f}" y="0" width="{w+0.02:.2f}" height="64" fill="{Y}"/><rect x="{x0+2*w:.2f}" y="0" width="{64-(x0+2*w):.2f}" height="64" fill="{R}"/></g>
</svg>
'''
open(sys.argv[2] if len(sys.argv)>2 else 'logo.svg','w').write(svg)
