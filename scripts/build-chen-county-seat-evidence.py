"""Resolve Chen county map omissions using dated CHGIS, Southern Qi and reviewed Chen seats.

Inputs are the existing project data plus the archived Chen/GIS map sources.
The baseline identifies gaps in the previously published plates. Run with Python
3.10+, Shapely 2 and pyproj. County names alone never establish identity.
"""
import argparse
from collections import defaultdict, Counter
from functools import lru_cache
import gzip
import json
import re
import runpy
from pathlib import Path

from pyproj import Transformer
from shapely.geometry import Point, shape

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
QI = runpy.run_path(str(ROOT / "scripts/build-southern-qi-maps.py"))
ANCHORS = (559, 562, 572, 577, 588)
EXCLUDED = {"ch_c0278": (558, 567), "ch_c0156": (568, 588)}
SUIAN = "《通史》1392、1444頁兩條均以隋併龍溪為據。漳浦西南故城由義安郡綏安條具體定位；南安郡條保留隸屬異說，未另立縣治點。"


def read(path):
    return json.loads(gzip.decompress(path.read_bytes()) if path.suffix == ".gz" else path.read_bytes())


def js(path):
    return json.loads(path.read_text().split("=", 1)[1].strip().removesuffix(";"))


def key(name):
    name = re.sub(r"(王國|公國|侯國|伯國|子國|男國|縣|县)$", "", name)
    return QI["key"](name).replace("餘干", "餘乾").replace("余乾", "餘乾").replace("余干", "餘乾")


def active(node, year):
    return max((p for p in node["phases"] if p["start"] <= year <= p["end"]), key=lambda p: p["start"], default=None)


def collect_annual():
    db = js(DATA / "chen-data.js")
    result = defaultdict(dict)
    for year in range(557, 589):
        for regime, info in db["regimes"].items():
            for s in info["states"]:
                if not active(s, year):
                    continue
                for p in s["prefectures"]:
                    pp = active(p, year)
                    if not pp:
                        continue
                    for c in p["counties"]:
                        cp = active(c, year)
                        if not cp:
                            continue
                        source = c.get("source") or cp.get("source") or {}
                        excerpt = source.get("excerpt", "")
                        heading = re.search(rf"(?:^|\n)\s*\d+[、.．]\s*{re.escape(c['base_name'])}", excerpt)
                        if heading:
                            excerpt = excerpt[heading.start():].strip()
                        excerpt = re.split(r"\n\s*\d+[、.．]", excerpt, maxsplit=1)[0]
                        result[year][c["id"]] = dict(id=c["id"], name=cp.get("name") or c["base_name"],
                            base=c["base_name"], parent=p["id"], prefecture=pp.get("name") or p.get("base_name"),
                            state=s["id"], regime=regime, qiao=c.get("qiao") or cp.get("qiao"),
                            page=source.get("book_page"), excerpt=excerpt, phase=(cp["start"], cp["end"]))
    return result


def load_chgis(directory):
    index, ids, variants = defaultdict(list), {}, {}
    for path in sorted(directory.glob("*/*time_cnty_pts*.shp"), reverse=True):
        version = path.parent.name
        project = Transformer.from_crs(path.with_suffix(".prj").read_text(), "EPSG:4326", always_xy=True)
        attrs = QI["dbf_rows"](path.with_suffix(".dbf").read_bytes())
        points = QI["shp_rows"](path.read_bytes())
        for p, raw in zip(attrs, points):
            if not p or not p.get("NAME_CH") or not p.get("BEG_YR") or not p.get("END_YR"):
                continue
            begin, end = int(float(p["BEG_YR"])), int(float(p["END_YR"]))
            if end < 400 or begin > 650 or p.get("TYPE_CH") not in ("县","縣","侯国","侯國","县侯国","县公国","公国","县国","侨县","僑縣"):
                continue
            n = key(p.get("NAME_FT") or p["NAME_CH"])
            variants[key(p["NAME_CH"])] = n
            pt = QI["shp_geometry"](raw)
            if pt is None:
                continue
            lon, lat = project.transform(pt.x, pt.y)
            i = p["SYS_ID"]
            rec = dict(source="CHGIS " + version, sourceId=i, longitude=round(lon,6), latitude=round(lat,6),
                       sourceStart=begin, sourceEnd=end, sourceName=p.get("NAME_FT") or p["NAME_CH"],
                       location=p.get("PRES_LOC") or p.get("PERS_LOC") or "")
            if p.get("TYPE_CH") not in ("侨县","僑縣"):
                index[n].append(rec)
            ids[version, i] = rec
    return index, ids, variants


