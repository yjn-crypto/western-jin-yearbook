#!/usr/bin/env python3
"""Build the Western and Eastern Jin registration geometry dictionaries and dated membership indices.

Requires Python 3.10+, Shapely 2 and Node.js 18+. QGIS's Python with Shapely is sufficient.
Example from the repository root:
  python3 scripts/build-jin-atlas-registration.py --atlas-outputs /data/六朝年表/outputs \
      --early-outputs /data/原图配准/outputs

--atlas-outputs contains the unmodified final working directories:
  jin-281-county-atlas-20261024, jin-289-fief-dudu-yecheng-20261114,
  jin-308-dudu-smooth-20261114, eastern-jin-351-yangxu-revision-20261025.
--early-outputs contains gis/jun_guo_territories.geojson (281) and 东晋382年/gis/.
The 304 anchor uses this repository's reviewed 304 three-basemap annual GIS.
Pass --output to write a separate copy. No source directory is modified.
"""
import argparse
import collections
import gzip
import hashlib
import json
import math
import re
import statistics
import subprocess
import tempfile
from pathlib import Path

from shapely import make_valid, to_geojson, union_all
from shapely.geometry import mapping, shape

REPO = Path(__file__).resolve().parents[1]


def read(f):
    f = Path(f)
    return json.loads(gzip.open(f, 'rb').read() if f.suffix == '.gz' else f.read_bytes())


def compact(x): return json.dumps(x, ensure_ascii=False, separators=(',', ':'))
def writ(f, x): Path(f).write_text(compact(x) + '\n')
def ids(x): return tuple(sorted(x))
def h(x): return hashlib.sha256(x.encode()).hexdigest()[:18]
def norm(name): return re.sub(r'[县縣郡國国州尹]$', '', name or '').strip(' ?？')


def km(a, b):
    lo, la = a
    xo, xa = b
    s = math.sin(math.radians(xa - la) / 2)**2 + math.cos(math.radians(la)) * \
        math.cos(math.radians(xa)) * math.sin(math.radians(xo - lo) / 2)**2
    return 12742 * math.asin(min(1, math.sqrt(s)))


def fix(g):
    if not g.is_valid:
        g = make_valid(g)
    return g


def poly(g):
    if g.geom_type in ('Polygon', 'MultiPolygon'):
        return g
    polys = [x for x in getattr(g, 'geoms', []) if x.geom_type in ('Polygon', 'MultiPolygon')]
    return union_all(polys) if polys else None


L = {
    'county_seats': 'county',
    'state_seats': 'state',
    'prefecture_seats': 'prefecture',
    'prefecture_areas': 'prefecture'}


def get_ranges(p):
    return (p.get('valid_from') or p.get('source_begin') or p.get('coordinate_source_begin') or p.get('coordinate_begin'), p.get(
        'valid_through') or p.get('source_end') or p.get('coordinate_source_end') or p.get('coordinate_end'))


def eligible_period(period, year):
    a, b = period
    return (not a or a <= year) and (not b or year <= b)


def clean_source(s):
    return 'CHGIS' if 'CHGIS' in s else '原圖定位'


