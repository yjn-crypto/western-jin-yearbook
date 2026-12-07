#!/usr/bin/env python3
"""Rebuild the Southern Liang WGS84 atlas for 502–557.

Inputs are the original map projects, their reviewed registration records, and the
CHGIS snapshot JSON extracted from the overall and six-regime map deliverables.
The yearbook's annual join is run by the companion Node script. Requires Node,
Python 3.9+, Shapely 2, and a Hant-Hans transliterator (macOS CoreFoundation
or PyICU). The output geometry package is read by southern-liang.js.

Example:
  python3 scripts/build-liang-atlas-registration.py \\
    --atlas-outputs /data/年表成图/outputs \\
    --overall-json /data/original-overall.json --six-regimes-json /data/original-six.json
"""
import argparse
import ctypes as ct
from collections import defaultdict
import functools
import gzip
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument('--atlas-outputs', required=True, type=Path,
                    help='Parent of liang-chenstyle-dudu-20261024 and liang-georeferenced-20261024.')
parser.add_argument('--overall-json', required=True, type=Path, help='CHGIS JSON containing snapshots for 534/555/562.')
parser.add_argument('--six-regimes-json', required=True, type=Path, help='CHGIS JSON containing the xiao-liang regime.')
parser.add_argument('--node', default='node', help='Node.js executable used to read the current annual yearbook.')
parser.add_argument('--annual-inputs', type=Path, help='Reuse annual JSON previously made by export-liang-registration-years.mjs.')
parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'data/atlas-registration/southern-liang-registration.json.gz')
parser.add_argument('--summary', type=Path, help='Optional per-year counts and control point statistics JSON.')
args = parser.parse_args()

from shapely import make_valid
from shapely.errors import GEOSException
from shapely.geometry import mapping, shape

temporary = None
if args.annual_inputs:
    work = args.annual_inputs
else:
    temporary = tempfile.TemporaryDirectory()
    work = Path(temporary.name)
    exporter = Path(__file__).with_name('export-liang-registration-years.mjs')
    subprocess.run([args.node, exporter, work], check=True)
source = args.atlas_outputs
maps = source / 'liang-chenstyle-dudu-20261024/gis'
reports = source / 'liang-georeferenced-20261024/reports'

def read(path):
    return json.loads(path.read_bytes())

def dump(data):
    return json.dumps(data, separators=(',', ':'), ensure_ascii=False)

def register_geometry(level, role, geometry, source_key):
    if source_key not in geometry_ids:
        geometry_ids[source_key] = len(geometries)
        if geometry['type'] != 'Point':
            geometry = mapping(shape(geometry).simplify(.0008, preserve_topology=True))
        geometries.append({'type': geometry['type'], 'coordinates': round_geo(geometry['coordinates'])})
    return geometry_ids[source_key]

def round_geo(coords):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], 5), round(coords[1], 5)]
    return [round_geo(part) for part in coords]

def build_transliterator():
    if sys.platform != 'darwin':
        from icu import Transliterator
        return Transliterator.createInstance('Hant-Hans').transliterate
    lib = ct.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
    ptr, utf8 = ct.c_void_p, 0x08000100
    def cf(name, result, *parameters):
        function = getattr(lib, name)
        function.argtypes, function.restype = parameters, result
        return function
    create = cf('CFStringCreateWithCString', ptr, ptr, ct.c_char_p, ct.c_uint)
    copy = cf('CFStringCreateMutableCopy', ptr, ptr, ct.c_long, ptr)
    transform = cf('CFStringTransform', ct.c_ubyte, ptr, ptr, ptr, ct.c_ubyte)
    get = cf('CFStringGetCString', ct.c_ubyte, ptr, ct.c_char_p, ct.c_long, ct.c_uint)
    release = cf('CFRelease', None, ptr)
    hans = create(None, b'Hant-Hans', utf8)
    def simplified(text):
        original = create(None, text.encode(), utf8)
        mutable = copy(None, 0, original)
        buffer = ct.create_string_buffer(4096)
        try:
            if not transform(mutable, None, hans, False) or not get(mutable, buffer, len(buffer), utf8):
                raise ValueError(f'Cannot normalize name: {text}')
            return buffer.value.decode()
        finally:
            release(mutable)
            release(original)
    return simplified

simplified = build_transliterator()

@functools.lru_cache(None)
def norm(text):
    return simplified(text).replace('琅琊','琅邪').rstrip('※?？').strip()

