"""Conturul județelor pentru harta din /statistici/.

Sursa: Natural Earth, ne_10m_admin_1_states_provinces (domeniu public).
Rulare: python3 scripts/harta/genereaza-judete.py admin1.geojson src/data/judete.json
"""
import json, math, sys

NUME = {
    'Alba': ('alba', 'Alba'), 'Arad': ('arad', 'Arad'), 'Arges': ('arges', 'Argeș'), 'Bacau': ('bacau', 'Bacău'),
    'Bihor': ('bihor', 'Bihor'), 'Bistrita-Nasaud': ('bistrita-nasaud', 'Bistrița-Năsăud'), 'Botosani': ('botosani', 'Botoșani'),
    'Braila': ('braila', 'Brăila'), 'Brasov': ('brasov', 'Brașov'), 'Bucharest': ('bucuresti', 'București'), 'Buzau': ('buzau', 'Buzău'),
    'Calarasi': ('calarasi', 'Călărași'), 'Caras-Severin': ('caras-severin', 'Caraș-Severin'), 'Cluj': ('cluj', 'Cluj'),
    'Constanta': ('constanta', 'Constanța'), 'Covasna': ('covasna', 'Covasna'), 'Dolj': ('dolj', 'Dolj'), 'Dâmbovita': ('dambovita', 'Dâmbovița'),
    'Galati': ('galati', 'Galați'), 'Giurgiu': ('giurgiu', 'Giurgiu'), 'Gorj': ('gorj', 'Gorj'), 'Harghita': ('harghita', 'Harghita'),
    'Hunedoara': ('hunedoara', 'Hunedoara'), 'Ialomita': ('ialomita', 'Ialomița'), 'Iasi': ('iasi', 'Iași'), 'Ilfov': ('ilfov', 'Ilfov'),
    'Maramures': ('maramures', 'Maramureș'), 'Mehedinti': ('mehedinti', 'Mehedinți'), 'Mures': ('mures', 'Mureș'), 'Neamt': ('neamt', 'Neamț'),
    'Olt': ('olt', 'Olt'), 'Prahova': ('prahova', 'Prahova'), 'Salaj': ('salaj', 'Sălaj'), 'Satu Mare': ('satu-mare', 'Satu Mare'),
    'Sibiu': ('sibiu', 'Sibiu'), 'Suceava': ('suceava', 'Suceava'), 'Teleorman': ('teleorman', 'Teleorman'), 'Timis': ('timis', 'Timiș'),
    'Tulcea': ('tulcea', 'Tulcea'), 'Vaslui': ('vaslui', 'Vaslui'), 'Vrancea': ('vrancea', 'Vrancea'), 'Vâlcea': ('valcea', 'Vâlcea'),
}
LAT0 = 45.9
K = math.cos(math.radians(LAT0))
LATIME = 1000

def simplifica(p, tol):
    if len(p) < 3: return p
    a, b = p[0], p[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy) or 1e-9
    dmax, imax = 0, 0
    for i in range(1, len(p) - 1):
        d = abs(dy * p[i][0] - dx * p[i][1] + b[0] * a[1] - b[1] * a[0]) / n
        if d > dmax: dmax, imax = d, i
    if dmax <= tol: return [a, b]
    return simplifica(p[:imax + 1], tol)[:-1] + simplifica(p[imax:], tol)

src, out = sys.argv[1], sys.argv[2]
fc = json.load(open(src))
ro = [f for f in fc['features'] if f['properties'].get('iso_a2') == 'RO']
inele = []
for f in ro:
    g = f['geometry']
    poli = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    inele.append((f, [[(x * K, -y) for x, y in poli_i[0]] for poli_i in poli]))
xs = [x for _, r in inele for ring in r for x, _ in ring]; ys = [y for _, r in inele for ring in r for _, y in ring]
x0, y0, s = min(xs), min(ys), LATIME / (max(xs) - min(xs))
inaltime = round((max(ys) - y0) * s)
judete = []
for f, rings in inele:
    cod, nume = NUME[f['properties']['name']]
    parti, arii = [], []
    for ring in rings:
        pts = [((x - x0) * s, (y - y0) * s) for x, y in ring]
        tol, m = (0.8 if cod != 'bucuresti' else 0.3), len(pts) // 2  # inel închis: simplificăm cele două jumătăți
        pts = simplifica(pts[:m + 1], tol)[:-1] + simplifica(pts[m:], tol)
        if len(pts) < 4: continue
        parti.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
        a = sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts))) / 2
        cx = sum((pts[i][0] + pts[i - 1][0]) * (pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1]) for i in range(len(pts))) / (6 * a)
        cy = sum((pts[i][1] + pts[i - 1][1]) * (pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1]) for i in range(len(pts))) / (6 * a)
        arii.append((abs(a), cx, cy))
    _, cx, cy = max(arii)
    judete.append({'cod': cod, 'nume': nume, 'd': ''.join(parti), 'x': round(cx, 1), 'y': round(cy, 1)})
judete.sort(key=lambda j: j['cod'])
json.dump({'latime': LATIME, 'inaltime': inaltime, 'judete': judete}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(judete), inaltime, sum(len(j['d']) for j in judete))
