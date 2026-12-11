"""Read three dated inventories in part III, chapter IV of the 2014 Fudan EPUB."""
import html
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

# Character pairs restricted to names in these tables. Keep 并州、于陵、范陽、發干.
PAIRS = "万萬与與业業东東丰豐临臨为為丽麗义義乌烏乐樂乡鄉云雲亲親仓倉仪儀众眾会會伤傷兖兗党黨兰蘭关關兴興兹茲内內军軍农農冯馮凉涼刘劉刚剛删刪剑劍剧劇区區华華单單卢盧卧臥卫衛历歷厉厲厌厭县縣双雙发發叶葉吕呂吴吳围圍国國垫墊壮壯壶壺复復头頭娄婁媪媼孙孫宁寧宝寶宫宮寻尋寿壽将將属屬巩鞏师師带帶广廣庄莊庆慶庐廬庞龐廪廩开開张張弥彌归歸当當怀懷扬揚敛斂无無显顯晋晉杨楊极極枣棗栋棟梦夢毕畢汉漢沟溝泸瀘泽澤泾涇浈湞济濟浑渾润潤渊淵渔漁温溫溇漊潍濰潜潛濑瀨灵靈献獻瓯甌盐鹽监監盖蓋砀碭禄祿离離筑築纪紀纳納纶綸终終绍紹绎繹经經绛絳绥綏绵綿缑緱编編缗緡缯繒罗羅羡羨肃肅胜勝胶膠舆輿节節芜蕪苍蒼苏蘇荆荊荡蕩荥滎莱萊莲蓮获獲营營萧蕭蓝藍蓟薊蕲蘄虑慮虚虛蚕蠶观觀许許诸諸谈談谢謝谯譙贝貝贲賁贵貴费費贺賀资資赣贛赵趙轵軹辽遼迁遷进進远遠连連邓鄧邬鄔邹鄒邺鄴郏郟郑鄭郓鄆郦酈郸鄲酂酇钱錢铚銍铜銅锡錫镂鏤镇鎮镡鐔长長门門间間闻聞阆閬阐闡阳陽阴陰陆陸陇隴陈陳陉陘陕陝随隨隶隸韦韋项項顺順须須顿頓颍潁频頻额額风風饶饒馆館马馬驷駟骊驪鲁魯鲖鮦鲜鮮鸢鳶鹑鶉鹯鸇黄黃黾黽齐齊龙龍钟鍾余餘"
HANT = dict(zip(PAIRS[::2], PAIRS[1::2]))
# 南欒 uses the identification in part III, ch. 1, 冀州巨鹿郡 §3.
# The 平原 glyph is not 鬲 (see 平原郡 §5). Retain a structural transcription.
GLYPHS = ("欒", "⿱𠮛⿵冂羊", "㡉", "䣖", "𨻻")


def parse(source, chapter, year):
    text = source.read(f"EPUB/xhtml/chapter{chapter}.xhtml").decode()
    images = iter(GLYPHS)
    text, count = re.subn(r"<img\b[^>]*>", lambda _: next(images), text)
    assert count == 5
    result = []
    for p in re.findall(r"<(?:p|h[1-6])\b.*?>(.*?)</(?:p|h[1-6])>", text, re.S)[2:]:
        line = html.unescape(re.sub(r"<.*?>|\s", "", p))
        if not line:
            continue
        head = re.fullmatch(r"[一二三]、(曹魏|蜀汉|孙吴)(.+?)（(\d+)）的州郡诸县", line)
        if head:
            power, era, date = head.groups()
            assert int(date) == year
            continue
        state = re.match(r"(?!\d)(?:（[一二三四五六七八九十]+）)?(.+?)，治([^（。]+)(?:（[^）]*）)?。", line)
        if line.startswith("附公孙氏政区") or state:
            if state:
                name, seat = state.groups()
            else:
                power, era, name, seat = "公孙氏", "", "", ""
            group = dict(year=year, power=power, era=era, state=name, seat=seat, units=[])
            result.append(group)
            continue
        row = re.fullmatch(r"(\d+)．(.+?)，治([^（，,]+)(?:（[^）]*）)?[，,](\d+)县：(.+?)。?", line)
        if not row:
            raise ValueError(line[:64])
        seq, prefecture, center, total, names = row.groups()
        counties = re.split("[、，]", names)
        # A redundant suffix occurs only in the 221 entry of 巨鹿.
        if prefecture == "巨鹿郡" and "鄡县" in counties:
            counties[counties.index("鄡县")] = "鄡"
        assert len(counties) == int(total) and all(counties), (year, name, prefecture)
        group["units"].append([int(seq), prefecture, center, counties])
    return result


def build(path):
    with ZipFile(path) as source:
        data = [state for i, y in enumerate((221, 239, 262)) for state in parse(source, 60+i, y)]
    for g in data:
        print(g["year"], g["power"], g["state"], len(g["units"]), sum(len(u[3]) for u in g["units"]))
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    raw = raw.translate(str.maketrans(HANT)).replace("谷城", "穀城")
    result = 'window.THREE_KINGDOMS = {pairs:' + json.dumps(PAIRS, ensure_ascii=False) + ',states:' + raw + '};\n'
    (Path(__file__).resolve().parents[1] / "data/three-kingdoms.js").write_text(result, encoding="utf-8")


if __name__ == "__main__":
    build(sys.argv[1])
