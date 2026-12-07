"""Build the Chen annual WGS84 registration from the reviewed map and yearbook inputs.

Run with Python 3.10+, Shapely 2 and Node.js. The archive paths are supplied by the caller.
The 558/569/572 sources are GeoJSON. The 570 source is the data object embedded
in the CHGIS reading map. No downloads are performed by this builder.
"""
from collections import Counter, defaultdict
from pathlib import Path
from math import atan, exp, pi, degrees, cos, radians, hypot
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
from shapely import set_precision
import gzip
import json
import re
import subprocess
from xml.etree import ElementTree
import argparse


# Transcriptions used by the 558, 570 and 572 source maps. This fixed inventory
# makes the join reproducible across platforms and keeps original files intact.
HAN_VARIANTS = str.maketrans(
    "业东丰临义乌乐乡于会伤伦兰兴冯凉务华卢县双吴国复头娄宁宝宾寻寿将岭干广庐应开强当怀悦扬抚护无昆晋横汉泷泽泾浈浏涂温滨潜爱电盐矶简纳绥罗羡芜苍苏荆荡药营补观诸谢贺赣迁远连遥钟钱银锡长门闽阳阴陆陈隐隽静领饶马黄齐龙",
    "業東豐臨義烏樂鄉於會傷倫蘭興馮涼務華盧縣雙吳國復頭婁寧寶賓尋壽將嶺乾廣廬應開強當懷悅揚撫護無崑晉橫漢瀧澤涇湞瀏塗溫濱潛愛電鹽磯簡納綏羅羨蕪蒼蘇荊蕩藥營補觀諸謝賀贛遷遠連遙鐘錢銀錫長門閩陽陰陸陳隱雋靜領饒馬黃齊龍",
)


def traditional(name):
    return "餘杭縣" if name == "余杭县" else name.translate(HAN_VARIANTS)