def name_key(n, level):
    n = norm(n)
    if level == 'county':
        return re.sub('县$', '', n)
    if level == 'prefecture':
        return re.sub('郡|国|尹', '', n)
    return n

def geofile(y, n):
    return read(maps / f'{y}-{n}.geojson')['features']

def entity_key(row):
    return (row['level'], row['id'], row.get('parent', ''), row['name'])
years = {year: read(work / f'{year}.json') for year in range(502, 558)}
geometry_ids = {}
geometries = []
anchors = {}
stats = {}

# Join the two registered map sheets to stable annual IDs and reviewed parents.
for year in (505, 530):
    entities = years[year]['entities']
    entities_by_id = defaultdict(list)
    for en in entities:
        entities_by_id[en['id']].append(en)

    def match(level, id, name, parent):
        matches = [e for e in entities_by_id[id] if e['level'] == level and name_key(e['name'], level) == name_key(name, level) and (e['parent'] == parent)]
        return matches[0] if len(matches) == 1 else None
    audit = read(reports / f'{year}-网页州郡县逐项核对.json')
    seats = {f['properties']['id']: f for f in geofile(year, '原图治所点')}
    held = {x['point_id'] for x in read(source / 'liang-chenstyle-dudu-20261024/research/第四轮县名与治所待考.json') if x['year'] == year}
    located_seats = {}
    areas = []
    raw_areas = defaultdict(list)
    state_by_region = {}
    for f in geofile(year, '州界面_原图'):
        p = f['properties']
        level = 'state'
        candidates = [e for e in entities if e['level'] == level and name_key(e['name'], level) == name_key(p['name'], level)]
        if len(candidates) == 1:
            e = candidates[0]
            state_by_region[p['source_region_id']] = e['id']
            areas.append(([e], register_geometry(level, 'area', f['geometry'], p['id'])))
    for a in audit:
        level = a['level']
        parent = a.get('prefecture_id') if level == 'county' else a['state_id'] if level == 'prefecture' else ''
        e = match(level, a['id'], a['name'], parent)
        if e is None:
            continue
        if level == 'prefecture' and a.get('source_region_id') is not None and ('原图闭合' in a['boundary_status']):
            raw_areas[a['source_region_id']].append(e)
        if a['point_status'] != '原图配准点显示':
            continue
        f = seats.get(a['source_point_id'])
        if not f:
            continue
        p = f['properties']
        if level == 'county' and p['id'] in held:
            continue
        if level == 'county' and name_key(e['name'], level) not in [name_key(p.get(n) or '', level) for n in ('display_name', 'name')]:
            continue
        located_seats[entity_key(e)] = (e, register_geometry(level, 'seat', f['geometry'], p['id']))
    for f in geofile(year, '郡域_原图'):
        p = f['properties']
        candidate = raw_areas[p['region_id']]
        if not candidate:
            state_id = state_by_region.get(p['parent_zhou'])
            candidate = []
            if state_id:
                for name in p['seat_names']:
                    matches = [e for e in entities if e['level'] == 'prefecture' and e['parent'] == state_id and (name_key(e['name'], 'prefecture') == name_key(name, 'prefecture'))]
                    if len(matches) != 1:
                        candidate = []
                        break
                    candidate.append(matches[0])
        if candidate:
            if len({e['id'] for e in candidate}) < len(set(p['seat_names'])):
                continue
            areas.append((candidate, register_geometry('prefecture', 'area', f['geometry'], str(year) + '-' + p['id'])))
    model = read(reports / f'{year}-配准模型.json')
    m = model['selected']
    matrix = model['native_pixel_to_projected_m']['inverse_linear_matrix']
    scale = sum((math.hypot(*row) for row in matrix)) / 2 * model['native_pixel_to_projected_m']['factor']
    stats[year] = {'候选控制点': model['all_candidate_controls'], '使用控制点': model['used_controls'], '模型': model['coordinate_system'], '原点像素对应米_近似': round(scale, 1), '控制点残差RMS_原图像素': round(m['rmse_px'], 2), '交叉验证RMS_原图像素': round(m['cv_rmse_px'], 2), '交叉验证RMS_近似公里': round(m['cv_rmse_px'] * scale / 1000, 2), '输出坐标系': 'EPSG:4326'}
    controls = read(reports.parent / 'work' / f'{year}-final-controls.json')
    stats[year]['控制点记录'] = str(Path('liang-georeferenced-20261024/work') / f'{year}-final-controls.json')
    stats[year]['示例'] = [{'地名': c['name'], '原图像素': c['source_pixel'], 'WGS84经纬度': [round(x, 6) for x in c['lonlat']], '残差像素': round(c['residual_native_px'], 2)} for c in controls if c['used_for_fit'] and c['name'] in ('建康', '江陵', '长沙', '成都', '番禺')][:5]
    anchors[year] = dict(points=located_seats, areas=areas)

