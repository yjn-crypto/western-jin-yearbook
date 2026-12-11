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
    sq7_c8356: ['及刺', '及剌', '第二章司州圍山左郡首縣及《南齊書》卷十五均作及剌。第二版沿革轉寫作及刺，採原典及斷表讀法。'],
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
    sq7_c8196: '斷代表北義陽郡第四縣作鄳。第十六節第二版轉寫另有異讀，《南齊書》卷十五亦作鄳。',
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
    prepareSi(api);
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

  // 各朝欄是時期彙列。與州序、按語及原典互證後，僅按有據的段落補州治。
  const seatPeriods = {
    sq7_s6074:[[479,501,'僑寄京口','第十編第三章徐州表引《南齊書·州郡志上》']],
    sq7_s6350:[[484,501,'僑寄姑熟','第十編第一章豫州表','永明二年復立南豫州，治淮南郡。']],
    sq7_s6442:[[479,501,'治廣陵','第十編第一章兗州表']],
    sq7_s6514:[[479,501,'治鍾離郡燕縣','第七編第一章第六節、第十編第三章徐州表','《齊志》稱鎮鍾離，鍾離郡治燕。']],
    sq7_s6546:[[479,501,'僑寄郁洲','第十編第二章冀州表','青、冀共一刺史，青州移鎮之年不據以改冀州寄地。']],
    sq7_s6566:[
      [479,481,'僑寄郁洲','第七編第一章第八節、第十編第三章青州表'],
      [482,482,'移鎮朐山','第十編第三章青州表引《南齊書·州郡志上》','後復舊，還治確年未詳。'],
      [498,501,'僑寄郁洲','第七編第一章第八節及第二章、第十編第三章青州表','依建武四年已還治推列。']
    ],
    sq7_s8153:[[479,501,'寄治平陽','第七編第一章第十六節、第十編第一章司州表','《齊志》司州鎮義陽，見北義陽郡治平陽，與南義陽郡孝昌分列。']],
    sq7_s8412:[[479,501,'寄治襄陽','第十編第二章雍州表']],
    sq10_s1574_1:[[479,501,'寄治漢中','第十編第二章秦州表','《永明郡國志》記漢中南郊。']],
    sq10_s1519_2:[
      [479,481,'治淮陰','第十編第一章兗州表'],
      [482,482,'移鎮盱眙','第十編第一章兗州表引《南齊書·州郡志上》','復還淮陰的時間不詳。']
    ]
  };

  // 以《齊志》本條和第七編、第十編交叉對讀，按第七編凡例的斷限作單年觀察。
  const si490 = [
    ['sq10_p1617_1','sq7_s8153'],
    ...[1,2,3,4,5].map(n=>['sq10_c1617_1_'+n,'sq10_p1617_1']),
    ...['sq7_c8173','sq7_c8175','sq7_c8182'].map(id=>[id,'sq7_p8157'])
  ];
  function prepareSi(api) {
    const model=api.sources.sqp_qi015_p0070;
    for (const [n,line,excerpt] of [
      [62,137,'南義陽郡'],[63,139,'孝昌　平輿　義昌　平陽　南安　平春'],
      [68,149,'安陸郡〈寄州治〉'],[69,151,'安陸　應城　新市　新陽　宣化']
    ]) {
      const id='sqp_qi015_p00'+n;
      api.sources[id]={...model,id,excerpt,raw_excerpt:excerpt,
        locator:{...model.locator,local_paragraph:n,md_lines:[line,line]}};
    }
    for (const [id,parent] of si490) {
      const entity=api.entities[id], phaseId=id+'_qi490';
      const anlu=id.startsWith('sq10_');
      const evidence=[...(anlu?['sqp_qi015_p0068','sqp_qi015_p0069','sq7_ev8153']:['sqp_qi015_p0062','sqp_qi015_p0063']),
        'sqp_tongshi_method490',...entity.evidence_ids];
      const why='《南齊書》卷十五司州條列此名，依《通史》第七編凡例第八條暫繫永明八年。只標一個觀察年，置廢年月未詳。';
      const boundary={event_role:'observation',display_year:490,display_basis:'observation_anchor',
        is_exact_event_year:false,qualifier:'uncertain',raw_text:'《南齊書》本條未署年',reason:why,evidence_ids:evidence};
      const old=api.phases[entity.phase_ids[0]];
      const phase=api.phases[phaseId]={...old,id:phaseId,entity_id:id,name:entity.base_name,parent_id:parent,
        display_priority:10,qiao_evidence_ids:evidence,
        display_start:490,display_end:490,period_raw:'《齊志》司州條，未署年',display_note:why,
        qiao_status:'qiao',territorial_status:'uncertain',control_status:'unknown',uncertain:true,
        evidence_ids:evidence,start_boundary:{...old.start_boundary,...boundary},
        end_boundary:{...old.end_boundary,...boundary}};
      entity.phase_ids.push(phase.id);
      const annotation=api.annotation_by_entity[id];
      if (!annotation.phase_ids.includes(phase.id)) annotation.phase_ids.push(phase.id);
      annotation.evidence_ids=[...new Set([...annotation.evidence_ids,...evidence])];
      for (const issueId of entity.issue_ids) {
        const issue=api.issues[issueId];
        if (issue?.kind==='date') {
          issue.previous_display_treatment=issue.display_treatment;
          issue.display_treatment=why;
        }
      }
    }
  }
  function addSi(annual,api) {
    const state=annual.states.find(s=>s.entity_id==='sq7_s8153');
    const touched=new Set();
    for (const [id,parentId] of si490) {
      const p=api.phases[id+'_qi490'], entry=api.entities[id], parent=parentId===state.entity_id?
        state:state.prefectures.find(g=>g.entity_id===parentId);
      const level=entry.level, pref=level==='prefecture';
      const annotation=api.annotation_by_entity[id];
      const qualifier=id.startsWith('sq10_')?
        '第七編第一章第十六節稱安陸寄州治，郡縣皆僑。第十編第三章安陸郡表又疑其實土未失，寄治不等於全郡遷土。':
        '第七編第一章第十六節南義陽郡第四至六縣標僑，與本郡孝昌、義昌、南安三實縣分列。';
      const row={id,entity_id:id,name:p.name,phase_id:p.id,phase_ids:[p.id],level,parent_id:parentId,
        main_display:true,uncertain:true,qiao:true,qiao_status:p.qiao_status,territorial_status:p.territorial_status,
        candidate_parent_ids:[parentId],display_start_is_inferred:true,boundary_projection:false,
        administrative_activity:'unknown',population_status:'unknown',control:p.control,
        issue_ids:entry.issue_ids,decision_ids:annotation.decision_ids,
        control_status:p.control_status,evidence_ids:p.evidence_ids,notes:[p.display_note,qualifier],
        date_context:{source_period_raw:p.period_raw,display_start:490,display_end:490,
          start_boundary:p.start_boundary,end_boundary:p.end_boundary},
        qiao_annotation:{marker_ids:annotation.marker_ids,evidence_ids:p.evidence_ids},
        map_handoff:pref?{hosted_at:{raw:'義陽',source:'第十編第三章安陸郡表'},geometry:null}:null};
      if (pref) {
        row.counties=[];
        parent.prefectures.splice(parent.prefectures.findIndex(g=>g.entity_id==='sq7_p8206')+1,0,row);
      } else parent.counties.push(row);
      touched.add(id);
      const totals=annual.counts[level];
      totals.unique_total++;
      totals.qiao++;
      totals.date_or_identity_uncertain++;
      totals.territorial_status_counts.uncertain++;
      annual.display_counts[level]++;
    }
    annual.undated_refs=annual.undated_refs.filter(r=>!touched.has(r.entity_id));
  }

  global.TongshiQiYear = function (annual,api) {
    const y=annual.year;
    if (y===490) addSi(annual,api);
    else for (const ref of annual.undated_refs) {
      if (api.phases[ref.entity_id+'_qi490']) ref.also_has_dated_phases=true;
    }
    function visit(row) {
      const id = row.entity_id;
      const observed=y===502 && row.boundary_projection ? 501 : y;
      const line=seatPeriods[id]?.find(([a,b])=>observed>=a && observed<=b);
      const seat = y===497 && snapshotSeats[id];
      if (seat && row.map_handoff && !row.map_handoff.seat) {
        row.map_handoff = {...row.map_handoff, seat:{raw:seat, coordinates:null,
          source:'第七編第二章，建武四年斷代表', observation_year:497}};
        note(row, '建武四年斷代表記'+row.name+seat+'。');
      } else if (line && !row.map_handoff?.seat) {
        const [start,end,raw,source,detail='']=line;
        row.map_handoff={...row.map_handoff,seat:{raw,source,start,end,coordinates:null}};
        if (observed!==y) row.map_handoff.seat.projection_year=observed;
        row.notes=['《通史》'+source+'　'+raw+'。'+detail+(observed===y?'':'齊梁交替年依501年推列。'),...(row.notes||[])];
      }
      if (y===497 && snapshotNotes[id]) note(row, snapshotNotes[id]);
      if (id==='sq7_s6566' && y>=483 && y<=496)
        note(row,'第十編青州表記建元四年移鎮朐山，後復舊。建武四年已寄郁洲，中間還治之年未詳。');
      if (id==='sq7_p8266' && y===497)
        note(row,'第七編第一章第十六節安蠻左郡題治木蘭，建武四年斷表作治乏考。郡下仍依沿革題頭，治所存疑。');
      if (id==='sq7_p8316' && y>=490) {
        // 平林沿用隨郡西平林的舊編號，按轉入後縣序列第五，勿按舊編號列首。
        const rank=['sq7_c8320','sq7_c8322','sq7_c8324','sq7_c8326','sq7_c8222','sq7_c8332','sq7_c8334','sq7_c8336','sq7_c8338'];
        row.counties.sort((a,b)=>rank.indexOf(a.entity_id)-rank.indexOf(b.entity_id));
      }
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
