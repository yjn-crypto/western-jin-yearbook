"""Index Chen yearbook entities on the exact map plates shown in the reader.

Pass --revisions pointing to the November revised GIS folders and the 572 GIS.
Run after rebuilding the annual registration and the supplementary plate symbols.
The lookup is in display pixels. The WGS84 evidence stays in the annual data.
"""
import argparse
import gzip
import json
from collections import defaultdict
from math import degrees, hypot, log, pi, radians, tan
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from chen_plate_coordinates import plate_xy

ROOT = Path(__file__).resolve().parents[1] / 'data'
MAPS = ROOT / 'research-maps'
DATA = ROOT / 'atlas-registration'
SVG = '{http://www.w3.org/2000/svg}'


def jsonfile(path):
    return json.loads(path.read_text())


def circles_with_ids(root):
    """Directly attributed symbols, including counties printed at a shared seat."""
    positions = {}
    for el in root.iter():
        ident = el.get('data-entity')
        colocated = el.get('data-county-entities', '')
        if not (ident or colocated):
            continue
        if el.get('data-seat-x') is not None and el.get('data-seat-y') is not None:
            point = float(el.get('data-seat-x')), float(el.get('data-seat-y'))
        else:
            circle = el if el.tag == SVG + 'circle' else el.find('.//' + SVG + 'circle')
            if circle is None:
                continue
            point = float(circle.get('cx')), float(circle.get('cy'))
        for code in [ident, *colocated.split(',')]:
            if code:
                positions[code] = point
    return positions


def annual_entities(archive, year):
    by_id = defaultdict(dict)
    for row in archive['years'][str(year)]:
        geometry, props, *_ = archive['features'][row[0]]
        ident = props['id']
        if props['level'] in ('state', 'prefecture', 'county') and props['role'] in ('seat', 'area'):
            by_id[ident][props['role']] = (archive['geometry'][geometry], props, bool(row[1]))
    return by_id


def make_page(root, places):
    _, _, width, height = map(float, root.get('viewBox').split())
    entries = {ident: [round(x, 1), round(y, 1), method] for ident, (x, y, method) in places.items()
               if 0 <= x < width and 0 <= y < height}
    return {'size': [int(width), int(height)], 'entries': entries}


def main_plate(name, year, entities, revisions):
    root = ET.parse(MAPS / (name + '.svg')).getroot()
    symbols = circles_with_ids(root)
    if year in (559, 562, 577):
        source = revisions / f'陈{year}年水系局部修订/GIS/seats_display.geojson'
        for f in jsonfile(source)['features']:
            ident = f['properties']['id']
            # New attributed markers supersede an earlier printed position.
            symbols.setdefault(ident, plate_xy(year, *f['geometry']['coordinates'][:2]))
    labels = {}
    for el in root.iter(SVG + 'text'):
        ident = el.get('data-entity', '').split('_part_')[0]
        if ident and el.get('x') and el.get('y'):
            labels.setdefault(ident, (float(el.get('x')), float(el.get('y'))))
    places = {}
    for ident, roles in entities.items():
        if 'seat' in roles:
            geom, _, reference = roles['seat']
            if ident in symbols:
                x, y = symbols[ident]
                method = 'drawn-ref' if reference else 'drawn'
            else:
                x, y = plate_xy(year, *geom['coordinates'][:2])
                method = 'overlay-ref' if reference else 'overlay'
            if 150 <= x <= 5850 and 330 <= y <= 5920:
                places[ident] = (x, y, method)
        elif 'area' in roles and ident in labels:
            places[ident] = (*labels[ident], 'area')
    return make_page(root, places)


def mercator(lat):
    return degrees(log(tan(pi / 4 + radians(lat) / 2)))