class Store:
    def __init__(self):
        self.key = {}
        self.geometry = []
        self.keygeom = {}
        self.seen = {}
        self.rows = []
        self.spans = collections.defaultdict(list)
        self.sources = {}
        self.stats = {}
        self.geopolys = {}
        self.statecache = {}

    def geo(self, geom, alias=None):
        if alias and alias in self.keygeom:
            return self.keygeom[alias]
        inp = geom if isinstance(geom, dict) else mapping(geom)
        if inp['type'] == 'Point':
            g = {'type': 'Point', 'coordinates': [round(z, 6) for z in inp['coordinates']]}
        else:
            s = fix(shape(inp))
            q = poly(s)
            if q is None or q.is_empty:
                return None
            q = q.simplify(.002, preserve_topology=True)
            g = json.loads(to_geojson(q))
            g['coordinates'] = roundcoords(g['coordinates'])
            s = poly(fix(shape(g)))
            if s is None or s.is_empty:
                return None
            if not shape(g).is_valid:
                g = json.loads(to_geojson(s))
                g['coordinates'] = roundcoords(g['coordinates'])
        key = h(compact(g))
        i = self.key.get(key)
        if i is None:
            i = len(self.geometry)
            self.geometry.append(g)
            self.key[key] = i
        if alias:
            self.keygeom[alias] = i
        return i

    def add(self, year, geom, level, role, id, name, pa, status, source, reference_year, color=None):
        if geom is None:
            return
        row = (geom, level, role, id, name, pa, status, source, reference_year, color or '')
        i = self.seen.get(row)
        if i is None:
            i = len(self.rows)
            self.rows.append(row)
            self.seen[row] = i
        runs = self.spans[i]
        if runs and runs[-1][1] == year:
            return
        if runs and runs[-1][1] == year - 1:
            runs[-1][1] = year
        else:
            runs.append([year, year])

    def combine(self, indices):
        ids = tuple(sorted(set(indices)))
        if not ids:
            return None
        if len(ids) == 1:
            return ids[0]
        if ids not in self.statecache:
            geos = [self.geopolys.setdefault(i, None) for i in ids]
            for k, i in enumerate(ids):
                if geos[k] is None:
                    geos[k] = self.geopolys[i] = fix(shape(self.geometry[i]))
            # Snap rounded display polygons to a common precision before union.
            g = poly(fix(union_all(geos, grid_size=.0001)))
            self.statecache[ids] = self.geo(g) if g is not None else None
        return self.statecache[ids]

    def save(self, slug):
        cur = dest / f'{slug}-geometry.json.gz'
        cur.write_bytes(gzip.compress(compact([packgeo(g)
                        for g in self.geometry]).encode(), compresslevel=9, mtime=0))
        writ(dest / f'{slug}-years.json',
             {'rows': [[*v,
                        self.spans[i]] for i,
              v in enumerate(self.rows)],
              'sources': self.sources,
              'counts': self.stats})


def packgeo(g):
    def ring(coords):
        x = y = 0
        res = []
        for lo, la in coords:
            a, b = round(lo * 100000), round(la * 100000)
            res.extend([a - x, b - y])
            x, y = a, b
        return res
    if g['type'] == 'Point':
        return ['p', g['coordinates']]
    if g['type'] == 'Polygon':
        return ['a', [ring(r) for r in g['coordinates']]]
    return ['m', [[ring(r) for r in p] for p in g['coordinates']]]


def roundcoords(coords):
    if not coords:
        return []
    if isinstance(coords[0], (int, float)):
        return [round(v, 5) for v in coords]
    return [roundcoords(c) for c in coords]


def annual_context(entities):
    # index stable interval signatures; prefectural geometry can be carried
    # only within an unbroken unchanged membership phase
    out = {}
    for year, types in entities.items():
        for level, rows in types.items():
            for key, r in rows.items():
                sig = (
                    r['id'], r['pa'], r['name'], tuple(
                        r.get(
                            'children', ())), r.get('seat'), r.get('phase'), r.get(
                        'qiao', False))
                prev = out.get((year - 1, level, key))
                start = prev[1] if prev and prev[0] == sig else year
                out[year, level, key] = (sig, start)
    return out


def phase(ctx, y, a, l, key):
    cur = ctx.get((max(y, a), l, key))
    return bool(cur and cur[1] <= min(y, a))


def summaries(vals):
    return {'n': len(vals), 'median_km': round(statistics.median(vals), 3) if vals else None,
            'p95_km': round(sorted(vals)[int(.95 * (len(vals) - 1))], 3) if vals else None}


