(() => {
  'use strict';

  const DATA = window.GOVERNOR_YEARBOOK || window.LIANG_GOVERNOR_YEARBOOK || window.CHEN_GOVERNOR_YEARBOOK || { meta: {}, states: [], rows: [] };
  const dynastyKey = DATA.meta.dynasty_key || 'southern-liang';
  const isLiang = dynastyKey === 'southern-liang';
  const sourceFormats = isLiang ? window.LIANG_YEARBOOK_FORMATS : window.CHEN_YEARBOOK_FORMATS;
  const sourceRenderer = window.GOVERNOR_SOURCE_FORMAT;
  const formattedRows = new Map((sourceFormats?.rows || []).map((row) => [row.year, row]));
  const rows = sourceFormats ? sourceFormats.rows.map((row) => ({
    ...row,
    reign: row.reign.text,
    cells: row.cells.map((cell) => cell.text),
    auxiliary: row.auxiliary.text,
    appendix: row.appendix.text,
    extra_cells: row.extra_cells || [],
  })) : DATA.rows;
  const $ = (id) => document.getElementById(id);
  const yearSelect = $('governorYearSelect');
  const stateSelect = $('governorStateSelect');
  const searchInput = $('governorSearch');
  const matchOnly = $('matchOnly');
  const table = $('governorYearbookTable');
  const thead = table.querySelector('thead');
  const tbody = table.querySelector('tbody');
  const status = $('yearbookStatus');
  const tableShell = document.querySelector('.yearbook-table-shell');
  const params = new URLSearchParams(window.location.search);
  const requestedYear = Number(params.get('year')) || null;
  const requestedState = (params.get('state') || '').trim();
  if (sourceFormats) table.classList.add('uses-source-format');

  const STATE_ALIASES = new Map([
    ['東揚州/會稽郡', ['東揚州', '會稽郡', '會稽']],
    ['青冀二州', ['青州', '冀州', '青冀州', '青冀二州']],
    ['梁秦二州', ['梁州', '秦州', '南秦州', '梁秦州', '梁秦二州']],
  ]);

  function normalize(value) {
    return String(value || '')
      .replace(/[\s·`?？※、，,。；;：:（）()【】\[\]\/／—－-]/g, '')
      .replace(/臺/g, '台')
      .replace(/[鍾鐘]/g, '鍾')
      .replace(/脩/g, '修');
  }

  function aliasesFor(stateName) {
    return [stateName, ...(STATE_ALIASES.get(stateName) || []), ...stateName.split(/[\/／]/)].filter(Boolean);
  }

  function fixedStateIndex(stateName) {
    const key = normalize(stateName);
    if (!key || key === normalize('附錄')) return -1;
    return DATA.states.findIndex((state) => aliasesFor(state.name).some((alias) => normalize(alias) === key));
  }

  function textContainsState(text, stateName) {
    const haystack = normalize(text);
    if (!haystack) return false;
    const aliases = [stateName, ...(STATE_ALIASES.get(stateName) || [])].map(normalize).filter(Boolean);
    return aliases.some((alias) => haystack.includes(alias));
  }

  function liangNameMatches(value, year, sourceColor) {
    return window.LIANG_PERSON_FORMATS?.matches(value,year)||[];
  }

  function appendLiangCellText(element, value, year, sourceColor) {
    let cursor = 0;
    for (const match of liangNameMatches(value, year, sourceColor)) {
      if (match.index > cursor) element.appendChild(document.createTextNode(value.slice(cursor, match.index)));
      const span = document.createElement('span');
      span.textContent = match.text;
      span.dataset.person = match.person.name;
      if (match.color) span.style.color = match.color;
      span.title = `${match.person.name}：${match.source}`;
      element.appendChild(span);
      cursor = match.index + match.length;
    }
    if (cursor < value.length) element.appendChild(document.createTextNode(value.slice(cursor)));
  }

  function renderCell(cell, value, sourceColor = null, sourceCell = null, year = null, state = null) {
    if (sourceCell && sourceRenderer) {
      const personFormats = isLiang ? window.LIANG_PERSON_FORMATS : window.CHEN_PERSON_FORMATS;
      const personMatches = year && personFormats ? isLiang && personFormats.matchesSourceCell
        ? personFormats.matchesSourceCell(sourceCell, year) : personFormats.matches(sourceCell.text, year, state) : [];
      sourceRenderer.appendCell(cell, sourceCell, { personMatches });
      // Excel's unfilled sheet is white; an opaque surface also keeps sticky
      // headers from showing the scrolled cell text through their background.
      if (sourceCell.style?.backgroundColor === 'transparent') cell.style.backgroundColor = '#FFFFFF';
      if (!sourceCell.style?.textAlign) cell.style.textAlign = 'start';
      cell.classList.toggle('empty-cell', sourceCell.text === '');
      return;
    }
    const text = String(value || '');
    cell.replaceChildren();
    cell.style.removeProperty('color');
    delete cell.dataset.sourceColor;
    if (!text) {
      cell.classList.add('empty-cell');
      cell.textContent = '—';
      return;
    }
    cell.classList.remove('empty-cell');
    cell.style.color = '#000000';
    cell.removeAttribute('title');
    for (const line of text.split(/\r?\n/)) {
      const div = document.createElement('div');
      div.className = 'cell-line';
      appendLiangCellText(div, line, year, sourceColor);
      cell.appendChild(div);
    }
  }

  function populateControls() {
    for (const row of rows) {
      const option = document.createElement('option');
      option.value = String(row.year);
      option.textContent = `${row.reign.replace(/\r?\n/g, '／')}（${row.year}）`;
      yearSelect.appendChild(option);
    }
    if (isLiang) {
      const missing557 = document.createElement('option');
      missing557.value = '557';
      missing557.textContent = '太平二年（557；原表梁段未收）';
      yearSelect.appendChild(missing557);
    }

    for (const state of DATA.states) {
      const option = document.createElement('option');
      option.value = state.name;
      option.textContent = state.name;
      stateSelect.appendChild(option);
    }
    const appendix = document.createElement('option');
    appendix.value = '附錄';
    appendix.textContent = '附錄';
    stateSelect.appendChild(appendix);

    if (requestedState && fixedStateIndex(requestedState) < 0 && normalize(requestedState) !== normalize('附錄')) {
      const option = document.createElement('option');
      option.value = requestedState;
      option.textContent = `附錄定位：${requestedState}`;
      stateSelect.appendChild(option);
    }
    const [firstYear, lastYear] = DATA.meta.years || [];
    if (requestedYear && requestedYear >= firstYear && requestedYear <= lastYear + Number(isLiang)) yearSelect.value = String(requestedYear);
    if (requestedState) {
      const requestedStateIndex = fixedStateIndex(requestedState);
      stateSelect.value = requestedStateIndex >= 0 ? DATA.states[requestedStateIndex].name : requestedState;
    }
    searchInput.value = params.get('q') || '';
    matchOnly.checked = params.get('match') === '1';
  }

  function renderLegend() {
    const legend = $('personColorLegend');
    legend.replaceChildren();
    for (const category of DATA.meta.legends || []) {
      const span = document.createElement('span');
      span.className = 'yearbook-color-swatch';
      span.style.color = category.color;
      span.textContent = category.label;
      legend.appendChild(span);
    }
  }

  function selectedYear() {
    return Number(yearSelect.value) || null;
  }

  function selectedState() {
    return stateSelect.value.trim();
  }

  // 概述按州郡選讀。跨年官銜不作所選年度的任官紀錄。
  const areas = window.TONGSHI_GOVERNORS.filter(row => row.dynastyScope.includes(isLiang ? '梁' : '陳'));
  const choice = $('commandArea');
  choice.add(new Option('選擇州郡', ''));
  areas.forEach((r,i) => choice.add(new Option(r.kind.split(' · ').at(-1).split('（')[0], String(i))));
  function showArea() {
    const box = $('commandReading');
    const entry = areas[choice.value];
    box.replaceChildren();
    if (!entry) return;
    const paragraph = document.createElement('p');
    paragraph.textContent = entry.text;
    const source = document.createElement('small');
    source.textContent = entry.kind + '　';
    const link = document.createElement('a');
    link.href = 'https://yjn-crypto.github.io/liang-officials/?q=' + encodeURIComponent(entry.subjects[0]);
    link.textContent = '對讀「' + entry.subjects[0] + '」官制與史料 ↗';
    source.append(link);
    box.append(paragraph, source);
  }
  choice.addEventListener('change', showArea);
  let previousArea;
  function matchArea(state) {
    if (state === previousArea) return;
    previousArea = state;
    const aliases = aliasesFor(state);
    const index = areas.findIndex(r => r.subjects.some(s =>
      aliases.includes(s.replace(/刺史$|都督$/, '')) || s === '會稽太守' && aliases.includes('東揚州')));
    choice.value = index >= 0 ? String(index) : '';
    showArea();
  }

  function updateUrls() {
    const url = new URL(window.location.href);
    const year = selectedYear();
    const state = selectedState();
    if (year) url.searchParams.set('year', String(year)); else url.searchParams.delete('year');
    if (state) url.searchParams.set('state', state); else url.searchParams.delete('state');
    if (searchInput.value.trim()) url.searchParams.set('q', searchInput.value.trim()); else url.searchParams.delete('q');
    if (matchOnly.checked) url.searchParams.set('match', '1'); else url.searchParams.delete('match');
    history.replaceState(null, '', url);

    const back = new URL('index.html', window.location.href);
    back.searchParams.set('dynasty', dynastyKey);
    if (year) back.searchParams.set('year', String(year));
    if (state && state !== '附錄') back.searchParams.set('state', state);
    $('mainYearbookLink').href = back.href;
    matchArea(state);
  }

  function buildHeader(targetStateIndex, focusAppendix) {
    thead.replaceChildren();
    const row = document.createElement('tr');
    const yearHead = document.createElement('th');
    yearHead.scope = 'col';
    yearHead.className = 'year-column';
    if (sourceFormats?.headers?.[0]) renderCell(yearHead, '', null, sourceFormats.headers[0]);
    else yearHead.textContent = '紀年（公元）';
    row.appendChild(yearHead);
    DATA.states.forEach((state, index) => {
      const th = document.createElement('th');
      th.scope = 'col';
      if (sourceFormats?.headers?.[index + 1]) renderCell(th, '', null, sourceFormats.headers[index + 1]);
      else th.textContent = state.name;
      th.dataset.state = state.name;
      if (targetStateIndex === index) th.classList.add('is-target-column');
      row.appendChild(th);
    });
    const count = document.createElement('th');
    count.scope = 'col';
    count.className = 'count-column';
    if (sourceFormats?.headers?.[DATA.states.length + 1]) renderCell(count, '', null, sourceFormats.headers[DATA.states.length + 1]);
    else count.textContent = DATA.meta.auxiliary_label || '附加欄';
    row.appendChild(count);
    const appendix = document.createElement('th');
    appendix.scope = 'col';
    appendix.className = 'appendix-column';
    const appendixHeader = sourceFormats?.headers?.find((cell) => cell.address.replace(/\d+$/, '') === sourceFormats.meta.appendix_column);
    if (appendixHeader) renderCell(appendix, '', null, appendixHeader);
    else appendix.textContent = '附錄';
    if (focusAppendix) appendix.classList.add('is-target-column');
    row.appendChild(appendix);
    if (rows.some(record => record.extra_cells?.length)) {
      const extras = document.createElement('th');
      extras.scope = 'col';
      extras.className = 'appendix-column';
      extras.textContent = '原表右側及其他附欄';
      row.appendChild(extras);
    }
    thead.appendChild(row);
  }

  function commentText(cell) {
    return (cell?.comments || []).map(comment => comment.text).join('\n');
  }

  function renderExtraCells(element, cells, year = null) {
    for (const sourceCell of cells || []) {
      const block = document.createElement('div');
      block.className = 'source-extra-cell';
      const label = document.createElement('small');
      label.className = 'source-row';
      label.textContent = `原表 ${sourceCell.address}`;
      const content = document.createElement('div');
      renderCell(content, sourceCell.text, null, sourceCell, year, '附欄');
      block.append(label, content);
      element.appendChild(block);
    }
  }

  function renderSupplementalRows(query) {
    const section = $('sourceSupplementalRows');
    if (!section) return;
    section.replaceChildren();
    for (const record of sourceFormats?.supplemental_rows || []) {
      const text = record.cells.map(cell => cell.text + '\n' + commentText(cell)).join('\n');
      if (query && matchOnly.checked && !normalize(text).includes(query)) continue;
      const details = document.createElement('details');
      details.className = 'source-supplemental-row';
      details.open = Boolean(query && normalize(text).includes(query));
      const summary = document.createElement('summary');
      summary.textContent = `原表第 ${record.source_row} 行 · ${record.kind === 'transition' ? '改朝過渡行' : '未繫年備註'}（${record.cells.length} 格）`;
      details.appendChild(summary);
      renderExtraCells(details, record.cells);
      section.appendChild(details);
    }
  }

  function applySourceMerges(filtered) {
    if (filtered) return;
    for (const merge of sourceFormats?.merged_ranges || []) {
      const anchor = tbody.querySelector(`[data-source-cell="${merge.anchor}"]`);
      if (!anchor || anchor.tagName !== 'TD') continue;
      // All covered rows must be in this annual view. A merge crossing a
      // transition block is retained as source metadata instead of extended.
      const covered = [];
      for (let row = merge.top; row <= merge.bottom; row += 1) {
        for (let col = merge.left; col <= merge.right; col += 1) {
          let n = col, letters = '';
          while (n) { n -= 1; letters = String.fromCharCode(65 + n % 26) + letters; n = Math.floor(n / 26); }
          covered.push(tbody.querySelector(`td[data-source-cell="${letters}${row}"]`));
        }
      }
      if (covered.some(cell => !cell)) continue;
      if (covered.some(cell => cell !== anchor && cell.textContent.trim())) continue;
      anchor.rowSpan = merge.bottom - merge.top + 1;
      anchor.colSpan = merge.right - merge.left + 1;
      for (const cell of covered) if (cell !== anchor) cell.remove();
    }
  }

  function renderTable() {
    const year = selectedYear();
    const state = selectedState();
    const stateIndex = fixedStateIndex(state);
    const focusAppendix = Boolean(state) && stateIndex < 0;
    const query = normalize(searchInput.value);
    let targetCell = null;
    let targetRow = null;
    let visibleRows = 0;
    let matchedRows = 0;
    let targetAppendixContainsState = false;

    buildHeader(stateIndex, focusAppendix);
    tbody.replaceChildren();

    for (const record of rows) {
      const sourceRecord = formattedRows.get(record.year);
      const tr = document.createElement('tr');
      tr.dataset.year = String(record.year);
      const sourceCells = sourceRecord ? [sourceRecord.reign, ...sourceRecord.cells, sourceRecord.auxiliary, sourceRecord.appendix, ...(sourceRecord.extra_cells || [])] : [];
      const rowText = [record.reign, ...record.cells, record.auxiliary, record.appendix, ...(record.extra_cells || []).map(cell => cell.text), ...sourceCells.map(commentText)].join('\n');
      const rowMatches = !query || normalize(rowText).includes(query);
      if (query && rowMatches) {
        tr.classList.add('is-search-match');
        matchedRows += 1;
      }
      const filteredBySearch = query && matchOnly.checked && !rowMatches;
      if (filteredBySearch) tr.hidden = true;
      else visibleRows += 1;

      const yearCell = document.createElement('th');
      yearCell.scope = 'row';
      yearCell.className = 'year-column';
      if (sourceRecord) renderCell(yearCell, record.reign, null, sourceRecord.reign);
      else yearCell.appendChild(document.createTextNode(`${record.reign.replace(/\r?\n/g, '／')}（${record.year}）`));
      const sourceRow = document.createElement('small');
      sourceRow.className = 'source-row';
      sourceRow.textContent = `${sourceRecord ? `公元 ${record.year} 年 · ` : ''}原表第 ${record.source_row} 行`;
      yearCell.appendChild(sourceRow);
      tr.appendChild(yearCell);

      const isTargetYear = year === record.year;
      const appendixHasTarget = state && state !== '附錄' && textContainsState(record.appendix, state);
      if (isTargetYear) {
        tr.classList.add('is-target-row');
        targetRow = yearCell;
      }

      record.cells.forEach((value, index) => {
        const td = document.createElement('td');
        td.dataset.year = String(record.year);
        td.dataset.state = DATA.states[index].name;
        if (query && normalize(value + '\n' + commentText(sourceRecord?.cells[index])).includes(query)) td.classList.add('is-search-match');
        if (isTargetYear && stateIndex === index && !(!value && appendixHasTarget)) {
          td.classList.add('is-target-cell');
          targetCell = td;
        }
        renderCell(td, value, record.colors?.[index], sourceRecord?.cells[index], record.year, DATA.states[index].name);
        tr.appendChild(td);
      });

      const count = document.createElement('td');
      count.className = 'count-column';
      renderCell(count, record.auxiliary, record.auxiliary_color, sourceRecord?.auxiliary, record.year, '州資');
      tr.appendChild(count);

      const appendix = document.createElement('td');
      appendix.className = 'appendix-column';
      appendix.dataset.year = String(record.year);
      appendix.dataset.state = '附錄';
      if (query && normalize(record.appendix + '\n' + commentText(sourceRecord?.appendix)).includes(query)) appendix.classList.add('is-search-match');
      if (isTargetYear && (focusAppendix || (stateIndex >= 0 && !record.cells[stateIndex] && appendixHasTarget))) {
        appendix.classList.add('is-target-cell');
        targetCell = appendix;
        targetAppendixContainsState = appendixHasTarget || state === '附錄';
      }
      renderCell(appendix, record.appendix, record.appendix_color, sourceRecord?.appendix, record.year, '附錄');
      tr.appendChild(appendix);
      if (rows.some(item => item.extra_cells?.length)) {
        const extras = document.createElement('td');
        extras.className = 'appendix-column';
        renderExtraCells(extras, sourceRecord?.extra_cells || [], record.year);
        tr.appendChild(extras);
      }
      tbody.appendChild(tr);
    }

    applySourceMerges(Boolean(query && matchOnly.checked));
    if (targetCell && !targetCell.isConnected && targetCell.dataset.sourceMerge) {
      targetCell = tbody.querySelector(`[data-source-merge="${targetCell.dataset.sourceMerge}"]`);
      targetCell?.classList.add('is-target-cell');
    }
    renderSupplementalRows(query);
    if (query) for (const details of tbody.querySelectorAll('.source-cell-comments')) {
      if (normalize(details.textContent).includes(query)) details.open = true;
    }

    updateUrls();
    updateStatus({ year, state, stateIndex, query, visibleRows, matchedRows, targetCell, targetAppendixContainsState });

    requestAnimationFrame(() => {
      const focus = targetCell || targetRow || (stateIndex >= 0 ? thead.querySelector(`[data-state="${CSS.escape(DATA.states[stateIndex].name)}"]`) : focusAppendix ? thead.querySelector('.appendix-column') : null);
      if (focus) focus.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
      else if (!year && !state) tableShell.scrollTo({ top: 0, left: 0 });
    });
  }

  function updateStatus({ year, state, stateIndex, query, visibleRows, matchedRows, targetCell, targetAppendixContainsState }) {
    if (isLiang && year === 557) {
      status.innerHTML = '<strong>557年見原工作簿南陳過渡行：</strong>「太平二年／永定元年」位於原表第321行。<a href="chen-governor-yearbook.html?year=557">開啟557年南陳過渡行及原表出處</a>。梁段502—556年的原有分段保持不變。';
      return;
    }
    const pieces = [];
    let label = '';
    if (year) {
      const record = rows.find((item) => item.year === year);
      label = '已定位：';
      pieces.push(record ? `${record.reign.replace(/\r?\n/g, '／')}（${year}），原表第${record.source_row}行` : `公元${year}年`);
    } else {
      label = '資料範圍：';
      pieces.push(`${rows.length}個紀年行，${DATA.states.length}個固定州列`);
    }
    if (state) {
      if (stateIndex >= 0 && targetCell?.dataset.state === '附錄') pieces.push(`州列「${DATA.states[stateIndex].name}」原格為空；本年條目見附錄`);
      else if (stateIndex >= 0) pieces.push(`州列「${DATA.states[stateIndex].name}」${targetCell?.classList.contains('empty-cell') ? '；所定位原格為空' : ''}`);
      else if (state === '附錄') pieces.push('附錄列');
      else pieces.push(`附錄定位「${state}」${targetAppendixContainsState ? '' : '；本年附錄未見該州名'}`);
    }
    if (query) pieces.push(`檢索命中${matchedRows}個年份${matchOnly.checked ? `，目前顯示${visibleRows}行` : ''}`);
    const strong = document.createElement('strong');
    strong.textContent = label;
    status.replaceChildren(strong, document.createTextNode(pieces.join('；') + '。'));
  }

  function reset() {
    yearSelect.value = '';
    stateSelect.value = '';
    searchInput.value = '';
    matchOnly.checked = false;
    renderTable();
  }

  yearSelect.addEventListener('change', renderTable);
  stateSelect.addEventListener('change', renderTable);
  searchInput.addEventListener('input', renderTable);
  matchOnly.addEventListener('change', renderTable);
  $('resetYearbook').addEventListener('click', reset);
  $('historyBack').addEventListener('click', () => {
    if (history.length > 1) history.back();
    else window.location.assign($('mainYearbookLink').href);
  });

  populateControls();
  renderLegend();
  renderTable();
})();
