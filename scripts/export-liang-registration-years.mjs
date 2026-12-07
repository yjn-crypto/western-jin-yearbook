// Export the reviewed geographic entities and dated CHGIS joins used by the website.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createLiangContext, root} from './liang-snapshot-context.mjs';

const output = process.argv[2];
if (!output) throw new Error('Usage: node export-liang-registration-years.mjs OUTPUT_DIRECTORY');
fs.mkdirSync(output, {recursive: true});
const context = createLiangContext();
for (const file of ['data/liang-map-dynamic.js', 'liang-map-model.js']) {
  vm.runInContext(fs.readFileSync(new URL(file, root), 'utf8'), context, {filename: file});
}
const {LIANG_DYNAMIC_MAP: map, LIANG_MAP_MODEL: model} = context.window;

for (let year = 502; year <= 557; year++) {
  const snapshot = context.buildLiangSnapshot(year);
  const entities = [];
  function record(item, level, parent) {
    entities.push({
      id: item.id, name: item.name, level, parent,
      begin: item.phase.start, end: item.phase.end, uncertain: item.uncertain
    });
  }
  for (const state of snapshot.states) {
    record(state, 'state', '');
    for (const prefecture of state.rows) {
      if (!prefecture.unknownPrefecture) record(prefecture, 'prefecture', state.id);
      for (const county of prefecture.counties) record(county, 'county', prefecture.id);
    }
  }
  const points = model.resolve(snapshot, year, map).features.map(feature => ({
    id: feature.entity_id, name: feature.entity.name, level: feature.level,
    parent: feature.level === 'county' ? feature.row.id : feature.level === 'prefecture' ? feature.state.id : '',
    seat: [feature.seat.lon, feature.seat.lat], source: feature.seat.s, sourceId: feature.seat.i,
    method: feature.method
  }));
  fs.writeFileSync(path.join(output, year + '.json'), JSON.stringify({entities, points}));
}
