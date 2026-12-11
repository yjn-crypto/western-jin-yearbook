/* 東晉《通史》校讀。限定第五編的實體及期段，不按同名批改。
 * 來源、用字取捨及展示推定見 reports/tongshi-eastern-jin.md。
 * 年表資料解碼後會共用相同物件；調整子表之前，僅複製需要變動的路徑。 */
(function (global) {
  'use strict';
  const data = global.EASTERN_JIN_DATA;
  if (!data || data.meta.tongshiEpub) return;
  const years = data.annual;
  const notes = {
    ej5_s19869: '第九節州序。原識文從南陽以下殘缺。西晉末荊州領十五郡，南陽以下為順陽、義陽、隨、新野、建平、宜都、武陵、天門及巴東。東晉時州治屢有移動，太元十四年王忱還治江陵，義熙十四年斷表亦以江陵為治。',
    ej5_p18789: '第一節題作琅邪郡，義熙十四年斷表作琅玡郡，均指僑寄江乘者。北徐州另有實郡。',
    ej5_c18781: '第一節淮南郡第六縣，電子本作逡道。第十編淮南郡考表附注辨「道」「遒」之異，據其校說保留逡遒。此為僑縣。',
    ej5_p19801: '第七節湖縣條的斷限為386—397年，義熙十四年斷表卻另列湖。郡按語核為實縣六、僑縣曲陽一。年表從沿革條，不另推定湖縣曾於417年復置。',
    ej5_p20395: '第九節與418年斷表將蘄陽所在的僑新蔡郡列在荊州。第五編注文考其隸豫州，第十編新蔡郡考表亦辨明此郡非屬江州。沿用豫州，與同名實郡分列。',
    ej5_p20611: '第十一節記尋陽縣省入柴桑後，又省上甲入彭澤。義熙十四年斷表僅列柴桑、彭澤二實縣，故418年起不再列上甲，確切廢年仍待考。',
    ej5_s21071: '第十三節益州序及涪陵郡條載元興三年後郡縣俱廢，義熙十四年益州斷表所列七實郡及一僑郡已無涪陵。418年起撤下涪陵郡及同名縣，具體廢年仍待考。',
    ej5_c21083: '第十三節犍為郡條作牛脾，蜀郡條及其按語作牛鞞。沿用牛鞞，永和五年由犍為移屬蜀郡。',
    ej5_c21399: '第十四節興古郡第一縣。宛溫避桓溫諱之說及咸康二年復郡時改稱宛暖的推斷，均見此條按語。',
    ej5_c21401: '第十四節興古郡第二縣。舊識文所附避諱按語屬前一縣宛暖，句町仍為獨立一縣。',
    ej5_c21785: '第十六節新寧郡第八縣。所引新會太守條言封平故屬新寧，作者推定晉末置，確年未詳。',
    ej5_c21787: '第十六節新寧郡第九縣。此條按語合論平興與永城，封平另在前條。',
    ej5_c21793: '第十六節新寧郡第十縣。前條按語以平興、永城並見於《永初郡國》，推斷兩縣均立於晉末。',
    ej5_c22131: '第十七節武平郡郡序與418年斷表均列平道。本縣按語重引新昌郡晉化條，無從據此確定平道始置年。'
  };

  // [原名，電子本縣名，定位與異文，限定父郡]
  const names = {
    ej5_c19713: ['帖','㡉','第六節東萊郡第三縣，字圖145及斷表字圖157均從巾、弦。'],
    ej5_c19935: ['郦','鄳','第九節江夏郡第三縣，縣目及按語均作鄳，義熙十四年斷表同。'],
    ej5_c19985: ['邛','邔','第九節襄陽郡第六縣，與同郡第二縣鄀分列。'],
    ej5_c20167: ['西阳','酉阳','第九節武陵郡第七縣。豫州僑西陽等同形舊讀均不隨改。'],
    ej5_c20193: ['胸腮','朐䏰','第九、十三節巴東郡第二縣，字圖148、150、158互證。隨郡由益州轉屬荊州。'],
    ej5_c20341: ['春陵','舂陵','第九、十節零陵、營陽兩郡縣目及義熙十四年斷表均作舂陵。'],
    ej5_c20661: ['钟陵','锺陵','第十一節豫章郡第十五縣。依電子本「锺」字，繁體作鍾陵。'],
    ej5_c21203: ['定莋','定苲','第十三至十五節越巂郡第四縣及義熙十四年斷表均作定苲。'],
    ej5_c21361: ['鳖','鄨','第十四節平蠻郡第二縣，郡初名平夷，義熙十四年斷表作鄨。'],
    ej5_c21505: ['桥栋','梇栋','第十四節雲南郡第六縣、興寧郡第一縣及郡治均作梇棟。'],
    ej5_c21527: ['芘苏','比苏','第十四節河陽郡第四縣作比蘇，轉隸西河後縣目作芘蘇。依兩條分寫，移屬年沿舊推定，字異無從證明正式更名。','ej5_p21517'],
    ej5_c21545: ['嶲唐','巂唐','第十四節永昌郡第二縣。本版從電子本作巂唐。'],
    ej5_c21813: ['岷安','𱰹安','第十六節永平郡第四縣。字圖154、155、160首字均作「⿰田叔」（U+31C39）。舊讀岷安、暾安。418為斷表觀察年，非始置年。'],
    ej5_c22037: ['羸陵','羸𨻻','第十七節交趾郡第二縣。字圖156、161的第二字從阜、婁，今以繁體𨻻錄入。'],
    ej5_c22043: ['曲易','曲昜','第十七節交趾郡第五縣及義熙十四年斷表均作曲昜。'],
    ej5_c22091: ['麊泠','麊冷','第十七節新昌郡第一縣及義熙十四年縣目均作麊冷。郡治原文另作麊泠，兩處異寫並存。']
  };
  const mapForms = {'酉阳':'酉陽', '锺陵':'鍾陵', '梇栋':'梇棟', '比苏':'比蘇'};
  global.TONGSHI_EASTERN_JIN_MAP = function (map) {
    if (map.year>=418) {
      map.features=map.features.filter(({properties:p})=>!['ej5_p21175','ej5_c21179','ej5_c20623'].includes(p.id));
    }
    for (const {properties: place} of map.features) {
      const row = names[place.id];
      if (!row || place.level !== 'county' || (row[3] && row[3] !== place.parent)) continue;
      if (place.name === row[0]) place.name = mapForms[row[1]] || row[1];
    }
    return map;
  };

  // 只處理實際錯接的段落。舊識文仍可從原始資料和 original_excerpt 讀取。
  function revise(source, excerpt) {
    if (!source || excerpt === source.excerpt) return;
    source.original_excerpt ??= source.excerpt;
    source.excerpt = excerpt;
    source.editorial_note = '【第五編電子本校讀】本處調整識字或按語分段。原識文與原頁定位保存在研究資料。';
  }
  for (const [from, to, keyword] of [
    [18653,18651,'乐成令'], [18735,18733,'新冶令'], [19223,19221,'西晋泰山无此县'],
    [21401,21399,'宛暖令'], [21787,21785,'封平令']
  ]) {
    const old = data.sources['ej5_ev'+from], dest = data.sources['ej5_ev'+to];
    const parts = old.excerpt.split('\n'), piece = parts.find(s=>s.startsWith('按') && s.includes(keyword));
    if (piece) {
      revise(old, parts.filter(s=>s!==piece).join('\n').trim());
      revise(dest, dest.excerpt.trimEnd()+'\n'+piece);
    }
  }
  const fixes = {
    18733: [['新治','新冶']], 18873: [['直读','直渎']],
    19871: [['其中郡县','其中鄀县']], 19935: [['鄆','鄳']],
    19969: [['中庐、邙','中庐、邔'],['宜城、都、上黄','宜城、鄀、上黄'],['都县','鄀县']],
    21127: [['治官县','冶官县']], 21429: [['西晋尤此县','西晋无此县']],
    21509: [['桥栋','梇栋']], 21621: [['西平','酉平']],
    21773: [['不注重立','不注置立']], 21777: [['不注重立','不注置立']],
    21813: [['暾安','𱰹安']], 22087: [['麓泠','麊泠'],['孙彪','孙虨']]
  };
  for (const [id, [old, name]] of Object.entries(names)) (fixes[id.slice(5)] ||= []).push([old, name]);
  for (const n of [20353,20589,20601]) fixes[n] = [['春陵','舂陵']];
  fixes[21187] = [['胸腮','朐䏰']];
  fixes[21513] = [['桥栋','梇栋']];
  for (const [key, source] of Object.entries(data.sources)) {
    const m = /^(?:ej5_ev|eja_evmark_ej5_[csp])(\d+)$/.exec(key);
    if (!m || !source.excerpt) continue;
    let s = source.excerpt
      .replace(/\n#+\s*第[一二三四五六七八九十]+节\s*[^\n]*州沿革\s*$/, '')
      .replace(/\n<div [^\n]*图\s*\d+[^\n]*<\/div>\s*/g, '')
      .replace(/\n<div style="text-align:……（节录）$/, '……（节录）');
    if (m[1]==='19183') s=s.replaceAll('大兴','太兴');
    if (m[1]==='21621') s=s.split('<table')[0].trimEnd();
    if (m[1]==='19869' && s.includes('南阳、襄阳、汉阳')) s='荆州（317—420），治所屡变。〔舊識文以下殘缺，見本條校記〕';
    for (const [a,b] of fixes[m[1]] || []) s=s.replaceAll(a,b);
    if (['21773','21777','21813'].includes(m[1])) s=s.replace('《永初郡国有','《永初郡国》有');
    revise(source,s);
  }
  // 曾涉及按語或字形的舊機器判斷仍保留，標示其先後。
  for (const id of ['ejmd_0125','ejmd_0434','ejmd_0435','ejmd_0437']) {
    const d=data.decisions[id];
    if (d) d.label='原判斷（見本條電子本校記） · '+d.label;
  }
  const seatEdits = {
    ej5_p20379: ['治郴（今湖南郴州市）','第九節桂陽郡治郴，清除郡治欄的識別符號。'],
    ej5_p21509: ['治梇栋（今云南姚安县北）','第十四節興寧郡治梇棟，與第一縣同。'],
    ej5_p22087: ['治麊泠（今越南永富省安朗县西夏雷乡）','第十七節新昌郡治作麊泠，縣目另作麊冷。']
  };
  const endNote='按第十一節尋陽郡及418年斷表，至遲418年已省入彭澤。展示上界收至417年，具體廢年未詳。';
  const visited = new WeakSet();
  function amend(item) {
    if (visited.has(item)) return;
    visited.add(item);
    // 閱讀器把注釋逐段展開，原資料中的單一字串也應作一段顯示。
    for (const ctx of item.context || []) if (typeof ctx.notes==='string') ctx.notes=ctx.notes?[ctx.notes]:[];
    const row = names[item.id], seat = seatEdits[item.id];
    let text = notes[item.id];
    if (row && item.name === row[0] && (!row[3] || item.parent_id===row[3])) {
      item.name = row[1];
      text = row[2];
    }
    if (seat) {
      item.seat={...item.seat, raw:seat[0]};
      text=seat[1];
    }
    if (item.id==='ej5_c20623') {
      item.periods=item.periods.map(p=>({...p,end:417,end_note:endNote}));
      item.notes=[endNote];
    }
    if (item.id==='ej5_p21175' || item.id==='ej5_c21179') {
      const note='第十三節載404年尚存，晉末疑廢。418年益州斷表已無涪陵郡、縣，故展示以417年為最晚上限。';
      item.periods=(item.periods||[]).map(p=>({...p,end:417,start_note:note,end_note:note}));
      item.notes=[note];
    }
    if (item.id==='ej5_c21813') {
      item.evidence_ids=item.evidence_ids.filter(id=>id!=='eja_evsnap_902_b17');
    }
    if (text) item.notes=['《通史》第五編校記　'+text,...(item.notes||[])];
  }

  // 州、郡雙重限定。序號取自本州沿革條，只在表中已列的縣之間復原原書次序。
  const sequence = {
    'ej5_s18431/ej5_p18503': [18509,18507,18511,18515,18517,18519,18523,18527,18529,18531,18533,18535],
    'ej5_s18431/ej5_p18643': [18635,18637,18639,18651,18641],
    'ej5_s19183/ej5_p19257': [19263,19265,19267,19271,19269],
    'ej5_s19357/ej5_p19393': [19399,19397],
    'ej5_s19869/ej5_p20255': [20259,20261,20263,20265,20269,20267,20271,20273,20219,20221],
    'ej5_s19869/ej5_p20345': [20343,20339,20341,20337],
    'ej5_s19869/ej5_p20379': [20383,20385,20389,20387,20391,20393],
    'ej5_s20413/ej5_p20199': [20203,20209,20205,20207,20211,20213],
    'ej5_s20413/ej5_p20223': [20227,20229,20485,20233,20235,20237,20239],
    'ej5_s20413/ej5_p20255': [20259,20261,20263,20265,20269,20267,20271,20273,20219,20221],
    'ej5_s20413/ej5_p20299': [20317,20313,20315,20311,20305,20307,20309],
    'ej5_s20413/ej5_p20357': [20363,20365,20367,20369,20371,20377,20375],
    'ej5_s20413/ej5_p20379': [20383,20385,20389,20387,20391,20393],
    'ej5_s20819/ej5_p20941': [20925,20923,20949,20953],
    'ej5_s20819/ej5_p20981': [20985,20977,20979,20993,20997],
    'ej5_s20819/ej5_p21021': [21025,21027,21029,21019],
    'ej5_s21071/ej5_p21103': [21099,21097,21111,21113],
    'ej5_s21071/ej5_p21127': [21131,21133,21135,21137,21139,21083],
    'ej5_s21235/ej5_p21193': [21197,21199,21201,21315,21205],
    'ej5_s21235/ej5_p21393': [21399,21401,21405,21409,21407,21411,21413,21415,21417,21419,21421,21423,21425,21429],
    'ej5_s21235/ej5_p21473': [21477,21415,21423,21419,21413],
    'ej5_s21235/ej5_p21509': [21505,21503],
    'ej5_s21559/ej5_p21193': [21197,21199,21201,21315,21205],
    'ej5_s21601/ej5_p21667': [21635,21615],
    'ej5_s21601/ej5_p21795': [21799,21691,21807,21813,21817,21821,21825,21827,21829,21831],
    'ej5_s21601/ej5_p21899': [21903,21855,21911,21915,21919,21923,21927,21931],
    'ej5_s21601/ej5_p21957': [21961,21963,21965,21967,21969,21659,21973,21979],
  };
  function restoreOrder(items, rank) {
    const ids = rank.map(n=>'ej5_c'+n);
    const ordered = items.filter(c=>ids.includes(c.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
    let i=0;
    return items.map(c=>ids.includes(c.id)?ordered[i++]:c);
  }
  function replaceCount(annual, sign, uncertain, level='county') {
    const count={...annual.counts[level]};
    for (const key of ['unique_total','displayed_total','non_qiao']) count[key]+=sign;
    if (uncertain) count.date_or_identity_uncertain+=sign;
    annual.counts={...annual.counts,[level]:count};
  }
  const yuexi = years[342].states.find(s=>s.id==='ej5_s21071')
    .prefectures.find(p=>p.id==='ej5_p21193');
  const ding = yuexi.counties.find(c=>c.id==='ej5_c21203');
  const startNote='第十三、十五節同列定苲。依本表安州於341年撤銷後、越巂郡轉隸益州的展示口徑，與邛都等縣同步銜接。原書益州條自342年起。';
  // 斷表所載州治及僑郡寄地僅附於418年，保留既有沿革條和坐標。
  const places418 = {
    ej5_s18431:'建康',ej5_s18821:'治所屢變',ej5_s19037:'彭城',ej5_s19183:'滑臺',
    ej5_s19357:'壽陽',ej5_s19603:'東陽',ej5_s19743:'治所乏考',ej5_s19869:'江陵',
    ej5_s20607:'尋陽',ej5_s20819:'漢中',ej5_s21071:'成都',ej5_s21235:'治所乏考',
    ej5_s21601:'番禺',ej5_s22029:'龍編',
    ej5_p18757:'于湖',ej5_p18789:'江乘',ej5_p18993:'山陽',ej5_p19005:'堂邑',
    ej5_p19169:'角城',ej5_p19577:'陽谷',ej5_p19587:'西陽',ej5_p20395:'黥布舊城',
    ej5_p21061:'萇陽',ej5_p21219:'廣都'
  };
  function attachPlace(item) {
    const label=places418[item.id];
    if (!label) return item;
    const state=item.level==='state';
    const raw=(state ? (label.startsWith('治所') ? '' : '州治') : '僑寄')+label;
    const note='《通史》第五編第二章，義熙十四年（418）斷表　'+raw+'。';
    const source={raw,year:418,chapter:'第五編第二章'};
    return {...item,seat:item.seat || (state && !label.startsWith('治所') ? source : null),
      tongshi_place:source,notes:[note,...item.notes]};
  }
  // 第一章與第十編可繫年的治所、寄地。資料解碼後不同年共用物件，必須先複製才附本年說明。
  // [起、迄、地名、出處、補注]。起迄只用來篩選該年已列的實體。
  const annualPlaces = {
    ej5_s18431:[[317,420,'建康','第五編第一章第一節揚州序']],
    ej5_s19037:[[411,420,'彭城','第五編第一章第三節北徐州序','義熙七年始分淮北為北徐州。']],
    ej5_s19183:[[418,420,'滑臺','第五編第一章第四節、第十編第一章兗州表','取劉裕平河南後一段，不與廣陵僑兗州相混。']],
    // 刺史往返頻繁，按年記所見，不由一次駐鎮推及整個任期。
    ej5_s19357:[
      [322,'壽春'],[329,'蕪湖'],[338,'邾城'],[340,'武昌'],[342,'蕪湖'],[345,'牛渚'],
      [346,'蕪湖'],[349,'壽春'],[362,'壽春'],[371,'歷陽'],[373,'姑熟'],[385,'馬頭'],
      [387,'歷陽'],[406,'姑熟']
    ].map(([y,name])=>[y,y,name,'第十編第一章豫州表，參《南齊書》卷十四豫州條','只錄本年所見刺史治所。']),
    ej5_s19603:[[410,420,'東陽','第五編第一章第六節青州序','平廣固後為北青州治。']],
    ej5_s19743:[[418,420,'虎牢','第五編第一章第七節所引《宋書·州郡志》及第十編第一章司州表','州序總題及義熙十四年斷表作治所乏考。此處只取關洛平定後的記載，起年從寬留疑。']],
    ej5_s20413:[[317,328,'臨湘','第五編第一章第十節湘州序'],[412,416,'臨湘','第五編第一章第十節湘州序']],
    ej5_s20607:[[317,339,'豫章','第五編第一章第十一節江州序','咸康六年始徙尋陽，後又還治豫章。']],
    ej5_s21601:[[317,420,'番禺','第五編第一章第十六節廣州序']],
    ej5_s22029:[[317,420,'龍編','第五編第一章第十七節交州序']],
    ej5_p18757:[[329,411,'江南','第五編第一章第一節淮南郡條','郡與同名實郡分列，未以後來的郡境指認早期治所。'],
      [412,420,'于湖','第五編第一章第一節淮南郡條','據所引錢大昕說，義熙八年割丹楊之于湖為境。']],
    ej5_p18789:[[317,334,'丹陽郡','第五編第一章第一節琅邪郡條','初有相而無土地。'],
      [335,420,'江乘金城','第五編第一章第一節琅邪郡條','咸康元年桓溫領郡，割江乘為境。']],
    ej5_p18993:[[413,420,'射陽境之山陽','第五編第一章第二節山陽郡條']],
    ej5_p19005:[[397,420,'堂邑','第五編第一章第二節秦郡條','安帝時改堂邑為秦郡，確年未詳。']],
    ej5_p19169:[[413,420,'角城','第五編第一章第三節淮陽國條']],
    ej5_p19577:[[329,394,'春谷','第五編第一章第五節廬江郡條','條下標「329後」，初年仍屬推定。'],
      [395,420,'陽谷','第五編第一章第五節廬江郡春谷條','按縣目自395年稱陽谷，為避諱更名，並未遷治。']],
    ej5_p19587:[[340,420,'西陽','第五編第一章第五節西陽郡條']],
    ej5_p20395:[[373,420,'黥布舊城','第五編第一章第九節新蔡郡條','郡屬仍從原校列豫州。']],
    ej5_p21061:[[319,420,'萇陽','第五編第一章第十二節陰平郡條','按本條記寄地，不據此推斷全期實控。']],
    ej5_p21219:[[352,420,'廣都','第五編第一章第十三節寧蜀郡條','依條首所列寄地。按語明言諸志無寄治之文，屬考定。']]
  };
  function withAnnualPlace(item, year) {
    const line=annualPlaces[item.id]?.find(([a,b])=>year>=a && year<=b);
    // 418 年沿用原斷表。司州另列沿革異說，保留原觀察記錄。
    if (year===418) {
      item=attachPlace(item);
      if (item.tongshi_place && item.id!=='ej5_s19743') return item;
    }
    if (!line) return item;
    const [start,end,label,source,extra='']=line;
    const state=item.level==='state';
    const raw=(state?'州治':'僑寄')+label;
    const place={raw,source,start,end,coordinates:null};
    if (state && item.seat?.raw) place.before_epub=item.seat.raw;
    if (item.id==='ej5_s19357') {
      place.evidence_ids=[...new Set([...(item.evidence_ids||[]),'ejp_state_ev1530_1'])];
      item={...item,evidence_ids:place.evidence_ids};
    }
    const note='《通史》'+source+'　'+raw+'。'+extra;
    return {...item, [state?'seat':'hosted_at']:place,
      tongshi_place:item.tongshi_place||place, notes:[note,...(item.notes||[])]};
  }
  // 義熙十四年北雍州得而復失，補足原有年內記錄的上下級關係，不入年度主表。
  const northYong = {
    s19839:[null,'長安'], p19841:['s19839','長安'], c19843:['p19841'], c19845:['p19841'], c19847:['p19841'],
    p19849:['s19839','臨晉'], c19851:['p19849'], p19853:['s19839','池陽'], c19855:['p19853'],
    p19857:['s19839'], p19859:['s19839','槐里'], c19861:['p19859'], p19863:['s19839'], p19865:['s19839']
  };
  years[418].intra_year_records=years[418].intra_year_records.map(row=>{
    const span=northYong[row.entity_id.replace(/^ej5_/,'')];
    if (!span) return row;
    const [parent,seat]=span;
    const note='《通史》第五編第一章第八節　義熙十四年正月關中略定，北雍州始有實土。十一月長安失陷，本條只記年內所見。'+
      (seat ? '治'+seat+'。' : row.level==='prefecture'?'郡治及屬縣乏考。':'');
    return {...row,parent_id:parent?'ej5_'+parent:null,seat:seat?{raw:seat,coordinates:null}:null,
      notes:[note],note,previous_note:row.note,evidence_ids:[...new Set([...row.evidence_ids,'ej5_ev19839'])]};
  });
  // 同一條的展示期段在341—372年間保持一致，原條所列342年仍見 raw。
  for (const [y,annual] of Object.entries(years)) {
    const year=Number(y);
    annual.states=annual.states.map(state=>{
      amend(state);
      let changed=false;
      const listed=year>=418 && state.id==='ej5_s21071' ? state.prefectures.filter(p=>{
        if (p.id!=='ej5_p21175') return true;
        replaceCount(annual,-1,p.uncertain,'prefecture');
        for (const c of p.counties) replaceCount(annual,-1,c.uncertain);
        changed=true;
        return false;
      }) : state.prefectures;
      const prefectures=listed.map(pref=>{
        amend(pref);
        let counties=pref.counties;
        const rank=sequence[state.id+'/'+pref.id];
        if (rank) counties=restoreOrder(counties,rank);
        if (year>=418 && pref.id==='ej5_p20611') {
          const old=countyById(counties,'ej5_c20623');
          if (old) {
            counties=counties.filter(c=>c!==old);
            replaceCount(annual,-1,old.uncertain);
          }
        }
        if (year>=341 && year<=372 && state.id==='ej5_s21071' && pref.id==='ej5_p21193') {
          if (year===341 && !countyById(counties,ding.id)) {
            counties=[...counties];
            counties.splice(counties.findIndex(c=>c.id==='ej5_c21205'),0,ding);
            replaceCount(annual,1,true);
          }
          counties=counties.map(c=>c.id===ding.id ? {
            ...c,uncertain:year===341 || c.uncertain,
            periods:c.periods.map(p=>({...p,start:341,start_note:startNote})),
            evidence_ids:[...new Set([...c.evidence_ids,'ej5_ev21559','ejp_jin007_p0019'])]
          } : c);
        }
        counties.forEach(amend);
        const updated=withAnnualPlace(counties===pref.counties ? pref : {...pref,counties},year);
        if (updated!==pref) changed=true;
        return updated;
      });
      return withAnnualPlace(changed?{...state,prefectures}:state,year);
    });
    for (const group of [annual.unassigned,annual.undated_refs]) group.forEach(amend);
  }
  function countyById(counties,id) { return counties.find(c=>c.id===id); }
  data.meta.tongshiEpub='reports/tongshi-eastern-jin.md';
  data.meta.review_summary+=' 電子本校讀補正縣名、郡治及按語，341年定苲隨越巂郡轉屬，418年起不再列上甲與涪陵郡縣。原判斷數照錄。';
  global.EASTERN_JIN_VIEW?.method.push('本次以復旦大學出版社2014年電子本第五編第一章十七節及第二章義熙十四年斷表校讀。縣序依各州沿革條調整，僑實異地及實際廢年未詳者仍附說明。義熙十四年北雍州年內一度治長安，十一月失陷。斷表列北京兆、馮翊、扶風、咸陽、始平、安定、新平七郡及六實縣，年表另存年內記錄，未計入本年變更後總數。');
})(window);
