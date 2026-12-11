// 第三編第一至三章的時段與第四章的三個斷面分別保存。
// 縣目可能兼指官署；同名且異屬者須保留。起訖均含本年。
(function (root) {
  'use strict';
  const {states: originals, pairs} = root.THREE_KINGDOMS;
  const periods = root.THREE_KINGDOMS_PERIODS;
  const variants = new Map([...pairs.matchAll(/(.)(.)/gu)].map(m => [m[1],m[2]]));
  for (const [a,b] of Object.entries({
    '栾':'欒','䜌':'欒','鬲':'⿱𠮛⿵冂羊','穀':'谷','鉅':'巨','並':'并','閒':'間',
    '逊':'遜','输':'輸','赞':'贊','岭':'嶺','峡':'峽','凤':'鳳','台':'臺','阯':'趾','黄':'黃'
  })) variants.set(a,b);
  const normalize = s => Array.from((s || '').trim(), c => variants.get(c) || c).join('').replaceAll('全淑','全椒').replaceAll('候官','侯官');
  // 同年改元列後一號。吳在黃武以前依第三編用建安紀年。
  const eras = {
    曹魏:[[220,'黃初'],[227,'太和'],[233,'青龍'],[237,'景初'],[240,'正始'],[249,'嘉平'],
          [254,'正元'],[256,'甘露'],[260,'景元'],[264,'咸熙']],
    蜀漢:[[221,'章武'],[223,'建興'],[238,'延熙'],[258,'景耀'],[263,'炎興']],
    孫吳:[[196,'建安'],[222,'黃武'],[229,'黃龍'],[232,'嘉禾'],[238,'赤烏'],[251,'太元'],
          [252,'建興'],[254,'五鳳'],[256,'太平'],[258,'永安'],[264,'元興'],[265,'甘露'],
          [266,'寶鼎'],[269,'建衡'],[272,'鳳凰'],[275,'天冊'],[276,'天璽'],[277,'天紀']]
  };
  function number(n) {
    const digits = '〇一二三四五六七八九';
    return n < 10 ? digits[n] : (n < 20 ? '' : digits[Math.floor(n/10)]) + '十' + (n%10 ? digits[n%10] : '');
  }
  function reign(power, year) {
    const period = eras[power]?.findLast(([start]) => year >= start);
    if (!period) return '';
    const n = year - period[0] + 1;
    return period[1] + (n === 1 ? '元' : number(n)) + '年';
  }
  const sections = {
    曹魏: '司隸 豫州 冀州 兗州 徐州 揚州 青州 荊州 雍州 涼州 并州 幽州 梁州 益州'.split(' '),
    孫吳: ['揚州','荊州','交州','廣州']
  };
  function source(power, state, page) {
    const chapter = power === '蜀漢' ? '第二章' : power === '孫吳' ? '第三章' : '第一章';
    const n = sections[power]?.indexOf(state);
    const part = power === '公孫氏' ? '附公孫氏' : n >= 0 ? '第' + number(n+1) + '節' : '';
    return '第三編' + chapter + part + ' · 第二版上冊第 ' + page + ' 頁';
  }
  const range = (a,b) => a === b ? String(a) : a + '—' + b;
  const during = (x,year) => x.start <= year && year <= x.end;
  const rows = periods.map(([power,state,seat,name,center,start,end,members,note,line,page]) => ({
    power,state,seat,name,center,start,end,note,line,source:source(power,state,page),
    children:members.map(m => typeof m === 'string' ? {name:m,start,end,note:''} :
      {name:m[0], start:Math.max(start,m[1]), end:Math.min(end,m[2]), note:m[3] || ''})
  }));
  const inventory = originals.flatMap(g => g.units.map(([seq,name,center,names]) => ({
    power:g.power,state:g.state,seat:g.seat,name,center,seq,era:g.era,year:g.year,
    children:names.map(name=>({name})),
    source:'第三編第四章第' + number([221,239,262].indexOf(g.year)+1) + '節'
  })));
  const snapshots = new Map();
  function annual(year) {
    if (!snapshots.has(year)) snapshots.set(year, rows.filter(r => during(r,year)).map(r => ({
      ...r, year, era:reign(r.power,year), children:r.children.filter(c => during(c,year))
    })));
    return snapshots.get(year);
  }
  function reference(year) {
    return year === 'all' ? inventory : inventory.filter(r => r.year === year);
  }
  // 逐欄對照，不根據名稱猜測兩個不同條目是否為同一實體。
  function compare(current, prior) {
    const key = r => [r.power,r.state,r.name].join('/');
    const earlier = new Map(prior.map(r => [key(r),r]));
    const changes = [];
    for (const r of current) {
      const old = earlier.get(key(r));
      if (!old) { changes.push({row:r,added:true}); continue; }
      earlier.delete(key(r));
      const delta = (a,b) => a.filter(c => !b.some(other => other.name === c.name));
      const plus = delta(r.children,old.children), minus = delta(old.children,r.children);
      if (plus.length || minus.length || (r.center||'乏考') !== (old.center||'乏考') || r.seat !== old.seat)
        changes.push({row:r,old,plus,minus});
    }
    for (const row of earlier.values()) changes.push({row,removed:true});
    return changes;
  }
  function filter(rows, {power,state,q}) {
    const needle = normalize(q);
    return rows.filter(r => (!power||power===r.power) && (!state||state===r.state) &&
      (!needle || [r.power,r.state,r.seat,r.name,r.center,...r.children.map(c=>c.name)]
        .some(text=>normalize(text).includes(needle))));
  }
  root.THREE_KINGDOMS_MODEL = {annual,reference,compare,filter,rows,normalize,range};
})(typeof window === 'undefined' ? globalThis : window);
