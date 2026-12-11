(() => {
  'use strict';

  const maps = [...(window.RESEARCH_MAPS || [])].sort((a, b) => a.year - b.year);
  const mapPane = document.getElementById('mapPane');
  const homePanel = document.getElementById('researchMapPanel');
  const returnButton = document.getElementById('showResearchMap');
  let currentYearKey = '';
  let homeViewer;
  let registrationRequest = null;
  let preferInteractive = false;
  let registeredViewport = null;
  let carryRegistration = false;
  let pendingEntity = null;
  const chenAnchorYears = new Set([559, 562, 572, 577, 588]);

  function fileName(map) {
    return map.file.split('/').pop();
  }

  function mapUrl(map) {
    const params = new URLSearchParams({year: map.year});
    if (maps.some(other => other !== map && other.year === map.year)) params.set('map', fileName(map));
    return 'research-maps.html?' + params;
  }

  function makeLink(label, url) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    return link;
  }

  function showInteractive() {
    if (currentYearKey.startsWith('chen/')) return;
    preferInteractive = true;
    if (!mapPane.classList.contains('research-active')) return;
    mapPane.classList.remove('research-active');
    homePanel.hidden = true;
  }

  function showResearch() {
    preferInteractive = false;
    homePanel.hidden = false;
    mapPane.classList.add('research-active');
    homePanel.querySelector('.research-surface')?.focus({preventScroll: true});
  }

  // This independent plate has geographic unit keys, including separate Wei
  // and Wu provinces of the same name. Never infer a county from its text.
  async function area262(id,level,frame) {
    const key = level === 'state' ? 'zhou' : 'jun_guo';
    const response = await fetch('data/jin-maps/three-basemap-sources/tan262-' + key + '_territories.geojson.gz');
    if (!response.ok) throw new Error('未能載入262年圖界');
    const bytes = new Uint8Array(await response.arrayBuffer());
    const json = bytes[0] === 31 && bytes[1] === 139
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
      : JSON.parse(new TextDecoder().decode(bytes));
    const found = json.features.filter(f => f.properties.entity_key === id);
    if (found.length !== 1 || /未閉界|未闭界|未标郡名/.test(id)) return null;
    const tableName = Object.keys(window.THREE_KINGDOMS_MAP_LINKS).find(key => window.THREE_KINGDOMS_MAP_LINKS[key] === id);
    const name = (tableName || id).split('|').join(' · ');
    const entity = '262/' + encodeURIComponent(id);
    const feature = {geometry:found[0].geometry,properties:{id:entity,name,level,role:'area',source:'262年原圖 · ' + id.split('|').join(' · ')}};
    return window.RegisteredMapView.targetIndex([feature])(entity,level,frame);
  }

  function createViewer(panel, choices, initialMap, inYearbook) {
    const viewer = document.createElement('article');
    viewer.className = 'research-viewer';
    viewer.innerHTML = `
      <header class="research-heading"><p></p></header>
      <div class="research-actions" role="group" aria-label="讀圖工具">
        <select aria-label="選擇本年圖幅" hidden></select>
        <button type="button" data-action="out" aria-label="縮小">−</button>
        <output aria-label="縮放比例">100%</output>
        <button type="button" data-action="in" aria-label="放大">＋</button>
        <button type="button" data-action="fit">全圖</button>
        <button type="button" data-action="fullscreen">全螢幕</button>
      </div>
      <p class="registered-sources" hidden></p>
      <div class="registered-legend" aria-label="配準圖圖例" hidden>
        <span><i class="registered-seat"></i>治所</span>
        <span><i class="registered-annual"></i>年度界</span>
        <span><i class="registered-reference"></i>原圖參照界</span>
        <span data-dudu-key hidden><i class="registered-dudu"></i>都督區</span>
        <span data-inferred-key hidden><i class="registered-seat registered-inferred"></i>推定縣治</span>
      </div>
      <p class="research-status" role="status"></p>
      <p class="research-location" role="status" hidden></p>
      <div class="research-surface" role="region" aria-label="地圖，可用方向鍵平移" tabindex="0">
        <div class="research-image-wrap"><div class="research-graphic"><img draggable="false" alt=""><span class="plate-location" aria-hidden="true" hidden><span></span></span></div></div>
      </div>
      <details class="research-note" hidden><summary>製圖說明</summary><p></p></details>`;

    const find = selector => viewer.querySelector(selector);
    const action = name => find('[data-action="' + name + '"]');
    const surface = find('.research-surface');
    const img = find('img');
    const plateMarker = find('.plate-location');
    const overlay = document.createElementNS('http://www.w3.org/2000/svg','svg');
    overlay.setAttribute('class','plate-area');
    overlay.setAttribute('aria-hidden','true');
    overlay.setAttribute('preserveAspectRatio','none');
    find('.research-graphic').append(overlay);
    const locationStatus = find('.research-location');
    const chen = inYearbook && initialMap.dynasty === 'chen';
    const is262 = initialMap.year === 262 && fileName(initialMap) === 'three-kingdoms-262.svg';
    const status = find('.research-status');
    const title = document.createElement(inYearbook ? 'h2' : 'h1');
    find('.research-heading').append(title);
    const actions = find('.research-actions');
    const select = find('select');
    const zoomOutput = find('output');
    const note = find('.research-note');
    const sourceLine = find('.registered-sources');
    const fullPage = makeLink('全頁讀圖', 'research-maps.html');
    const yearbookLink = document.createElement('a');
    const expanded = document.createElement('dialog');
    expanded.className = 'research-expanded';
    expanded.setAttribute('aria-label', '全螢幕讀圖');
    expanded.addEventListener('close', () => {
      if (viewer.parentNode === expanded) expanded.before(viewer);
      expanded.remove();
      action('fullscreen').textContent = '全螢幕';
    });
    if (chen) {
      actions.append(fullPage);
    } else if (inYearbook) {
      const interactive = document.createElement('button');
      interactive.type = 'button';
      interactive.textContent = '互動圖與年表定位';
      interactive.addEventListener('click', async () => {
        if (expanded.open) expanded.close();
        if (document.fullscreenElement === viewer) await document.exitFullscreen();
        showInteractive();
        returnButton.focus({preventScroll: true});
      });
      actions.append(fullPage, interactive);
    } else {
      actions.append(yearbookLink);
    }
    if (initialMap.dynasty === 'eastern-jin' && initialMap.year === 351) {
      const compare = makeLink('僑置對照', 'index.html?dynasty=eastern-jin&year=351&layout=map');
      if (inYearbook) compare.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (expanded.open) expanded.close();
        if (document.fullscreenElement === viewer) document.exitFullscreen();
        document.querySelector('[data-reader-layout="map"]').click();
      });
      actions.append(compare);
    }
    function refreshChoices() {
      select.replaceChildren(...choices.map((map, index) => new Option(map.title, String(index))));
      select.hidden = choices.length < 2;
    }
    refreshChoices();
    panel.replaceChildren(viewer);
    let selected = initialMap;
    let zoom = 1;
    let drag = null;
    let dragged = false;
    let pendingCenter = null;
    let manualSelection = false;
    let focusRequest = 0;
    let waitingForLayer = null;
    let retryLayer = null;

    function rememberRegistration() {
      if (!selected.registration || !surface.clientWidth || !surface.clientHeight) return;
      const box = selected.registration.svg.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const view = surface.getBoundingClientRect();
      registeredViewport = {
        dynasty:selected.dynasty, zoom,
        x:(view.left + surface.clientWidth/2 - box.left) / box.width,
        y:(view.top + surface.clientHeight/2 - box.top) / box.height
      };
    }

    function sizeImage() {
      const registration = selected.registration;
      const width = registration ? registration.width : img.naturalWidth;
      const height = registration ? registration.height : img.naturalHeight;
      if (!width || !surface.clientWidth || !surface.clientHeight) return;
      const scale = Math.min(surface.clientWidth / width, surface.clientHeight / height) * zoom;
      const graphic = registration ? registration.svg : img;
      graphic.style.width = (width * scale) + 'px';
      if (registration) registration.setScale(scale, zoom);
      if (pendingCenter && width && height) {
        const box = graphic.getBoundingClientRect(), view = surface.getBoundingClientRect();
        if (!box.width || !box.height) return;
        surface.scrollLeft += box.left + pendingCenter.x * box.width - view.left - surface.clientWidth/2;
        surface.scrollTop += box.top + pendingCenter.y * box.height - view.top - surface.clientHeight/2;
        pendingCenter = null;
      }
    }

    function setZoom(value, clientX, clientY) {
      const graphic = selected.registration?.svg || img;
      const oldBounds = graphic.getBoundingClientRect();
      const view = surface.getBoundingClientRect();
      const x = clientX ?? view.left + surface.clientWidth / 2;
      const y = clientY ?? view.top + surface.clientHeight / 2;
      const relX = oldBounds.width ? (x - oldBounds.left) / oldBounds.width : .5;
      const relY = oldBounds.height ? (y - oldBounds.top) / oldBounds.height : .5;
      zoom = Math.max(1, Math.min(32, value));
      sizeImage();
      const next = graphic.getBoundingClientRect();
      if (oldBounds.width && next.width) {
        surface.scrollLeft += next.left + relX * next.width - x;
        surface.scrollTop += next.top + relY * next.height - y;
      }
      zoomOutput.value = Math.round(100 * zoom) + '%';
      surface.toggleAttribute('data-zoomed', zoom > 1);
      action('out').disabled = zoom === 1;
      action('in').disabled = zoom === 32;
    }

    function display(map) {
      rememberRegistration();
      focusRequest++;
      waitingForLayer = null;
      overlay.replaceChildren();
      selected.registration?.focusEntity(null);
      pendingCenter = null;
      locationStatus.hidden = true;
      plateMarker.hidden = true;
      selected.registration?.svg.remove();
      selected = map;
      select.value = String(choices.indexOf(map));
      title.textContent = map.title;
      find('.research-heading p').textContent = map.polity + ' · 公元' + map.year + '年';
      fullPage.hidden = Boolean(map.registration);
      if (!map.registration) fullPage.href = mapUrl(map);
      sourceLine.hidden = !map.registration;
      find('.registered-legend').hidden = !map.registration;
      find('[data-dudu-key]').hidden = !map.registration?.hasDudu;
      find('[data-inferred-key]').hidden = !map.registration?.hasInferredSeats;
      if (map.registration) {
        const sourceYears = map.registration.sources.map(s => [s.year ? s.year + '年' : '', s.title].filter(Boolean).join(' '));
        sourceLine.textContent = ['年表 ' + map.year + ' 年', sourceYears.length ? '配準依據 ' + sourceYears.join('、') : ''].filter(Boolean).join('　｜　');
      }
      note.hidden = !map.note;
      note.querySelector('p').textContent = map.note || '';
      if (!inYearbook) {
        document.title = map.title + ' · 歷年圖集';
        yearbookLink.hidden = !map.dynasty && !is262;
        if (is262) {
          yearbookLink.href = 'three-kingdoms.html?year=262';
          yearbookLink.textContent = '本年年表';
        }
        if (map.dynasty) {
          yearbookLink.href = 'index.html?' + new URLSearchParams({dynasty: map.dynasty, year: map.year});
          yearbookLink.textContent = '本年年表';
        }
      }
      img.hidden = true;
      if (map.registration) {
        status.hidden = true;
        find('.research-graphic').append(map.registration.svg);
        const saved = registeredViewport?.dynasty === map.dynasty ? registeredViewport : null;
        setZoom(saved?.zoom || 1);
        pendingCenter = saved;
        sizeImage();
        if (!saved) surface.scrollTo(0,0);
        return;
      }
      img.alt = map.title;
      status.hidden = false;
      status.textContent = '正在載入地圖…';
      setZoom(1);
      img.src = map.revision ? map.file + '?v=' + encodeURIComponent(map.revision) : map.file;
    }

    async function focusEntity(id, level, label) {
      const request = ++focusRequest;
      const registration = selected.registration;
      const annual = choices.find(choice => choice.registration);
      const area = level === 'state' || level === 'prefecture';
      waitingForLayer = null;
      pendingCenter = null;
      plateMarker.hidden = true;
      overlay.replaceChildren();
      locationStatus.hidden = false;
      if (!annual && !is262 && (area || !chen)) {
        waitingForLayer = [id,level,label];
        locationStatus.textContent = '正在載入本年政區資料…';
        if (retryLayer) { const retry = retryLayer; retryLayer = null; retry(); }
        return;
      }
      let point, frame;
      try {
        if (is262) {
          locationStatus.textContent = '正在載入262年州郡範圍…';
          frame = window.AtlasPlateFrames.frameFor(selected.file);
          point = await area262(id,level,frame);
        } else if (registration) {
          point = registration.focusEntity(id,level);
          frame = registration;
        } else if (chen && level === 'county') {
          point = await window.ChenPlateFocus.locate(selected.file,id);
          if (point?.level !== 'county' || point.role !== 'seat') point = null;
        } else {
          frame = chen ? await window.ChenPlateFocus.frameFor(selected.file) : window.AtlasPlateFrames.frameFor(selected.file);
          if (request !== focusRequest) return;
          if (!frame && annual) {
            display(annual);
            return focusEntity(id,level,label);
          }
          if (frame) point = annual.registration.targetFor(id,level,frame);
        }
        if (request !== focusRequest) return;
        if (!point) {
          const note = !area && (registration ? registration.locationNote?.(id) :
            chen && await window.ChenPlateFocus.locationNote(selected.file,id));
          if (request !== focusRequest) return;
          locationStatus.textContent = (label || '此政區') + (area
            ? '在本圖尚無可單獨標示的範圍。' : '在本圖尚無可定位的縣治。') + (note || '');
          if (!registration && annual) {
            const link = document.createElement('button');
            link.type = 'button';
            link.textContent = '在本年配準圖查看';
            link.onclick = () => { display(annual); focusEntity(id,level,label); };
            locationStatus.append(' ', link);
          }
          return;
        }
      } catch (error) {
        if (request === focusRequest) locationStatus.textContent = '圖上定位資料未能載入。請再點一次政區名稱。';
        return;
      }
      const name = label || point.name;
      const reference = point.status === 'reference' ?
        (point.sourceYear ? point.sourceYear + '年' : '') + '參考' + (area ? '界' : '點') : '';
      const detail = [reference,frame?.registrationNote,point.cropped && '僅顯示本圖可見部分',point.source,point.note].filter(Boolean).join(' · ');
      const method = area ? (level === 'state' ? '州域' : '郡級政區範圍') : '縣治';
      locationStatus.textContent = name + ' · ' + method + (detail ? '　' + detail : '');
      if (!registration && area) {
        overlay.setAttribute('viewBox',[0,0,frame.width,frame.height].join(' '));
        window.RegisteredMapView.paintArea(overlay,point);
      } else if (!registration) {
        plateMarker.style.left = (100 * point.x) + '%';
        plateMarker.style.top = (100 * point.y) + '%';
        plateMarker.firstElementChild.textContent = name;
        plateMarker.hidden = false;
      }
      if (area) {
        // Fit all islands and enclaves together, including after a close-up of a county.
        const w = surface.clientWidth, h = surface.clientHeight;
        const fit = Math.min(w / frame.width, h / frame.height);
        const extent = Math.min(w / (frame.width * point.spanX), h / (frame.height * point.spanY));
        setZoom(fit > 0 ? .77 * extent / fit : 1);
      } else setZoom(Math.max(zoom,8));
      pendingCenter = point;
      sizeImage();
    }

    if (chen) img.addEventListener('click', async event => {
      if (dragged || selected.registration || !img.naturalWidth) return;
      const box = img.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      const request = ++focusRequest;
      try {
        const hit = await window.ChenPlateFocus.nearest(selected.file, x, y, 7/box.width, 7/box.height);
        if (hit && request === focusRequest) {
          viewer.dispatchEvent(new CustomEvent('atlas-entity-select', {bubbles: true, detail: hit}));
        }
      } catch {
        if (request !== focusRequest) return;
        locationStatus.hidden = false;
        locationStatus.textContent = '圖上定位資料未能載入。請再點一次治所。';
      }
    });

    img.addEventListener('load', () => {
      if (selected.registration) return;
      img.hidden = false;
      status.hidden = true;
      sizeImage();
    });
    img.addEventListener('error', () => {
      if (selected.registration) return;
      status.hidden = false;
      status.replaceChildren('未能載入地圖。', makeLink('開啟圖檔', selected.file));
    });
    select.addEventListener('change', () => {
      const map = choices[Number(select.value)];
      manualSelection = true;
      if (inYearbook) display(map);
      else location.assign(mapUrl(map));
    });
    action('fit').addEventListener('click', () => setZoom(1));
    action('in').addEventListener('click', () => setZoom(zoom * 1.5));
    action('out').addEventListener('click', () => setZoom(zoom / 1.5));
    action('fullscreen').addEventListener('click', async () => {
      if (expanded.open) { expanded.close(); return; }
      if (document.fullscreenElement === viewer) { await document.exitFullscreen(); return; }
      if (viewer.requestFullscreen && document.fullscreenEnabled !== false) {
        try { await viewer.requestFullscreen(); return; }
        catch { /* Embedded browsers may only support modal presentation. */ }
      }
      panel.append(expanded);
      expanded.append(viewer);
      action('fullscreen').textContent = '退出全螢幕';
      expanded.showModal();
    });
    viewer.addEventListener('fullscreenchange', () => {
      action('fullscreen').textContent = document.fullscreenElement === viewer ? '退出全螢幕' : '全螢幕';
    });
    surface.addEventListener('keydown', event => {
      if (!['+', '=', '-'].includes(event.key)) return;
      event.preventDefault();
      setZoom(event.key === '-' ? zoom / 1.5 : zoom * 1.5);
    });
    surface.addEventListener('wheel', event => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom(zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15), event.clientX, event.clientY);
    }, {passive: false});
    surface.addEventListener('click', event => {
      if (dragged) event.stopPropagation();
    }, true);
    surface.addEventListener('pointerdown', event => {
      dragged = false;
      if (zoom === 1 || event.button || event.pointerType === 'touch') return;
      drag = {x: event.clientX, y: event.clientY, left: surface.scrollLeft, top: surface.scrollTop};
      surface.classList.add('is-panning');
      // Let clicks on SVG features reach the feature. Capture only after a drag starts.
      drag.pointerId = event.pointerId;
      if (!chen && !selected.registration) surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove', event => {
      if (!drag) return;
      if (!surface.hasPointerCapture(event.pointerId)) {
        if (Math.hypot(event.clientX-drag.x, event.clientY-drag.y) < 4) return;
        dragged = true;
        surface.setPointerCapture(event.pointerId);
      }
      surface.scrollTo(drag.left - event.clientX + drag.x, drag.top - event.clientY + drag.y);
    });
    function finishPan() {
      drag = null;
      surface.classList.remove('is-panning');
    }
    surface.addEventListener('pointerup', finishPan);
    surface.addEventListener('pointercancel', finishPan);
    surface.addEventListener('pointerleave', () => {
      if (drag && !surface.hasPointerCapture(drag.pointerId)) finishPan();
    });
    surface.addEventListener('lostpointercapture', finishPan);
    const resize = new ResizeObserver(sizeImage);
    resize.observe(surface);
    display(initialMap);
    return {
      focusEntity,
      close() {
        focusRequest++;
        rememberRegistration();
        resize.disconnect();
        return Boolean(selected.registration && (manualSelection || zoom > 1));
      },
      failed(retry) {
        retryLayer = retry;
        if (waitingForLayer) locationStatus.textContent = '本年政區資料未能載入。請再點一次政區名稱重試。';
      },
      add(map, activate) {
        retryLayer = null;
        choices.push(map);
        refreshChoices();
        select.value = String(choices.indexOf(selected));
        const pending = waitingForLayer;
        if (activate && !manualSelection) display(map);
        if (pending) focusEntity(...pending);
      }
    };
  }

  function selectYear(dynasty, year, keepInteractive = false) {
    const key = dynasty + '/' + year;
    if (currentYearKey === key) return;
    const previousDynasty = currentYearKey.split('/')[0];
    currentYearKey = key;
    registrationRequest = null;
    pendingEntity = null;
    const chen = dynasty === 'chen';
    if (chen) keepInteractive = false;
    preferInteractive = keepInteractive;
    const matching = maps.filter(map => Number(map.year) === year && map.dynasty === dynasty);
    carryRegistration = Boolean(homeViewer?.close()) && previousDynasty === dynasty && !keepInteractive;
    if (previousDynasty !== dynasty) registeredViewport = null;
    homeViewer = null;
    homePanel.replaceChildren();
    const startWithPlate = matching.length && (!chen || chenAnchorYears.has(year));
    const show = chen || (matching.length > 0 && !keepInteractive);
    mapPane.classList.toggle('research-active', show);
    homePanel.hidden = !show;
    returnButton.hidden = chen || !matching.length;
    returnButton.textContent = '返回本年編繪圖';
    document.getElementById('registrationNotice').hidden = true;
    if (startWithPlate) homeViewer = createViewer(homePanel, matching, matching[0], true);
  }

  async function registerYear(dynasty, year, snapshot, polity) {
    const key = dynasty + '/' + year;
    if (currentYearKey !== key || registrationRequest) return;
    const request = registrationRequest = {};
    const chen = dynasty === 'chen';
    const notice = chen ? document.createElement('p') : document.getElementById('registrationNotice');
    if (chen) {
      notice.className = 'registered-sources chen-load-status';
      notice.setAttribute('role','status');
      homePanel.querySelector('.chen-load-status')?.remove();
      homePanel.prepend(notice);
      notice.hidden = true;
    }
    if (!homeViewer) { notice.hidden = false; notice.textContent = '正在載入本年配準圖…'; }
    try {
      const registration = await window.RegisteredMapView.load(dynasty, year, snapshot);
      if (registrationRequest !== request) return;
      notice.hidden = true;
      if (!registration) {
        if (chen) throw new Error('缺少本年南陳配準地圖');
        return;
      }
      const map = {dynasty, polity, year, title: year + '年州郡縣配準圖', registration,
        note: [registration.legend, registration.note].filter(Boolean).join(' ')};
      if (homeViewer) homeViewer.add(map, !chen && carryRegistration && !preferInteractive);
      else {
        const choices = chen ? [map, ...maps.filter(m => m.dynasty === dynasty && m.year === year)] : [map];
        homeViewer = createViewer(homePanel, choices, map, true);
        homePanel.hidden = preferInteractive;
        mapPane.classList.toggle('research-active', !preferInteractive);
      }
      if (pendingEntity && !preferInteractive) homeViewer.focusEntity(...pendingEntity);
      pendingEntity = null;
      if (chen) { notice.remove(); return; }
      returnButton.hidden = false;
      returnButton.textContent = '本年編繪圖與配準圖';
      if (!maps.some(m => m.dynasty === dynasty && m.year === year)) returnButton.textContent = '查看本年配準圖';
    } catch (error) {
      if (registrationRequest !== request) return;
      notice.hidden = false;
      homeViewer?.failed(() => registerYear(dynasty,year,snapshot,polity));
      if (chen) {
        notice.textContent = '本年配準圖未能載入。';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = '重新載入';
        retry.onclick = () => registerYear(dynasty, year, snapshot, polity);
        notice.append(' ', retry);
      } else notice.textContent = '本年配準圖未能載入，可繼續使用互動圖。';
      registrationRequest = null;
      console.warn(error);
    }
  }

  window.ResearchMaps = {
    selectYear, registerYear, showInteractive, showResearch,
    focusEntity(id, level, label) {
      if (preferInteractive || !['state','prefecture','county'].includes(level)) return false;
      if (homeViewer) homeViewer.focusEntity(id,level,label);
      else if (registrationRequest) pendingEntity = [id,level,label];
      else return false;
      return true;
    },
    yearsFor: dynasty => new Set(maps.filter(map => map.dynasty === dynasty).map(map => Number(map.year)))
  };

  const atlas = document.getElementById('atlasIndex');
  if (!atlas) return;
  const params = new URLSearchParams(location.search);
  const matching = maps.filter(map => Number(map.year) === Number(params.get('year')));
  const selected = params.has('map') ? matching.find(map => fileName(map) === params.get('map')) : matching[0];
  if (selected) {
    atlas.hidden = true;
    document.querySelector('.research-atlas').classList.add('is-viewing');
    document.getElementById('atlasIndexLink').hidden = false;
    const panel = document.getElementById('atlasMap');
    panel.hidden = false;
    const viewer = createViewer(panel, matching, selected, false);
    const unit = params.get('unit');
    if (unit && selected.year === 262) viewer.focusEntity(unit,unit.split('|').length === 2 ? 'state' : 'prefecture');
  } else {
    if (params.has('year') || !maps.length) {
      const notice = document.getElementById('atlasNotice');
      notice.textContent = maps.length ? '未收錄指定圖幅，可由下列年份選圖。' : '暫無可用圖幅。';
      notice.hidden = false;
    }
    const list = document.getElementById('atlasEntries');
    for (const map of maps) {
      const row = document.createElement('li');
      const year = document.createElement('span');
      year.className = 'atlas-year';
      year.textContent = map.year + '年';
      const link = makeLink(map.title, mapUrl(map));
      row.append(year, link);
      list.append(row);
    }
  }
})();
