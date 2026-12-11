// 《中國行政區劃通史》三國兩晉南朝卷，第九編。只改年表的工作副本，保留原始 OCR 與人工稿。
(() => {
  'use strict';

  const data = window.CHEN_DATA;
  if (!data) return;
  const byId = new Map();
  for (const group of Object.values(data.regimes)) {
    for (const state of group.states) {
      byId.set(state.id, state);
      for (const row of state.prefectures) {
        byId.set(row.id, row);
        for (const county of row.counties) byId.set(county.id, county);
      }
    }
  }

  const source = (label, excerpt, note) => ({
    book_page:null, source_label: '《中國行政區劃通史》第九編 · ' + label,
    excerpt, editorial_label: '電子本校記', editorial_note: note
  });
  const amend = (entity, note, replace = []) => {
    const update = s => {
      if (!s) return;
      for (const [from, to] of replace) s.excerpt = s.excerpt?.replaceAll(from, to);
      s.editorial_label = '校記';
      s.editorial_note = [s.editorial_note, note].filter(Boolean).join(' ');
    };
    update(entity.source);
    for (const phase of entity.phases)
      if (phase.source && phase.source !== entity.source) update(phase.source);
  };
  const noteAt = (entity, year, summary, sources) => {
    (entity.year_notes ||= {})[year] = {summary, sources};
  };

  // 同名異地分開處理。新字僅套用在指定實體，不在全書、官銜或封爵中作字串替換。
  const names = {
    ch_c0772: ['叔安', '𱰹安', '第一章石州永平郡、第二章本郡縣目，首字均為左田右叔（U+31C39）。第七編永平郡第三縣同。原表暫讀叔安。'],
    ch_c0167: ['義興', '義鄉', '第一章南徐州義興郡條及義鄉縣按語均作義鄉，與本項目後校圖一致。第二章斷代表作義興，今取第一章。'],
    ch_c0192: ['逸遒', '逡遒', '第一章南豫州宣城郡第九縣作逡遒，未單列年限。'],
    ch_c0282: ['新金', '新淦', '第一章高州巴山郡第四縣。563 年轉隸江州後仍名新淦。'],
    ch_c0366: ['襄責', '襄賁', '第一章冀州海西郡第一縣及海西縣按語俱作襄賁。'],
    ch_c0379: ['滬', '滻', '第一章司州漢陽郡治及第一縣均作浐，繁體作滻。'],
    ch_p0118: ['七陽郡', '弋陽郡', '第一章定州弋陽郡寄治信安，與光州同名郡分列。'],
    ch_p0122: ['漢川郡', '汊川郡', '第一章沔州郡目及按語取汊川，並辨汶川之異文。漢川為今地。'],
    ch_c0446: ['臨蒸', '臨烝', '第一章湘東郡縣目及第二章均作臨烝。原按追述南齊用臨蒸，保留其異文。'],
    ch_c0482: ['春陵', '舂陵', '第一章永陽郡第四縣及第二章俱作舂陵。'],
    ch_c0825: ['曲易', '曲昜', '第一章交趾郡第八縣及第二章俱作曲昜。'],
    la_s0005: ['都州', '鄀州', '附一第五州，治樂鄉。'],
    la_c0017: ['樓中', '漊中', '附一荊州天門郡第三縣作溇中，繁體作漊中。'],
    la_c0019: ['屏陵', '孱陵', '附一荊州南平郡第一縣作孱陵。'],
    wa_c0005: ['臨蒸', '臨烝', '附二湘州湘東郡第一縣。'],
    wa_c0032: ['冷道', '泠道', '附二湘州永陽郡第二縣。'],
    wa_c0034: ['春陵', '舂陵', '附二湘州永陽郡第四縣。'],
    wa_c0040: ['龍', '龍檦', '附二郢州南陽郡第二縣及按語均作龍檦。'],
    wa_p0017: ['競陵郡', '竟陵郡', '附二北新州第一郡作竟陵郡。']
  };
  const errata = {
    ch_c0772: [['岋安','𱰹安']],
    ch_c0192: [['逸遒', '逡遒']],
    ch_c0379: [['沪（', '浐（'], ['泸州', '浐州'], ['泸县', '浐县']],
    ch_p0095: [['治沪', '治浐'], ['治泸', '治浐'], ['泸、湍', '浐、湍'], ['沪、湍', '浐、湍']],
    ch_p0122: [['汉川郡', '汊川郡']],
    ch_c0482: [['春陵', '舂陵']],
    ch_c0825: [['曲易', '曲昜']],
    la_s0005: [['都州沿革', '鄀州沿革']],
    wa_c0034: [['春陵', '舂陵']]
  };
  for (const [id, [old, name, note]] of Object.entries(names)) {
    const entity = byId.get(id);
    const field = entity.name ? 'name' : 'base_name';
    if (entity[field] !== old) continue;
    entity[field] = name;
    for (const phase of entity.phases) {
      if (phase.name === old) phase.name = name;
      if (id === 'ch_c0167' && phase.source) delete phase.source.editorial_note;
    }
    if (id === 'ch_c0167') delete entity.source.editorial_note;
    amend(entity, note, errata[id]);
  }
  amend(byId.get('ch_p0095'), '司州漢陽郡以滻、湍二縣置，郡治滻。', errata.ch_p0095);
  const xun = byId.get('ch_c0192');
  xun.qiao_annotation.summary = '逡遒為僑縣。';
  for (const s of xun.qiao_annotation.sources) s.excerpt = s.excerpt.replaceAll('逸遒', '逡遒');
  amend(byId.get('ch_c0530'), '第二章祐州宜都郡仍列佷山。第一章本縣繫至 587 年，按語說明次年據縣入隋，故不延至 588 年。');
  amend(byId.get('ch_c0462'), '第一章題止 579 年，邵陵郡按語引平陳時省縣，第二章又列於邵陵郡。沿用原人工裁定至 588 年。');
  for (const [id, order] of [['ch_c0048', 10], ['ch_c0902', 11], ['ch_c0099', 10], ['ch_c0904', 11]])
    byId.get(id).order = order;

  // 點校現有摘錄。各鍵只在該實體的章節文字中生效，特別保留同名地、異說及史籍自有用字。
  const readings = {
    ch_p0002: [['南平王璇传', '南平王嶷传'], ['南平王爨', '南平王嶷']],
    ch_c0015: [['故章（', '故鄣（']],
    ch_c0028: [['新城县人', '新城县入']],
    ch_c0047: [['郵縣', '鄞縣'], ['勤縣', '鄞縣']],
    ch_s0004: [['景（丙）戊', '景（丙）戌']],
    ch_c0151: [['莫倔', '莫傜']],
    ch_p0041: [['溢城', '湓城']],
    ch_c0240: [['南垫', '南埜']],
    ch_p0053: [['湛随', '湛陁']],
    ch_c0303: [['吴平县人', '吴平县入']],
    ch_c0307: [['新治（', '新冶（']],
    ch_s0014: [['梁未没', '梁末没']],
    ch_c0312: [['建陵县人', '建陵县入']],
    ch_c0345: [['直读', '直渎']],
    ch_c0369: [['仍当日', '仍当曰']],
    ch_c0371: [['胸（', '朐（']],
    ch_s0029: [['南北充', '南北兖']],
    ch_s0036: [['周灵传', '周炅传'], ['萧誓', '萧詧'], ['及灵入朝', '及炅入朝'], ['令灵为', '令炅为'], ['灵乃分兵', '炅乃分兵']],
    ch_s0039: [['孙场', '孙玚']],
    ch_s0040: [['（陈）项', '（陈）顼']],
    ch_c0448: [['洙阴', '洡阴'], ['洙阳', '洡阳']],
    ch_c0480: [['春陵', '舂陵']],
    ch_c0507: [['屠陵', '孱陵']],
    ch_c0513: [['沉陵郡', '沅陵郡']],
    ch_c0533: [['昇陵', '孱陵']],
    ch_c0572: [['恩治县', '恩洽县']],
    ch_p0167: [['六县人', '六县入'], ['封乐县人', '封乐县入']],
    ch_c0604: [['二县人', '二县入']],
    ch_c0660: [['陆川县人', '陆川县入']],
    ch_p0196: [['郡县具废', '郡县俱废']],
    ch_s0056: [['治含涯', '治含洭']],
    ch_p0200: [['治含涯', '治含洭']],
    ch_c0762: [['安南县人', '安南县入']],
    ch_c0792: [['志具无', '志俱无']],
    ch_c0796: [['郡县具废', '郡县俱废']],
    ch_c0849: [['都汶县', '都洨县']],
    la_s0002: [['荆州处萧弩', '荆州处萧詧']],
    la_c0014: [['梁置都州', '梁置鄀州'], ['州县具废', '州县俱废']],
    la_s0003: [['基、平、都三州', '基、平、鄀三州']],
    wa_s0002: [['孙场', '孙玚']],
    wa_p0009: [['沉陵郡', '沅陵郡']],
    wa_p0011: [['沉陵郡', '沅陵郡']]
  };
  for (const id of ['ch_c0908','ch_c0909','ch_p0245','ch_c0845','ch_c0850','ch_c0851'])
    readings[id] = [['又安府', '乂安府']];
  for (const [id, corrections] of Object.entries(readings))
    amend(byId.get(id), '', corrections);

  // 以本條題名及校記替換誤接的鄰條。保留既有人工說明，避免把摘要混入原文。
  function resetExcerpt(id, label, heading, note) {
    const e = byId.get(id);
    const replacement = source(label, heading, [e.source?.editorial_note, note].filter(Boolean).join(' '));
    e.source = replacement;
    for (const phase of e.phases) phase.source = replacement;
  }
  for (const [id, county, number, parent, dates] of [
    ['ch_c0901','鄮',9,'揚州會稽郡','558—561'],
    ['ch_c0902','剡',11,'揚州會稽郡','558—561'],
    ['ch_c0906','黟',3,'揚州新安郡','558—561'],
    ['ch_c0903','鄮',9,'東揚州會稽郡','562—588'],
    ['ch_c0904','剡',11,'東揚州會稽郡','562—588']
  ]) resetExcerpt(id, '第一章第一節 · ' + parent, number + '．' + county + '（' + dates + '）',
    '第一章有獨立縣目及題年。此次由沿革條確認，非僅據斷代推定。');
  resetExcerpt('ch_c0420', '第一章第三節 · 郢州上雋郡', '2．沙阳（560—588）', '刪去誤接的沔州腳註和地圖文字。');
  resetExcerpt('ch_c0501', '第一章第三節 · 武州天門郡', '3．溇中（560—567）', '按語據《方輿紀要》卷七十七考漊中，568 年移隸荊州。');
  resetExcerpt('ch_p0901', '第一章第四節 · 桂州', '（六）领方郡（558—588）——治领方', '原卡片誤引安成郡。領方郡條據《隋志》鬱林郡領方及《方輿紀要》卷一百零九考定。');
  resetExcerpt('ch_p0214', '第一章第四節 · 靜州', '（二）静慰郡（558—588）——治乏考', '本郡按語據州條所引《隋志》考定。原卡片首段講龍平縣，已分開。');
  resetExcerpt('la_c0048', '附一 · 湘州長沙郡', '4．建宁（560）', '原卡片誤接附二王琳轄區序文。');
  amend(byId.get('ch_c0208'), '本條按語認為梁復置上甲，陳代或仍有其縣，暫從《補陳志》列入尋陽郡。');
  const pei = byId.get('ch_p0069');
  for (const entry of new Set([pei.source, ...pei.phases.map(p => p.source)])) {
    const pos = entry?.excerpt?.indexOf('按：梁置泾州');
    if (pos >= 0) entry.excerpt = '（七）沛郡，寄治沛（今安徽天长市西北）\n\n' + entry.excerpt.slice(pos);
  }
  const suiyue = byId.get('ch_p0138');
  for (const entry of new Set([suiyue.source, ...suiyue.phases.map(p => p.source)]))
    if (entry?.excerpt) entry.excerpt = entry.excerpt.split(/\n绥越（[？?]—588）/)[0];

  // 凡例以括號紀年為準。沒有獨立紀年的條目僅隨父級顯示。
  const unnumbered = [
    'ch_c0309','ch_c0313','ch_c0319','ch_c0323','ch_c0324','ch_c0329','ch_c0333',
    'ch_c0334','ch_c0336','ch_c0338','ch_c0339','ch_c0344','ch_c0346','ch_c0347',
    'ch_c0353','ch_c0354','ch_c0355','ch_c0357','ch_c0360','ch_c0366','ch_c0405',
    'ch_c0440','la_c0010','la_c0011','wa_c0037','wa_c0038','wa_c0068'
  ];
  for (const id of unnumbered) {
    const county = byId.get(id);
    county.timeless = true;
    for (const phase of county.phases) phase.timeless = true;
  }

  function addCounty(pid, id, name, order, start, end, label, excerpt, note, dated = false) {
    const row = byId.get(pid);
    const original = source(label, excerpt, note);
    const period = dated ? start + '—' + end : '隨所屬郡列示，縣目未另繫年';
    const county = {id, base_name:name, order, source:original, period_text:period, timeless:!dated,
      phases:[{name, start, end, source:original, period_label:period, raw:dated ? period : '',
        uncertain:!!row.phases[0]?.uncertain, timeless:!dated, is_fief:false}]};
    row.counties.push(county);
    byId.set(id, county);
  }
  addCounty('ch_p0037', 'ch_ts_zan', '酇', 2, 580, 582, '第一章第一節 · 南豫州臨江郡', '2．酂',
    '按語推定陳復得臨江郡時當有此縣。暫隨既定臨江郡時段，未確知縣的廢置年。');
  addCounty('ch_p0081', 'ch_ts_shen_he', '慎', 1, 573, 574, '第一章第二節 · 合州南梁郡', '慎',
    '合州南梁郡末列慎縣，575 年南梁郡轉隸南譙州。');
  addCounty('ch_p0078', 'ch_ts_shen_qiao', '慎', 1, 575, 579, '第一章第二節 · 南譙州南梁郡', '慎',
    '慎縣隨南梁郡自合州來屬，與合州所列為同縣。');
  addCounty('ch_p0103', 'ch_ts_suiling', '睢陵', 1, 574, 579, '第一章第二節 · 北徐州濟陰郡',
    '睢陵（574—579）', '本郡治在今安徽明光市東北。與潼州所領同名縣分列。', true);
  addCounty('ch_p0113', 'ch_ts_anding', '安定', 1, 574, 579, '第一章第二節 · 朔州黃川郡', '安定',
    '郡目明載治安定，郡後單列安定縣。');
  // 附一雍州在本站陳代選年範圍之外，仍補齊原有附錄資料，不推至陳初。
  byId.get('la_c0004').order = 5;
  addCounty('la_p0001', 'la_ts_rang', '穰', 4, 550, 554, '附一 · 雍州襄陽郡',
    '4．穰（550—554）', '襄陽郡第四縣。', true);

  // 先前將「558，？—587」讀成連續期，致海寧所領三縣在吳郡重列。
  const hai = '依吳郡及海寧郡條，三縣先自吳郡析出，後還吳郡。海寧郡廢年未詳，沿用既定 559 年見郡、560 年還屬的展示推定。';
  for (const id of ['ch_c0023', 'ch_c0024', 'ch_c0025']) {
    const county = byId.get(id);
    const [p] = county.phases;
    county.period_text = '558，？—587';
    county.phases = [
      {...p, end:558, raw:'558', period_label:'558', uncertain:false},
      {...p, start:560, raw:'？—587', period_label:'560（推定）—587'}
    ];
    amend(county, hai);
  }
  for (const id of ['ch_c0029','ch_c0030','ch_c0031']) amend(byId.get(id), hai);

  const north = byId.get('ch_s0016');
  north.phases.unshift({name:'北兗州', start:573, end:573, uncertain:true, raw:'據州按及屬縣紀年補列'});
  noteAt(north, 573, '太建五年末復得北兗州，陽平、山陽二郡下已有繫年 573 的縣目。淮陰郡仍從原書 574 年起列。', [north.source, byId.get('ch_p0072').source, byId.get('ch_p0073').source]);
  const beiqiao = byId.get('ch_c0339');
  beiqiao.phases[0].end = 574;
  beiqiao.phases[0].period_label = '隨陽平郡，575 年析出';
  noteAt(byId.get('ch_c0355'), 575, '太建七年五月，北譙、西譙二縣自北兗州陽平郡移屬南譙州北譙郡。', [byId.get('ch_p0072').source, byId.get('ch_p0079').source]);

  // 義州在同一年度內置罷，年度正文從還隸結果，保留兩條原考與年內事件。
  const yi = byId.get('ch_s0015');
  noteAt(byId.get('ch_p0066'), 578, '太建十年八月改秦郡為義州，十月罷州，秦郡復隸南兗州。堂邑、昌國、尉氏只計一次。', [yi.source, byId.get('ch_p0070').source, byId.get('ch_p0066').source]);
  yi.phases = [];

  const hui = byId.get('wa_s0009');
  hui.source.excerpt = hui.source.excerpt.slice(hui.source.excerpt.indexOf('九、洄州沿革'));
  hui.phases = [{name:'洄州', start:558, end:559, raw:'558—559', uncertain:false}];
  amend(hui, '附二第九州。原表有州名而無有效時段，今據題年補列，治所、所領郡縣乏考。');
  const he = byId.get('la_p0009');
  he.phases = [{name:'河東郡', start:567, end:567, raw:'光大元年九月', uncertain:true, period_label:'567 年見於記載，起年未詳'}];
  noteAt(he, 567, '據附一，光大元年九月陳拔後梁河東。此為失守前的見載年，依凡例下半年罷廢仍列本年。早年歸屬未據此回填。', [he.source]);

  // 限原書明言僑郡、或前代僑郡承續有據者，不據「寄治」二字普推僑置。
  const qiao = {
    ch_p0072:'陽平郡條述梁北兗州陽平僑郡，陳復得之。',
    ch_p0073:'山陽郡條述梁北兗州山陽僑郡，陳復得之。',
    ch_p0084:'安州高平郡按語明言陳復得高平僑郡。',
    ch_p0089:'南、北二青州琅邪郡按語明言陳承北齊琅邪僑郡。',
    ch_p0090:'豫州梁郡條考述齊梁僑梁郡，陳復得之。',
    ch_p0111:'建州新蔡郡按語明言陳一度有新蔡僑郡。',
    ch_p0118:'定州弋陽郡條記僑寄信安，按語考述南定州弋陽僑郡。',
    ch_p0141:'武州南陽郡按語明言陳有南陽僑郡，亦見第二章。',
    la_p0007:'附一荊州新興郡條明言後梁新興僑郡。',
    la_p0009:'附一荊州河東郡條明言後梁河東僑郡。',
    wa_p0009:'附二郢州南陽郡條記王琳一度領有梁所置南陽僑郡。'
  };
  for (const [id, note] of Object.entries(qiao)) {
    const e = byId.get(id);
    e.qiao = true;
    e.qiao_annotation = {summary:note, sources:[source('僑置說明 · ' + e.base_name, '', note)]};
  }
  data.meta.date_rule = '以第九編各條題年及既有人工裁定為主。凡例第三條按半年折算，與事件實際月份有別。見載年、推定與同年置罷另註。';
  data.meta.tongshi_revision = '第九編第一章、第二章及附一、附二，見 reports/tongshi-chen.md';
  window.SOURCE_ANNOTATIONS?.indexData(data);

  // 配準圖僅按實體改名、消除已轉屬的舊點，封爵標名和原始坐標保留。
  window.TONGSHI_CHEN_MAP = function (layer, snapshot) {
    const year = Number(layer.year);
    const hidden = new Set();
    if (year === 559) ['ch_c0023','ch_c0024','ch_c0025'].forEach(id => hidden.add(id));
    if (year >= 575 && year <= 579) hidden.add('ch_c0339');
    if (year === 578) ['ch_s0015','ch_p0070','ch_c0332','ch_c0333','ch_c0334'].forEach(id => hidden.add(id));
    if (hidden.size) layer.features = layer.features.filter(f => !hidden.has(f.properties.id));
    for (const {properties:p} of layer.features) {
      const change = names[p.id];
      if (change) {
        const [old, name] = change;
        if ([old, old + '縣', old + '※'].includes(p.name)) p.name = name + p.name.slice(old.length);
      }
      if (p.id === 'ch_p0001' && p.name === '丹陽尹') p.name = '丹陽郡';
      if (qiao[p.id]) p.qiao = true;
    }
    if (snapshot?.states && layer.seatNotes) {
      const missing = {...layer.seatNotes};
      for (const s of snapshot.states || []) {
        for (const e of [s, ...(s.rows || []).flatMap(r => [r, ...(r.counties || [])])]) {
          if (e.id.includes('_ts_') || e.id === 'wa_s0009' || e.id === 'la_p0009' ||
              year === 573 && ['ch_s0016','ch_p0072','ch_p0073'].includes(e.id))
            missing[e.id] = '《通史》第九編補列，本年配準圖未收此治所。';
        }
      }
      layer.seatNotes = missing;
    }
    return layer;
  };
})();