def prepare_west():
    base = read(w / 'west-years.json')
    base = {int(k): v for k, v in base.items()}
    geometry = read(w / 'west-geos.json')
    rows = read(REPO / 'data/jin-reviewed-annual-rows.json')['years']
    es = {}
    for k in rows:
        yr = int(k)
        sc = {}
        pr = {}
        co = {}
        for p in yr_rows(yr, rows):
            sid = p['state_id']
            sc.setdefault(sid, {'id': sid, 'pa': '', 'name': p['state_name'], 'children': []})[
                'children'].append(p['id'])
            pr[p['id']] = {'id': p['id'], 'pa': sid, 'name': p['name'],
                           'children': ids(c['id'] for c in p['counties'])}
            for c in p['counties']:
                co[(p['id'], c['id'])] = {'id': c['id'], 'pa': p['id'], 'name': c['name']}
        for s in sc.values():
            s['children'] = ids(s['children'])
        es[yr] = {'state': sc, 'prefecture': pr, 'county': co}

    def candidate(layer, p):
        id = p.get('entity_id')
        lev = L.get(layer)
        if layer == 'supplementary_county_points':
            lev = 'county'
        if layer == '':
            lev = 'county'
            id = p.get('county_id')
        return lev, (p.get('prefecture_id'), id) if lev == 'county' else id
    anchors = {}
    for a in [281, 289, 304, 308]:
        aa = {'seats': {}, 'areas': {}, 'state': {}}
        if a == 304:
            for layer, id, n, st, pa, g, col, source, lo, hi, members in base[a]:
                if layer in L:
                    key = (pa, id) if layer == 'county_seats' else id
                    if layer == 'prefecture_areas':
                        aa['areas'][id] = geometry[g]
                    else:
                        aa['seats'][L[layer], key] = (geometry[g], (lo, hi), clean_source(source))
        else:
            f = read(next(source_dirs[a].glob('*.geojson')))['features']
            for feat in f:
                g = feat.get('geometry')
                p = feat['properties']
                layer = p.get('layer', '')
                if not g or p.get('is_reference') or p.get('excluded'):
                    continue
                if layer == 'prefecture_areas':
                    aa['areas'][p['entity_id']] = g
                    continue
                if layer not in ('', 'county_seats', 'prefecture_seats',
                                 'state_seats', 'supplementary_county_points'):
                    continue
                lev, key = candidate(layer, p)
                if key not in es[a][lev]:
                    continue
                if layer == '' and p.get('location_status') not in ['同年CHGIS原点', 'CHGIS V5同年源点（旧版参照）', '原图符号配准']:
                    continue
                if layer == 'supplementary_county_points' and p.get(f'point_is_{a}_seat') is not True:
                    continue
                if layer == 'supplementary_county_points' and p.get('source_method') not in [
                        'date-valid-chgis', 'tan281-seat-symbol', 'tan262-seat-symbol', 'current-map-shared-seat']:
                    continue
                source = p.get('source_method') or p.get('location_status') or p.get('source', '')
                aa['seats'][lev, key] = (g, get_ranges(p), 'CHGIS' if 'chgis' in source.lower() else '原圖治所符號')
            if a == 281:
                shapes = {p['properties']['unit_id']: p['geometry']
                          for p in read(a281 / 'jun_guo_territories.geojson')['features']}
                for f in read(REPO / 'data/jin-maps/three-basemap-annual/281.json')['features']:
                    p = f['properties']
                    ss = p.get('geometry_sources', [])
                    if p.get('layer') == 'prefecture_areas' and len(ss) == 1 and ss[0].get(
                            'geometry_status') == 'source_compartment_retained':
                        m = re.fullmatch(r'tan281-(\d+)', ss[0].get('source_id', ''))
                        if m and int(m[1]) in shapes:
                            aa['areas'][p['entity_id']] = shapes[int(m[1])]
        anchors[a] = aa
    return base, geometry, es, anchors


def yr_rows(y, rows):
    return [p for p in rows[str(y)] if p.get('administrative_count', True)
            and not p.get('transfer_origin_grouping')]


