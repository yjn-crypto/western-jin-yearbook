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
  window.ChenPlateFocus = {locate, nearest, locationNote};
})();