def inside(point, geometry):
    (x, y) = point

    def ring_inside(ring):
        odd = False
        a = ring[-1]
        for b in ring:
            if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
                odd = not odd
            a = b
        return odd
    polygons = geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]
    return any((ring_inside(poly[0]) and (not any((ring_inside(r) for r in poly[1:]))) for poly in polygons))
overall = read(args.overall_json)['snapshots']
liang555 = next((v for v in read(args.six_regimes_json)['regimes'] if v['key'] == 'xiao-liang'))

# Use the multi-regime 534 sheet and only the Liang regional slice for 555.
for year in (534, 555):
    chart = liang555 if year == 555 else next((v for v in overall if v['year'] == 534))
    entities = years[year]['entities']
    points = years[year]['points']
    annual_seats = {entity_key(p): p['seat'] for p in points}
    geometry_anchors = []
    matched_seats = {}
    for (level, layer) in [('state', 'provinceBoundaries'), ('prefecture', 'prefectureBoundaries')]:
        for (index, f) in enumerate(chart[layer]['features']):
            n = name_key(f['properties']['NAME_CH'], level)
            candidates = [e for e in entities if e['level'] == level and name_key(e['name'], level) == n]
            confirmed = []
            for e in candidates:
                seat = annual_seats.get(entity_key(e))
                if seat is not None:
                    if inside(seat, f['geometry']):
                        confirmed.append(e)
                    continue
                children = [p for p in points if p['parent'] == e['id']]
                if sum((inside(p['seat'], f['geometry']) for p in children)) >= 2:
                    confirmed.append(e)
            if len(confirmed) != 1:
                continue
            source_key = f'{year}:{level}:{index}'
            geometry_anchors.append(([confirmed[0]], register_geometry(level, 'area', f['geometry'], source_key)))
    for (level, layer) in [('county', 'countyPoints'), ('prefecture', 'prefecturePoints'), ('state', 'provincePoints')]:
        bylabel = defaultdict(list)
        for (lon, lat, label) in chart[layer]:
            bylabel[name_key(label, level)].append((lon, lat))
        for en in entities:
            if en['level'] != level or entity_key(en) not in annual_seats:
                continue
            (lon, lat) = annual_seats[entity_key(en)]
            if any((abs(x - lon) < 0.002 and abs(y - lat) < 0.002 for (x, y) in bylabel[name_key(en['name'], level)])):
                matched_seats[entity_key(en)] = True
    anchors[year] = {'points': {}, 'areas': geometry_anchors, 'coincident': matched_seats}
    stats[year] = {'坐标系': 'WGS84；原始 CHGIS 年度数字坐标', '新增控制点': '无；未对已有经纬度重做图像配准', '资料': chart['name'], '图上同名同址并经年表验证的州郡县治所': len(matched_seats), '符合年表与治所空间关系的州郡域': len(geometry_anchors)}

@functools.lru_cache(None)
def measure_shape(index):
    polygon = shape(geometries[index])
    return polygon if polygon.is_valid else make_valid(polygon)

@functools.lru_cache(None)
def overlap(first_index, second_index):
    first = measure_shape(first_index)
    second = measure_shape(second_index)
    west, south, east, north = first.bounds
    left, bottom, right, top = second.bounds
    if east <= left or north <= bottom or right <= west or top <= south:
        return False
    # Ignore narrow registration slivers, but avoid depicting the same land as
    # two different administrative units in neighbouring-year reconstructions.
    try:
        return first.intersection(second).area > min(first.area, second.area) * .02
    except GEOSException:
        return True