def prepare_east():
    raw = read(w / 'east-rows.json')
    base = {}
    es = {}
    geometry = read(REPO / 'data/eastern-jin-maps/geometries.json.gz')['geometries']
    for syear, d in raw.items():
        yr = int(syear)
        ent = {'state': {}, 'prefecture': {}, 'county': {}}

        def entadd(p, level, par, children=()):
            if not p.get('main_display', True) or p.get('suspended'):
                return
            if not p.get('map_eligible', True):
                return
            ent[level][p['id']] = {'id': p['id'],
                                   'pa': par,
                                   'name': p['name'],
                                   'children': ids(x['id'] for x in children),
                                   'qiao': p.get('qiao',
                                                 False),
                                   'seat': (p.get('seat') or {}).get('raw'),
                                   'phase': p.get('phase_id')}
        for s in d['states']:
            ps = s.get('prefectures') or []
            entadd(s, 'state', '', ps)
            for p in ps:
                cs = p.get('counties') or []
                entadd(p, 'prefecture', s['id'], cs)
                for c in cs:
                    entadd(c, 'county', p['id'])
            for c in s.get('direct_counties') or []:
                entadd(c, 'county', s['id'])
        es[yr] = ent
        annual = read(REPO / f'data/eastern-jin-maps/annual/{yr}.json')
        arr = []
        for f in annual['features']:
            p = f['properties']
            layer = p.get('layer')
            id = p.get('entity_id')
            g = f.get('geometry_id')
            if layer == 'regime_areas':
                if p.get('is_jin') and g:
                    arr.append([layer, None, p['name'], '', '', g, '', '', None, None, []])
                continue
            if layer not in L or not g or id not in ent[L[layer]]:
                continue
            if ent[L[layer]][id].get('qiao') and layer == 'prefecture_areas':
                continue
            arr.append([layer, id, p['name'], p.get('state_id', ''), p.get('prefecture_id', ''), g, '', p.get(
                'source', ''), p.get('coordinate_source_begin'), p.get('coordinate_source_end'), []])
        base[yr] = arr
    del raw
    anchors = {}
    for a in [351, 382]:
        aa = {'seats': {}, 'areas': {}, 'state': {}}
        if a == 351:
            for f in read(source_dirs[351] / 'gis/地图一_州郡县治所.geojson')['features']:
                g = f.get('geometry')
                p = f['properties']
                layer = p['layer']
                if not g or p.get('qiao'):
                    continue
                if layer == 'commandery_areas':
                    keys = p.get('web_entity_ids', [])
                    if len(keys) == 1 and keys[0] in es[a]['prefecture'] and not es[a]['prefecture'][keys[0]].get(
                            'qiao') and p.get('state_assignment_confidence') == 'web_affiliation_reference':
                        if keys[0] in aa['areas']:
                            aa['areas'][keys[0]] = mapping(
                                union_all([fix(shape(g)), fix(shape(aa['areas'][keys[0]]))]))
                        else:
                            aa['areas'][keys[0]] = g
                elif layer in ('state_seats', 'prefecture_seats', 'county_seats') and p.get('entity_id') in es[a][L[layer]]:
                    # Independent ancient symbols and time-valid CHGIS points; exclude other class anchors.
                    method = p.get('coordinate_method')
                    if p.get('coordinate_role') != 'administrative_seat' and method != 'source_image_independent_symbol':
                        continue
                    aa['seats'][L[layer], p['entity_id']] = (
                        g, (None, None) if method == 'source_image_independent_symbol' else get_ranges(p), clean_source(p.get('source', '')))
        else:
            for file, lev in [('commandery_seats', 'prefecture'),
                              ('state_seats', 'state'), ('zhou_territories', 'state')]:
                for f in read(a382 / 'gis' / f'{file}.geojson')['features']:
                    g = f.get('geometry')
                    p = f['properties']
                    if not g or p.get('is_emigrant') or p.get('polity') != '东晋' or p.get('role') == 'reference':
                        continue
                    subset = []
                    for key, z in es[a][lev].items():
                        if z.get('qiao') or norm(z['name']) != norm(p.get('name')):
                            continue
                        if lev == 'prefecture' and norm(es[a]['state'].get(
                                z['pa'], {}).get('name')) != norm(p.get('state')):
                            continue
                        subset.append(key)
                    if len(subset) != 1:
                        continue
                    key = subset[0]
                    if file == 'zhou_territories':
                        aa['state'][key] = g
                    elif p.get('seat_status') == 'source_symbol':
                        aa['seats'][lev, key] = (g, (None, None), '原圖治所符號')
        anchors[a] = aa
    return base, geometry, es, anchors


