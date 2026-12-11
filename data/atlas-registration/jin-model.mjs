const packages = new Map();
const anchors = {
  "western-jin": {
    281: "太康二年州郡國縣全圖",
    289: "太康十年州郡縣與封國、都督區修訂圖",
    304: "永興元年三底圖年度 GIS",
    308: "永嘉二年州郡縣與郡界續修圖"
  },
  "eastern-jin": {
    351: "永和七年州郡縣修訂圖",
    382: "太元七年政區與治所配準圖"
  }
};

async function read(url, compressed = false) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`無法載入晉代年度地圖資料（HTTP ${response.status}）`);
  if (!compressed) return response.json();
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 31 || bytes[1] !== 139) return JSON.parse(new TextDecoder().decode(bytes));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}

function decodeRing(deltas) {
  const coordinates = [];
  let x = 0, y = 0;
  for (let i = 0; i < deltas.length; i += 2) {
    x += deltas[i];
    y += deltas[i + 1];
    coordinates.push([x / 1e5, y / 1e5]);
  }
  return coordinates;
}

function decodeGeometry([type, data]) {
  if (type === "p") return {type: "Point", coordinates: data};
  if (type === "a") return {type: "Polygon", coordinates: data.map(decodeRing)};
  return {type: "MultiPolygon", coordinates: data.map(p => p.map(decodeRing))};
}

function getPackage(slug) {
  if (!packages.has(slug)) {
    const url = file => new URL(`${slug}-${file}`, import.meta.url);
    const pending = Promise.all([
      read(url("years.json")), read(url("geometry.json.gz"), true)
    ]).then(([table, packed]) => ({table, packed, decoded: new Map()}))
      .catch(error => { packages.delete(slug); throw error; });
    packages.set(slug, pending);
  }
  return packages.get(slug);
}

export async function loadMap(slug, year) {
  const {table, packed, decoded} = await getPackage(slug);
  if (slug === "western-jin") globalThis.TONGSHI_JIN_SEATS?.(table);
  const dates = Object.keys(anchors[slug]).map(Number);
  const nearest = dates.reduce((a, b) => Math.abs(year - a) <= Math.abs(year - b) ? a : b);
  if (!Object.hasOwn(table.sources, year)) throw new Error(`${year} 年超出本朝年表範圍`);
  const features = [];
  for (const [geometryId, level, role, id, name, parent, status, source, anchorYear, color, intervals] of table.rows) {
    if (!intervals.some(([start, end]) => start <= year && year <= end)) continue;
    if (!decoded.has(geometryId)) decoded.set(geometryId, decodeGeometry(packed[geometryId]));
    let geometry = decoded.get(geometryId);
    // Keep the rings of each province, including holes, for area selection.
    // Its ordinary boundary is still rendered without a fill.
    if (role === "boundary" && level !== "state" && geometry.type !== "Point") {
      const lines = geometry.type === "Polygon" ? geometry.coordinates : geometry.coordinates.flat();
      geometry = {type: "MultiLineString", coordinates: lines};
    }
    features.push({type: "Feature", geometry, properties: {
      name, level, role, id, parent, status, source, sourceYear: anchorYear, ...(color ? {color} : {})
    }});
  }
  const [areas, added, references] = table.counts[year];
  const sourceYears = Array.from(new Set([nearest, ...table.sources[year]]));
  const outside = year < dates[0] || year > dates.at(-1);
  const parts = [
    `依 ${year} 年州郡縣表取有效建置與當年隸屬。主要對照 ${nearest} 年圖${outside ? '（已越出本組最早或最晚的成圖年）' : ''}。`,
    `${areas} 個郡面與定稿圖匹配，補入既有年度圖未列的治所 ${added} 處。`
  ];
  if (references) parts.push(`${references} 處治所採用同一建置階段的參考圖位。`);
  if (slug === "eastern-jin" && nearest === 382) parts.push("382 年圖中可唯一對應的實州外緣單列參照，僑置地名與原籍不代作寄治。");
  return {year, sources: sourceYears.map(y => ({year: y, title: anchors[slug][y]})), note: parts.join(""), features};
}
