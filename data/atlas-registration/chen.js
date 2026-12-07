(() => {
  const source = "data/atlas-registration/chen-registration.json.gz?v=20261207c";
  let records;
  async function read() {
    const response = await fetch(source);
    if (!response.ok) throw new Error("陳代配準地理資料讀取失敗");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] !== 31 || bytes[1] !== 139) return JSON.parse(new TextDecoder().decode(bytes));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).json();
  }
  const titles = {497:"南齊州郡縣治所",558:"永定二年 CHGIS 與補繪圖",559:"永定三年修訂州郡、水系與治所",562:"天嘉三年修訂州郡、水系與治所",
    569:"太建元年陳、齊、周疆域",570:"太建二年 CHGIS 州郡縣圖",572:"太建四年原圖治所、水系及 ChinaXMap 政權圖",
    577:"太建九年修訂州郡、水系與治所",588:"禎明二年州郡封國與治所"};
  async function load(year, snapshot = {}) {
    if (!Number.isInteger(year) || year < 557 || year > 588) throw new RangeError("陳代配準年份超出範圍");
    if (!records) records = read().catch(error => { records = null; throw error; });
    const data = await records, sourceYears = new Set();
    const entities = new Map();
    for (const state of snapshot?.states || []) {
      entities.set(state.id, state);
      for (const row of state.rows || []) {
        entities.set(row.id, row);
        for (const county of row.counties || []) entities.set(county.id, county);
      }
    }
    const features = data.years[year].map(([index, reference, name, parent]) => {
      const [g, original, inferred] = data.features[index];
      const sameYearRecord = original.evidenceStart && !inferred && original.sourceStart <= year && year <= original.sourceEnd;
      const sourceYear = sameYearRecord ? year : original.sourceYear;
      if (sourceYear && !sameYearRecord && original.id !== 'chen-admin-footprint'
          && (sourceYear >= 557 && sourceYear <= 588 || titles[sourceYear]))
        sourceYears.add(sourceYear);
      const properties = {...original, sourceYear, name:name || original.name, parent:parent || original.parent,
        status:reference ? "reference" : "annual", inferred:!!inferred};
      if (original.sourcePage || original.radiusKm) {
        properties.note = [properties.note, original.sourcePage && ('《中國行政區劃通史》頁' + original.sourcePage + '。'),
          original.radiusKm && ('約位半徑 ' + original.radiusKm + ' 公里。')].filter(Boolean).join(' ');
      }
      const entity = entities.get(properties.id);
      if (entity?.chenFiefs?.length === 1) {
        const {record, phase} = entity.chenFiefs[0];
        if (properties.level === "prefecture") properties.name = entity.displayName || entity.name;
        if (properties.level === "county" && phase?.fief && record?.rank)
          properties.name = phase.fief + record.rank + "國";
      }
      if (original.sourceYear === 588 && original.level === "prefecture" && year !== 588)
        delete properties.color;
      return {type:"Feature", geometry:data.geometry[g], properties};
    });
    const sources = [...sourceYears].sort((a,b) => a-b).map(y => ({year:y,title:titles[y] || "年末政權疆域參考"}));
    if (year !== 557) sources.push({year,title:"本年年表政區與治所"});
    const note = year === 557 ? "永定元年有政權疆域資料。州郡縣年表自558年起，水系參照572年原圖。"
      : year === 588 ? "州郡縣依禎明二年定稿與本年年表。南陳底色限於可繪的本年州郡，水系沿定稿附現代參考河流。"
      : "州郡縣按本年年表及隸屬定位；沿用鄰年圖面或參考縣治時，可查看各地物所據來源。";
    return {year,sources,note,features,seatNotes:data.seatNotes?.[year] || {}};
  }
  (window.ATLAS_REGISTRATIONS ||= {}).chen = {start:557,end:588,load};
})();
