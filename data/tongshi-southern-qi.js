// 《中國行政區劃通史》三國兩晉南朝卷，第七編。保留初稿、原錄字形與歷次決定。
(function (global) {
  'use strict';

  const youpingNote = '酉平依《通史》屬南海郡。CHGIS V6 縣治原點（42170，420—556 年）落在東官郡參考界內，點、界均依原資料保留。';

  // 以實體識別碼定位。第三項為本次讀法的根據，不取代舊版節錄。
  const readings = {
    sq7_c6246: ['雪娄', '雩娄', '第三節安豐郡第八縣、邊城郡及第十五節邊城郡均作雩婁。轉隸安豐時仍用原名。'],
    sq7_c6808: ['西平', '酉平', '第十節南海郡第七縣與斷代表同作酉平。寧州西平郡及所領西平縣另見。' + youpingNote],
    sq7_c6969: ['埱安', '𱰹安', '第十節永平郡第三縣及斷代表均用字圖，首字為田旁加叔（⿰田叔，U+31C39）。'],
    sq7_c7465: ['曲易', '曲昜', '第十一節交趾郡第九縣與斷代表同作曲昜。'],
    sq7_c7469: ['羸陵', '羸𨻻', '第十一節交趾郡第十一縣與斷代表均用阜旁加娄的字圖。依繁體記作𨻻（阝、婁），並見本章注十八所舉羸婁。'],
    sq7_c7809: ['朐忍', '朐䏰', '第十三、十四節巴東郡第二縣及斷代表均以月旁加忍（䏰）入字。荊、巴兩州所錄為同一縣。'],
    sq7_c8356: ['及刺', '及剌', '第二章司州圍山左郡首縣作及剌。第十六節正文在電子本中缺失，依斷代表統一此實體的字形，起訖仍從原表。'],
    sq7_c8630: ['北都', '北鄀', '第十八節寧蠻府北建武郡第三縣與斷代表同作北鄀。'],
    sq7_cpdf210_anding_6: ['士颍', '士顷', '第十八節寧蠻府安定郡第六縣與斷代表同作士頃。'],
    sq7_c8878: ['春陵', '舂陵', '第十九節營陽郡第四縣與斷代表同作舂陵。'],
    sq7_c8936: ['含涯', '含洭', '第十九節始興郡第六縣與斷代表同作含洭。'],
    sq7_c9494: ['浸官', '𣺂官', '第二十一節汶山郡第三縣及斷代表均用水旁加晏（𣺂，U+23E82）。本章注另載晏官。'],
    sq7_c9680: ['谈藁', '谈槀', '第二十二節建寧郡第十一縣與斷代表同作談槀。藁為舊表通用寫法，作異名保留。'],
    sq7_c9856: ['鳖', '鄨', '第二十二節平蠻郡第二縣與斷代表同作鄨，下部從邑。']
  };

  // 按第七編題頭的條目號補寄治。淮南郡兩段所屬州不同，寄地相同。
  const hosted = {
    sq7_p6030: '姑熟（今安徽当涂县）',
    sq7_p6354: '姑熟（今安徽当涂县）',
    sq7_p6078: '京口（今江苏镇江市）',
    sq7_p6550: '涟口（今江苏涟水县）',
    sq7_p6570: '郁洲（今江苏连云港市东云台山一带）',
    sq7_p8524: '棘阳、襄乡一带（今河南南阳县东南）',
    sq7_p9496: '苌阳（今四川德阳市西北）'
  };
  const snapshotSeats = {
    sq7_s6074: '侨寄京口', sq7_s6350: '侨寄姑熟', sq7_s6442: '治广陵',
    sq7_s6514: '治燕', sq7_s6546: '侨寄郁洲', sq7_s6566: '侨寄郁洲',
    sq7_s8153: '寄治平阳', sq7_s8412: '寄治襄阳'
  };
  const explanations = {
    sq7_p8514: '第十七節及斷代表作馮翊郡寄治鄀，所領實縣亦作鄀。第十編另記藍水，兩處記載分列。',
    sq7_p6550: '第七節與斷代表均記冀州北東海郡僑寄漣口。青州北海郡另條。',
    sq7_p5988: '第一節臨海郡首記治章安。初版地望作浙江臨海市東南章安鎮，此處只補舊版地望。',
    sq7_p9752: '第二十二節及斷代表均記建都郡治新安。初版繫武定、祿勸，第二版轉寫作武定、祿豐，暫存兩說。'
  };
  const snapshotNotes = {
    sq7_s6152: '斷代表豫州條寫睢陽，今地繫安徽壽縣。第十編原表另記壽陽，兩處有異，未改治所。',
    sq7_p6016: '斷代表將義興及陽羨、臨津、國山、義鄉、綏安五縣列在揚州。第一、二節均稱永明二年割屬揚州，旋還南徐州。年表依沿革正文列南徐州，還屬確年未詳。',
    sq7_c9066: '斷代表上庸郡首縣仍稱上庸。第二十節據《寰宇記》推測永明八年後改名武陽，年表沿用該項推定。兩名共一縣。',
    sq7_c7963: '斷代表武陵郡第九縣圖字從水、舞，與㵲陽相合。',
    sq7_c7965: '斷代表武陵郡第十縣作黚陽，舊斷代表轉寫作黜陽。',
    sq7_c7973: '斷代表巴陵郡第二縣作下雋。',
    sq7_c8196: '斷代表北義陽郡第四縣作鄳。第十六節正文在此電子本中缺失。',
    sq7_c8426: '斷代表襄陽郡第三縣作邔，與第十七節相合。',
    sq7_c8518: '斷代表馮翊郡領鄀一縣，與第十七節相合。',
    sq7_c9690: '斷代表建寧郡末縣圖字從馬、邑，年表沿用繁體存䣖。',
    sq7_c9742: '斷代表梁水郡第三縣作毋棳，與第二十二節相合。',
    sq7_c9942: '斷代表永昌郡第四縣圖字從王、夏，年表沿用犍𤧶。'
  };

  function note(record, value) {
    record.notes = [`《通史》第七編電子本校記　${value}`, ...(record.notes || [])];
  }

  function amendSeat(phase) {
    const entry = phase.source_entry_id;
    let raw = phase.seat?.raw;
    if (hosted[entry]) raw = '侨寄' + hosted[entry];
    if (entry === 'sq7_p8514') raw = '寄治鄀（今湖北宜城市东南）';
    if (entry === 'sq7_p5988') raw = '治章安（初版作今浙江临海市东南章安镇）';
    if (!raw) return;
    // 舊轉寫誤將括號內的第二段年份或下段按語併入治所欄。
    raw = raw.split('按：')[0].replace(/^[\d前后—，？齐安]+）——/, '').trim();
    if (raw === phase.seat?.raw) return;
    phase.seat = {...(phase.seat || {coordinates:null, evidence_ids:phase.evidence_ids}),
      raw, previous_raw:phase.seat?.raw ?? null, tongshi_revised:true};
  }

  global.TongshiQiShared = function (api, rows) {
    for (const [id, [old, name]] of Object.entries(readings)) {
      const entity = api.entities[id];
      entity.aliases = [...new Set([...entity.aliases, old])].filter(alias => alias !== name);
      entity.base_name = name;
      for (const phaseId of entity.phase_ids) {
        const phase = api.phases[phaseId];
        if (phase.name === old) phase.name = name;
      }
    }
    for (const phase of Object.values(api.phases)) {
      if (phase.id.startsWith('sq7_p')) amendSeat(phase);
    }
    for (const [entry, place] of Object.entries(hosted)) {
      api.relations[entry + '_host'].object_label = place;
    }
    // 「當非舊縣僑寄，蓋永明八年前置」的後半句被截成了閣口縣寄地。
    const badHost = 'sq7_c8252_host';
    api.relations[badHost].status = 'rejected';
    api.annotation_by_entity.sq7_c8252.relation_ids =
      api.annotation_by_entity.sq7_c8252.relation_ids.filter(id => id !== badHost);

    for (const row of rows) {
      const id = row.entity_id;
      const reading = readings[id];
      if (reading && row.name === reading[0]) {
        row.name = reading[1];
        note(row, `${reading[2]} 舊表作「${reading[0]}」。`);
      }
      if (!row.phase_id) continue;
      const phase = api.phases[row.phase_id];
      if (phase?.seat?.tongshi_revised && row.map_handoff) {
        row.map_handoff.seat = phase.seat;
        if (!explanations[id]) note(row, `沿革題頭所見治所或寄地為「${phase.seat.raw}」。`);
      }
      if (explanations[id]) note(row, explanations[id]);
      const q = row.qiao_annotation;
      if (q?.context) {
        q.context = q.context.filter(c => !(id === 'sq7_c8252' && c.kind === 'hosted_at' &&
          c.evidence_ids?.includes('sq7_ev8252')));
        for (const c of q.context) {
          if (c.kind !== 'hosted_at') continue;
          const target = c.evidence_ids?.map(ev => hosted[ev.replace('sq7_ev', 'sq7_p')]).find(Boolean);
          if (target) c.label = target;
        }
      }
    }
  };

  global.TongshiQiYear = function (annual) {
    if (annual.year !== 497) return;
    function visit(row) {
      const id = row.entity_id;
      const seat = snapshotSeats[id];
      if (seat && row.map_handoff && !row.map_handoff.seat) {
        row.map_handoff = {...row.map_handoff, seat:{raw:seat, coordinates:null,
          source:'第七編第二章，建武四年斷代表', observation_year:497}};
        note(row, `建武四年斷代表記${row.name}${seat}。此條僅繫本年。`);
      }
      if (snapshotNotes[id]) note(row, snapshotNotes[id]);
      for (const key of ['prefectures', 'administrative_offices', 'counties', 'direct_counties']) {
        row[key]?.forEach(visit);
      }
    }
    annual.states.forEach(visit);
  };

  global.TONGSHI_QI_MAP = function (data) {
    let hasYouping = false;
    for (const feature of data.features) {
      const p = feature.properties;
      if (p.id === 'sq7_c6808' && p.role === 'seat') hasYouping = true;
      const reading = readings[p.id];
      if (reading) p.name = ({sq7_c6246:'雩婁', sq7_cpdf210_anding_6:'士頃', sq7_c9680:'談槀'})[p.id] || reading[1];
    }
    if (!hasYouping && data.year >= 479 && data.year <= 502) {
      data.features.push({
        type:'Feature',
        geometry:{type:'Point', coordinates:[114.29817000003605, 23.12858999997782]},
        properties:{
          id:'sq7_c6808', name:'酉平', parent:'sq7_p6792', level:'county', role:'seat',
          status:'annual', qiao:false, source:'CHGIS_V6:v6_time_cnty_pts_utf_wgs84',
          sourceRecord:42170, sourceStart:420, sourceEnd:556, note:youpingNote
        }
      });
    }
    return data;
  };
})(window);
