# Vectorizează amprenta: schelet (Zhang-Suen) -> trasee -> curbe, colorate pe benzi de culoare
import sys, json, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); W = 627
im = im.resize((W, W), Image.LANCZOS)
a = np.array(im).astype(float); rgb = a[..., :3]; al = a[..., 3]
m = al > 140
# elimină pete mici (componente < 150 px) cu un flood fill simplu
lab = np.zeros(m.shape, int); n = 0; sizes = {}
for y, x in zip(*np.nonzero(m)):
    if lab[y, x]: continue
    n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
    while st:
        cy, cx = st.pop(); c += 1
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = cy + dy, cx + dx
                if 0 <= yy < W and 0 <= xx < W and m[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; st.append((yy, xx))
    sizes[n] = c
keep = np.isin(lab, [k for k, v in sizes.items() if v >= 150]); m = keep
# grosimea: câte eroziuni până dispare
e = m.copy(); depth = np.zeros(m.shape, int); k = 0
while e.any():
    k += 1; depth[e] = k
    p = np.pad(e, 1); e = p[1:-1,1:-1] & p[:-2,1:-1] & p[2:,1:-1] & p[1:-1,:-2] & p[1:-1,2:]
# Zhang-Suen
s = m.copy().astype(np.uint8)
def nb(s):
    p = np.pad(s, 1)
    return [p[:-2,1:-1], p[:-2,2:], p[1:-1,2:], p[2:,2:], p[2:,1:-1], p[2:,:-2], p[1:-1,:-2], p[:-2,:-2]]
while True:
    ch = False
    for it in (0, 1):
        P = nb(s); B = sum(P); A = sum(((P[i] == 0) & (P[(i + 1) % 8] == 1)).astype(int) for i in range(8))
        if it == 0: c1 = P[0] * P[2] * P[4]; c2 = P[2] * P[4] * P[6]
        else: c1 = P[0] * P[2] * P[6]; c2 = P[0] * P[4] * P[6]
        d = (s == 1) & (B >= 2) & (B <= 6) & (A == 1) & (c1 == 0) & (c2 == 0)
        if d.any(): s[d] = 0; ch = True
    if not ch: break
sk = set(zip(*np.nonzero(s)))
def vec(p): y, x = p; return [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and (y + dy, x + dx) in sk]
# trasee: pornește din capete, apoi bucle rămase
used = set(); paths = []
def walk(start):
    path = [start]; used.add(start); cur = start
    while True:
        nx = [q for q in vec(cur) if q not in used]
        if not nx: break
        nx.sort(key=lambda q: abs(q[0]-cur[0]) + abs(q[1]-cur[1]))  # preferă vecinii ortogonali
        cur = nx[0]; used.add(cur); path.append(cur)
    return path
ends = [p for p in sk if len(vec(p)) == 1]
for p in sorted(ends):
    if p not in used: paths.append(walk(p))
for p in sorted(sk):
    if p not in used: paths.append(walk(p))
ridgew = 2 * np.median([depth[p] for p in sk]) - 1
paths = [p for p in paths if len(p) > ridgew * 1.2]
# culoare la fiecare punct
FLAG = {'b': (0, 43, 127), 'y': (252, 209, 22), 'r': (206, 17, 38)}
def cls(p):
    y, x = p; r = 3
    win = rgb[max(0,y-r):y+r+1, max(0,x-r):x+r+1][m[max(0,y-r):y+r+1, max(0,x-r):x+r+1]]
    c = win.mean(0) if len(win) else rgb[y, x]
    R, G, B = c
    if B > R and B > G: return 'b'
    if G > 0.55 * R: return 'y'
    return 'r'
def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float); d = b - a; L = np.hypot(*d) or 1
    dist = [abs(d[0]*(a[1]-q[1]) - d[1]*(a[0]-q[0])) / L for q in pts]
    i = int(np.argmax(dist))
    if dist[i] > eps: return rdp(pts[:i+1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]
res = []
for p in paths:
    c = [cls(q) for q in p]
    # netezește clasificarea: rulări scurte preiau culoarea vecinului
    runs = []
    for i, k in enumerate(c):
        if runs and runs[-1][0] == k: runs[-1][2] = i
        else: runs.append([k, i, i])
    changed = True
    while changed and len(runs) > 1:
        changed = False
        for j, r in enumerate(runs):
            if r[2] - r[1] < 14:
                t = runs[j-1] if j > 0 else runs[j+1]
                if j > 0: runs[j-1][2] = r[2]
                else: runs[j+1][1] = r[1]
                runs.pop(j); changed = True; break
        merged = []
        for r in runs:
            if merged and merged[-1][0] == r[0]: merged[-1][2] = r[2]
            else: merged.append(r)
        runs = merged
    segs = []
    for k, i0, i1 in runs:
        pts = [(x, y) for y, x in p[max(0, i0 - 1): i1 + 1]]
        segs.append({'c': k, 'pts': [list(map(float, q)) for q in rdp(pts, 1.1)]})
    res.append(segs)
json.dump({'w': float(ridgew), 'size': W, 'ridges': res}, open(out, 'w'))
print('ridges', len(res), 'segments', sum(len(r) for r in res), 'width', ridgew)
