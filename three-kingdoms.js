(() => {
  'use strict';
  const {annual,reference,compare,filter,rows,normalize,range} = window.THREE_KINGDOMS_MODEL;
  const $ = id => document.getElementById(id);
  const power = $('power'), province = $('state'), query = $('query'), results = $('results');
  const modes = [...document.querySelectorAll('[data-mode]')];
  const shortcuts = [...document.querySelectorAll('[data-year]')];
  const params = new URLSearchParams(location.search);
  const anchors = [221,239,262];
  let year = Number(params.get('year'));
  if (!Number.isInteger(year) || year < 220 || year > 279) year = 221;
  let mode = params.get('year') === 'all' ? 'source' : params.get('view');
  if (!modes.some(b => b.dataset.mode === mode)) mode = 'annual';
  let parallel = mode === 'source' && (!anchors.includes(year) || params.get('year') === 'all');
  const element = (tag, text, cls) => {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    if (cls) item.className = cls;
    return item;
  };
  const displaySeat = x => x || '乏考';
  const span = r => range(r.start,r.end);
  const where = r => [r.power,r.state,r.name].filter(Boolean).join(' · ');
  for (let y = 220; y <= 279; y++) $('year').add(new Option('公元 ' + y + ' 年',y));
  function choices(input, label, values, chosen) {
    input.replaceChildren(new Option(label,''));
    for (const v of new Set(values.filter(Boolean))) input.add(new Option(v, v));
    input.value = values.find(v => normalize(v) === normalize(chosen)) || '';
  }
  function describe(d, referenceMode) {
    const {row:r,old} = d;
    const a = referenceMode ? '斷表' : '上年', b = referenceMode ? '逐年表' : '本年';
    if (d.added || d.removed) return '僅' + (d.added ? b : a) + '列此名及州屬';
    const words = [];
    if (old.seat !== r.seat) words.push('州治 ' + displaySeat(old.seat) + ' → ' + displaySeat(r.seat));
    if (displaySeat(old.center) !== displaySeat(r.center)) words.push('郡治 ' + displaySeat(old.center) + ' → ' + displaySeat(r.center));
    if (d.minus.length) words.push(a + '獨列 ' + d.minus.map(c=>c.name).join('、'));
    if (d.plus.length) words.push(b + '獨列 ' + d.plus.map(c=>c.name).join('、'));
    return words.join('。');
  }
  function differences(id, prior, filters, title) {
    const box = $(id), list = box.querySelector('ul');
    list.replaceChildren();
    box.hidden = !prior;
    if (!prior) return;
    const delta = compare(annual(year), prior).filter(d => filter([d.row,d.old].filter(Boolean),filters).length);
    box.querySelector('summary').textContent = title + '　' + delta.length + ' 行差異';
    if (!delta.length) list.append(element('li','所選範圍內的名稱、隸屬、治所與縣目相同。'));
    for (const d of delta) {
      const li = element('li');
      li.append(element('strong',where(d.row) + '　'), describe(d,id==='collation'));
      list.append(li);
    }
    if (delta.length) list.append(element('li','逐行對照記載。改名、改屬可分列兩行，差異行數不等於置廢次數。','edition'));
  }
  function evidence(r) {
    const box = element('details',null,'evidence');
    box.append(element('summary','沿革依據'));
    if (r.note) box.append(element('p',r.note));
    const group = new Map();
    for (const c of r.children) {
      if (!c.note && span(c) === span(r)) continue;
      const key = span(c) + ' 年' + (c.note ? '　' + c.note : '');
      if (!group.has(key)) group.set(key,[]);
      group.get(key).push(c.name);
    }
    for (const [info,names] of group) {
      const p = element('p');
      p.append(element('b',names.join('、')+'　'),info);
      box.append(p);
    }
    box.append(element('p',r.source + ' · ' + where(r),'edition'));
    return box;
  }
  let visible = [];
  function render(initial = false) {
    const dated = mode === 'annual', source = mode === 'source';
    const key = source && parallel ? 'all' : String(year);
    for (const b of modes) b.setAttribute('aria-pressed',String(mode === b.dataset.mode));
    for (const b of shortcuts) b.setAttribute('aria-pressed',String(b.dataset.year === key));
    $('steps').hidden = !dated;
    $('shortcuts').hidden = mode === 'periods';
    $('year').value = year;
    $('prev').disabled = year === 220;
    $('next').disabled = year === 279;
    $('jin').hidden = year < 265;
    const jinYear = Math.max(year,266);
    $('jin').href = 'index.html?dynasty=western-jin&year=' + jinYear;
    $('jin').textContent = year === 265 ? '接西晉 266 年 ↗' : '同年西晉表 ↗';
    $('back').href = dated && year >= 266 ? $('jin').href : 'index.html';
    const hint = $('hint');
    hint.replaceChildren();
    if (dated && year >= 266) {
      hint.append('本頁只計孫吳，魏地與蜀地已入西晉。');
      if (year === 279) {
        const a = element('a','轉至太康元年（280）');
        a.href = 'index.html?dynasty=western-jin&year=280';
        hint.append(a);
      }
    } else if (dated && year === 220) hint.append('蜀漢始於次年。孫氏轄區按《通史》自建安二十五年起列。');
    else if (dated && year === 263) hint.append('蜀漢末年仍按本朝列示。次年梁、益二州轉見曹魏。');
    else if (dated && anchors.includes(year)) hint.append('本年另有原書斷代表，可展開下方兩表對讀。');
    else if (source) hint.append('第三編第四章原表。改看逐年表可查同年沿革條目的異文。');
    else if (!dated) hint.append('按州屬、郡名及治所分段。選擇起年或迄年，可回到當年全表。');
    if ((dated || source) && (year === 262 || parallel))
      hint.append(' 262 年帶下劃線的州、郡國名可在原圖查看轄境。');
    hint.hidden = !hint.textContent;
    const all = dated ? annual(year) : source ? reference(parallel ? 'all' : year) : rows;
    choices(power,'全部政權',all.map(r=>r.power),initial ? params.get('power') : power.value);
    choices(province,'全部州部',all.filter(r=>!power.value||r.power===power.value).map(r=>r.state),initial ? params.get('state') : province.value);
    const filters = {power:power.value,state:province.value,q:query.value};
    visible = filter(all,filters);
    window.FiveHistories.show(dated || (source && !parallel) ? year : null);
    differences('differences',dated && year>220 && annual(year-1).filter(r=>year!==266||r.power==='孫吳'),filters,year===266?'與上年對讀（僅孫吳）':'與上年對讀');
    differences('collation',dated && anchors.includes(year) && reference(year),filters,'原書斷表與逐年表對讀');
    const needle = normalize(query.value);
    const label = s => element(needle && normalize(s).includes(needle) ? 'mark':'span',s);
    function regionLabel(row, isState) {
      const name = isState ? row.state : row.name;
      const text = label(name);
      if (row.year !== 262) return text;
      const key = isState ? [row.power,row.state] : [row.power,row.state,row.name];
      const unit = window.THREE_KINGDOMS_MAP_LINKS[key.join('|')];
      if (!unit) return text;
      const link = element('a',null,'region-link');
      link.href = 'research-maps.html?' + new URLSearchParams({year:262,unit});
      link.title = '在262年原圖高亮' + key.join(' · ') + '範圍';
      link.append(text);
      return link;
    }
    results.replaceChildren();
    const groups = new Map();
    for (const r of visible) {
      const k = [r.year,r.power,r.state].join('/');
      if (!groups.has(k)) groups.set(k,[]);
      groups.get(k).push(r);
    }
    let counties = 0;
    for (const list of groups.values()) {
      const g = list[0], h = element('h2');
      if (g.year) h.append(element('span',g.year+' 年'));
      h.append(element('b',[g.power,g.era].filter(Boolean).join(' ')));
      if (g.state) {
        h.append(regionLabel(g,true));
        if (g.year) {
          const office = element('small','州治 ');
          office.append(label(displaySeat(g.seat)));
          h.append(office);
        }
      } else h.append(element('small','附列郡縣'));
      results.append(h);
      if (source && g.year === 221 && g.state === '冀州')
        results.append(element('p','本年冀州總題作八十八縣，逐郡實列八十九縣。此處保留全部縣目。','note'));
      const table = element('table'), head = table.createTHead().insertRow();
      for (const title of ['郡國等',g.year?'治所':'州治／郡治','所領縣目']) head.append(element('th',title));
      const body = table.createTBody();
      for (const r of list) {
        const tr = body.insertRow(), name = tr.insertCell(), center = tr.insertCell(), cell = tr.insertCell();
        name.append(regionLabel(r,false));
        const meta = element('small');
        if (source) meta.append('第 '+r.seq+' 條 · ');
        else if (dated) meta.append(span(r)+' · ');
        else {
          for (const y of new Set([r.start,r.end])) {
            if (y !== r.start) meta.append('—');
            const jump = element('button',y,'inline-link');
            jump.addEventListener('click',()=>{selectYear(y);$('year').focus();});
            meta.append(jump);
          }
          meta.append(' · ');
          if (r.state) center.append(element('small','州治 '+displaySeat(r.seat)));
        }
        meta.append(r.children.length+' 目'); name.append(meta);
        center.append(label(displaySeat(r.center)));
        if (!r.children.length) cell.append(element('small','屬縣乏考'));
        r.children.forEach((c,i)=>{
          const item = element('span'), word = label(c.name);
          if (c.note) { word.classList.add('annotated'); word.title = c.note; }
          item.append(word);
          if (!g.year && span(c)!==span(r)) item.append(element('span',span(c),'dating'));
          item.append(i === r.children.length-1 ? '' : '、');
          cell.append(item);
        });
        if (!source) cell.append(evidence(r));
        counties += r.children.length;
      }
      results.append(table);
    }
    if (!visible.length) results.append(element('p','未見相符條目。可改查「歷年沿革」或清除篩選。'));
    $('stats').textContent = '郡級 '+visible.length+(mode==='periods'?' 段':' 條')+'　縣級 '+counties.toLocaleString('zh-Hant')+(mode==='periods'?' 段':' 目');
    $('export').disabled = !visible.length;
    $('era').textContent = mode==='periods' ? '各段分計，同名異地分列' : key==='all' ? '三年合計，同名分列' :
      [...new Set(visible.filter(r=>r.era).map(r=>r.power+' '+r.era))].join(' · ');
    const url = new URL(location.href);
    const sources = url.searchParams.get('sources');
    const record = url.searchParams.get('year') === key ? url.searchParams.get('record') : null;
    url.search = new URLSearchParams(Object.entries({year:key,view:dated?'':mode,...filters,sources,record}).filter(([,v])=>v));
    if(location.protocol!=='file:') history.replaceState(null,'',url);
  }
  function selectYear(y) {
    mode = 'annual'; parallel = false; year = y; render();
  }
  modes.forEach(b=>b.addEventListener('click',()=>{
    if (mode === b.dataset.mode) return;
    mode = b.dataset.mode;
    parallel = mode==='source' && !anchors.includes(year);
    render();
  }));
  shortcuts.forEach(b=>b.addEventListener('click',()=>{
    parallel = b.dataset.year === 'all';
    if (parallel) mode='source'; else year = Number(b.dataset.year);
    render();
  }));
  $('year').addEventListener('change',()=>selectYear(Number($('year').value)));
  $('prev').addEventListener('click',()=>selectYear(year-1));
  $('next').addEventListener('click',()=>selectYear(year+1));
  for (const field of [power,province]) field.addEventListener('change',()=>render());
  query.addEventListener('input',()=>render());
  $('reset').addEventListener('click',()=>{ power.value=province.value=query.value='';render(); });
  function exportCsv(allYears) {
    const sheet = [['表別','公元','政權','年號','州','州治','郡級名','郡治','郡段起','郡段迄','縣級名','段內起','段內迄','郡注','縣注','出處']];
    const data = allYears ? Array.from({length:60},(_,i)=>annual(i+220)).flat() : visible;
    const kind = allYears ? '逐年表' : {annual:'逐年表',source:'斷代表',periods:'歷年沿革'}[mode];
    for (const r of data) for (const c of r.children.length ? r.children : [{}])
      sheet.push([kind,r.year,r.power,r.era,r.state,r.seat,r.name,r.center,r.start,r.end,c.name,c.start,c.end,r.note,c.note,r.source]);
    const csv = sheet.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    const link = element('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    link.download=allYears ? '三國逐年州郡縣_220-279.csv' : '三國州郡縣_'+kind+(mode==='periods'?'':parallel?'_三年':'_'+year)+'.csv';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $('export').addEventListener('click',()=>exportCsv(false));
  $('allCsv').addEventListener('click',()=>exportCsv(true));
  query.value = params.get('q') || '';
  render(true);
})();
