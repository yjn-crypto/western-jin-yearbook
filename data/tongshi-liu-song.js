// 《中國行政區劃通史》三國兩晉南朝卷，第六編。舊版引文、圖版識讀和整理決定原樣留存。
(function (global) {
  'use strict';
  // 僅按劉宋實體編號改名。同名異地及分屬不同郡的同名縣不作字串替換。
  const names = {
    ls6_c1736: ['新治','新冶','第十一節南豫州晉熙郡，與第十節及大明八年表同。'],
    ls6_c1986: ['腄','㡉','第十二節青州東萊郡第三縣及大明八年表均為巾旁弦聲。下列「腄」為舊圖版校讀。'],
    ls6_c2144: ['幌','㡉','第十三節東青州東萊郡第三縣，與轉屬前同作㡉。'],
    ls6_c2308: ['胸腮','朐䏰','第十五節荊州巴東郡第二縣，次字為月旁忍聲。大明八年表同。'],
    ls6_c2414: ['修阳','脩阳','第十五節荊州順陽郡第十一縣。據本條及《宋書》卷三十七作脩。'],
    ls6_c2478: ['邛','邔','第十五節荊州襄陽郡第六縣，與第十八節雍州條及大明八年表同。'],
    ls6_c2592: ['含涯','含洭','第十五節荊州始興郡第三縣，參第十七節湘州。'],
    ls6_c2704: ['春陵','舂陵','第十五、十七節營陽郡及大明八年表均作舂陵。'],
    ls6_c3216: ['含涯','含洭','第十七節湘州宋安郡第三縣，參本章末宋安郡諸縣校注。'],
    ls6_c4170: ['存驱','存䣖','第二十二節寧州建寧郡第三縣，馬旁邑字，參《宋書》卷三十八。'],
    ls6_c4244: ['鳖','鄨','第二十二節寧州平蠻郡第二縣，大明八年表同。'],
    ls6_c4414: ['西平','酉平','第二十三節廣州南海郡第七縣。大明八年表及《宋書》卷三十八同。'],
    ls6_c4714: ['畈安','𱰹安','第二十三節廣州永平郡第四縣，首字為〔⿰田叔〕。大明八年表同。下列「畈」為舊圖版校讀。'],
    ls6_c4886: ['西巩','西鞏','第二十三節廣州高涼郡第十縣，依原書字形。'],
    ls6_c5138: ['羸陵','羸𨻻','第二十四節交州交趾郡第二縣，次字為左阜右婁。'],
    ls6_c5144: ['曲易','曲昜','第二十四節交州交趾郡第五縣，大明八年表同作昜。'],
    ls6_c5200: ['麓泠','麊冷','第二十四節交州新昌郡首縣及大明八年縣目作麊冷，郡治另作麊泠。'],
    ls6_p5332: ['怳苏郡','𢤱苏郡','第二十五節越州第五郡，首字從心從龍。參第七編龍蘇郡注。']
  };
  const xian = 'ls6_epub_xi';
  const xiyang = 'ls6_p1646';
  const ruyin = 'ls6_c1636';
  const yu = 'ls6_s1294', ying = 'ls6_s2770';
  const xiNote = '《通史》第六編第一章第十五節順陽郡第十縣「析（421—422後）」，舊表漏列。此處只列起年及422年；422年後的省廢年份未詳。';
  const xyNote = '《通史》第六編第一章第十、十六節西陽郡互見。泰始五年（469）還豫，後復屬郢，至478年已還。兩條均列此七縣，返郢確年待考。';
  const countNotes = {
    ls6_p982:'蘭陵郡治，第一章徐州條作昌慮，第二章本年表作承。兩文並存，不推定遷治。',
    ls6_p2534:'竟陵郡治，本年表與第十六節郢州條作石城。舊轉錄作雲杜石城，保留異文。',
    ls6_p398:'晉陵郡題七縣，列名六縣。依第三節，武進自本年入南東海郡，不重計。',
    ls6_p888:'彭城郡題四縣，實列彭城、呂、蕃、薛、留五縣。按所列縣目顯示。',
    ls6_p1818:'義陽郡題八縣，實列七縣。環水在正文另有年限，不據題數增補。',
    ls6_p3986:'晉原郡「江原」重文，依正文縣目只計一次。',
    ls6_p4148:'寧蜀郡實縣表僅列廣都。第十編寧蜀郡備考推測廣漢、升遷、西鄉、西墊江屬僑縣，明言難以斷定，沿用未定標記。'
  };
  const seats464 = {
    ls6_s540:'京口',ls6_s782:'廣陵',ls6_s1680:'姑熟',ls6_s3238:'襄陽',
    ls6_s456:'山陰',ls6_s3498:'柴桑'
  };
  const hosts464 = {
    ls6_p606:'京口',ls6_p444:'江乘',ls6_p682:'山陽',ls6_p1014:'角城',ls6_p1024:'睢陵',
    ls6_p1034:'城武',ls6_p1624:'合肥',ls6_p418:'于湖',ls6_p2068:'升城',ls6_p1646:'西陽',
    ls6_p3366:'今湖北襄陽區西北',ls6_p3382:'今湖北丹江口市西北',ls6_p3402:'今湖北穀城縣東北',
    ls6_p3416:'今河南南陽市東南',ls6_p3444:'今河南鄧州市東南',ls6_p3464:'今湖北宜城市東南',
    ls6_p3480:'今湖北宜城市北大堤村',ls6_p2752:'黥布舊城附近',ls6_p4140:'萇陽',ls6_p4148:'廣都'
  };
  const note = (r,s) => { r.notes = [s, ...(r.notes || [])]; };
  function correctSeat(p, seat) {
    if (!seat?.raw || !p?.source_entry_id?.startsWith('ls6_')) return seat;
    const raw = seat.raw.replace(/^[0-9][^）]*）(?:——|，)(?=治)/,'').split('按：')[0].trim();
    const fixed = p.entity_id === 'ls6_p4366' ? raw.replace('桥栋','梇栋') :
      p.entity_id === 'ls6_p5198' ? raw.replace('麓泠','麊泠') : raw;
    return fixed === seat.raw ? seat : {...seat, raw:fixed, before_epub:seat.raw};
  }
  global.TongshiSongShared = function (api, rows) {
    for (const [id,[old, name]] of Object.entries(names)) {
      const entity = api.entities[id];
      if (entity.base_name === old) {
        entity.base_name = name;
        entity.aliases = [...new Set([...(entity.aliases || []), old])];
      }
    }
    for (const p of Object.values(api.phases)) {
      const change = names[p.entity_id];
      if (change && p.name === change[0]) p.name = change[1];
      if (p.seat) p.seat = correctSeat(p,p.seat);
    }
    for (const row of rows) {
      const change = names[row.entity_id];
      if (change && row.name === change[0]) {
        row.name = change[1];
        note(row,'《通史》電子本校記　'+change[2]+' 原表作「'+change[0]+'」。');
      }
      if (row.map_handoff?.seat) {
        const seat = correctSeat(api.phases[row.phase_id],row.map_handoff.seat);
        if (seat !== row.map_handoff.seat) {
          row.map_handoff = {...row.map_handoff,seat};
          note(row,'《通史》第六編治所欄校讀　'+seat.raw+'。');
        }
      }
      // 舊版拆欄把下段按語連到寄地。只清理寄地顯示，原錄及證據編號仍在。
      if (row.qiao_annotation?.context && hostPeriods[row.entity_id]) {
        for (const c of row.qiao_annotation.context) {
          if (c.kind!=='hosted_at' || !c.label?.includes('按：')) continue;
          c.before_epub=c.label;
          c.label=c.label.split('按：')[0].trim();
        }
      }
      if (row.entity_id==='ls6_c422' && row.parent_id==='ls6_p202') {
        note(row,'《通史》第六編第十一節列于湖。大明六至七年（462—463）淮南併宣城，仍按本項目《宋書》校訂暫列宣城。');
      }
      if (row.entity_id === ruyin && row.phase_id === 'ls10_c1535_1_1_reviewed1') {
        row.qiao = true;
        row.qiao_status = 'qiao';
        row.qiao_annotation = {...row.qiao_annotation,marker_ids:[...row.qiao_annotation.marker_ids,'lsmk_ls6_c1636','lsmk_ls6_c1870']};
        note(row,'第六編豫州、南豫州兩條原頁均標僑。第十編合肥南汝陰郡宋欄列汝陰，並考其有實土。依此標為有實土的僑縣，與北方汝陰郡之汝陰分列。');
      }
    }
    api.phases.ls10_c1535_1_1_reviewed1.qiao_status = 'qiao';
    api.sources[xian] = {id:xian,title:'《中國行政區劃通史·三國兩晉南朝卷》',volume:'第六編',chapter:'第一章第十五節 荊州順陽郡第十縣',edition:'復旦大學出版社，2014年12月電子本',excerpt:'10．析（421—422后）',correction_note:'原條與緊接的脩陽分列。'};
    api.entities[xian] = {id:xian,level:'county',base_name:'析',phase_ids:[xian],evidence_ids:[xian,'lss_song037_p0205']};
    api.phases[xian] = {id:xian,entity_id:xian,name:'析',display_start:421,display_end:422,period_raw:'421—422後',display_note:xiNote,uncertain:true,qiao_status:'non_qiao',territorial_status:'territorial'};
  };
  function addXi(annual) {
    const p = annual.states.find(s=>s.entity_id==='ls6_s2234').prefectures.find(p=>p.entity_id==='ls6_p2392');
    const next = p.counties.findIndex(c=>c.entity_id==='ls6_c2414');
    const end = {lower_year:422,lower_inclusive:false,upper_year:null};
    const start = {lower_year:421,lower_inclusive:true,upper_year:421,upper_inclusive:true};
    p.counties.splice(next<0?p.counties.length:next,0,{
      id:xian,entity_id:xian,phase_id:xian,phase_ids:[xian],name:'析',level:'county',main_display:true,
      parent_id:p.entity_id,candidate_parent_ids:[p.entity_id],qiao:false,qiao_status:'non_qiao',territorial_status:'territorial',
      uncertain:true,boundary_projection:annual.year===420,notes:[xiNote],evidence_ids:[xian,'ls6_ev2392','lss_song037_p0205'],
      date_context:{source_period_raw:'421—422後',display_start:421,display_end:422,
        start_boundary:{raw_text:'421',display_year:421,source_bound:start,constrained_bound:start},
        end_boundary:{raw_text:'422後',display_year:422,source_bound:end,constrained_bound:end,reason:'422為最後可直接列示的年度，省年未定。'}}
    });
    annual.counts.county.unique_total++;
    annual.counts.county.non_qiao++;
    annual.counts.county.date_or_identity_uncertain++;
    annual.display_counts.county++;
  }

  // 保留原有六縣的識別碼，復原同條所列東安左縣。中段只標明縣屬西陽郡。
  const westCounties = [
    ['1652','2942','西陵'],['1654','2944','蕲水左县'],['1656','2946','东安左县'],
    ['1662','2952','希水左县'],['1664','2954','建宁左县'],['1666','2958','阳城左县'],['1678','2972','蕲阳']
  ];
  function addXiyang(annual) {
    const year = annual.year;
    const state = year===469 ? yu : year>=478 ? ying : null;
    const context = {source_period_raw:'豫州469—？、郢州？—478',display_start:469,display_end:478};
    const base = {main_display:!!state,uncertain:true,boundary_projection:year===479,date_context:context};
    const notes = [xyNote, state ? (state===yu?'本年歸豫。':'本年依宋末郢州條。') : '州屬未定，縣屬西陽。'];
    const p = {...base,id:xiyang,entity_id:xiyang,name:'西阳郡',level:'prefecture',parent_id:state,
      candidate_parent_ids:state?[state]:[yu,ying],notes,qiao:true,qiao_status:'qiao',territorial_status:'mixed',
      evidence_ids:['ls6_ev1646','ls6_ev2936','lss_song037_p0098'],qiao_annotation:{marker_ids:['lsmk_ls6_p1646','lsmk_ls6_p2936']}};
    const ids = new Set(westCounties.map(([a])=>'ls6_c'+a));
    p.counties = westCounties.map(([a,b,name])=>{
      const id = 'ls6_c'+a;
      return {...base,id,entity_id:id,name,level:'county',parent_id:xiyang,candidate_parent_ids:[xiyang],
        notes,qiao:false,qiao_status:'non_qiao',territorial_status:'territorial',
        evidence_ids:['ls6_ev'+a,'ls6_ev'+b,...p.evidence_ids],qiao_annotation:{marker_ids:['lsmk_ls6_c'+a,'lsmk_ls6_c'+b]},
        ...(!state ? {reason:'屬西陽郡，州屬待考。'}:{})};
    });
    annual.unassigned = annual.unassigned.filter(c=>!ids.has(c.entity_id));
    if (state) annual.states.find(s=>s.entity_id===state).prefectures.push(p);
    else annual.unassigned.push({...p,reason:'泰始五年歸豫，宋末還郢，具體還郢年未詳。',unassigned_reason:'multiple_parents'});
    for (const level of ['prefecture','county']) {
      const count = annual.counts[level];
      count.unique_total++;
      count.date_or_identity_uncertain++;
      count[level==='prefecture'?'qiao':'non_qiao']++;
      const delta = state ? (level==='prefecture'?1:p.counties.length) : 0;
      annual.display_counts[level] += delta;
      count.unassigned += 1 - delta;
      annual.unassigned_counts[level] += 1 - delta;
    }
  }
  // 限原表當年已存在的州郡。州治、郡級僑寄地分欄記錄，不能用寄地推算縣治。
  const seatPeriods = {
    ls6_s540:[[431,478,'京口','第六編第一章第三節','元嘉八年分江南為南徐州。此前治廣陵的同名州另列。']],
    ls6_s782:[
      [431,450,'廣陵','第六編第一章第五節','元嘉八年割江淮之間為境。'],
      [451,452,'盱眙','第六編第一章第五節','元嘉二十八年徙治盱眙，三十年省入南徐。'],
      [454,478,'廣陵','第六編第一章第五節','孝建元年復立南兗，還治廣陵。']
    ],
    ls6_s1680:[
      [422,429,'歷陽','第六編第一章第十一節','永初三年分置。'],
      [439,444,'歷陽','第六編第一章第十一節、第十編第一章豫州表','依兩豫分合及遷治先後推列。'],
      [459,460,'歷陽','第六編第一章第十一節、第十編第一章豫州表','依徙治姑熟前舊治推列。'],
      [461,465,'姑熟','第六編第一章第十一節','大明五年割淮南、宣城，徙治姑孰，斷表作姑熟。'],
      [466,466,'歷陽','第六編第一章第十一節','泰始二年九月復分，還治歷陽。'],
      [471,478,'歷陽','第六編第一章第十一節、第十編第一章豫州表','依泰始七年復分、州治還歷陽推列。']
    ],
    ls6_s3238:[[421,478,'襄陽','第十編第二章雍州表、第六編第一章第十八節','元嘉二十六年割荊州四郡以後始有實土。']],
    ls6_s3498:[
      [440,440,'豫章','第六編第一章第十九節','元嘉十七年十月劉義康出鎮，復治尋陽的確年不詳。'],
      [454,454,'尋陽','第六編第一章第十九節','據孝建元年臧質起兵事。']
    ],
    ls6_s1916:[
      [421,455,'東陽城','第六編第一章第十二節','州治初在東陽城。'],
      [456,463,'歷城','第六編第一章第十二節、第十編第三章青州表','《宋志》作孝建二年，依《通史》據《垣護之傳》《通鑑》改從孝建三年。'],
      [464,468,'東陽城','第六編第一章第十二節','大明八年還治東陽，泰始五年初陷。']
    ],
    ls6_s1050:[
      [468,471,'鍾離','第六編第一章第七節','淮北失後僑立，依本州原定展示起年。'],
      [472,472,'東海朐','第六編第一章第七節','泰豫元年移治東海朐。'],
      [473,478,'鍾離','第六編第一章第七節','元徽元年割鍾離等郡，還治鍾離。']
    ],
    ls6_s5352:[[470,478,'義陽','第十編第一章司州表、第六編第一章第二十六節','泰始六年立於義陽，元徽四年義陽等三郡方度屬司州。']],
    ls10_s1574_1:[[421,478,'漢中','第十編第二章秦州表','此為僑秦州。']],
    ls10_s1595_1:[[470,478,'郁洲','第十編第三章青州表','泰始六年始治郁洲，與淮北舊州分列。']]
  };
  // 雍州諸僑郡以割得實縣後為限，不向前推到初僑襄陽之時。
  const hostPeriods = {
    ls6_p418:[421,478,'于湖','第一、十一節','淮南併宣城期間不另列。'],
    ls6_p444:[421,478,'江乘金城','第一、三節','元嘉八年隨郡改屬南徐州。'],
    ls6_p606:[431,478,'京口','第三節'], ls6_p682:[421,478,'射陽境之山陽','第三至五節'],
    ls6_p1014:[421,467,'角城','第六節'], ls6_p1024:[457,466,'睢陵','第六節','大明元年始割睢陵為實土。'],
    ls6_p1034:[454,467,'城武','第六節'], ls6_p1624:[464,478,'合肥','第十、十一節'],
    ls6_p1646:[421,478,'西陽','第十、十六節','寄地與州屬分列。'],
    ls6_p2068:[433,468,'升城','第十二節'], ls6_p2752:[421,478,'黥布舊城','第十五、十九節'],
    ls6_p3366:[457,478,'今湖北襄陽市襄州區西北','第十八節'],
    ls6_p3382:[464,478,'今湖北丹江口市西北','第十八節'],
    ls6_p3402:[457,478,'今湖北穀城縣東北','第十八節'],
    ls6_p3416:[457,478,'今河南南陽市東南','第十八節'],
    ls6_p3444:[464,478,'今河南鄧州市東南','第十八節'],
    ls6_p3464:[464,478,'今湖北宜城市東南','第十八節'],
    ls6_p3480:[457,478,'今湖北宜城市北','第十八節'],
    ls6_p4140:[421,478,'萇陽','第二十一節'], ls6_p4148:[421,478,'廣都','第二十一節']
  };
  function supplyPlaces(annual) {
    const y=annual.year;
    for (const state of annual.states) {
      const observed=state.boundary_projection ? (y===420?421:y===479?478:y) : y;
      const line=seatPeriods[state.entity_id]?.find(([a,b])=>a<=observed && observed<=b);
      if (line && !(y===464 && seats464[state.entity_id])) {
        const [start,end,place,source,detail]=line;
        const seat={...state.map_handoff?.seat,raw:'治'+place,coordinates:null,source,start,end,before_epub:state.map_handoff?.seat?.raw};
        if (observed!==y) seat.projection_year=observed;
        state.map_handoff={...state.map_handoff,seat};
        note(state,'《通史》'+source+'　州治'+place+'。'+detail+(observed===y?'':'本交替年據'+observed+'年推列。'));
      }
      for (const p of state.prefectures) {
        const span=hostPeriods[p.entity_id];
        if (!span || y<span[0] || y>span[1] || y===464) continue;
        const [start,end,raw,section,detail='']=span;
        const source='《通史》第六編第一章'+section+'本郡條';
        p.map_handoff={...p.map_handoff,hosted_at:{raw,source,start,end}};
        note(p,source+'　僑寄'+raw+'。'+detail);
      }
    }
  }
  global.TongshiSongYear = function (annual) {
    if (annual.year <= 422) addXi(annual);
    if (annual.year >= 469) addXiyang(annual);
    if (annual.year>=421 && annual.year<=478) {
      annual.counts.county.non_qiao--;
      annual.counts.county.qiao++;
    }
    supplyPlaces(annual);
    if (annual.year===464) for (const s of annual.states) {
      const source = '《通史》第六編第二章大明八年表';
      const place = seats464[s.entity_id];
      if (place) {
        const qualification = s.entity_id==='ls6_s456' ? '第一章第二節仍作治乏考。' :
          s.entity_id==='ls6_s3498' ? '第一章第十九節敘州治屢遷。' : '';
        s.map_handoff = {...s.map_handoff, seat:{raw:'治'+place, coordinates:null,source,observation_year:464,
          before_epub:s.map_handoff?.seat?.raw}};
        note(s,source+'記州治在'+place+'。'+qualification+'僅錄本年。');
      }
      for (const p of s.prefectures) {
        const host = hosts464[p.entity_id];
        if (host) {
          p.map_handoff = {...p.map_handoff,hosted_at:{raw:host,source,observation_year:464}};
          note(p,source+'記僑寄'+host+'。此為寄地，未據以移動治所。');
        }
        if (countNotes[p.entity_id]) note(p,source+'校記　'+countNotes[p.entity_id]);
      }
    }
  };

  // 轉屬前後同一縣，沿用本庫 CHGIS V6 同年有效的原始縣治。原圖的郡治圈不跨階段移用。
  const points = [
    [xian,'析','ls6_p2392',420,422,82763,220,452,111.47452,33.30071000000001],
    ['ls6_c2308','朐䏰','ls6_p2302',420,479,44496,-314,560,108.7429099999902,30.930949999995413],
    ['ls6_c4414','酉平','ls6_p4396',420,479,42170,420,556,114.29817000003605,23.12858999997782],
    ['ls6_c1736','新冶','ls6_p1458',459,465,43018,405,590,116.67433200167493,30.1235369989001],
    ['ls6_c2478','邔','ls6_p2464',420,448,45671,208,529,112.2711000000005,31.74153999999984],
    ['ls6_c2592','含洭','ls6_p2584',420,421,42264,-111,971,113.12419900000317,24.258880999998308],
    ['ls6_c2592','含洭','ls6_p2584',432,438,42264,-111,971,113.12419900000317,24.258880999998308],
    ['ls6_c3216','含洭','ls6_p3206',470,471,42264,-111,971,113.12419900000317,24.258880999998308],
    ['ls6_c1652','西陵',xiyang,469,479,43503,23,501,114.77959000018011,30.846339999898575],
    ['ls6_c1662','希水左县',xiyang,469,479,43516,448,582,115.2520400003491,30.458689999800647],
    ['ls6_c1664','建宁左县',xiyang,469,478,43536,464,478,114.91481000022131,31.141559999871404]
  ];
  global.TONGSHI_SONG_MAP = function (data) {
    const ids = new Set();
    for (const {properties:p} of data.features) {
      if (p.role==='seat') ids.add(p.id);
      if (names[p.id]) p.name = ({ls6_c2414:'脩陽',ls6_p5332:'𢤱蘇郡'})[p.id] || names[p.id][1];
      if (p.id===ruyin) {
        p.qiao = true;
        p.note = '南汝陰郡汝陰，僑置而有實土。'+(p.note || '');
      }
    }
    for (const [id,name,parent,first,last,sourceRecord,sourceStart,sourceEnd,x,y] of points) {
      if (data.year<first || data.year>last || ids.has(id)) continue;
      const note = parent===xiyang ? xyNote : id===xian ? xiNote :
        id==='ls6_c4414' ? '《通史》作南海郡酉平。CHGIS 原點在相鄰東官郡的參考界內，沿用原坐標，郡屬依書。' :
        '依《通史》第六編縣目及轉屬沿革，沿用同年有效縣治。';
      data.features.push({type:'Feature',geometry:{type:'Point',coordinates:[x,y]},
        properties:{id,name,parent,level:'county',role:'seat',qiao:false,status:'annual',
          source:'CHGIS_V6:v6_time_cnty_pts_utf_wgs84',sourceRecord,sourceStart,sourceEnd,note}});
    }
    return data;
  };
})(window);
