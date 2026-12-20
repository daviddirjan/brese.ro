import json, sys, math
d = json.load(open(sys.argv[1])); out = sys.argv[2]; anim = len(sys.argv) > 3
COL = {'b': '#002B7F', 'y': '#FCD116', 'r': '#CE1126'}
w = d["w"] * 0.86
def bez(pts):
    if len(pts) == 2: return f"M{pts[0][0]:.1f} {pts[0][1]:.1f}L{pts[1][0]:.1f} {pts[1][1]:.1f}"
    s = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i-1], P[i], P[i+1], P[i+2]
        c1 = (p1[0] + (p2[0]-p0[0])/6, p1[1] + (p2[1]-p0[1])/6); c2 = (p2[0] - (p3[0]-p1[0])/6, p2[1] - (p3[1]-p1[1])/6)
        s += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return s
def L(pts): return sum(math.dist(pts[i], pts[i+1]) for i in range(len(pts)-1))
allp = [q for r in d['ridges'] for s in r for q in s['pts']]
x0 = min(p[0] for p in allp) - w; x1 = max(p[0] for p in allp) + w; y0 = min(p[1] for p in allp) - w; y1 = max(p[1] for p in allp) + w
side = max(x1 - x0, y1 - y0); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2
vb = f"{cx-side/2:.0f} {cy-side/2:.0f} {side:.0f} {side:.0f}"
# ordinea animației: de la centrul amprentei spre exterior
def centru(r): pts = [q for s in r for q in s['pts']]; return sum(math.dist(q, (cx, cy*1.05)) for q in pts) / len(pts)
# culori pe inele, din exterior: primele 3 albastre, următoarele 3 galbene, restul roșii
# (indicii sunt ai liniilor din design/amprenta.json; inelele exterioare au 1-2 bucăți)
INEL = {0: 'b', 1: 'b', 4: 'b', 6: 'b', 7: 'y', 5: 'y', 2: 'y', 9: 'y'}
for idx, r in enumerate(d['ridges']):
    for s in r: s['c'] = INEL.get(idx, 'r')
ridges = sorted(d["ridges"], key=centru)
els = []; DUR = 0.45
for i, r in enumerate(ridges):
    tot = sum(L(s['pts']) for s in r) or 1; acc = 0; start = 0.08 + i * 0.035
    # la hover: fiecare linie se depărtează de centru, cele exterioare mai mult
    pts = [q for s in r for q in s['pts']]; mx = sum(q[0] for q in pts) / len(pts) - cx; my = sum(q[1] for q in pts) / len(pts) - cy * 1.05
    n = math.hypot(mx, my) or 1; k = (i / (len(ridges) - 1)) ** 1.3 * 26
    dep = f';--x:{mx / n * k:.1f}px;--y:{my / n * k:.1f}px'
    for s in r:
        l = L(s['pts']); st = ''
        if anim:
            st = f' style="--l:{l+2:.0f};--d:{start + DUR*acc/tot:.3f}s;--t:{DUR*l/tot:.3f}s{dep}"'
        els.append(f'<path d="{bez(s["pts"])}" stroke="{COL[s["c"]]}"{st}/>'); acc += l
css = ''
if anim:
    css = ('<style>.amprenta path{stroke-dasharray:var(--l);animation:amprenta-trasare var(--t) cubic-bezier(.45,0,.35,1) var(--d) both}'
           '@keyframes amprenta-trasare{0%{stroke-dashoffset:var(--l);opacity:0}1%{opacity:1}100%{stroke-dashoffset:0;opacity:1}}'
           '@media (prefers-reduced-motion:reduce){.amprenta path{animation:none}}</style>')
cls = ' class="amprenta"' if anim else ''
svg = (f'<svg xmlns="http://www.w3.org/2000/svg"{cls} viewBox="{vb}" role="img" aria-label="brese.ro">{css}'
       f'<g fill="none" stroke-width="{w:.1f}" stroke-linecap="round" stroke-linejoin="round">{"".join(els)}</g></svg>')
open(out, 'w').write(svg); print(len(svg), 'bytes', vb)