def main(args):
    ROOT = Path(__file__).resolve().parents[1] / 'data'
    OUT = args.output
    REV = args.revisions
    OLD = args.review588
    def read(p):
        return json.loads(p.read_text())
    def js(p):
        return json.loads(p.read_text().split('=', 1)[1].strip(';\n '))
    def fc(p):
        return read(p)['features']
    def key(n):
        return re.sub('(王國|公國|侯國|伯國|子國|男國|郡|尹|國|縣|州)$', '', n).replace('臺', '台')
    def dump(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    data = js(ROOT / 'chen-data.js')
    evidence = read(args.county_evidence)
    annual = {}
    for y in range(557, 589):
        rows = {}

        def walk(entity, level, parent, state, reg):
            phases = sorted((p for p in entity['phases'] if p['start'] <= y <= p['end']), key=lambda p: -p['start'])
            if not phases:
                return
            p = phases[0]
            i = entity['id']
            state = i if level == 'state' else state
            row = dict(id=i, level=level, name=p.get('name') or entity.get('name') or entity.get('base_name'), parent=parent, state=state, regime=reg, phase=(p['start'], p['end']), qiao=bool(p.get('qiao', entity.get('qiao', False))), uncertain=bool(p.get('uncertain')), children=set())
            rows[i] = row
            if parent:
                rows[parent]['children'].add(i)
            for child in entity.get('prefectures', []):
                walk(child, 'prefecture', i, state, reg)
            for child in entity.get('counties', []):
                walk(child, 'county', i, state, reg)
        for (reg, info) in data['regimes'].items():
            for s in info['states']:
                walk(s, 'state', None, None, reg)
        annual[y] = rows
    geom = []
    known = {}
    features = []
    entities = defaultdict(list)
    base = defaultdict(list)
    def geometry(raw):
        g = shape(raw)
        if g.geom_type == 'GeometryCollection':
            polygons = [p for p in g.geoms if p.geom_type in ('Polygon', 'MultiPolygon')]
            if not polygons:
                return None
            g = unary_union(polygons)
        if g.is_empty:
            return None
        if not g.is_valid:
            g = g.buffer(0)
        g = set_precision(g.simplify(0.001, preserve_topology=True), 1e-05, mode='pointwise')
        if not g.is_valid and g.geom_type in ('Polygon', 'MultiPolygon'):
            g = g.buffer(0)
        if g.is_empty:
            return None
        result = mapping(g)
        k = dump(result)
        if k not in known:
            known[k] = len(geom)
            geom.append(result)
        return known[k]
    def add(y, raw, i, level, role, name, source, uncertain=False, sourceyear=None, note=None, color=None):
        g = geometry(raw)
        if g is None:
            return
        p = dict(id=i, level=level, role=role, name=name, source=source, sourceYear=sourceyear or y)
        row = annual.get(y, {}).get(i)
        if row:
            p.update(stateId=row['state'], regime=row['regime'])
        if color:
            p['color'] = color
        if note:
            p['note'] = note
        k = len(features)
        features.append([g, p, uncertain])
        if role in ('seat', 'area') and i in annual[y]:
            entities[i, role].append((y, k))
        else:
            base[y].append(k)
        return k
    regimes = {'chen': ('南陳', '#ecdfcd'), 'laterLiang': ('後梁', '#e2e1ce'), 'wanglin': ('王琳梁', '#dce5d6'), 'northQi': ('北齊', '#e8e3da'), 'northZhou': ('北周', '#eee4d5')}
    for y in (559, 562, 577):
        folder = REV / f'陈{y}年水系局部修订' / 'GIS'
        for (filename, role) in [('seats_source', 'seat'), ('state_display', 'area'), ('admin_cell_display', 'area')]:
            for f in fc(folder / (filename + '.geojson')):
                p = f['properties']
                i = p['id']
                if i not in annual[y]:
                    # Keep this plate's own supplements distinct from dated yearbook entries.
                    if not i.startswith(('map', 'source_')):
                        continue
                    level = 'state' if filename == 'state_display' else 'prefecture'
                    if role == 'seat':
                        level = p['kind'].split('-')[0]
                    a = add(y, f['geometry'], f'plate-{y}-{i}', level, role, p['name'],
                            f'{y}年修訂原圖補繪', True, note='本年定稿所收；未與當年年表條目建立對應。')
                    if a is not None:
                        features[a][1].update(archiveOnly=True, stateId=p.get('state_id'), parent=p.get('row_id') if level=='county' else p.get('state_id'))
                    continue
                r = annual[y][i]
                n = p.get('name') or r['name']
                a = f'{y}年11月修訂GIS・' + ('源治所' if role == 'seat' else '修訂州郡面')
                reference = bool(p.get('inferred') or p.get('uncertain'))
                note = p.get('source')
                source_id = None
                if role == 'seat':
                    raw = json.loads(p.get('point_source') or '{}')
                    if isinstance(raw, list):
                        exact = next((item for item in raw if key(item.get('name', '')) == key(n)), {})
                        source_id = exact.get('id')
                        note = '、'.join(str(item.get('source', '')) + ' ' + str(item.get('id', '')) for item in raw)
                    elif isinstance(raw, dict):
                        source_id = raw.get('source_id') or raw.get('reference_source_id')
                        note = ' '.join(str(v) for v in (raw.get('source'), source_id, raw.get('reason') or raw.get('note') or raw.get('method')) if v)
                        method = str(raw.get('method', ''))
                        reference |= raw.get('source_class') == 'fitted' or bool(raw.get('uncertain')) or any(
                            token in method for token in ('approximate', 'reference-seat', 'old-seat-reference', 'first-county-upgrade', 'first-prefecture-first-county')
                        )
                    note = (note or '本年原圖治所') + '。採源坐標，排字偏移另存。'
                a = add(y, f['geometry'], i, r['level'], role, n, a, reference, note=note)
                if source_id and a is not None:
                    features[a][1]['sourceId'] = source_id
        for f in fc(folder / 'dudu_regions_display.geojson'):
            p = f['properties']
            add(y, f['geometry'], f"dudu-{y}-{p['id']}", 'state', 'dudu', p['name'],
                f'{y}年11月修訂都督區', note=f"{p.get('holder','')}　治所：{p.get('host_name','')}。")
        for f in fc(folder / 'polities_display.geojson'):
            reg = f['properties']['regime']
            (n, c) = regimes.get(reg, (reg, None))
            add(y, f['geometry'], reg, 'polity', 'area', n, f'{y}年11月修訂政權面', color=c)
        if (folder / 'contested_display.geojson').exists():
            for f in fc(folder / 'contested_display.geojson'):
                add(y, f['geometry'], 'contested-' + str(y), 'polity', 'area', '交戰區', f'{y}年11月修訂交戰區', color='#ede1c5')
        for n in ['water_lines_display', 'lakes_reference']:
            for (j, f) in enumerate(fc(folder / (n + '.geojson'))):
                p = f['properties']
                add(y, f['geometry'], f'water-{n}-{j}', 'polity', 'water', p.get('name') or '水系', '572年原圖水系，按本年修訂圖截取', True, 572)
    # November's 588 issue uses the October reviewed features with new fief coloring.
    originals = {f['properties']['entity_id']: f for f in fc(OLD / '微移前源点及参考点.geojson')}
    color_file = args.style588
    fief_colors = {p['id']: p['color'] + '30' for p in read(color_file)['fief_fills']}
    for f in fc(OLD / '地图地理数据.geojson'):
        p = f['properties']
        i = p.get('entity_id') or p.get('id')
        if i not in annual[588]:
            continue
        point = f['geometry']['type'] == 'Point'
        r = annual[588][i]
        g = f['geometry']
        if point and i in originals:
            q = originals[i]['properties']['original_coordinate']
            # The archival administrative file distinguishes source coordinates
            # from points displaced for reading, including reviewed approximate sites.
            g = {'type': 'Point', 'coordinates': [q['longitude'], q['latitude']]}
        source = '588年禎明二年覆核GIS'
        note = ' '.join(str(v) for v in (p.get('source'), p.get('source_id') or p.get('reference_source_id'), p.get('reason')) if v)
        approx = bool(p.get('inferred') or p.get('uncertain') or p.get('source_class') == 'fitted')
        a = add(588, g, i, r['level'], 'seat' if point else 'area', p.get('displayName') or r['name'], source, approx,
                note=note, color=fief_colors.get(i) if not point else None)
        if a is not None and (p.get('source_id') or p.get('reference_source_id')):
            features[a][1]['sourceId'] = p.get('source_id') or p.get('reference_source_id')
    for j, f in enumerate(fc(OLD / '参考河流_地理坐标.geojson')):
        p = f['properties']
        add(588, f['geometry'], f'588-river-{j}', 'polity', 'water', p.get('display_name') or '河流',
            '588年定稿所附 Natural Earth 5.0.0 現代水系', True, note='現代河流位置，用於對照祯明二年原圖。')
    gis572 = REV / '陈572年原图GIS/gis'
    # Resolve source-symbol positions only to a unique active name and level near an
    # independently identified same-entity seat. Keep the rest in the original plate.
    symbols = fc(gis572 / 'ancient_seats.geojson')
    names = sorted({f['properties']['name'] for f in symbols if f['properties'].get('name')})
    trad = {n: traditional(n) for n in names}
    indexed = defaultdict(list)
    for (i, r) in annual[572].items():
        indexed[r['level'], key(r['name'])].append(i)
    def dist(a, b):
        return hypot((a[0] - b[0]) * cos(radians((a[1] + b[1]) / 2)), a[1] - b[1]) * 111.2
    seen572 = set()
    for f in symbols:
        p = f['properties']
        level = {'capital': 'county', 'county': 'county', 'jun': 'prefecture', 'zhou': 'state'}[p['kind']]
        if not p.get('name') or p.get('certainty') == 'uncertain':
            continue
        n = trad[p['name']]
        hits = []
        for i in indexed[level, key(n)]:
            if annual[572][i]['qiao'] or annual[572][i]['uncertain']:
                continue
            for (y, k) in entities[i, 'seat']:
                if annual[y][i]['parent'] != annual[572][i]['parent'] or annual[y][i]['phase'] != annual[572][i]['phase']:
                    continue
                d = dist(geom[features[k][0]]['coordinates'], f['geometry']['coordinates'])
                if d <= 25:
                    hits.append(i)
                    break
        if len(hits) == 1 and hits[0] not in seen572:
            seen572.add(hits[0])
            add(572, f['geometry'], hits[0], level, 'seat', n, '太建四年原圖實繪治所符號', p['certainty'] != 'high', note='同年表名稱、層級及同一隸屬階段；與獨立來源治所相距25公里以內。')
    for n in ('rivers', 'river_fragments_reviewed', 'lakes', 'coastline_fragments'):
        for (j, f) in enumerate(fc(gis572 / (n + '.geojson'))):
            p = f['properties']
            add(572, f['geometry'], f'572-{n}-{j}', 'polity', 'water', p.get('name') or ('海岸' if n == 'coastline_fragments' else '水系'), '太建四年原圖實繪水系', False)
    raw558 = fc(args.source558)
    raw570 = read(args.source570)
    sources = {558: raw558, 570: [f for group in ('provincePoints', 'prefecturePoints', 'countyPoints', 'provinceBoundaries', 'prefectureBoundaries') for f in raw570[group]['features']]}
    names = sorted({f['properties']['NAME_CH'] for ff in sources.values() for f in ff if f['properties'].get('NAME_CH')})
    norm = {n: traditional(n) for n in names}
    cloudcounts = {}
    for (y, ff) in sources.items():
        byname = defaultdict(list)
        for (i, r) in annual[y].items():
            if not r['qiao'] and (not r['uncertain']):
                byname[r['level'], key(r['name'])].append(i)
        accepted = set()
        for f in ff:
            p = f['properties']
            if p.get('DISPLAY_ONLY') or not p.get('NAME_CH'):
                continue
            if p['NAME_CH'] == '陈朝疆域补充':
                add(y, f['geometry'], 'chen558-supplement', 'polity', 'area', '南陳疆域局部補繪', '558年原圖仿射配準與CHGIS覆蓋區裁切', True, color='#ebdfcf')
                continue
            level = {'province': 'state', 'prefecture': 'prefecture', 'county': 'county'}.get(p.get('LEVEL')) or {'郡': 'prefecture', '州': 'state', '县': 'county'}.get(p.get('TYPE_CH'))
            if level is None:
                continue
            role = 'seat' if f['geometry']['type'] == 'Point' else 'area'
            if role == 'area' and f['geometry']['type'] not in ('Polygon', 'MultiPolygon'):
                continue
            rawname = norm[p['NAME_CH']]
            hits = []
            footprint = shape(f['geometry'])
            for i in byname[level, key(rawname)]:
                for (origin, k) in entities[i, 'seat']:
                    if annual[origin][i]['parent'] != annual[y][i]['parent']:
                        continue
                    seat = geom[features[k][0]]['coordinates']
                    if role == 'seat' and dist(seat, f['geometry']['coordinates']) <= 25 or (role == 'area' and footprint.covers(shape({'type': 'Point', 'coordinates': seat}))):
                        hits.append(i)
                        break
            if len(hits) != 1:
                continue
            i = hits[0]
            if (i, role) in accepted:
                continue
            c = add(y, f['geometry'], i, level, role, rawname, f'{y}年原圖地理資料・' + ('CHGIS' if 'SYS_ID' in p else '補入點'), bool(p.get('REFERENCE_YEAR') and p['REFERENCE_YEAR'] != y), p.get('REFERENCE_YEAR'), note=p.get('SOURCE') or '同名同級機構，經同屬階段治所位置核對。')
            if c is not None:
                accepted.add((i, role))
                if 'BEG_YR' in p:
                    features[c][1].update(sourceStart=p['BEG_YR'], sourceEnd=p['END_YR'], sourceId=p['SYS_ID'])
        cloudcounts[y] = dict(Counter((role for (i, role) in accepted)))
    for y in (569, 572):
        for f in fc({569: args.source569, 572: args.source572}[y]):
            p = f['properties']
            name = p['regime_zh']
            palette = {'北周': '#eee4d5', '北齐': '#e8e3da', '陈': '#ecdfcd', '南陈': '#ecdfcd'}
            n = {'北齐': '北齊', '陈': '陳', '南陈': '南陳'}.get(name, name)
            add(y, f['geometry'], f"{y}-{p['regime_en']}", 'polity', 'area', n, '太建元年陳齊周三政權原圖配準' if y == 569 else 'Harvard ChinaXMap 572年政權分圖', note=p.get('source'), color=palette.get(name, '#e6e1d7'))
    # Dated authority boundaries from the atlas are kept separate from territorial
    # reference frames borrowed by its earlier editions.
    for f in fc(ROOT / 'chen-territories.geojson'):
        p = f['properties']
        y = p['year']
        if y in (559, 562, 577) or (y == 569 and p['regime'] == '南陳'):
            continue
        add(y, f['geometry'], p['id'], 'polity', 'area', p['regime'], '史圖館年度政權參考・' + p['source_file'], p['year_relation'] != 'exact', p['source_year'], color='#ebdfcf' if p['regime'] == '南陳' else '#e1ddc9')
    cal = read(OLD / 'projection-calibration.json')['coefficients']
    def inverse(x, y):
        return [(x - cal['x_offset']) / cal['x_lon_scale'], degrees(2 * atan(exp((y - cal['y_offset']) / cal['y_mercator_scale'])) - pi / 2)]
    # The three-feature ChinaXMap extract omits the Later Liang enclave.
    # Restore its separately drawn outline from the four-polity finished plate.
    plate = ElementTree.parse(ROOT / 'research-maps/chen-572-states.svg')
    later_label = next(e for e in plate.iter() if e.get('class') == 'regime-label' and e.text == '後梁')
    later_shape = next(e for e in plate.iter() if e.get('class') == 'regime' and e.get('fill') == '#9a83aa')
    path = later_shape.get('d', '')
    coordinates = [inverse(float(x), float(y)) for x,y in re.findall(r'[ML]([-0-9.]+),([-0-9.]+)', path)]
    if path.count('M') != 1 or path.count('Z') != 1 or len(coordinates) < 3:
        raise ValueError('Unexpected Later Liang boundary in the 572 plate')
    ring = {'type':'Polygon', 'coordinates':[coordinates + [coordinates[0]]]}
    label_point = inverse(float(later_label.get('x')), float(later_label.get('y')))
    if not shape(ring).covers(shape({'type':'Point','coordinates':label_point})):
        raise ValueError('Later Liang outline does not contain the label in the 572 plate')
    add(572, ring, '572-later-liang', 'polity', 'area', '後梁', '572年四政權定稿・後梁疆域',
        note='由同年四政權成圖的獨立後梁色面反算地理坐標。', color='#e2deec')
    dynamic = js(ROOT / 'chen-map-dynamic.js')
    chgis = defaultdict(list)
    for (field, level) in [('stateSeats', 'state'), ('prefSeats', 'prefecture'), ('countySeats', 'county')]:
        for p in dynamic[field]:
            xy = inverse(p['x'], p['y'])
            chgis[level, key(p['n'])].append((p, xy))
    # Use the user-reviewed cross-level co-locations at their own date and place.
    # Read the same JavaScript configuration as the website, without a second transcription.
    node_program = "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.CHEN_MAP_CORRECTIONS))"
    corrections = json.loads(subprocess.check_output([args.node, '-e', node_program, str(ROOT / 'chen-map-corrections.js')]))
    overrides = defaultdict(list)
    suppressed = defaultdict(dict)
    for entry in evidence.get('exclusions', []):
        for year in range(entry['start'], entry['end'] + 1):
            suppressed[year][entry['id']] = entry['note']
    for e in corrections['seat_links']:
        page = e['evidence']['book_page']
        xy = inverse(e['x'], e['y'])
        e = dict(id=e['entity_id'], parent=e.get('parent_id'), level=e['level'], name=e['name'], start=e['start'], end=e['end'],
                 longitude=xy[0], latitude=xy[1], source=e['source'], sourceId=e['source_id'], reference=False,
                 note=f"《中國行政區劃通史》頁{page}。"+e['reason'])
        overrides[e['id']].append((e, True))
    for feature in evidence['features']:
        lon, lat = feature['geometry']['coordinates']
        e = dict(feature['properties'], longitude=lon, latitude=lat)
        overrides[e['id']].append((e, False))
    def resolved_point(e, row):
        cache_key = (row['id'], e['longitude'], e['latitude'], e['source'], e['start'], e['end'], e.get('sourceId'))
        if cache_key not in namepool:
            xy = [e['longitude'], e['latitude']]
            g = geometry({'type':'Point', 'coordinates':xy})
            properties = dict(id=row['id'],level=row['level'],name=row['name'],role='seat',
                              stateId=row['state'],regime=row['regime'],source=e['source'],note=e['note'],
                              sourceId=e.get('sourceId'), sourceYear=e.get('sourceYear'),
                              evidenceStart=e['start'], evidenceEnd=e['end'])
            for field in ('sourceStart', 'sourceEnd', 'sourceName', 'sourcePage', 'radiusKm', 'method'):
                if e.get(field) is not None:
                    properties[field] = e[field]
            namepool[cache_key] = len(features)
            features.append([g,properties,bool(e['reference'])])
        return namepool[cache_key]
    ys = {}
    namepool = {}
    stats = {}
    def active(src, i, year, role, k):
        p = features[k][1]
        if role == 'area' and p.get('sourceId') is not None and any(
            rule['action'] == 'hold' and rule['start'] <= year <= rule['end']
            and str(rule['source_id']) == str(p['sourceId']) and key(rule['name']) == key(p['name'])
            for rule in corrections.get('boundary_rules', [])
        ):
            return False
        a = annual[src][i]
        b = annual[year][i]
        if year == src:
            return True
        if a['parent'] != b['parent'] or a['phase'] != b['phase'] or a['regime'] != b['regime'] or a['qiao'] or b['qiao'] or a['uncertain'] or b['uncertain']:
            return False
        if role == 'area':
            if a['children'] != b['children'] or not a['children']:
                return False
            # A province with unchanged prefecture IDs can still gain/lose counties.
            # Require unchanged membership throughout the entire borrowing interval.
            lo, hi = sorted((src, year))
            for at in range(lo, hi + 1):
                interim = annual[at].get(i)
                if not interim or interim['children'] != a['children']:
                    return False
                if a['level'] == 'state' and any(annual[at][j]['children'] != annual[src][j]['children'] for j in a['children']):
                    return False
            if 'sourceStart' in features[k][1]:
                return True
            # Territorial breaks restrict borrowed historical outlines. Late Wu
            # reorganization is checked by local membership, not as a countrywide break.
            return not any(lo < boundary <= hi for boundary in (560, 573, 580))
        return True
    for (y, rows) in annual.items():
        selected = []
        for k in base[y]:
            p = features[k][1]
            selected.append([k, int(features[k][2] or p['sourceYear'] != y)])
        if not any(features[item[0]][1]['role'] == 'water' for item in selected):
            # Borrow only the hydrography. Do not bring 572's political control with it.
            selected.extend([k, 1] for k in base[572] if features[k][1]['role'] == 'water')
        for (i, r) in rows.items():
            for role in ('seat', 'area'):
                candidates = [(abs(source - y), source, k) for (source, k) in entities[i, role] if active(source, i, y, role, k) and features[k][1].get('sourceStart', -999) <= y <= features[k][1].get('sourceEnd', 9999)]
                candidates.sort()
                if candidates and candidates[0][1] == y:
                    (source, k) = candidates[0][1:]
                else:
                    k = None
                    source = None
                    if role == 'seat' and candidates and (not r['qiao']) and (not r['uncertain']):
                        origin = geom[features[candidates[0][2]][0]]['coordinates']
                        hits = [(p, xy) for (p, xy) in chgis[r['level'], key(r['name'])] if p['b'] <= y <= p['e'] and dist(xy, origin) <= 15]
                        distinct = {tuple((round(v, 3) for v in xy)) for (_, xy) in hits}
                        if len(distinct) == 1:
                            (p, xy) = hits[0]
                            label = f"{p['s']} {p['b']}–{p['e']}年・{p['n']}"
                            h = (i, p['i'], p['s'], p['b'], p['e'])
                            if h not in namepool:
                                g = geometry({'type': 'Point', 'coordinates': xy})
                                idx = len(features)
                                features.append([g, dict(id=i, level=r['level'], role='seat', stateId=r['state'], regime=r['regime'], source=label, sourceId=p['i'], sourceStart=p['b'], sourceEnd=p['e'], name=r['name'], note='本年有效同名同級治所，經已配準本機構治所核對。'), False])
                                namepool[h] = idx
                            k = namepool[h]
                            source = y
                    if k is None and candidates:
                        (_, source, k) = candidates[0]
                if role == 'seat':
                    if i in suppressed[y]:
                        continue
                    for e, reviewed in overrides.get(i, []):
                        if e['start'] <= y <= e['end'] and (not e.get('parent') or e['parent'] == r['parent']):
                            if reviewed or k is None or features[k][2] or e.get('replaceExisting') or (not e['reference'] and source != y):
                                k = resolved_point(e, r)
                                source = y
                                break
                if k is None:
                    continue
                title = features[k][1]['name'] if source == y and y in (559, 562, 577, 588) and (features[k][1].get('sourceYear') == y) else r['name']
                selected.append([k, int(source != y or features[k][2]), title, r['parent']])
        def props(item): return features[item[0]][1]
        has_chen_boundary = any(props(item)['level'] == 'polity' and props(item)['name'] in ('陳','南陳') for item in selected)
        if not has_chen_boundary:
            # Some originals have no national outline. Colour the union of
            # documented Chen administrative areas; leave gaps and other regimes blank.
            units = [shape(geom[features[item[0]][0]]) for item in selected
                     if props(item)['role'] == 'area' and props(item).get('regime') == 'chen'
                     and not props(item).get('archiveOnly')]
            if units:
                covered = unary_union(units)
                idx = add(y, mapping(covered), 'chen-admin-footprint', 'polity', 'area', '南陳已繪政區',
                          '本年有效南陳州郡面合成', True, note='著色僅及已繪州郡，空白處缺乏界據。外緣含借自鄰年的政區界。', color='#ecdfcd')
                if idx is not None:
                    selected.insert(0, [idx, 1])
        ys[str(y)] = selected
        county_ids = {i for i,r in rows.items() if r['level']=='county' and r['regime']=='chen'}
        county_seats = {props(item)['id'] for item in selected if props(item)['role']=='seat'} & county_ids
        stats[y] = dict(entities=len(rows), features=len(selected), seats=sum(props(item)['role']=='seat' for item in selected),
                        areas=sum(props(item)['role']=='area' for item in selected), reference=sum(item[1] for item in selected),
                        chenCountyRows=len(county_ids), chenCountySeats=len(county_seats), unlocated=sorted(county_ids-county_seats))
    OUT.mkdir(exist_ok=True)
    payload = {'features': features, 'geometry': geom, 'years': ys, 'seatNotes': suppressed}
    (OUT / 'chen-registration.json.gz').write_bytes(gzip.compress(dump(payload).encode(), compresslevel=8, mtime=0))
    if args.summary:
        args.summary.write_text(json.dumps({'years': stats, 'archiveGeoReferences': len(geom), 'matched572OriginalSeats': len(seen572), 'source558And570': cloudcounts, 'notes': ['559/562/577修订、588原图、572单幅图独立配准。', '跨年借州郡面须同名属阶段且中间各年所属州郡县一致。历史图面不跨560、573、580分段。CHGIS有存续年代的州郡面同时核对其有效期。', '实土县治匹配本年CHGIS时要求同名同级、坐标距同一实体历史点不超过15公里。侨置只用同年明确锚点，未以原籍代替寄治。', '557年主表多起于558，保留实有材料。']}, ensure_ascii=False, indent=2) + '\n')
    print(f'Built {len(ys)} years with {len(geom)} shared geometries; {len(seen572)} matched seats from the 572 source.')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revisions", type=Path, required=True, help="Directory containing the 559, 562, 577 revisions and 陈572年原图GIS")
    parser.add_argument("--review588", type=Path, required=True, help="Reviewed 588 GIS folder with its calibration and GeoJSON files")
    parser.add_argument("--style588", type=Path, required=True, help="588 revision display.json with the fief colors")
    parser.add_argument("--source558", type=Path, required=True, help="永定二年 reviewed composite GeoJSON")
    parser.add_argument("--source569", type=Path, required=True, help="太建元年 Chen, Northern Qi and Northern Zhou polygons")
    parser.add_argument("--source570", type=Path, required=True, help="570 CHGIS map's JSON payload")
    parser.add_argument("--source572", type=Path, required=True, help="572 ChinaXMap political GeoJSON")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "data/atlas-registration")
    parser.add_argument("--node", default="node", help="Node.js binary for the yearbook's reviewed location overrides")
    parser.add_argument("--county-evidence", type=Path, default=Path(__file__).resolve().parents[1] / "data/atlas-registration/chen-county-seat-evidence.geojson")
    parser.add_argument("--summary", type=Path, help="Optional annual coverage report")
    main(parser.parse_args())
