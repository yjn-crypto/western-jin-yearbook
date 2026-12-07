const shared = new Map();
const slices = new Map();
const layers = {
  regime_areas: ["polity", "area"], regime_boundaries: ["polity", "boundary"],
  province_areas: ["state", "area"], province_boundaries: ["state", "boundary"],
  prefecture_areas: ["prefecture", "area"], prefecture_boundaries: ["prefecture", "boundary"],
  state_seats: ["state", "seat"], prefecture_seats: ["prefecture", "seat"],
  county_seats: ["county", "seat"]
};

function read(path, cache) {
  if (!cache.has(path)) {
    const task = fetch(new URL(path, import.meta.url)).then(response => {
      if (!response.ok) throw new Error(`地理資料讀取失敗：${response.status} ${path}`);
      if (!path.endsWith(".gz")) return response.json();
      return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
    }).catch(error => {
      cache.delete(path);
      throw error;
    });
    cache.set(path, task);
  }
  return cache.get(path);
}

function registration(feature, graph, year, anchor) {
  const p = feature.properties;
  const layer = layers[p.layer];
  if (!layer) return null;
  const [level, role] = layer;
  if (role === "seat" && p.coordinate_role !== "administrative_seat") return null;
  let geometry = feature.geometry || graph[feature.geometry_id];
  if (!geometry) return null;
  if (geometry.type === "GeometryCollection" && role === "boundary") {
    const lines = geometry.geometries.filter(g => g.type === "LineString").map(g => g.coordinates);
    if (!lines.length) return null;
    geometry = {type:"MultiLineString", coordinates:lines};
  }
  const geometryFromAtlas = /464|497/.test(p.source || "") && !(p.source || "").startsWith("CHGIS");
  const borrowed = p.source_projection || p.shared_reference || p.boundary_inferred ||
    ((geometryFromAtlas || level === "polity") && anchor !== year);
  const parent = level === "county" ? p.prefecture_id || p.state_id : level === "prefecture" ? p.state_id : undefined;
  const atlasYear = geometryFromAtlas ? Number(p.source.match(/464|497/)[0]) : anchor;
  return {type:"Feature", geometry, properties: {
    name:p.name, level, role, status:borrowed ? "reference" : "annual", id:p.entity_id || undefined, parent,
    source:p.source, sourceYear:geometryFromAtlas || level === "polity" ? atlasYear : undefined,
    sourceStart:p.coordinate_source_begin ?? p.source_begin, sourceEnd:p.coordinate_source_end ?? p.source_end,
    qiao:p.qiao, memberIds:p.member_entity_ids, note:p.seat_note || p.boundary_evidence || undefined
  }};
}

function supplement(record, year) {
  const {id, name, parent, level, role, sourceRecord, geometry} = record;
  return {type:"Feature", geometry, properties:{
    id, name, parent, level, role, status:year === 497 ? "annual" : "reference", qiao:false,
    source:"齊魏497年 SHP", sourceYear:497, sourceRecord,
    note:year === 497 ? "同年實土機構，按名稱、層級及治所或所屬政區位置配對。"
      : "沿用497年位置。機構、隸屬與年表所錄階段連續，郡域另核所領縣。"
  }};
}

export async function loadMap(dynasty, year) {
  const southernQi = dynasty === "southern-qi";
  if (!Number.isInteger(year) || year < (southernQi ? 479 : 420) || year > (southernQi ? 502 : 479))
    throw new RangeError(`地圖年份超出範圍：${year}`);
  const dir = `../${dynasty}-maps`;
  const [annual, graph, extra] = await Promise.all([
    read(`${dir}/annual/${year}.json`, slices), read(`${dir}/geometries.json.gz`, shared),
    southernQi ? read("./qi497-supplements.json", shared) : []
  ]);
  const anchor = annual.coverage.basemap_year;
  const features = annual.features.map(f => registration(f, graph.geometries, year, anchor)).filter(Boolean);
  const additions = extra.filter(f => f.start <= year && year <= f.end);
  features.push(...additions.map(f => supplement(f, year)));
  const sources = [{year:anchor, title:anchor === 464 ? "劉宋大明八年原圖配準州域與治所" : "齊魏建武四年原圖配準州域與治所"},
    {year, title:"年表本年政區、隸屬與有效 CHGIS 州郡縣資料"}];
  if (additions.length) sources.push({year:497, title:"齊魏 SHP 郡域與縣治"});
  const notes = ["州郡按當年年表分合。共同州域內缺少界線處保留共域，寄治文字不作治所。"];
  if (!southernQi && year >= 465 && year <= 468) notes.push("參照464年底圖，按年保留尚存的北方州區。");
  if (year !== anchor) notes.push(`跨年借用${anchor}圖的界線與治所標為參考。`);
  if (additions.length) notes.push(`497年 SHP 補入${additions.filter(f => f.role === "area").length}個郡域、${additions.filter(f => f.role === "seat").length}處縣治。`);
  if ((!southernQi && [420,479].includes(year)) || (southernQi && [479,502].includes(year)))
    notes.push("易代年沿用年表所錄時段，僅表示該政權的年度斷面。");
  return {year, sources, note:notes.join(""), features};
}