def qi_sources(shp_file, norm):
    paired, labels = defaultdict(list), defaultdict(set)
    rows = read(DATA / "southern-qi-display/row-data.json.gz")["rows"]
    graph = read(DATA / "southern-qi-display/annual/497.json")
    for state in graph["states"]:
        for pref in state.get("p", []):
            pname = norm(rows[pref["r"]]["name"])
            for county in pref.get("c", []):
                row = rows[county["r"]]
                if row.get("qiao") or row.get("territorial_status") != "territorial" or row.get("parentage_unresolved"):
                    continue
                labels[norm(row["name"]), pname].add(row["id"])
    raw = defaultdict(list)
    for f in read(shp_file)["features"]:
        p = f["properties"]
        if p.get("source_layer") != "县级治所":
            continue
        n = norm(p["NAME_CH"])
        x, y = f["geometry"]["coordinates"][:2]
        raw[n].append(dict(source="南齊497年SHP縣級治所", sourceId=str(int(p["FID_1"])),
                           longitude=round(x,6), latitude=round(y,6), sourceYear=497, sourceName=p["NAME_CH"]))
    qi_by_id = {}
    for f in read(DATA / "southern-qi-maps/annual/497.json")["features"]:
        p = f["properties"]
        if p.get("layer") != "county_seats" or p.get("qiao") or not p.get("source_coordinates"):
            continue
        x, y = p["source_coordinates"]
        qi_by_id[p["entity_id"]] = dict(source="南齊497年年表・" + p["source"].split(":")[0], sourceId=p.get("source_id"),
            sourceYear=497, longitude=round(x,6),latitude=round(y,6),sourceName=p["name"])
    for pair, entries in labels.items():
        if len(entries) == 1 and next(iter(entries)) in qi_by_id:
            paired[pair].append(qi_by_id[next(iter(entries))])
    return labels, paired, raw


