"""Join the 497 Qi shapefile extract to dated annual entities. Requires Shapely 2."""

from collections import Counter, defaultdict
from functools import lru_cache
import gzip
import json
from pathlib import Path
import runpy
import sys

from shapely.geometry import shape, mapping


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MAPS = DATA / "southern-qi-maps"
DISPLAY = DATA / "southern-qi-display"
OUTPUT = DATA / "atlas-registration" / "qi497-supplements.json"
ANCHOR = 497
# Use the yearbook's existing normalization of variant spellings and rank suffixes.
key = runpy.run_path(str(ROOT / "scripts/build-southern-qi-maps.py"))["key"]


def read(path):
    return json.loads(gzip.decompress(path.read_bytes()) if path.suffix == ".gz" else path.read_bytes())


def entity_index(annual, rows):
    result = {}

    def visit(node, state=None):
        row = rows[node["r"]]
        if row["level"] == "state":
            state = row["id"]
        children = [child for field in ["p", "c", "d", "o"] for child in node.get(field, [])]
        result[row["id"]] = (row, state, tuple(sorted(rows[c["r"]]["id"] for c in children)))
        for child in children:
            visit(child, state)

    # Unassigned rows lack a supported chain of jurisdiction.
    for state in annual["states"]:
        visit(state)
    return result


def certain(record):
    return (record["qiao"] is False and record["territorial_status"] == "territorial"
            and not record.get("uncertain") and not record.get("suspended"))


def main(source):
    graph = read(MAPS / "geometries.json.gz")["geometries"]
    rows = read(DISPLAY / "row-data.json.gz")["rows"]
    years = read(MAPS / "index.json")["years"]
    # The terminal transition year has its own boundary projection.
    years = [year for year in years if year < 502]
    entities, areas, seats = {}, {}, {}
    for year in years:
        entities[year] = entity_index(read(DISPLAY / "annual" / f"{year}.json"), rows)
        areas[year], seats[year] = {}, {}
        for feature in read(MAPS / "annual" / f"{year}.json")["features"]:
            p = feature["properties"]
            entity = p.get("entity_id")
            if not entity:
                continue
            if p["layer"] in ("province_areas", "prefecture_areas"):
                areas[year][entity] = feature["geometry_id"]
            elif p.get("coordinate_role") == "administrative_seat":
                seats[year][entity] = feature["geometry_id"]

    @lru_cache(maxsize=None)
    def geometry(geometry_id):
        return shape(graph[geometry_id])

    def covers(geometry_id, point):
        return geometry_id and geometry(geometry_id).covers(point)

    # Index names within the dated, attached hierarchy. Ambiguous pairings are left out.
    names = defaultdict(list)
    for entity, (row, _, _) in entities[ANCHOR].items():
        names[(row["level"], key(row["name"], row["level"] == "county"))].append(entity)

    source_rows = []
    for item in read(source)["features"]:
        p = item["properties"]
        typ = p["source_layer"]
        spec = {"二级政区": ("prefecture", "area"), "县级治所": ("county", "seat"),
                "二级政区治所": ("prefecture", "seat")}
        if typ not in spec:
            continue
        level, role = spec[typ]
        name = p.get("NAME_CH") or p["名称"]
        source_rows.append((level, role, key(name, level == "county"), shape(item["geometry"]), p))
    counts = Counter((level, role, name) for level, role, name, _, _ in source_rows)
    records = []
    for level, role, name, geom, p in source_rows:
        candidates = names[level, name]
        if len(candidates) != 1 or counts[level, role, name] != 1 or not geom.is_valid:
            continue
        entity = candidates[0]
        anchor, state, children = entities[ANCHOR][entity]
        if not certain(anchor):
            continue
        parent = anchor["parent_id"]
        if not parent or (role == "area" and entity in areas[ANCHOR]):
            continue
        if role == "seat" and entity in seats[ANCHOR]:
            continue

        def eligible(year):
            current = entities[year].get(entity)
            if not current:
                return False
            row, annual_state, annual_children = current
            if (not certain(row) or row["phase_ids"] != anchor["phase_ids"] or annual_state != state
                    or row["parent_id"] != parent or row["name"] != anchor["name"]):
                return False
            if role == "seat":
                # Test a county against its own parent prefecture, not the much larger state.
                # Require the prefecture's own polygon for its seat and the state's for both.
                host = parent if level == "county" else entity
                return (entity not in seats[year] and covers(areas[year].get(host), geom)
                        and covers(areas[year].get(state), geom))
            # New prefecture extents require an independent mapped seat contained in the
            # source polygon, the same component counties and the same state every year.
            loc = seats[year].get(entity)
            state_id = areas[year].get(state)
            if (entity in areas[year] or children != annual_children or not loc or not state_id
                    or not geom.covers(geometry(loc)) or not geometry(state_id).covers(geom.representative_point())):
                return False
            # An overlapping dated polygon is stronger evidence than the reference shape.
            for other, other_gid in areas[year].items():
                other_entity = entities[year].get(other)
                if other_entity and other_entity[0]["level"] == "prefecture":
                    if geom.intersection(geometry(other_gid)).area > 0.02 * geom.area:
                        return False
            return True

        if not eligible(ANCHOR):
            continue
        start = end = ANCHOR
        while start - 1 in entities and eligible(start - 1):
            start -= 1
        while end + 1 in entities and eligible(end + 1):
            end += 1
        records.append({"id": entity, "name": anchor["name"], "parent": parent, "level": level,
                        "role": role, "start": start, "end": end, "sourceRecord": int(p["FID_1"]),
                        "geometry": mapping(geom.simplify(.0005, preserve_topology=True))})
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n")
    print("497 supplements", Counter((r["role"], r["level"]) for r in records))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
