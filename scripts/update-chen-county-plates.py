"""Update county seats on Chen's dated plates after building the annual geography.

Pass the archive directory containing the three November 陈YYYY年水系局部修订
folders as --revisions. Standalone SVGs retain the reviewed source drawing and
a separately identified, replaceable county annotation layer.
"""
import argparse
import gzip
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
import xml.etree.ElementTree as ET

from chen_plate_coordinates import plate_xy


DATA = Path(__file__).resolve().parents[1] / 'data'
MAPS = DATA / 'research-maps'
BEGIN = '<!-- BEGIN CHEN COUNTY SEAT UPDATE -->'
END = '<!-- END CHEN COUNTY SEAT UPDATE -->'
N = '{http://www.w3.org/2000/svg}'


def normalize(name):
    return re.sub(r'(縣?[王公侯伯子男]國|縣)$', '', name.strip('※？?＊')).replace('臺', '台')


def native_seats(year, revisions, county_ids):
    if year == 588:
        root = ET.parse(MAPS / 'map-588.svg').getroot()
        # In this edition a shared symbol has just the highest entity ID.
        # Direct county label IDs also represent previously placed seats.
        # Its locationally unknown labels instead carry text-ch_c… IDs.
        return {n.get('data-entity'): None for group in ('治所', '地名')
                for n in root.find(f'.//*[@id="{group}"]') if n.get('data-entity') in county_ids}
    if year == 572:
        return {}
    path = revisions / f'陈{year}年水系局部修订/GIS/seats_display.geojson'
    return {f['properties']['id']: plate_xy(year, *f['geometry']['coordinates'][:2])
            for f in json.loads(path.read_text())['features']}


def annual_seats(data, year, county_ids):
    points = {}
    for item in data['years'][str(year)]:
        feature, reference = item[:2]
        name = item[2] if len(item) > 2 else None
        parent = item[3] if len(item) > 3 else None
        k, p = data['features'][feature][:2]
        if p['level'] != 'county' or p['role'] != 'seat' or p.get('archiveOnly'):
            continue
        if p.get('regime') != 'chen' and (p.get('regime') or p['id'] not in county_ids):
            continue
        lon, lat = data['geometry'][k]['coordinates'][:2]
        points[p['id']] = dict(p, parent=parent, name=name or p['name'],
                               lon=lon, lat=lat, reference=bool(reference))
    return points


def labels(node):
    return {e.get('data-entity'): e for e in node.findall('.//' + N + 'text') if e.get('data-entity')}


def position(node):
    return float(node.get('x')), float(node.get('y'))


def shape_text(node):
    label = ''.join(node.itertext())
    if not label or not node.get('x') or not node.get('y'):
        return None
    x, y = position(node)
    size = float(node.get('font-size', 10))
    parts = [t.text or '' for t in node if t.tag == N + 'tspan'] or [label]
    width = max(len(t) for t in parts) * size
    anchor = node.get('text-anchor', 'start')
    left = x - (width if anchor == 'end' else width / 2 if anchor == 'middle' else 0)
    h = len(parts) * size * .6 + 1
    return left-1, y-h, left+width+1, y+h


def place_label(x, y, name, size, occupied, bounds):
    width = (len(name) * size + 2) / 2
    height = size * .65 + 1

    def fits(box):
        l, t, r, b = box
        return (l >= bounds[0] and r <= bounds[2] and t >= bounds[1] and b <= bounds[3]
                and not any(l < rr and r > ll and t < bb and b > tt for ll, tt, rr, bb in occupied))
    for gap in (4, 9, 16, 26, 38, 54, 74, 98, 120):
        for dx, dy in ((width+gap, 0), (-width-gap, 0), (0, -height-gap), (0, height+gap),
                       (width+gap, -height-gap), (-width-gap, height+gap),
                       (width+gap, height+gap), (-width-gap, -height-gap)):
            a, b = x+dx, y+dy
            box = a-width, b-height, a+width, b+height
            if fits(box):
                occupied.append(box)
                return a, b
    return None


def within_box(pt, box):
    return box[0] <= pt[0] <= box[2] and box[1] <= pt[1] <= box[3]


