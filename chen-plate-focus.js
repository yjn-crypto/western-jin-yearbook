/* Each plate has its own pixel frame, including the crop of the Jianghuai inset. */
(() => {
  'use strict';
  let lookup;
  const methods = {
    drawn: '本幅治所符號', 'drawn-ref': '本幅治所符號（參考定位）',
    overlay: '依本年治所資料疊加定位', 'overlay-ref': '依本年採用的參考坐標疊加定位',
    area: '本幅政區範圍標注'
  };
  function readIndex() {
    if (!lookup) {
      lookup = fetch('data/atlas-registration/chen-plate-focus.json?v=20261207c').then(response => {
        if (!response.ok) throw new Error('未能讀取成圖定位資料');
        return response.json();
      }).catch(error => { lookup = null; throw error; });
    }
    return lookup;
  }

  async function locate(file, id) {
    const index = await readIndex(), filename = file.split('/').pop();
    const plate = index[filename], entry = plate?.entries[id];
    if (!entry) return null;
    const [x, y, method] = entry;
    const [level, name, evidence, note] = index.entities[filename.match(/\d{3}/)[0]][id];
    const data = {year:Number(filename.match(/\d{3}/)[0]),
      features:[{properties:{id, level, name, role:method === 'area' ? 'area' : 'seat'}}]};
    window.TONGSHI_CHEN_MAP?.(data);
    if (!data.features.length) return null;
    return {id, name:data.features[0].properties.name, x:x / plate.size[0], y:y / plate.size[1], level,
      role:method === 'area' ? 'area' : 'seat', source:[methods[method], evidence].filter(Boolean).join(' · '), note};
  }

  async function nearest(file, x, y, dx, dy) {
    const plate = (await readIndex())[file.split('/').pop()];
    if (!plate || !(dx > 0 && dy > 0)) return null;
    const [width, height] = plate.size;
    let best = 1, result = null;
    for (const [id, [cx, cy, method]] of Object.entries(plate.entries)) {
      if (!method.startsWith('drawn')) continue;
      const distance = Math.hypot((cx / width - x) / dx, (cy / height - y) / dy);
      if (distance + 1e-6 < best) { best = distance; result = id; }
      else if (Math.abs(distance - best) < 1e-6) result = null;
    }
    return result ? locate(file, result) : null;
  }
  async function locationNote(file, id) {
    const year = file.match(/(\d{3})[^/]*\.svg$/)?.[1];
    const index = await readIndex();
    return index.unlocated?.[year]?.[id] || '';
  }

  // Same native CHGIS registration and plate crops as scripts/chen_plate_coordinates.py.
  const rad = Math.PI / 180;
  const mercator = lat => Math.log(Math.tan(Math.PI / 4 + lat * rad / 2));
  function nativeProject([lon, lat]) {
    return [110.2730460266847 * lon - 9670.30843537573, 5650.555365567624 - 6318.337156031058 * mercator(lat)];
  }
  function crop(x0, y0, scale, left, top) {
    return point => {
      const [x, y] = nativeProject(point);
      return [left + (x - x0) * scale, top + (y - y0) * scale];
    };
  }
  function flatSheet(west, east, north) {
    const scale = 2240 / (east - west), origin = mercator(north);
    return ([lon, lat]) => [80 + (lon - west) * scale, 158 + (origin - mercator(lat)) * scale / rad];
  }

  // 陳572年原圖GIS · 配準模型與控制點. Fitted WGS84 Lambert conformal conic
  // (112°E, 25°N, tangent 32.40588616°), then scan affine in 100 km units.
  function waterProject([lon, lat]) {
    const n = 0.5359135323842238, phi = lat * rad, theta = n * (lon - 112) * rad;
    const s = 0.08181919084262149 * Math.sin(phi);
    const t = Math.tan(Math.PI / 4 - phi / 2) * ((1 + s) / (1 - s)) ** (0.08181919084262149 / 2);
    const rho = 138.33740974611356 * t ** n;
    const u = rho * Math.sin(theta), v = 108.80772156332732 - rho * Math.cos(theta);
    return [(79.71771889741626 * u + 0.5223215638231226 * v + 871.0222701378159) * 2912 / 1888,
      (0.7182939005024874 * u - 79.88516350931677 * v + 697.0835142548683) * 2060 / 1335];
  }

  const project577 = crop(1725, 1370, 2.25, 200, 370);
  function jianghuaiProject(point) {
    const [x, y] = project577(point);
    return [x - 2780 + 20, y - 770 + 112];
  }
  // Clip to each SVG's map frame, excluding titles, margins and legends.
  const frames = new Map([
    ['map-559.svg', [crop(1725, 1740, 2.55, 200, 370), [150, 330, 5850, 5890]]],
    ['map-562.svg', [crop(1725, 1740, 2.55, 200, 370), [150, 330, 5850, 5890]]],
    ['map-577.svg', [project577, [150, 330, 5850, 5890]]],
    ['map-588.svg', [crop(1715.4397205798496, 1846.4, 2.585493000363251, 220, 642.1014870072518), [150, 330, 5850, 5860]]],
    ['chen-577-jianghuai.svg', [jianghuaiProject, [20, 112, 1910, 1422]]],
    ['chen-572-water-seats.svg', [waterProject, [0, 0, 2912, 2060]]],
    ['chen-572-states.svg', [nativeProject, [650, 390, 4490, 3690]]],
    ['chen-562-chgis-fiefs.svg', [nativeProject, [650, 390, 4490, 3690]]],
    ['chen-558-fusion.svg', [flatSheet(102.75, 123, 33.25), [80, 158, 2320, 2257]]],
    ['chen-569-regimes.svg', [flatSheet(91.4, 124, 44), [80, 158, 2320, 2360]]],
    ['chen-570-chgis.svg', [flatSheet(106.8, 123.3, 33.15), [80, 158, 2320, 2519]]],
    ['snapshot-562-chgis.svg', [flatSheet(96, 126, 42), [80, 158, 2320, 2292]]]
  ]);
  async function frameFor(file) {
    const filename = file.split(/[?#]/)[0].split('/').pop(), frame = frames.get(filename);
    if (!frame) return null;
    const [width, height] = (await readIndex())[filename].size;
    const [project, clip] = frame;
    return {width, height, project, clip:clip.slice()};
  }
  window.ChenPlateFocus = {locate, nearest, locationNote, frameFor};
})();
