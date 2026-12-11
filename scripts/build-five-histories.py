"""Rebuild the site's read-only annual sources from 五史地方行政制度编年联检.html.

Run with Python 3 and the exported HTML path. Its JSON is read as data.
Retain source ordering, all cells, and the distinction between date and range.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'data' / 'five-histories'
CUTS = (220, 266, 317, 385, 420, 450, 479, 502, 557, 589)


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def build(source):
    text = source.read_text(encoding='utf-8-sig')
    data, _ = json.JSONDecoder().raw_decode(text.split('const D=', 1)[1].lstrip())
    rows = data.pop('rows')
    keys = data['keys']
    records = [dict(zip(keys, row, strict=True)) for row in rows]
    if len({r['rid'] for r in records}) != len(rows):
        raise ValueError('Duplicate source record IDs')
    counts = defaultdict(lambda: [0, 0, 0])
    for r in records:
        if r['group'] not in ('单年材料', '事件推年'):
            continue
        if r['y'] is None or r['y'] != r['z']:
            raise ValueError(r['rid'])
        year = counts[r['y']]
        year[int(r['group'] == '事件推年')] += 1
        year[2] += int(r['risk'])
    # Slice the original sequence at year boundaries. Rows with only an upper
    # bound stay in their original order. They never count as annual evidence.
    starts = [0] + [next(i for i, r in enumerate(records)
                         if r['y'] is not None and r['y'] >= year) for year in CUTS] + [len(rows)]
    blocks = []
    OUT.mkdir(parents=True, exist_ok=True)
    for start, end in zip(starts, starts[1:]):
        years = [r['y'] for r in records[start:end] if r['y'] is not None]
        first, last = min(years), max(years)
        if blocks and first <= blocks[-1]['last']:
            raise ValueError('Source years out of order')
        name = ('before-220' if last < 220 else 'after-588' if first > 588 else f'{first}-{last}')
        dest = OUT / (name + '.json.gz')
        dest.write_bytes(gzip.compress(compact(rows[start:end]).encode(), mtime=0))
        blocks.append(dict(file=dest.name, first=first, last=last, count=end-start))
        print(dest.name, end-start, dest.stat().st_size)
    data.update(blocks=blocks, counts=dict(sorted(counts.items())), groups=Counter(r['group'] for r in records))
    (OUT / 'catalog.js').write_text('window.FIVE_HISTORY_INDEX = ' + compact(data) + ';\n', encoding='utf-8')
    print('Records', data['groups'])
    print('Years 220–588', [sum(counts[y][n] for y in range(220, 589)) for n in range(3)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    build(parser.parse_args().source)
