(() => {
  const source = "data/atlas-registration/chen-registration.json.gz";
  let records;
  async function read() {
    const response = await fetch(source);
    if (!response.ok) throw new Error("陳代配準地理資料讀取失敗");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] !== 31 || bytes[1] !== 139) return JSON.parse(new TextDecoder().decode(bytes));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).json();
  }
  const titles = {558:"永定二年 CHGIS 與補繪圖",559:"永定三年修訂州郡、水系與治所",562:"天嘉三年修訂州郡、水系與治所",
    569:"太建元年陳、齊、周疆域",570:"太建二年 CHGIS 州郡縣圖",572:"太建四年原圖治所、水系及 ChinaXMap 政權圖",
    577:"太建九年修訂州郡、水系與治所",588:"禎明二年州郡封國與治所"};
  async function load(year) {
    if (!Number.isInteger(year) || year < 557 || year > 588) throw new RangeError("陳代配準年份超出範圍");
    if (!records) records = read().catch(error => { records = null; throw error; });
    const data = await records, sourceYears = new Set();
    const features = data.years[year].map(([index, reference, name, parent]) => {
      const [g, original] = data.features[index];
      if (original.sourceYear) sourceYears.add(original.sourceYear);
      const properties = {...original, name:name || original.name, parent:parent || undefined,
        status:reference ? "reference" : "annual"};
      if (original.sourceYear === 588 && original.level === "prefecture" && year !== 588)
        delete properties.color;
      return {type:"Feature", geometry:data.geometry[g], properties};
    });
    const sources = [...sourceYears].sort((a,b) => a-b).map(y => ({year:y,title:titles[y] || "年末政權疆域參考"}));
    sources.push({year,title:"年表本年州郡縣建制與有效 CHGIS 坐標"});
    const note = year === 557 ? "陳年表多數州郡縣始於558年。本圖採永定元年政權界及年內可辨建制。"
      : "按本年年表核對隸屬。鄰年沿用的州郡面、治所另標原圖參照。水系保留原圖年代。";
    return {year,sources,note,features};
  }
  (window.ATLAS_REGISTRATIONS ||= {}).chen = {start:557,end:588,load};
})();
