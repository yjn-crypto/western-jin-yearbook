/* Annual administrative maps registered in WGS84. Providers retain their source years. */
(() => {
  'use strict';

  const providers = new Map();
  // Union of the dynasty's registered annual layers, rounded outwards for map margins.
  // A fixed extent and central latitude keep every year's WGS84 positions aligned.
  const extents = {
    'western-jin': [93, 15.5, 127, 43.5],
    'eastern-jin': [95, 15.5, 123.5, 38.5],
    'liu-song': [96.5, 17, 123.5, 38.5],
    'southern-qi': [96.5, 17, 123.5, 35.5],
    'southern-liang': [96.5, 17, 123, 37.5],
    chen: [93, 16.5, 123.5, 43.5]
  };
  const levels = ['polity', 'state', 'prefecture', 'county'];
  const levelNames = {polity: '政權', state: '州', prefecture: '郡', county: '縣'};

  function providerFor(dynasty) {
    if (window.ATLAS_REGISTRATIONS?.[dynasty]) return Promise.resolve(window.ATLAS_REGISTRATIONS[dynasty]);
    if (!Object.hasOwn(extents, dynasty)) return Promise.resolve(null);
    if (!providers.has(dynasty)) {
      const script = document.createElement('script');
      script.src = 'data/atlas-registration/' + dynasty + '.js' + '?v=20261212';
      const request = new Promise((resolve, reject) => {
        script.onload = () => {
          const provider = window.ATLAS_REGISTRATIONS?.[dynasty];
          if (provider) resolve(provider);
          else reject(new Error('缺少本朝配準資料'));
        };
        script.onerror = () => reject(new Error('本朝配準資料載入失敗'));
        document.head.append(script);
      }).catch(error => {
        providers.delete(dynasty);
        script.remove();
        throw error;
      });
      providers.set(dynasty, request);
    }
    return providers.get(dynasty);
  }

  function node(tag, attributes = {}, text = '') {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text) el.textContent = text;
    return el;
  }

  function frameFor(dynasty) {
    const [west, south, east, north] = extents[dynasty];
    const width = 1200, pad = 36;
    const cos = Math.cos((south + north) * Math.PI / 360);
    const lonSpan = Math.max(.15, east - west) * cos, latSpan = Math.max(.15, north - south);
    const height = Math.max(560, Math.min(1350, Math.round((width - 2*pad) * latSpan / lonSpan + 2*pad)));
    const unit = Math.min((width - 2*pad)/lonSpan, (height - 2*pad)/latSpan);
    return {width, height, project: ([lon, lat]) => [width/2 + (lon-(west+east)/2)*cos*unit, height/2 - (lat-(north+south)/2)*unit]};
  }

  function displayName(name) { return window.ATLAS_DISPLAY_NAMES?.[name] || name; }

  function noteFor(p, byId) {
    const parent = displayName(byId.get(p.parent));
    const heading = [parent, displayName(p.name) || levelNames[p.level]].filter(Boolean).join(' · ');
    const source = [p.source, p.sourceYear ? p.sourceYear + '年' : ''].filter(Boolean).join(' · ');
    return [heading + (p.status === 'reference' ? '（原圖參照）' : ''), source, p.note].filter(Boolean).join('\n');
  }

  function draw(dynasty, data) {
    const features = data.features.filter(f => f.geometry && f.properties && levels.includes(f.properties.level));
    if (!features.length) return null;
    const frame = frameFor(dynasty);
    const {width, height, project} = frame;
    const svg = node('svg', {xmlns:'http://www.w3.org/2000/svg', width, height, viewBox:`0 0 ${width} ${height}`, role:'img',
      'aria-label': data.year + '年州郡縣配準圖'});
    svg.classList.add('registered-map');
    svg.append(node('title', {}, data.year + '年州郡縣配準圖'), node('rect', {width,height,fill:'#fcfaf4'}));
    const areas = levels.map(() => node('g'));
    const water = node('g');
    const boundaries = levels.map(() => node('g'));
    const commands = node('g');
    const seats = levels.map(() => node('g'));
    const names = node('g', {'font-family':'"Songti TC","Noto Serif CJK TC",serif', 'dominant-baseline':'central', 'fill':'#342e25',
      'stroke':'#fffdf6', 'stroke-linejoin':'round', 'paint-order':'stroke', 'pointer-events':'none'});
    svg.append(...areas, water, ...boundaries.slice().reverse(), commands, ...seats.slice().reverse(), names);
    const isChen = dynasty === 'chen';
    const entities = new Map();
    const selection = node('g', {'pointer-events':'none', 'aria-hidden':'true'});
    if (isChen) {
      svg.append(selection);
      svg.addEventListener('click', event => {
        const id = event.target.closest('[data-chen-entity]')?.getAttribute('data-chen-entity');
        if (id) svg.dispatchEvent(new CustomEvent('atlas-entity-select', {bubbles:true, detail:{id}}));
      });
    }
    const labels = [];
    const visibleEntityLabels = new Map();
    const hasSeat = new Set();
    const candidates = [];
    const symbolRows = [];
    const byId = new Map(features.filter(f => f.properties.id).map(f => [f.properties.id, f.properties.name]));
    function linkElement(element, id) {
      element.setAttribute('data-chen-entity', id);
      element.setAttribute('pointer-events', 'visiblePainted');
      element.style.cursor = 'pointer';
    }
    for (const f of features) {
      const {geometry:g, properties:p} = f;
      const rank = levels.indexOf(p.level);
      const title = noteFor(p, byId);
      const nameKey = [p.level, p.id || p.name, p.parent || ''].join('|');
      const id = isChen && rank > 0 && (p.role === 'seat' || p.role === 'area') ? p.id : null;
      if (id) {
        if (!entities.has(id)) entities.set(id, {});
        entities.get(id)[p.role] = f;
      }
      if (p.role === 'seat' && g.type === 'Point') {
        const [x,y] = project(g.coordinates);
        const solidCounty = rank === 3 && !(isChen && p.inferred);
        const circle = node('circle', {cx:x,cy:y,fill:solidCounty ? '#845743' : '#fffaf1', stroke:rank >= 3 ? '#845743' : '#64412f',
          'stroke-width':rank <= 1 ? 1.3 : .8, 'vector-effect':'non-scaling-stroke'});
        circle.append(node('title', {}, title)); seats[rank].append(circle);
        if (id) linkElement(circle, id);
        symbolRows.push({circle,rank});
        if (p.name) { labels.push({x,y,rank,name:displayName(p.name),seat:true,id}); hasSeat.add(nameKey); }
        continue;
      }
      const d = window.JIN_MAP_VIEW.paths(g, project);
      if (!d) continue;
      const area = p.role === 'area';
      const isWater = p.role === 'water';
      const isCommand = p.role === 'dudu';
      const group = isCommand ? commands : isWater ? water : area ? areas[rank] : boundaries[rank];
      const shape = node('path', {d, 'fill-rule':'evenodd','stroke-linejoin':'round','stroke-linecap':'round','vector-effect':'non-scaling-stroke'});
      if (id) {
        linkElement(shape, id);
        entities.get(id).path = d;
      }
      if (isCommand) {
        shape.setAttribute('fill','none'); shape.setAttribute('stroke',p.color || '#99583e');
        shape.setAttribute('stroke-width','2'); shape.setAttribute('stroke-opacity','.85');
      } else if (isWater) {
        shape.setAttribute('fill', /Polygon/.test(g.type) ? '#cfdee3' : 'none');
        shape.setAttribute('stroke','#76a9bd'); shape.setAttribute('stroke-width','.7');
      } else {
        shape.setAttribute('fill', area ? p.color || (rank === 0 ? '#e1ebdf' : 'none') : 'none');
        shape.setAttribute('stroke', area && p.color && rank < 2 ? '#736b53' : ['#585547','#6f604e','#988875','#aaa090'][rank]);
        shape.setAttribute('stroke-width', [1.6,1.1,.65,.45][rank]);
        if (p.status === 'reference') shape.setAttribute('stroke-dasharray','3 2');
        if (p.name && area && rank < 3) candidates.push({geometry:g, rank, name:displayName(p.name), key:nameKey, id});
      }
      if (title) shape.append(node('title', {}, title));
      group.append(shape);
    }
    const labeledAreas = new Set();
    for (const c of candidates) {
      if (hasSeat.has(c.key) || labeledAreas.has(c.key)) continue;
      const pt = window.JIN_MAP_VIEW.interiorPoint(c.geometry);
      if (!pt) continue;
      const [x,y] = project(pt);
      labels.push({x,y,rank:c.rank,name:c.name,seat:false,id:c.id});
      labeledAreas.add(c.key);
    }
    labels.sort((a,b) => a.rank-b.rank || Number(b.seat)-Number(a.seat));
    let lastScale = 0, lastLevel = -1;
    let selected = null;
    function drawSelection() {
      selection.replaceChildren();
      if (!selected) return;
      const {x,y,name,path,role} = selected;
      if (path) selection.append(node('path', {d:path, fill:'#efa741', 'fill-opacity':'.16', 'fill-rule':'evenodd',
        stroke:'#b44c14','stroke-width':2,'vector-effect':'non-scaling-stroke','stroke-linejoin':'round'}));
      // Draw a ring only at an attested or inferred seat. The anchor used for a
      // selected polygon without a seat is solely a position for its label.
      if (role === 'seat') selection.append(node('circle', {cx:x,cy:y,r:7/lastScale,
        fill:'none',stroke:'#b44c14','stroke-width':2.5,'vector-effect':'non-scaling-stroke'}));
      const left = x > width * .8;
      selection.append(node('text', {x:x+(left ? -10 : 10)/lastScale,y:y-8/lastScale,
        'text-anchor':left ? 'end' : 'start','font-size':15/lastScale,'font-weight':'bold',
        'font-family':'"Songti TC","Noto Serif CJK TC",serif',fill:'#89360b',stroke:'#fffaf1',
        'stroke-width':3/lastScale,'stroke-linejoin':'round','paint-order':'stroke'},name));
    }
    function focusEntity(id) {
      const previousLabel = selected && visibleEntityLabels.get(selected.id);
      if (previousLabel) previousLabel.style.visibility = '';
      const entity = entities.get(id);
      const feature = entity?.seat || entity?.area;
      selected = null;
      if (feature) {
        const p = feature.properties;
        const coordinates = entity.seat ? feature.geometry.coordinates : window.JIN_MAP_VIEW.interiorPoint(feature.geometry);
        if (coordinates) {
          const [x,y] = project(coordinates);
          selected = {id,x,y,path:entity.path,name:displayName(p.name),level:p.level,role:p.role,
            source:p.source,sourceYear:p.sourceYear,status:p.status,inferred:Boolean(p.inferred),note:p.note};
          const label = visibleEntityLabels.get(id);
          if (label) label.style.visibility = 'hidden';
        }
      }
      drawSelection();
      if (!selected) return null;
      const {x,y,path,...info} = selected;
      return {...info,x:x/width,y:y/height};
    }
    function setScale(scale, zoom = 1) {
      if (!(scale > 0)) return;
      const maxLevel = zoom > 7 ? 3 : zoom >= 3 ? 2 : 1;
      if (maxLevel === lastLevel && Math.abs(scale - lastScale) < .006) return;
      lastLevel = maxLevel; lastScale = scale;
      for (let rank=0; rank<seats.length; rank++) seats[rank].style.display = rank <= maxLevel ? '' : 'none';
      for (const {circle,rank} of symbolRows) if (rank <= maxLevel) circle.setAttribute('r', [3.4,2.9,2.1,1.5][rank]/scale);
      names.replaceChildren();
      visibleEntityLabels.clear();
      const occupied = new Map();
      const cell = 36/scale;
      for (const label of labels) {
        if (label.rank > maxLevel) continue;
        const size = [15,14,12,11][label.rank]/scale;
        const labelWidth = [...label.name].length * size + 2/scale;
        const offset = 5/scale;
        const placements = label.seat ? [
          [label.x+offset,label.y], [label.x-offset-labelWidth,label.y], [label.x-labelWidth/2,label.y-size], [label.x-labelWidth/2,label.y+size],
        ] : [[label.x-labelWidth/2,label.y]];
        for (const [x,y] of placements) {
          const box = [x,y-size*.63,x+labelWidth,y+size*.63];
          if (box[0]<0 || box[1]<0 || box[2]>width || box[3]>height) continue;
          const keys=[];
          for (let col=Math.floor(box[0]/cell); col<=Math.floor(box[2]/cell); col++)
            for (let row=Math.floor(box[1]/cell); row<=Math.floor(box[3]/cell); row++) keys.push(col+','+row);
          if (keys.some(k => occupied.get(k)?.some(b => box[0]<b[2] && box[2]>b[0] && box[1]<b[3] && box[3]>b[1]))) continue;
          for (const k of keys) { if (!occupied.has(k)) occupied.set(k,[]); occupied.get(k).push(box); }
          const text = node('text', {x,y,'font-size':size,'stroke-width':2.4/scale,'font-weight':label.rank<=1 ? 'bold':'normal'},label.name);
          if (label.id) {
            linkElement(text, label.id);
            visibleEntityLabels.set(label.id, text);
            if (selected?.id === label.id) text.style.visibility = 'hidden';
          }
          names.append(text);
          break;
        }
      }
      if (selected) drawSelection();
    }
    setScale(1,1);
    const hasDudu = features.some(f => f.properties.role === 'dudu');
    const hasInferredSeats = isChen && features.some(f => f.properties.role === 'seat' && f.properties.level === 'county' && f.properties.inferred);
    return {svg, width, height, sources:data.sources || [], year:data.year, note:data.note || '', setScale, focusEntity,
      locationNote:id => data.seatNotes?.[id], hasDudu, hasInferredSeats,
      legend:'圓點為治所，實線為年度界，虛線為原圖參照界。' + (hasInferredSeats ? '空心縣點為推定治所。' : '') + (hasDudu ? '較粗的彩色線標示都督區。' : '') +
        '放大至 300% 顯示郡名，超過 700% 顯示縣名。'};
  }

  async function load(dynasty, year, snapshot) {
    const p = await providerFor(dynasty);
    if (!p || year < p.start || year > p.end) return null;
    const data = await p.load(year, snapshot);
    if (!data || data.year !== year || !Array.isArray(data.features)) return null;
    if (dynasty !== 'western-jin') {
      const amend = {
        'eastern-jin':window.TONGSHI_EASTERN_JIN_MAP, 'liu-song':window.TONGSHI_SONG_MAP,
        'southern-qi':window.TONGSHI_QI_MAP, 'southern-liang':window.TONGSHI_LIANG_MAP,
        chen:window.TONGSHI_CHEN_MAP
      }[dynasty];
      amend?.(data, snapshot);
    }
    return draw(dynasty, data);
  }
  window.RegisteredMapView = {load};
})();
