/* 《中國行政區劃通史·三國兩晉南朝卷》第八編。只訂正網頁使用的副本，保留工作簿和舊稿。 */
(() => {
  'use strict';
  const G = window;
  const book = '《中國行政區劃通史·三國兩晉南朝卷》第八編';
  const chapters = ['江表','淮南','淮北','河南','江漢','嶺南','沅湘','巴漢','蜀中'];
  const sid = n => 'liang_s' + String(n).padStart(4, '0');
  const pid = (n, i) => sid(n) + (i == null ? '_epub' : '_p' + String(i).padStart(3, '0'));
  const states = new Map(G.LIANG_DATA.states.map(s => [s.id,s]));
  const S = n => states.get(sid(n));
  const P = (n,i) => S(n).p.find(x => x.id === pid(n,i));
  const links = G.LIANG_ENTITY_LINKS, reviewed = G.LIANG_COUNTY_REVIEWED;
  const section = region => '第一章第' + '一二三四五六七八九'[chapters.indexOf(region.slice(0,2))] + '節';
  const source = (s,name,reason) => ({
    source_label: book + section(s.r) + ' · ' + s.r + ' ' + s.n + ' ' + name,
    excerpt: reason,
    editorial_note: '據電子本校訂。帶※的年份或統屬含推定。546年所見據第二章斷代表，並非據此斷定置廢年。'
  });
  const phase = (name,start,end,reason,uncertain = true) => ({
    name,start,end,uncertain,raw: (start === end ? start : start + '—' + end) + '（' + reason + '）'
  });
  const state = (n, ...parts) => {
    const s = S(n);
    s.ph = parts.map(([a,b,name,note,u]) => phase(name,a,b,book + section(s.r) + '，' + note,u));
  };
  // 依本書觀察點分段。安陸與平陽、合肥與壽陽等同名異州分用原 ID。
  state(5,[553,553,'婺州','承聖二年有婺州刺史，始置未詳'],[556,556,'縉州','紹泰二年有縉州刺史，改名年未詳']);
  state(10,[557,557,'南江州','太平二年見余孝頃，年內罷，置年未詳']);
  state(11,[550,556,'豫州','豫章郡至遲550年置州，557年已還江州，首尾為展示界']);
  state(15,[502,551,'南兗州','承齊舊，郡題均止551年。大寶三年割廣陵，州條括注紀年有異']);
  state(17,[502,548,'北兗州','淮陰陷前從山陽、淮陰郡段，初置未詳'],[550,550,'北兗州','大寶元年七月侯景改陽平郡為北兗州，旋沒']);
  state(18,[550,554,'西兗州','大寶元年置，依秦郡段止於紹泰元年沒地之前',false]);
  state(19,[502,525,'豫州','梁初承齊末豫州，天監五年移治合肥'],[526,546,'南豫州','普通七年合肥改南豫州',false],
    [547,549,'合州','太清元年改合肥為合州，三年江北地陷',false],[550,557,'南豫州','合肥陷後復用南豫州名，承聖元年見江南南豫州']);
  state(20,[526,546,'豫州','普通七年克壽陽置豫州',false],[547,549,'南豫州','太清元年壽春改稱南豫州，三年沒',false]);
  state(25,[546,549,'湘州','廬江置州，始年未詳，546年斷代表已列，太清三年隨合州陷']);
  state(28,[502,521,'義州','原記521前—？。普通二年見義州刺史，沿用舊稿前段投射，始置未詳'],
    [546,546,'義州','第二章淮南諸州第十一條另列義州。第一章謂521年後無考，中間不連補']);
  state(29,[502,548,'北徐州','承齊舊，太清三年正月陷，與所領諸郡同斷',false]);
  state(36,[527,547,'西徐州','大通元年得渦陽，太清二年正月陷，與所領諸郡斷限一致',false]);
  state(43,[502,548,'青、冀二州','太清三年四月降魏，從屬郡斷限',false]);
  state(44,[538,548,'南、北二青州','大同四年前置，太清三年四月陷，領郡未詳']);
  state(46,[547,547,'豫州','懸瓠太清元年七月置，次年正月失陷',false]);
  state(48,[527,546,'西豫州','大通元年置，太清元年改淮州',false],[547,547,'淮州','改名當年沒，採沿革條所繫梁年。魏年括注有異']);
  state(73,[502,504,'司州','平陽舊司州，天監三年八月失陷',false],[528,546,'北司州','大通二年復義陽置北司州，546年斷代表仍稱北司州',false],
    [547,549,'司州','南北二司州合併，約以太清元年為界。大寶元年正月盡沒']);
  state(74,[504,527,'司州','天監三年八月於安陸另置司州',false],[528,546,'南司州','大通二年後與北司州並見，546年斷代表領安陸郡']);
  state(75,[536,546,'應州','隨平靖郡列，546年斷代表仍見，廢年有疑']);
  state(80,[549,550,'齊州','僅列兩次見載年。郡題？—551後與州按不盡合']);
  state(112,[542,557,'羅州','原文542前—557，大同八年已有刺史，此前置年未詳']);
  state(120,[504,534,'梁州','失南鄭後移鎮魏興，與漢中舊治分列'],[535,535,'南梁州','大同元年後改東梁州，改名確年未詳'],[536,551,'東梁州','546年斷代表作東梁州，承聖元年正月陷']);
  state(133,[537,552,'渠州','大同三年置，承聖元年至三年間沒，僅列至元年']);
  state(151,[538,553,'巂州','原文537後—553，546年有據，起界為推定']);
  function edit(n,i,spans,note) {
    const f=P(n,i), s=S(n);
    f.ph=spans.map(([a,b,name=f.n]) => ({...phase(name,a,b,note),source:source(s,name,note)}));
  }
  // 「某年前」不可解析成所有時段一律自502年起。遇同一郡轉屬，兩州同步。
  edit(1,3,[[546,556]],'宣城郡本隸南豫州，546年斷代表見於揚州，557年復屬南豫州。');
  edit(1,9,[[546,557]],'南陵郡525年始置，先隸南豫州，546年斷代表已隸揚州。');
  edit(19,4,[[502,545],[557,557]],'宣城郡546年見於揚州，557年策陳霸先時已還南豫州。');
  edit(19,5,[[557,557]],'南丹陽郡546年屬揚州，557年策陳霸先時已還南豫州。');
  edit(8,2,[[502,549],[557,557]],'豫章郡大寶元年已另置豫州，太平二年還江州。');
  // 沿革章的孤證與第二章分列，未定年不投射為整朝。
  edit(61,2,[[550,550]],'沿革引太清四年富水郡太守，郡題？—550。西魏置郡說並存，546年斷代表不列。');
  edit(96,5,[],'一度置郡，尋改縣，未詳年。');
  links.state_research_notes.push({state_id:sid(96),note:'《通史》第八編第一章第六節載永業郡一度設置，旋改為縣，確年無考。人工表所繫永業縣仍從永業郡，惟546年斷代表亦未列此郡，郡、縣均另存待考。'});
  edit(19,1,[[502,545]],'晉熙郡原隸南豫州，546年已隸治懷寧的豫州。');
  edit(22,1,[[546,554]],'546年斷代表淮南第七條，晉熙郡屬治懷寧之豫州，大寶元年改晉州。');
  edit(19,3,[[502,545],[552,557]],'546年齊昌郡見於北江州，549、550年另見齊州。大寶二年後復屬沿用舊稿。');
  edit(79,3,[[546,548]],'第二章北江州領齊昌郡。太清三年見齊州，轉屬確年有異說。');
  edit(21,4,[[552,552]],'臨滁郡原文552前—552後，北譙郡沒後改置，確切起訖待考，暫列觀察年。');
  edit(29,5,[[505,539],[540,540,'定遠郡']],'臨濠後改定遠，改名年未詳。540年定遠郡已有明文，541年起依書中郡段列安州。');
  edit(37,4,[[509,548,'臨沐郡']],'第一章東徐州第四郡及第二章斷代表均作臨沐，舊稿作臨沭。');
  P(37,4).ph[0].uncertain=false;
  edit(42,10,[[528,548,'東郡、汝南二郡']],'第一章簡稱東、汝南二郡，第二章具稱東郡、汝南二郡，合列如故。');
  edit(73,7,[[547,549]],'546年安陸屬南司州，兩司合併後來屬。');
  edit(73,8,[[547,549]],'平靖郡隨應州置，546年斷代表仍列應州。應州旋罷，轉屬年份待考。');
  edit(119,15,[],'梁州第五、十五條北巴西郡同治閬中、同一時段。');
  P(119,5).ph[0].source=source(S(119),'北巴西郡','第一章第八節梁州第五、十五條同治閬中，同為502—504年，合為一行。');
  // 疑年兩側只分配一次。已有「某年後」推定起界沿用，缺界者以546年斷代表為據。
  for (const [oldState,oldRow,newState,newRow,y] of [
    [19,7,25,null,546],[19,11,32,1,546],[19,12,32,3,546],[55,7,56,null,546],
    [3,8,88,null,546],[103,4,104,null,546],[87,17,96,1,546],
    [87,15,90,4,521],[87,16,90,5,521],[87,26,90,1,521],[111,9,90,6,521],[111,10,90,10,521],
    [87,22,97,1,536],[87,23,97,2,536],[58,9,70,null,550],[58,10,71,null,550],
    [113,4,114,1,550],[115,5,117,null,550],[115,9,116,1,550],[115,10,116,2,550],
    [120,9,123,null,547],[139,18,147,null,536],[139,21,151,null,538],[152,7,153,null,536]
  ]) {
    const from=P(oldState,oldRow), to=newRow && P(newState,newRow);
    const note=from.n+'由'+S(oldState).n+'移屬'+S(newState).n+'。原斷限「'+from.ph[0].raw+'」，以'+y+'年分列前後，移屬確年未詳。';
    const h=from.ph[0];
    from.ph[0]={...phase(h.name,h.start,y-1,note),source:source(S(oldState),h.name,note)};
    if(to) edit(newState,newRow,[[y,to.ph[0].end]],note);
  }
  const supplemental = [
    [1,'淮南',546,557,2.5,1,'淮南僑郡領于湖，546年已自南豫州移屬。'],
    [19,'淮南',502,545,7.5,1,'齊末屬南豫州，梁承之，546年斷代表已屬揚州。'],
    [8,'太原',546,557,1.5,1,'546年寄治彭澤，557年一度屬西江州，旋還。'],
    [9,'太原',557,557,2,1,'太平二年暫移西江州，年內還江州，兩屬並見。',false],
    [11,'豫章',550,556,1,0,'550年陳霸先刺豫州領豫章內史，557年已還江州。'],
    [20,'南梁',526,549,0.5,1,'壽陽豫州置時隨置，別於南譙州南梁郡。'],
    [25,'廬江',546,549,1,0,'546年湘州治廬江，原載？—549。'],
    [34,'定城',546,551,1,0,'546年淮南郢州領定城，原載？—551後，後限未明。'],
    [36,'南譙',527,547,0.5,1,'大通元年來屬，太清二年初陷，與同州各郡同斷。',false],
    [37,'高平',546,548,5.5,1,'寄治高平，領高平實縣，546年見於東徐州，隨州陷。'],
    [53,'汝陽',527,549,2.5,1,'寄治義陽，書中推定隨楚州置。'],
    [55,'義陽',502,554,8,1,'荊州承齊末義陽僑郡，梁置安鄉為治。'],
    [56,'宜都',546,554,1,0,'546年已自荊州移宜州，原載？—554。'],
    [58,'南陽',546,557,10.5,1,'寄治建昌，依地望繫郢州，546年斷代表亦載。'],
    [70,'巴陵',550,557,1,0,'原載549後—554、555—557。554年失於後梁，555年復。'],
    [71,'武陵',550,557,1,0,'原載549後—554、555—557。554年失於後梁，555年復。'],
    [74,'安陸',504,546,1,0,'504年於安陸置司州，528年後稱南司州，546年仍見。'],
    [75,'平靖',536,546,1,0,'隨應州置，沿革稱旋廢，546年斷代表仍繫應州，以斷代表分列。'],
    [76,'上明',546,549,1,0,'532年後置，546年斷代表屬北郢州。'],
    [80,'齊昌',549,550,1,0,'齊州刺史見於549、550年，與北江州及南豫州分段。'],
    [83,'馮翊',502,507,2.5,1,'齊末舊郡，507年降魏，後復得未詳，533年再失，僅另列再失當年。'],
    [83,'始平',502,549,5.5,1,'承齊舊，寄治武當，521年有證，太清三年沒。'],
    [84,'河南',506,506,1,1,'天監五年得河南郡，置宛州，旋失。',false],
    [88,'義安',546,557,1,0,'524年後自東揚州移瀛州，546年已屬瀛州。'],
    [93,'廣熙',523,546,1,0,'普通四年六月移置建州，原載523—？，546年仍見。其後未定。'],
    [95,'珠崖',546,557,1,0,'546年崖州治義倫，原載？—557。'],
    [104,'新昌',546,557,1,0,'自交州移興州，546年見於興州，原載？—557。'],
    [117,'永陽',550,552,1,0,'太清三年後移營州，承聖二年初復還湘州。'],
    [123,'安康',547,551,1,0,'原載546後—551，自東梁州移置直州。'],
    [124,'上津',546,551,1,0,'546年見南洛州，原載？—551。'],
    [125,'洵陽',546,551,1,0,'546年見洵州，原載？—551。'],
    [133,'北宕渠',537,552,1,0,'郡題及前段作大同三年移渠州，郡按作元年。據537年州段，沒在552至554年間。'],
    [139,'始康',546,553,2.5,1,'寄治新都，546年斷代表列於益州，西魏廢。'],
    [139,'寧蜀',502,553,3.5,1,'益州承齊舊，僑寄廣都，領廣都實縣。'],
    [139,'南陰平',502,551,19.5,1,'承齊舊，僑寄萇陽，領綿竹，書中推定552年移屬。'],
    [149,'南陰平',552,553,2,1,'承聖元年置西益、潼二州，書中推定由益州來屬。'],
    [147,'東江陽',536,553,1,0,'原載535後—553，自益州來，546年已在瀘州。'],
    [151,'越巂',538,553,1,0,'原載537後—553，自益州來，546年已在巂州。'],
    [153,'晉寧',536,549,1,0,'大同中移南寧州，546年已在此，太清三年沒。']
  ];
  for (const [n,root,a,b,o,q,note,u=true] of supplemental) {
    const s=S(n), name=root+'郡', src=source(s,name,note);
    const existing=links.unnumbered_prefecture_audit.find(x => x.state_id===s.id && x.name===name);
    const ph=[{...phase(name,a,b,note,u),source:src}];
    if(root==='馮翊') ph.push({...phase(name,533,533,note),source:src});
    const id=existing?.id || sid(n)+'_epub_'+root;
    links.supplemental_prefectures.push({id,state_id:s.id,n:name,o,q:!!q,ph,research_source:src});
    if(existing) Object.assign(existing,{status:'epub_observation', display_spans:[[a,b]]});
  }
  edit(15,3,[[546,551]],'廣業郡尋改神農，改名年未詳。546年斷代表已作神農，郡題止551年。');
  const counties = new Map(reviewed.counties.map(c => [c.id,c]));
  const cid = i => 'lc_'+String(i).padStart(4,'0');
  const countyNames = {358:'邔',361:'鄀',501:'中溜',627:'舂陵',697:'朐䏰'};
  for(const [i,name] of Object.entries(countyNames)) {
    const c= counties.get(cid(i));
    c.source={...c.source,excerpt:c.source.excerpt+'\n'+book+section(c.region)+'實縣條，舊錄「'+c.name+'」，今據縣題及按語作「'+name+'」。'};
    c.name=name;
    for(const a of reviewed.assignments) if(a.county_id===c.id) a.name=name;
  }
  const pref = (n,i) => i ? P(n,i) : links.supplemental_prefectures.find(f=>f.state_id===sid(n));
  // 年份是郡縣同時可見的範圍，郡段本身另有限制。保留原工作簿對應編號、判斷和異說。
  function assign(index,segments,reason,suffix='S01') {
    const c= counties.get(cid(index)), a= reviewed.assignments.find(x=>x.county_id===c.id && x.id.endsWith(suffix));
    if (c.manual_reviews.length) return;
    const old=a.prefecture_name;
    const names=new Set();
    for (const [start,end,targets,uncertain=true] of segments) {
      const fs=targets.map(([n,i]) => typeof i==='string' ? links.supplemental_prefectures.find(f=>f.n===i && f.state_id===sid(n)) : pref(n,i));
      fs.forEach(f=>names.add(f.n));
      const src={source_label:book+section(c.region)+'實縣 · '+c.name,excerpt:reason,editorial_note:uncertain?'含展示推定，見郡縣條。':''};
      links.county_links.push({
        id:'ts-'+a.id+'-'+start,assignment_id:a.id,county_id:c.id,start,end,
        prefecture_ids:fs.map(f=>f.id),source:src,reason:'據電子本，'+c.name+'於所列時段隨'+[...new Set(fs.map(f=>f.n))].join('、')+'列示。',
        override_machine_hold:true,uncertain
      });
    }
    a.prefecture_name=[...names].join('、');
    if(old!==a.prefecture_name || !a.display_allowed) {
      a.source={...a.source,excerpt:a.source.excerpt+'\n原表'+(old?'繫'+old:'郡屬未定')+'。'+reason};
    }
  }
  const one = (idx,a,b,targets,note,u=true) => assign(idx,[[a,b,targets,u]],note);
  one(15,549,549,[[2,1]],'太清三年六月分吳郡胥浦、海鹽置武原。舊屬僅列移屬當年，建縣年仍待考。');
  assign(15,[[549,557,[[2,2],[1,5]],false]],'郡條與縣條同記549年六月改屬，此後隨武原郡。','S02');
  one(37,502,556,[[1,8],[4]],'故鄣承齊隸吳興，556年割入廣梁；改屬年保留舊屬。');
  one(189,502,556,[[19,4],[1,3]],'廣德承齊隸宣城，556年割入廣梁；改屬年保留舊屬。');
  for (const i of [37,189]) {
    const a=reviewed.assignments.find(x=>x.county_id===cid(i));
    const note='廣梁郡條據《通鑑考異》繫平杜龕於紹泰二年。割故鄣、廣德置廣梁，556年新舊兩見。';
    const part={...a,id:a.id.replace('S01','E02'),display_allowed:true,start:556,end:557,
      prefecture_name:'廣梁郡',region:'江表',start_kind:'紹泰二年改屬',transition_double:true,uncertain:true,
      source:{...a.source,excerpt:note}};
    reviewed.assignments.push(part);
    a.end=556;a.end_kind='紹泰二年改屬，當年兩見';a.transition_double=true;
  }
  one(46,556,557,[[1,12]],'壽昌縣條以為梁屬新安，太平元年有壽昌令之文，前段仍待考。');
  one(47,555,557,[[1,10]],'承聖中復置，僅從年號結束後列新寧郡，確年未詳。');
  const lanling=reviewed.assignments.find(a=>a.county_id===cid(73));
  lanling.prefecture_name='蘭陵郡';
  lanling.issues=['《通史》第八編南徐州蘭陵郡條明記武進改蘭陵，隸蘭陵僑郡。改名年未詳，未逐年投射。'];
  lanling.source={...lanling.source,excerpt:'原表繫義興，據南徐州蘭陵郡條校正。武進改名年未詳，留在待考。'};
  one(68,507,557,[[7,2]],'南徐州信義郡條據析婁置縣推郡縣同置，《隋志》並記信義、南沙等縣。');
  assign(79,[[502,506,[[7,1]]],[507,557,[[7,2]]]],'信義郡條列南沙為治，507年自晉陵郡析置為書中推定。');
  one(96,546,557,[[8,'太原郡']],'江州太原僑郡寄治彭澤，第二章已見。557年西江州旋廢，縣依還屬後列。');
  for(const i of [142,143,144,146]) assign(i,[[502,555,[[8,2],[11]]],[556,557,[[8,12],[14,3]]]],
    '江州豫寧郡及豫寧縣條同見建昌、豫寧、艾、永修四縣，依555後及高州郡段分列。新吳另有異說。');
  assign(159,[[502,545,[[15,1]]],[546,551,[[15,3]]]],'廣陵郡析置廣業，改神農，546年神農郡治高郵。此前年界為推定。');
  for(const i of [160,161]) one(i,546,551,[[15,3]],'廣業改神農，竹塘、三歸隨之。改名未定，只列546年所見以後。');
  one(178,502,551,[[19,11],[32,1]],'南豫州沿革指光城左郡梁改光城郡，後移光州。光城為光州治。');
  one(179,546,551,[[32,3]],'東新蔡縣條引《補梁志》暫繫光州弋陽郡。');
  one(182,546,549,[[19,9]],'江都郡治烏江，546年既改稱江都。臨江改名確年仍未詳。');
  one(186,546,549,[[26,2]],'霍州北沛郡及新蔡縣條互見。546年斷代表亦作北沛郡治新蔡，建縣年未詳。');
  one(187,502,557,[[19,'淮南郡'],[1,'淮南郡']],'于湖為淮南僑郡實縣，隨郡自南豫州轉揚州。');
  for(const i of [188,190,191,192,193,194,195,197,198,199])
    one(i,502,557,[[19,4],[1,3]],'沿用原縣表宣城郡歸屬，隨宣城郡跨章轉隸揚州與南豫州。');
  one(196,525,557,[[19,6],[1,9]],'南陵縣隨南陵郡，南豫州與揚州條互見。');
  one(200,556,557,[[1,17]],'石封縣條所引大梁郡即廣梁郡，依郡段暫列。');
  one(201,502,551,[[19,8]],'歷陽郡條及546年表均以歷陽為治，縣條所言宣城郡屬齊末。');
  one(207,505,548,[[29,5],[30,1]],'定遠縣隨臨濠改郡及移屬安州，縣更名確年未詳。');
  one(237,530,549,[[45,1]],'大通中得下蔡，年號已過再列。546年汴郡治下蔡。');
  one(296,546,549,[[58,4]],'郢州州城郡治州陵，546年斷代表同。');
  assign(302,[[502,538,[[58,9]]],[539,557,[[58,8],[60]]]],'巴陵郡條明言539年析下雋置上雋郡，554年隨郡入雋州。');
  one(325,546,557,[[58,'南陽郡']],'郢州南陽郡條與建昌縣條同引辰溪沿革。');
  one(329,527,549,[[53,'汝陽郡']],'義陽縣條明繫楚州汝陽郡，546年亦為寄治所在。');
  one(335,535,552,[[54,1]],'華州、上川郡及淮安縣條同證535年始有此隸屬，郡治淮安。');
  assign(349,[[502,535,[[73,2]]],[536,549,[[75],[73,8]]]],'應州治永陽，隨縣析置後屬平靖郡，州郡條互見。');
  one(351,546,549,[[73,3]],'郡名曲陽、曲陵互異，從本編郡題，546年曲陽郡治曲陵。');
  one(371,502,549,[[83,'始平郡']],'始平僑郡承齊舊領武當，太清三年陷。');
  one(408,546,557,[[87,6]],'廣州梁化郡治安懷，與東寧州同名郡有別。');
  for(let i=411;i<=416;i++) one(i,502,557,[[87,14],[3,8],[88]],'義安郡由廣州移東揚州再置瀛州，縣隨郡。');
  assign(417,[[546,557,[[87,8]]]],'高要郡大同中析置，546年斷代表已見。535年後至此之間轉屬未定。','S02');
  one(430,530,557,[[90,1]],'大通中改思平為高涼，僅列年號以後，改名年未定。');
  one(443,546,557,[[87,11]],'安化縣條據《陳書》大同中所記繫宋隆郡。');
  one(475,546,557,[[94,1]],'龍鄉縣條結論及546年平原郡治均可對應。');
  one(481,546,557,[[96,2]],'安基縣條及546年表石州建陵郡治互證。');
  assign(486,[[502,506,[[87,4]]],[507,557,[[101,4]]]],'齊末屬鬱林，依桂州領方郡段暫列，546年郡治領方。');
  for(const [i,note,idx] of [[494,'簡陽隸簡陽郡為書中疑說。',3],[495,'樂陽郡治平山，梁置。',4]])
    assign(i,[[502,522,[[87,5]]],[523,545,[[100,2]]],[546,557,[[100,idx]]]],note+'原屬寧浦，改屬依546年斷代表暫分。');
  one(540,502,557,[[111,10],[90,10],[92]],'越州齊康郡移高州、合州，治齊康。廣州治樂康者為異地。');
  one(580,542,557,[[97,3]],'梁化縣條明繫東寧州，542年改名，舊長安縣郡屬未詳。');
  one(587,546,557,[[113,1],[114,2]],'546年清遠郡治中宿。');
  assign(589,[[502,506,[[115,11]]],[507,557,[[113,3],[114,4]]]],'始興郡原領含洭，梁置陽山郡治此，546年斷代表同。');
  one(654,502,552,[[119,5],[121,1]],'梁州與南梁、北巴州北巴西郡均以閬中為治，《隋志》北巴之名存異。');
  one(671,547,553,[[131,13]],'大同中置綏安，景陽郡547年起列，置縣確年未定。');
  one(684,540,555,[[136,2]],'並州臨江郡大同六年置於臨江縣，舊屬待考。');
  for(const i of [691,692]) one(i,546,551,[[120,2]],'東梁州魏明郡治漢陽，漢陽、寧都兩縣據縣條姑列。');
  one(694,546,553,[[131,1]],'普通六年置縣說有疑，546年巴州大谷郡已治梁廣。');
  one(702,502,553,[[139,17],[143,3]],'信州建平郡條已辨《寰宇記》梁武帝廢郡說。限蜀中建平郡，不與寧州相混。');
  assign(710,[[502,545,[[139,2]]],[546,553,[[139,'始康郡']]]],'新都本廣漢屬縣，梁置始康，546年已寄治新都。');
  one(711,502,553,[[139,3]],'益州江原郡治江原，郡縣條互見。');
  one(712,502,553,[[139,'寧蜀郡']],'益州寧蜀僑郡承齊舊，領廣都實縣。');
  one(718,544,553,[[142]],'犍為郡南溪條稱梁置南廣及六同郡。非寧州同名縣。');
  one(735,502,553,[[139,'南陰平郡'],[149,'南陰平郡']],'綿竹屬南陰平僑郡，隨郡自益州移屬西益、潼二州。');
  for(const x of links.county_links) if(['lc_0598','lc_0617'].includes(x.county_id))
    x.prefecture_ids.push(pref(70).id);
  // 工作簿的歷史結論仍留在原始資料。冊頁提示按當年實際所繫郡解讀。
  const attached = G.LIANG_COUNTY_MODEL.attachCounties;
  G.LIANG_COUNTY_MODEL.attachCounties = (states,year) => {
    const result=attached(states,year);
    for (const s of states) for(const r of s.rows) for(const c of r.counties) {
      const link=c.entityLink;
      if (!link?.id.startsWith('ts-')) continue;
      const q=c.reviewedAssignment;
      const evidence=c.source;
      evidence.excerpt=evidence.excerpt.replace(q.name+'：'+q.prefecture_name+'。',q.name+'：'+s.name+' '+r.name+'。');
      evidence.excerpt=evidence.excerpt.replace('展示時段：'+q.start+'—'+q.end,'原縣表時段：'+q.start+'—'+q.end);
      evidence.excerpt='電子本校訂 · '+year+'年 '+s.name+' '+r.name+' '+c.name+'。'+link.source.excerpt+'\n\n'+evidence.excerpt;
      c.phase.start=Math.max(c.phase.start,r.phase?.start??c.phase.start);
      c.phase.end=Math.min(c.phase.end,r.phase?.end??c.phase.end);
    }
    return result;
  };
  G.TONGSHI_LIANG_MAP = (data, snapshot) => {
    const active = new Map(), location = new Set(), year=+data.year;
    if(!snapshot?.states) return;
    const add=(row,parent='') => {
      if(!active.has(row.id)) active.set(row.id,[]);
      active.get(row.id).push({name:row.name,parent});
    };
    for(const s of snapshot.states) {
      add(s);
      for(const r of s.rows) {add(r,s.id);for(const c of r.counties) add(c,r.id);}
    }
    const moves=new Map();
    for(const [n,idx,dest,name] of [
      [8,2,11,'豫章郡'],[19,7,25,'廬江郡'],[55,7,56,'宜都郡'],[58,9,70,'巴陵郡'],
      [58,10,71,'武陵郡'],[73,7,74,'安陸郡'],[73,8,75,'平靖郡'],[3,8,88,'義安郡'],
      [103,4,104,'新昌郡'],[115,5,117,'永陽郡'],[120,9,123,'安康郡'],
      [139,18,147,'東江陽郡'],[139,21,151,'越巂郡'],[152,7,153,'晉寧郡']
    ]) {
      const target = links.supplemental_prefectures.find(x => x.state_id===sid(dest) && x.n===name);
      if(target && active.has(target.id) && !active.has(pid(n,idx))) moves.set(pid(n,idx),target.id);
    }
    data.features=data.features.filter(({properties:p})=>{
      const ids=p.id.split('|');
      if(ids.length>1) return ids.every(id=>active.has(id));
      if(p.role==='seat' && moves.has(p.id)) p.id=moves.get(p.id);
      const matches=active.get(p.id);
      if(!matches) return false;
      const hit=matches.find(e=>e.parent===p.parent) || (matches.length===1 && matches[0]);
      if(!hit) return false;
      if(p.role==='seat') {
        const key=p.id+'|'+hit.parent;
        if(location.has(key)) return false;
        location.add(key);
      }
      if(p.parent!==hit.parent || (p.level==='state' && p.name!==hit.name)) {
        p.parent=hit.parent;
        p.note=(p.note||'')+'據《通史》第八編調整名稱或隸屬，沿用原圖參考位置。';
      }
      if(p.level!=='prefecture' || [pid(37,4),pid(42,10),pid(29,5)].includes(p.id)) p.name=hit.name;
      return true;
    });
    const areas=level=>data.features.filter(f=>f.properties.role==='area'&&f.properties.level===level).length;
    const total=[...active.values()].reduce((n,rows)=>n+rows.length,0);
    data.note='據《通史》第八編校訂後，本年定位 '+location.size+' 條治所，另有 '+(total-location.size)+' 條尚缺定位。連接 '+areas('state')+' 個州域與 '+areas('prefecture')+' 個郡域。跨年參考圖保留原有座標和輪廓。'+(year>=548?'侯景之亂及梁末的控制範圍仍有缺口。':'');
  };
})();
