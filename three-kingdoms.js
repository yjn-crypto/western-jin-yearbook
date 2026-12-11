(() => {
  'use strict';
  const {pairs, states} = window.THREE_KINGDOMS;
  const byId = id => document.getElementById(id);
  const power = byId('power'), province = byId('state'), query = byId('query'), results = byId('results');
  const buttons = [...document.querySelectorAll('[data-year]')];
  const params = new URLSearchParams(location.search);
  let year = buttons.some(b => b.dataset.year === params.get('year')) ? params.get('year') : '221';
  const variants = new Map([...pairs.matchAll(/(.)(.)/gu)].map(m => [m[1],m[2]]));
  for (const [a,b] of [['栾','欒'],['䜌','欒'],['鬲','⿱𠮛⿵冂羊'],['穀','谷'],['鉅','巨'],['並','并'],['閒','間']]) variants.set(a,b);
  const normalize = s => Array.from(s.trim(), c => variants.get(c) || c).join('');
  const element = (tag, text) => {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    return item;
  };
  function choices(input, label, values, chosen) {
    input.replaceChildren(new Option(label,''));
    for (const v of new Set(values.filter(Boolean))) input.add(new Option(v, v));
    input.value = values.includes(chosen) ? chosen : '';
  }
  function render() {
    for (const b of buttons) b.setAttribute('aria-pressed', String(year === b.dataset.year));
    const available = states.filter(g => year === 'all' || g.year === Number(year));
    choices(power, '全部政權', available.map(g => g.power), power.value || params.get('power'));
    const scope = available.filter(g => !power.value || g.power === power.value);
    choices(province, '全部州部', scope.map(g => g.state), province.value || params.get('state'));
    const q = normalize(query.value);
    const hit = s => q && normalize(s).includes(q);
    const label = s => element(hit(s) ? 'mark' : 'span', s);
    results.replaceChildren();
    let total = 0, counties = 0;
    for (const g of scope) {
      if (province.value && province.value !== g.state) continue;
      const matching = g.units.filter(([,name,seat,children]) => !q || [g.power,g.state,name,seat,...children].some(hit));
      const units = !matching.length && hit(g.seat) ? g.units : matching;
      if (!units.length) continue;
      const h = element('h2');
      h.append(element('span',g.year + ' 年'),element('b',g.power + ' ' + g.era));
      if (g.state) {
        const office = element('small','州治 ');
        office.append(label(g.seat));
        h.append(label(g.state),office);
      }
      else h.append(element('small','附列郡縣'));
      results.append(h);
      if (g.year === 221 && g.state === '冀州') {
        const note = element('p','本年冀州總題作八十八縣，逐郡實列八十九縣。此處保留全部縣目。');
        note.className = 'note';
        results.append(note);
      }
      const table = element('table'), row = table.createTHead().insertRow();
      for (const title of ['郡國等','治所','所領縣目']) row.append(element('th',title));
      const body = table.createTBody();
      for (const [seq,name,seat,children] of units) {
        const r = body.insertRow();
        r.insertCell().append(label(name),element('small','第 ' + seq + ' 條 · ' + children.length + ' 目'));
        r.insertCell().append(label(seat));
        const cell = r.insertCell();
        children.forEach((c,i) => {
          const word = element('span');
          word.append(label(c),i === children.length-1 ? '' : '、');
          cell.append(word);
        });
        total++;
        counties += children.length;
      }
      results.append(table);
    }
    if (!total) results.append(element('p','未見相符條目。可改選「並覽」或清除篩選。'));
    byId('stats').textContent = '郡級 ' + total + ' 條　縣級 ' + counties.toLocaleString('zh-Hant') + ' 目';
    byId('era').textContent = year === 'all' ? '三年合計，同名分列' : [...new Set(scope.map(g => g.era).filter(Boolean))].join(' · ');
    const url = new URL(location.href);
    url.search = new URLSearchParams(Object.entries({year,power:power.value,state:province.value,q:query.value}).filter(([,v])=>v));
    if (location.protocol !== 'file:') history.replaceState(null,'',url);
    params.delete('power');
    params.delete('state');
  }
  buttons.forEach(b => b.addEventListener('click', () => { year = b.dataset.year; render(); }));
  power.addEventListener('change',render);
  province.addEventListener('change',render);
  query.addEventListener('input',render);
  byId('reset').addEventListener('click', () => {power.value = province.value = query.value = '';render();});
  query.value = params.get('q') || '';
  render();
})();