def chgis_symbols(root, year, entities, dynamic):
    # The two national plates were drawn in the CHGIS native pixel frame. Match
    # dated, same-level names to an independently located annual entity and a
    # symbol actually present on this sheet. Do not snap to an unrelated dot.
    raw = defaultdict(set)
    for field, level in [('stateSeats', 'state'), ('prefSeats', 'prefecture'), ('countySeats', 'county')]:
        for seat in dynamic[field]:
            if seat['b'] <= year <= seat['e']:
                raw[level, seat['k']].add((seat['x'], seat['y']))
    pixels = defaultdict(list)
    for el in root.iter(SVG + 'circle'):
        x, y = float(el.get('cx')), float(el.get('cy'))
        pixels[round(x), round(y)].append((x, y))
    found = {}
    for ident, roles in entities.items():
        if 'seat' not in roles:
            continue
        geom, props, _ = roles['seat']
        name = re.sub(r'(王國|公國|侯國|伯國|子國|男國|郡|尹|國|縣|州)$', '', props['name'])
        x, y = plate_xy(572, *geom['coordinates'][:2])
        matches = [(cx, cy) for cx, cy in raw[props['level'], name] if hypot(x-cx, y-cy) <= 23]
        if len(matches) != 1:
            continue
        cx, cy = matches[0]
        # Published native coordinates were rounded to 0.1 px; GIS overlays
        # used full precision. Only an actual plotted center may be returned.
        near = [(sx, sy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                for sx, sy in pixels[round(cx)+dx, round(cy)+dy] if hypot(sx-cx, sy-cy) <= .13]
        if near:
            found[ident] = min(near, key=lambda point: hypot(point[0]-cx, point[1]-cy))
    return found


def projected_page(name, entities, frame, extent=None, dynamic=None, year=None):
    """Selection on a second plate is a transient, explicitly attributed layer."""
    root = ET.parse(MAPS / (name + '.svg')).getroot()
    explicit = chgis_symbols(root, year, entities, dynamic) if dynamic else {}
    explicit.update(circles_with_ids(root))
    places = {}
    for ident, roles in entities.items():
        if 'seat' not in roles:
            continue
        geom, _, reference = roles['seat']
        lon, lat = geom['coordinates'][:2]
        if extent:
            west, east, south, north = extent
            if not (west <= lon <= east and south <= lat <= north):
                continue
        xy = explicit.get(ident) or frame(lon, lat)
        # The map frame excludes the legend, margin and printed title.
        if not extent and not (650 <= xy[0] <= 4490 and 390 <= xy[1] <= 3690):
            continue
        method = 'drawn' if ident in explicit else 'overlay'
        places[ident] = (*xy, method + ('-ref' if reference else ''))
    return make_page(root, places)


def inset_page(parent):
    root = ET.parse(MAPS / 'chen-577-jianghuai.svg').getroot()
    inset = root.find('.//' + SVG + 'svg')
    left, top, width, height = map(float, inset.get('viewBox').split())
    scale = float(inset.get('width')) / width
    assert abs(scale - float(inset.get('height')) / height) < 1e-8
    places = {ident: ((x-left)*scale + float(inset.get('x')), (y-top)*scale + float(inset.get('y')), method)
              for ident, (x, y, method) in parent['entries'].items() if left <= x < left+width and top <= y < top+height}
    return make_page(root, places)


def water_plate(entities, revisions):
    root = ET.parse(MAPS / 'chen-572-water-seats.svg').getroot()
    anchors = {}
    for f in jsonfile(revisions / '陈572年原图GIS/gis/ancient_seats.geojson')['features']:
        p = f['properties']
        anchors[tuple(round(a, 5) for a in f['geometry']['coordinates'][:2])] = (p['pixel_x'], p['pixel_y'])
    places = {}
    for ident, roles in entities.items():
        if 'seat' not in roles:
            continue
        geom, p, ref = roles['seat']
        key = tuple(round(a, 5) for a in geom['coordinates'][:2])
        if p.get('sourceYear') == 572 and '符號' in p['source'] and key in anchors:
            places[ident] = (*anchors[key], 'drawn-ref' if ref else 'drawn')
    return make_page(root, places)


def build(revisions):
    with gzip.open(DATA / 'chen-registration.json.gz', 'rt') as inp:
        archive = json.load(inp)
    years = {y: annual_entities(archive, y) for y in (558, 559, 562, 569, 570, 572, 577, 588)}
    pages = {f'map-{y}': main_plate(f'map-{y}', y, years[y], revisions) for y in (559, 562, 577, 588)}
    pages['chen-577-jianghuai'] = inset_page(pages['map-577'])
    pages['chen-572-water-seats'] = water_plate(years[572], revisions)
    dynamic = json.loads((ROOT / 'chen-map-dynamic.js').read_text().split('=', 1)[1].strip().removesuffix(';'))
    for name, y in [('chen-572-states', 572), ('chen-562-chgis-fiefs', 562)]:
        pages[name] = projected_page(name, years[y], lambda lon, lat: plate_xy(572, lon, lat), dynamic=dynamic, year=y)
    # Extents of the original flat CHGIS sheets. WGS84 Mercator, 2,240 px inner width.
    for name, y, extent in [('chen-558-fusion', 558, (102.75, 123, 16.1, 33.25)),
                            ('chen-569-regimes', 569, (91.4, 124, 16.8, 44)),
                            ('chen-570-chgis', 570, (106.8, 123.3, 17.5, 33.15)),
                            ('snapshot-562-chgis', 562, (96, 126, 17.5, 42))]:
        west, east, _, north = extent
        scale = 2240 / (east - west)
        def frame(lon, lat):
            return 80 + (lon-west)*scale, 158 + (mercator(north)-mercator(lat))*scale
        pages[name] = projected_page(name, years[y], frame, extent)
    out = {name + '.svg': page for name, page in pages.items()}
    out['unlocated'] = archive.get('seatNotes', {})
    out['entities'] = {}
    for y, items in years.items():
        names = {}
        for i, roles in items.items():
            _, props, _ = roles.get('seat') or roles['area']
            names[i] = [props['level'], props['name']]
            if 'evidenceStart' in props:
                names[i] += [props['source'], props.get('note', '')]
        out['entities'][y] = names
    (DATA / 'chen-plate-focus.json').write_text(json.dumps(out, separators=(',', ':'))+'\n')
    print({name: len(page['entries']) for name, page in pages.items()})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--revisions', required=True, type=Path)
    build(parser.parse_args().revisions)
