/* Extract the same final, reviewed annual features used by the live Western Jin map.
   Run through build-jin-atlas-registration.py. Node.js 18+ and the repository are sufficient. */
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const vm = require("node:vm");
const crypto = require("node:crypto");
const repo = path.resolve(__dirname, "..");
const output = process.argv[2];
if (!output) throw new Error("An output directory is required.");

function readJSON(name) {
  const bytes = fs.readFileSync(path.join(repo, name));
  return JSON.parse(name.endsWith(".gz") ? zlib.gunzipSync(bytes) : bytes);
}

global.window = global;
const required = [
  "data/jin-data.js", "data/jin-admin-review.js", "data/jin-289-restorations-20261007.js",
  "data/jin-fief-abolitions-20261007.js", "jin-admin-review.js", "data/princes.js",
  "data/jin-ruler-constraints.js", "data/jin-multi-kingdoms.js", "jin-kingdom-table.js",
  "data/five-rank-fiefs.js", "jin-map-model.js", "data/jin-map-reference-fiefs-20261007.js",
  "data/jin-local-connectivity-20261007.js", "data/jin-289-fief-map-review-20261007.js",
  "data/jin-detail-map-review-20261007.js", "data/jin-oct11-map-review.js",
  "jin-annual-map-model.js", "data/eastern-jin-data.js"
];
for (const filename of required) {
  vm.runInThisContext(fs.readFileSync(path.join(repo, filename), "utf8"), {filename});
}
function save(name, data) {
  fs.writeFileSync(path.join(output, name), JSON.stringify(data));
}
save("east-rows.json", EASTERN_JIN_DATA.annual);

const shapes = {}, geometryCache = new WeakMap(), years = {};
function geometryKey(geometry) {
  if (geometryCache.has(geometry)) return geometryCache.get(geometry);
  const id = crypto.createHash("sha1").update(JSON.stringify(geometry)).digest("hex").slice(0, 16);
  shapes[id] ||= geometry;
  geometryCache.set(geometry, id);
  return id;
}
const shared = {};
const dir = "data/jin-maps/three-basemap-annual/";
for (const filename of fs.readdirSync(path.join(repo, dir))) {
  if (filename.startsWith("geometry-") && filename.endsWith(".gz")) {
    Object.assign(shared, readJSON(dir + filename).geometries);
  }
}
const layers = new Set(["prefecture_areas", "county_seats", "prefecture_seats", "state_seats", "regime_areas", "kingdom_areas"]);
for (let year = 266; year <= 316; year++) {
  const slice = readJSON(dir + year + ".json");
  slice.geometries = {...shared, ...slice.geometries};
  const map = JIN_ANNUAL_MAP_MODEL.hydrateThreeBasemap(slice, year);
  const rows = [];
  for (const {properties: p, geometry} of map.geojson.features) {
    if (!layers.has(p.layer) || p.is_context || p.is_reference || !geometry) continue;
    if (p.layer === "regime_areas" && !p.is_jin) continue;
    rows.push([
      p.layer, p.entity_id || p.fief_id, p.display_name || p.name, p.state_id || "",
      p.prefecture_id || "", geometryKey(geometry), p.color || "", p.source || "",
      p.coordinate_source_begin ?? null, p.coordinate_source_end ?? null, p.member_entity_ids || []
    ]);
  }
  years[year] = rows;
}
save("west-years.json", years);
save("west-geos.json", shapes);