def draw(year, filename, data, revisions, exclusions, counties):
    path = MAPS / filename
    original = re.sub(re.escape(BEGIN) + '.*?' + re.escape(END), '', path.read_text(), flags=re.S)
    root = ET.fromstring(original)
    inset = filename == 'chen-577-jianghuai.svg'
    bounds = ((2780, 770, 4670, 2080) if inset else (650, 390, 4490, 3690)
              if year == 572 else (150, 330, 5850, 5890))
    chart = root.find('.//*[@id="地名"]') if year != 572 else root.find('.//*[@id="county-label-layer"]')
    symbols = root.find('.//*[@id="治所"]') if year != 572 else root.find('.//*[@clip-path="url(#plotClip)"]')
    by_id = labels(chart)
    source = native_seats(year, revisions, counties)
    removed_ids = {r['id'] for r in exclusions if r.get('start', 557) <= year <= r.get('end', 588)}
    points = annual_seats(data, year, counties)
    marks = [(float(e.get('cx')), float(e.get('cy')), e) for e in symbols.iter(N+'circle')]
    county_text = defaultdict(list)
    dated_counties = defaultdict(set)
    plotted = {(round(x), round(y)): (x, y) for x, y, _ in marks}
    if year == 572:
        # The CHGIS plate has its own original projection and county-dot layer.
        # Even when the label was omitted, use its extant symbol in preference
        # to a neighbouring study's estimate of the same seat.
        source_text = (DATA / 'chen-map-dynamic.js').read_text()
        chgis = json.loads(source_text.split('=', 1)[1].strip(';\n '))
        for row in chgis['countySeats']:
            if row['b'] <= year <= row['e']:
                dated_counties[normalize(row['k'])].add((row['x'], row['y'], str(row['i'])))
        for t in chart.iter(N+'text'):
            county_text[normalize(t.text or '')].append(position(t))
    updates = {}
    for i, info in points.items():
        x, y = plate_xy(year, info['lon'], info['lat'])
        if i in source or i in removed_ids or not within_box((x, y), bounds):
            continue
        # The four-polity CHGIS plate has no yearbook IDs. Preserve an existing
        # local label and point even when the independent printed anchor differs.
        if year == 572 and any(math.hypot(x-u, y-v) < 32 for u, v in county_text[normalize(info['name'])]):
            continue
        nearby = {(cx, cy) for cx, cy, ident in dated_counties.get(normalize(info['name']), ())
                  if math.dist((x, y), (cx, cy)) <= 1.5 or
                  (ident == str(info.get('sourceId', '')) and math.dist((x, y), (cx, cy)) <= 23)}
        if len(nearby) == 1:
            cx, cy = next(iter(nearby))
            existing = [plotted[k] for k in ((round(cx)+dx, round(cy)+dy)
                        for dx in (-1, 0, 1) for dy in (-1, 0, 1))
                        if k in plotted and math.dist(plotted[k], (cx, cy)) < .15]
            if existing:
                x, y = min(existing, key=lambda pt: math.dist(pt, (cx, cy)))
                info = dict(info, source='太建四年 CHGIS 成圖原有縣治', note='縣名據本年年表；' +
                            info['source']+'。'+info.get('note', ''))
        updates[i] = (x, y, info)

    group = ET.Element('g', {'id': 'chen-county-seat-update'})
    hidden = set()
    selectors = []
    for i in set(updates) | removed_ids:
        for label_id in (i, 'text-'+i):
            if label_id in by_id:
                hidden.add(label_id)
    for i in removed_ids & source.keys():
        pos = source[i]
        if pos is None:
            selectors.append(f'#治所 [data-entity="{i}"]')
        elif not any(j not in removed_ids and math.dist(pos, p) < .08 for j, p in source.items() if p):
            for x, y, e in marks:
                if math.dist(pos, (x, y)) < .08:
                    selectors.append(f'#治所 circle[cx="{e.get("cx")}"][cy="{e.get("cy")}"]')
                    marks = [(a, b, node) for a, b, node in marks if node is not e]

    # The source plates print lists of unlocated counties in the parent prefecture.
    # Reissue a list at exactly its original position only when one of its entries changes.
    located = defaultdict(set)
    original_names = {}
    for _, _, p in updates.values():
        located[p['parent']].add(normalize(p['name']))
    for key, e in by_id.items():
        if not key.startswith('unlocated-county-list-'):
            continue
        parent = key[len('unlocated-county-list-'):]
        lines = list(e)
        if len(lines) < 2:
            continue
        entries = [v for t in lines[1:] for v in (t.text or '').split('、') if v]
        original_names.update({(parent, normalize(v)): v for v in entries})
        rest = [v for v in entries if normalize(v) not in located[parent]]
        if len(entries) == len(rest):
            continue
        hidden.add(key)
        if rest:
            replacement = ET.SubElement(group, 'text', dict(e.attrib, **{'data-entity': 'remaining-'+key}))
            chunks = [lines[0].text] + ['、'.join(rest[j:j+4]) for j in range(0, len(rest), 4)]
            for j, chunk in enumerate(chunks):
                ET.SubElement(replacement, 'tspan', {'x': e.get(
                    'x'), 'dy': str(-6*(len(chunks)-1) if j == 0 else 12)}).text = chunk
    selectors += [f'#地名 [data-entity="{i}"]' for i in sorted(hidden)]
    if selectors:
        ET.SubElement(group, 'style').text = ','.join(selectors) + '{display:none}'
    occupied = []
    for t in root.iter(N+'text'):
        if t.get('data-entity') not in hidden:
            box = shape_text(t)
            if box:
                occupied.append(box)
    for t in group.findall('text'):
        box = shape_text(t)
        if box:
            occupied.append(box)
    coords = [(x, y) for x, y, _ in marks]
    new_layer = ET.SubElement(group, 'g', {'clip-path': 'url(#plotClip)' if year == 572 else 'url(#mapclip)'})
    count = Counter()
    for i, (x, y, p) in updates.items():
        existing = by_id.get(i)
        if existing is None:
            existing = by_id.get('text-'+i)
        label = original_names.get((p['parent'], normalize(p['name'])), p['name'])
        name = (existing.text if existing is not None and existing.text else label).strip('※？?')
        approximate = bool(p.get('radiusKm')) or '文獻地望約位' in p['source']
        if approximate:
            name += '？'
        color = existing.get('fill', '#34312d') if existing is not None else '#34312d'
        point = ET.SubElement(new_layer, 'g', {'data-entity': i,
                              'data-seat-x': f'{x:.2f}', 'data-seat-y': f'{y:.2f}'})
        ET.SubElement(point, 'title').text = name+' · '+p['source']+(' · '+p['note'] if p.get('note') else '')
        if not any(math.hypot(x-a, y-b) < 1 for a, b in coords):
            count['newSymbols'] += 1
            ET.SubElement(point, 'circle', {'cx': f'{x:.2f}', 'cy': f'{y:.2f}',
                          'r': '1.5', 'fill': '#695d51' if p['reference'] else '#34312d',
                           'stroke': '#fffaf0', 'stroke-width': '.7', 'paint-order': 'stroke'})
            coords.append((x, y))
        size = 8.6 if year == 572 else 10
        placed = place_label(x, y, name, size, occupied, bounds)
        if placed:
            a, b = placed
            if math.hypot(a-x, b-y) > len(name)*size/2+12:
                ET.SubElement(point, 'line', {'x1': f'{x:.2f}', 'y1': f'{y:.2f}', 'x2': f'{a:.2f}',
                              'y2': f'{b:.2f}', 'stroke': '#827765', 'stroke-width': '.6'})
            attrs = {'x': f'{a:.2f}', 'y': f'{b:.2f}', 'font-size': str(size), 'font-family': 'Songti SC,serif',
                     'fill': color, 'stroke': '#fffaf0', 'stroke-width': '.6', 'paint-order': 'stroke', 'text-anchor': 'middle',
                     'dominant-baseline': 'central', 'data-entity': i}
            if counties.get(i, {}).get('qiao'):
                attrs['text-decoration'] = 'underline'
            elif existing is not None and existing.get('text-decoration'):
                attrs['text-decoration'] = existing.get('text-decoration')
            ET.SubElement(point, 'text', attrs).text = name
        else:
            count['unlabelled'] += 1
        count['added'] += 1
    if not inset and updates:
        cap = ET.SubElement(group, 'text', {'x': '4480' if year == 572 else '5820', 'y': '350' if year == 572 else '310',
                                            'text-anchor': 'end', 'font-family': 'Songti SC,serif', 'font-size': '18', 'fill': '#695d51'})
        cap.text = f'補註{len(updates)}筆縣治；問號為文獻地望約位。'
    tag = ET.tostring(group, encoding='unicode')
    index = original.index('</svg>') if inset else original.rindex('</svg>')
    rendered = original[:index]+BEGIN+tag+END+original[index:]
    ET.fromstring(rendered)
    path.write_text(rendered)
    return dict(count)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--revisions', required=True, type=Path)
    options = parser.parse_args()
    registration = json.load(gzip.open(DATA / 'atlas-registration/chen-registration.json.gz'))
    evidence = json.loads((DATA / 'atlas-registration/chen-county-seat-evidence.geojson').read_text())
    book = json.loads((DATA / 'chen-data.js').read_text().split('=', 1)[1].strip(';\n '))
    counties = {c['id']: c for st in book['regimes']['chen']['states']
                for pr in st['prefectures'] for c in pr['counties']}
    for y, name in [(559, 'map-559'), (562, 'map-562'), (572, 'chen-572-states'), (577, 'map-577'), (577, 'chen-577-jianghuai'), (588, 'map-588')]:
        print(y, name, draw(y, name+'.svg', registration, options.revisions, evidence.get('exclusions', []), counties))