def main(args):
    annual = collect_annual()
    baseline = read(args.baseline)
    chgis, ids, variants = load_chgis(args.chgis)
    def norm(n):
        return variants.get(key(n), key(n))
    qi_names, qi_pairs, qi_points = qi_sources(args.qi, norm)
    sets, anchor_seats = defaultdict(set), defaultdict(list)
    for y in (559, 562, 577):
        src = args.revisions / f"陈{y}年水系局部修订/GIS/seats_source.geojson"
        for f in read(src)["features"]:
            p = f["properties"]
            if p["kind"] != "county-seat":
                continue
            i = p["id"]
            if i not in annual[y]:
                continue
            sets[y].add(i)
            if p.get("uncertain"):
                continue
            x, yy = f["geometry"]["coordinates"]
            anchor_seats[i].append((y,dict(longitude=round(x,6),latitude=round(yy,6),source=f"南陳{y}年修訂GIS縣治",
                    sourceId=i,sourceYear=y,note=f"{y}年修訂GIS之源治所坐標。")))
    reviewed = {}
    for p in read(args.review588 / "map.json")["seats"]:
        if p["level"] != "county":
            continue
        i = p["entity_id"]
        source_id = str(p.get("source_id") or "")
        version = re.search(r'V([456])', str(p.get("source")))
        ch = ids.get((version.group(0), source_id)) if version else None
        if ch and p.get("source_class") != "fitted":
            reviewed[i] = dict(**ch, sourceYear=588, reference=False, note=f"588年覆核圖治所對應同一縣實體；{p['reason']}")
        elif p.get("source_class") == "fitted":
            original = p.get("original_fitted_coordinate") or p
            if original.get("longitude") is None or original.get("latitude") is None:
                continue
            entity = annual[588].get(i)
            if not entity:
                continue
            note = p.get("reason") or p.get("coordinate_role") or ""
            note = note.split("本轮依用户允许小幅")[0].strip()
            reviewed[i] = dict(longitude=round(original["longitude"],6), latitude=round(original["latitude"],6),
                               source="南陳588年覆核圖・文獻地望約位", sourceId=i,sourceYear=588,reference=True,
                               note=note, sourcePage=p.get("source_book_page") or entity["page"])
            if p.get("uncertainty_radius_km"):
                reviewed[i]["radiusKm"] = p["uncertainty_radius_km"]
    sets[588] = {p["entity_id"] for p in read(args.review588 / "map.json")["seats"] if p["level"] == "county"}
    annual_seats, areas = defaultdict(set), defaultdict(dict)
    for y, items in baseline["years"].items():
        year = int(y)
        for row in items:
            g, p, *_ = baseline["features"][row[0]]
            if p.get("level") == "county" and p["role"] == "seat":
                annual_seats[year].add(p["id"])
            if p.get("level") == "prefecture" and p["role"] == "area":
                areas[year][p["id"]] = g
    @lru_cache(None)
    def geom(g):
        return shape(baseline["geometry"][g])
    # A link to the other recorded administrative phase requires the same dated
    # prefectural entity or an unchanged prefecture name plus spatial evidence.
    by_pair = defaultdict(list)
    for i, p in reviewed.items():
        r = annual[588].get(i)
        if r:
            by_pair[norm(r["base"]), norm(r["prefecture"])].append((i,p))
    def match(y,r):
        i = r["id"]
        n, pref = norm(r["base"]), norm(r["prefecture"])
        g = areas[y].get(r["parent"])
        def inside(p):
            return g is not None and geom(g).covers(Point(p["longitude"],p["latitude"]))
        def own_site():
            options = [(abs(src-y), src, t) for src,t in anchor_seats.get(i,[]) if annual[src][i]["parent"]==r["parent"]
                       and annual[src][i]["phase"]==r["phase"] and (src==y or not r["qiao"])]
            return min(options,default=(0,0,None))[2]
        def continued(other):
            moved=re.search('遷治|迁治|徙治|移治',r["excerpt"])
            return r["regime"]==other["regime"] and r["parent"]==other["parent"] and not moved and (
                not r["qiao"] or r["phase"]==other["phase"])
        specific = reviewed.get(i)
        same_id = i in annual[588] and continued(annual[588][i])
        pair = (n,pref)
        def dated(p):return p["sourceStart"]<=y<=p["sourceEnd"]
        attested = {
            "ch_c0022": ("40812", "《通史》1365頁據《隋志》遂安郡桐廬條確認齊、梁、陳沿置，平陳廢。原年表同縣轉吳州吳郡後為ch_c0078，588年覆核圖已核定桐盧／桐廬此點。"),
            "ch_c0024": ("40422", "《通史》1365、1380頁明載前京先屬吳郡，曾屬海寧郡，陳末轉信義郡；588年同縣ch_c0175的覆核原點。"),
            "ch_c0031": ("40422", "《陳書》高祖紀及《通史》吳郡、海寧郡條記前京割屬海寧郡；用後來信義郡前京ch_c0175覆核的原點。"),
            "ch_c0407": ("82557", "《通史》1418頁辨析光城合併，陳光城郡治光城，今河南光山；南齊497原圖縣治FID 275亦在此。"),
            "wa_c0035": ("43926", "《通史》1495頁樂梁郡治蕩山在今廣西賀州西南，入陳後同郡縣ch_c0484。齊圖FID 689、當年CHGIS縣點及陳588覆核同址。"),
        }
        if i in attested and not (i=="ch_c0024" and y==559):
            rec, reason = attested[i]
            pt = ids["V6",rec]
            if dated(pt):
                return dict(pt,sourceYear=None,reference=False,sourcePage=r["page"],note=reason)
        # These earlier points have independent evidence for the *local site*,
        # rather than merely corresponding names or approximate regional proximity.
        historical = {
            "ch_c0501": ("41931",905,"《通史》1433頁引《方輿紀要》慈利縣漊中城，明記齊、梁天門郡縣沿革；南齊SHP 497年和CHGIS 263–556年點位同在慈利。"),
            "ch_c0522": ("41931",905,"568年天門郡轉屬荊州，與此前武州同郡縣ch_c0501相承。《通史》1433頁引慈利縣漊中城，同南齊縣治及588覆核地望相符。"),
            "wa_c0061": ("43590",570,"《通史》1498頁據《隋志》竟陵舊霄城，王琳竟陵郡治霄城；齊圖及南朝CHGIS在天門皂市一帶。"),
            "wa_c0062": ("43585",569,"《通史》1498頁考齊末竟陵郡新市、梁承之。採南齊縣點參照，後來改富水，不將原始有效期延長。"),
            "wa_c0063": ("43483",549,"《通史》1498頁據齊末竟陵郡雲杜、梁承之。採南齊地圖所見縣治作參照，陳初確切城址仍待考。"),
        }
        if i in historical:
            record, fid, reason = historical[i]
            original = ids["V6",record]
            q = next((v for group in qi_points.values() for v in group if v["sourceId"]==str(fid)),None)
            if q and abs(q["latitude"]-original["latitude"])<.04 and abs(q["longitude"]-original["longitude"])<.04:
                return dict(q,sourcePage=r["page"],reference=True,note=reason,corroboratingId="CHGIS V6 "+record)
        if specific and same_id and specific.get("sourceStart") is not None and dated(specific):
            return dict(specific,reference=False)
        site = own_site()
        if site and site["sourceYear"] == y:
            return dict(site,reference=False)
        if specific and same_id and specific.get("reference"):
            return specific.copy()
        if site:
            return dict(site,reference=True)
        if r["qiao"]:
            return None
        for old,p in by_pair.get(pair,[]):
            if p.get("sourceStart") is not None and dated(p) and inside(p) and len(by_pair[pair])==1:
                return dict(p,reference=False,note=f"同名縣與同名所屬郡、原郡面相合。{p['note']}")
        def unique(points):
            c={}
            for p in points:
                k=(round(p["longitude"],3),round(p["latitude"],3))
                if k not in c:c[k]=p
            return next(iter(c.values())) if len(c)==1 else None
        inside_ch = [p for p in chgis[n] if dated(p) and inside(p)]
        pt = unique(inside_ch)
        if pt:
            return dict(pt,sourceYear=None,reference=False,note=f"本年有效縣級點，與年表實土縣同名，落在{r['prefecture']}的已配準郡面；同址版本取高版。")
        # For cross-dynasty points require the same county and prefecture in
        # the Qi yearbook or the county's own Chen text naming its Qi predecessor;
        # a locality inside a broad reconstructed Chen area alone is insufficient.
        if len(qi_names.get(pair,())) != 1 or re.search('遷治|迁治|徙治|移治',r["excerpt"]):
            return None
        candidates=qi_pairs.get(pair,[])
        old = unique(candidates)
        matched = [p for p in qi_points[n] if inside(p) or (old and abs(old["longitude"]-p["longitude"]) < .04 and abs(old["latitude"]-p["latitude"]) < .04)]
        raw = unique(matched)
        if raw or (old and inside(old)):
            source = raw or old
            return dict(source,reference=True,note=f"南齊497年{r['prefecture']}同名實土縣，陳年表仍屬此郡。縣治沿用作參考。")
        return None
    decisions = {row["id"]: row for row in read(ROOT / "scripts/chen-county-seat-decisions.json")}
    accepted = defaultdict(dict)
    coverage = {}
    for y in range(557,589):
        missing = set(annual[y]) - annual_seats[y]
        target = missing | (set(annual[y])-sets[y] if y in sets else set())
        found = set()
        for i in sorted(target):
            if i in EXCLUDED:
                continue
            r = annual[y][i]
            value = match(y,r)
            decision = decisions.get(i)
            if (decision and decision["parent"] == r["parent"] and decision["start"] <= y <= decision["end"]
                    and (value is None or (value.get("reference") and not decision["reference"]))):
                value = {k: v for k, v in decision.items()
                         if k not in {"id", "name", "parent", "prefecture", "start", "end"}}
            if value:
                value.update(id=i,name=r["base"],parent=r["parent"],prefecture=r["prefecture"],regime=r["regime"])
                accepted[i][y]=value
                found.add(i)
        coverage[y]=dict(counties=len(annual[y]),previouslyWithoutSeat=len(missing),addedToAnnual=len(missing&found),
                         removedDuplicateSeats=len(set(EXCLUDED)&annual_seats[y]),
                         remainingWithoutSeat=len(missing-found)+len(set(EXCLUDED)&annual_seats[y]),supplementedPlate=len(found-sets[y]) if y in sets else None)
    result = []
    for i, year_rows in sorted(accepted.items()):
        for y,v in sorted(year_rows.items()):
            v = v.copy()
            if result and result[-1]["end"] == y-1 and all(result[-1].get(k)==z for k,z in v.items()) and result[-1]["id"]==i:
                result[-1]["end"]=y
            else:
                result.append(dict(**v,start=y,end=y))
    features = []
    for properties in result:
        longitude, latitude = properties.pop("longitude"), properties.pop("latitude")
        features.append(dict(type="Feature", geometry=dict(type="Point",coordinates=[longitude,latitude]), properties=properties))
    payload=dict(type="FeatureCollection",name="南陳縣治補點與地望依據",features=features, exclusions=[dict(id=i,start=s,end=e,note=SUIAN) for i,(s,e) in EXCLUDED.items()],
                 coverage=coverage)
    args.output.write_text(json.dumps(payload,ensure_ascii=False,indent=1)+"\n")
    print("records",len(result),"entities",len(accepted))
    print({y:coverage[y] for y in ANCHORS})


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for flag in ["chgis","qi","revisions","review588","baseline"]:
        p.add_argument("--"+flag,type=Path,required=True)
    p.add_argument("--output",type=Path,default=DATA/"atlas-registration/chen-county-seat-evidence.geojson")
    main(p.parse_args())
