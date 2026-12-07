(() => {
  'use strict';
  const titles = {
    505: '天監四年校訂圖', 530: '中大通二年校訂圖',
    534: '中大通六年 CHGIS 斷面', 555: '紹泰元年 CHGIS 斷面'
  };
  let pending;
  async function loadPackage() {
    const response = await fetch('data/atlas-registration/southern-liang-registration.json.gz');
    if (!response.ok) throw new Error('蕭梁配準資料讀取失敗');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] !== 31 || bytes[1] !== 139) return JSON.parse(new TextDecoder().decode(bytes));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).json();
  }
  (window.ATLAS_REGISTRATIONS ||= {})['southern-liang'] = {
    start: 502, end: 557,
    async load(year) {
      if (!Number.isInteger(year) || year < 502 || year > 557) throw new Error('年份超出蕭梁年表範圍');
      if (!pending) pending = loadPackage().catch(error => { pending = null; throw error; });
      const data = await pending;
      const features = [];
      for (const [index, level, role, id, name, parent, status, anchor, source, intervals] of data.features) {
        if (!intervals.some(([start,end]) => start <= year && year <= end)) continue;
        features.push({type: 'Feature', geometry: data.geometries[index],
          properties: {id, name, parent, level, role, status, source, sourceYear: anchor || year}});
      }
      const [located, states, prefs, missing, dates] = data.counts[year];
      let note = `對照本年年表，定位 ${located} 條治所，另有 ${missing} 條尚缺定位。已連接 ${states} 個州域與 ${prefs} 個郡域；跨年借用的形狀與點位列為參考。`;
      if (year >= 548) note += '侯景之亂及梁末的控制範圍仍有缺口。';
      return {year, sources: dates.map(y => ({year: y, title: titles[y]})), note, features};
    }
  };
})();