links = defaultdict(list)
counts = {}
for (y, annual_data) in years.items():
    annual_entities = {entity_key(e): e for e in annual_data['entities']}
    source_order = sorted(anchors, key=lambda anchor: (abs(y - anchor), anchor))
    primary = source_order[0]

    def eligible(e, anchor):
        current = annual_entities.get(entity_key(e))
        return current and current['begin'] <= anchor <= current['end'] and (e['begin'] <= y <= e['end'])
    chosen_seats = {}
    features = []
    for anchor in source_order:
        for (e, geometry_index) in anchors[anchor]['points'].values():
            k = entity_key(e)
            if k not in chosen_seats and eligible(e, anchor):
                chosen_seats[k] = (geometry_index, anchor, '原圖校訂治所')
    for p in annual_data['points']:
        k = entity_key(p)
        if k in chosen_seats and (primary in (505, 530) or k not in anchors[primary]['coincident']):
            continue
        coord = p['seat']
        geometry_index = register_geometry(p['level'], 'seat', {'type': 'Point', 'coordinates': coord}, 'CHGIS:' + p['source'] + ':' + p['sourceId'] + ':' + str(coord))
        chosen_seats[k] = (geometry_index, 0, p['source'] + ' ' + str(p['sourceId']))
    for (k, (geometry_index, anchor, src)) in chosen_seats.items():
        (level, id, parent, name) = k
        status = 'reference' if anchor and y != anchor else 'annual'
        features.append((geometry_index, level, 'seat', id, name, parent, status, anchor, src))
    chosen_areas = {}
    drawn = defaultdict(list)
    collision_skips = 0
    for anchor in source_order:
        for (entities, geometry_index) in anchors[anchor]['areas']:
            if any((e['id'] in chosen_areas and chosen_areas[e['id']] != anchor or not eligible(e, anchor) for e in entities)):
                continue
            level = entities[0]['level']
            if any((other != anchor and overlap(geometry_index, other_idx) for (other, other_idx) in drawn[level])):
                collision_skips += 1
                continue
            drawn[level].append((anchor, geometry_index))
            entity_ids = [e['id'] for e in entities]
            chosen_areas.update(((id, anchor) for id in entity_ids))
            name = '、'.join(dict.fromkeys((e['name'] for e in entities)))
            parent = '、'.join(dict.fromkeys((e['parent'] for e in entities)))
            desc = ('CHGIS 年度州郡域' if anchor in (534, 555) else '原圖閉合候選範圍') + ('（多郡共界）' if len(entity_ids) > 1 else '')
            features.append((geometry_index, level, 'area', '|'.join(entity_ids), name, parent, 'reference' if y != anchor else 'annual', anchor, desc))
    for f in features:
        links[f].append(y)
    counts[y] = {'异源同层显著重叠而跳过的候选面': collision_skips, '年度年表实体': len(annual_entities), '已定位实体': len(chosen_seats), '州界范围': sum((f[1:3] == ('state', 'area') for f in features)), '郡界范围': sum((f[1:3] == ('prefecture', 'area') for f in features)), '跨年参照治所': sum((f[2] == 'seat' and f[6] == 'reference' for f in features)), '未定位实体': len(annual_entities) - len(chosen_seats), '实际使用断面': sorted(set((f[-2] for f in features if f[-2])))}

def intervals(values):
    result = []
    for v in sorted(set(values)):
        if result and result[-1][1] == v - 1:
            result[-1][1] = v
        else:
            result.append([v, v])
    return result
packed = {'features': [[*feat, intervals(yr)] for (feat, yr) in links.items()], 'geometries': geometries, 'counts': {y: [v['已定位实体'], v['州界范围'], v['郡界范围'], v['未定位实体'], v['实际使用断面']] for (y, v) in counts.items()}}

report = {'来源': '505/530年原图配准、《天监四年/中大通二年》无地形版；州郡候选面、治所修订GIS；年表 buildLiangSnapshot、复核县属、年度 CHGIS 匹配。实读534总体图、555萧梁专图数字点面并与本朝实体复核。', '原图误差': stats, '方法': '每年重建州郡县及同年有效的CHGIS治所。原图区域须与年表实体唯一或经原图共域复核匹配；借用断面须同ID、同上级、同名且处于同一有效时段。主要使用距当年最近断面，其余断面仅补无匹配区域或点。异源同层范围重叠超出较小区域2%时跳过。', '局限': '共同郡界保留共域；没有唯一对应或所在阶段不符则留缺。原图无经纬网或明示原投影，经验配准存在数公里偏差。530以后政局多变，尤其侯景之乱及梁末；地理形状仅作参照，不以沿用郡界推定实际控制。534总体图、555萧梁专图采用其原始 WGS84 年度 CHGIS 点面；不引入它国未分配记录。', '年度': counts}

args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_bytes(gzip.compress(dump(packed).encode(), mtime=0))
if args.summary:
    args.summary.parent.mkdir(parents=True, exist_ok=True)
    args.summary.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Wrote {len(years)} annual slices, {len(geometries)} geometries, {len(links)} dated feature records.')