def build(slug, data):
    base, geos, es, anchors = data
    west = slug == 'western-jin'
    ctx = annual_context(es)
    s = Store()
    stats = {}
    sums = {a: [] for a in anchors}
    examples = []
    seen = {}
    for y in base:
        census = {}
        fiefs = {}
        for layer, id, n, st, pa, g, col, source, lo, hi, members in base[y]:
            if layer == 'kingdom_areas':
                for m in members:
                    fiefs[m] = col
                continue
            if layer not in L:
                continue
            k = (pa, id) if west and layer == 'county_seats' else id
            census[layer, k] = (g, source, lo, hi, n, st, pa, col)
        seen[y] = (census, fiefs)
    # If a county lacks explicit date bounds in the 289 export, recover its
    # bounds from the same CHGIS source ID in 281/308 where available.
    for a, v in anchors.items():
        for k, (g, period, typ) in v['seats'].items():
            if typ == 'CHGIS' and not any(period):
                for o, other in anchors.items():
                    if o == a or k not in other['seats']:
                        continue
                    gg, pp, tp = other['seats'][k]
                    if tp == 'CHGIS' and any(pp) and km(g['coordinates'], gg['coordinates']) < .002:
                        v['seats'][k] = (g, pp, typ)
                        break
    for y in sorted(base):
        areas = {}
        count = collections.Counter()
        refsource = collections.Counter()
        ordered = sorted(anchors, key=lambda a: (abs(y - a), a))
        ent = es[y]
        census, fiefs = seen[y]
        # Keep bounds local to the nearest primary reference period. A secondary
        # anchor can provide a date-valid point.
        near = ordered[0]

        def save(gi, l, role, key, obj, status, source, ay=None, color=None):
            s.add(y, gi, l, role, obj['id'], obj['name'], obj['pa'], status, source, ay, color)
        for key, r in ent['prefecture'].items():
            old = census.get(('prefecture_areas', key))
            used = None
            gi = None
            for a in ordered[:1]:
                if key not in anchors[a]['areas'] or not phase(ctx, y, a, 'prefecture', key):
                    continue
                ab = seen[a][0].get(('prefecture_areas', key))
                # Never replace a new annual map component, including an explicitly
                # revised shape, from an older phase.
                if old and ab and old[0] != ab[0] and y != a:
                    continue
                if not west and old and old[1].startswith('CHGIS') and y != a:
                    continue
                gi = s.geo(anchors[a]['areas'][key], f'A{a}:p:{key}')
                used = a
                break
            if gi is None and old:
                gi = s.geo(geos[old[0]], 'B' + old[0])
            if gi is None:
                continue
            areas[key] = gi
            count['prefecture_areas'] += 1
            if used is not None:
                count['anchor_areas'] += 1
                refsource[used] += 1
            # Entity/year and membership are current; neighboring source outlines remain explicitly reconstructed.
            save(
                gi,
                'prefecture',
                'area',
                key,
                r,
                'annual' if used in [
                    None,
                    y] else 'reference',
                '本年郡面' if used is None else '同一郡及轄縣組合沿用定稿郡界',
                used,
                fiefs.get(key))
        groups = collections.defaultdict(list)
        for key, gi in areas.items():
            groups[ent['prefecture'][key]['pa']].append(gi)
        for key, r in ent['state'].items():
            g = s.combine(groups[key])
            if g is not None:
                save(g, 'state', 'boundary', key, r, 'annual', '按本年所屬已定位郡面合併', None)
            if near == 382 and key in anchors[382]['state'] and phase(ctx, y, 382, 'state', key):
                sg = s.geo(anchors[382]['state'][key], f'A382:s:{key}')
                save(sg, 'state', 'boundary', key, r, 'reference', '382原圖州界參照', 382)
                refsource[382] += 1
                count['anchor_state_boundaries'] += 1
        for layer in ('state_seats', 'prefecture_seats', 'county_seats'):
            lev = L[layer]
            for key, r in ent[lev].items():
                old = census.get((layer, key))
                chosen = None
                for a in ordered:
                    v = anchors[a]['seats'].get((lev, key))
                    if not v:
                        continue
                    g, span, typ = v
                    if not phase(ctx, y, a, lev, key):
                        continue
                    if any(span) and not eligible_period(span, y):
                        continue
                    # Do not move an existing time-valid source point with any neighboring map.
                    if old:
                        prev = geos[old[0]]
                        different = km(prev['coordinates'], g['coordinates'])
                        if a == y and 'CHGIS' in old[1] and typ == 'CHGIS':
                            sums[a].append(different)
                        if different > .02 and 'CHGIS' in old[1] and eligible_period((old[2], old[3]), y):
                            continue
                        if y != a:
                            ao = seen[a][0].get((layer, key))
                            if ao and ao[0] != old[0]:
                                continue
                    if not any(span) and a != near:
                        continue
                    chosen = a, g, typ, span
                    break
                if chosen:
                    a, g, typ, span = chosen
                    keycache = f'A{a}:{lev}:{key}'
                    gi = s.geo(g, keycache)
                    direct = typ == 'CHGIS' and (a == y or any(span))
                    save(gi, lev, 'seat', key, r, 'annual' if direct or a == y else 'reference',
                         ('同年有效CHGIS原點' if direct else (f'{a}年{typ}沿用' if y != a else typ)), a)
                    count['anchor_seats'] += 1
                    refsource[a] += 1
                    if not old:
                        count['added_seats'] += 1
                        if len(examples) < 18:
                            examples.append([y, lev, r['name'], r['pa'], a, typ])
                    if not direct and y != a:
                        count['reference_seats'] += 1
                elif old:
                    save(s.geo(geos[old[0]], 'B' + old[0]), lev, 'seat', key, r,
                         'annual', '本年有效CHGIS原點' if 'CHGIS' in old[1] else '本年治所資料', None)
                else:
                    continue
                count[lev + '_seats'] += 1
        # Avoid rendering original uncorrected polity edges as current after the registered prefectural union.
        stats[y] = dict(count)
        s.stats[y] = [count['anchor_areas'], count['added_seats'], count['reference_seats']]
        s.sources[y] = sorted(refsource)
    print(slug, 'saving', len(s.geometry), len(s.rows), flush=True)
    s.save(slug)
    return {'years': [min(base), max(base)], 'anchors': {a: [len(v['areas']), len(v['state']), len(v['seats'])] for a, v in anchors.items(
    )}, 'counts_by_year': stats, 'samples_added': examples, 'anchor_control_points_same_id_chgis': {a: summaries(v) for a, v in sums.items()}}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--atlas-outputs", type=Path, required=True)
    parser.add_argument("--early-outputs", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=REPO / "data/atlas-registration")
    parser.add_argument(
        "--report-dir",
        type=Path,
        help="Optional per-dynasty counts and source coordinate checks")
    parser.add_argument("--node", default="node")
    args = parser.parse_args()
    global w, dest, a281, a382, source_dirs
    dest = args.output.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    source_dirs = {year: args.atlas_outputs / name for year, name in {
        281: "jin-281-county-atlas-20261024", 289: "jin-289-fief-dudu-yecheng-20261114",
        308: "jin-308-dudu-smooth-20261114", 351: "eastern-jin-351-yangxu-revision-20261025"
    }.items()}
    a281 = args.early_outputs / "gis"
    a382 = args.early_outputs / "东晋382年"
    with tempfile.TemporaryDirectory(prefix="jin-registration-") as temporary:
        w = Path(temporary)
        subprocess.run([args.node, str(REPO / "scripts/export-jin-atlas-base.cjs"), str(w)], check=True)
        for slug, prepare in [("western-jin", prepare_west), ("eastern-jin", prepare_east)]:
            result = build(slug, prepare())
            if args.report_dir:
                args.report_dir.mkdir(parents=True, exist_ok=True)
                writ(args.report_dir / (slug + "-report.json"), result)


if __name__ == "__main__":
    main()
