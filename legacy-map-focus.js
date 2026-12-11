/* Selection overlays for the original annual SVG maps. The index belongs to
 * one rendering, since both the geography and administrative IDs can change. */
(function (root) {
  'use strict';
  const views = new WeakMap();
  const svgNode = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);

  function setup(svg) {
    views.get(svg)?.layer.remove();
    const layer = svgNode('g');
    layer.setAttribute('pointer-events', 'none');
    layer.setAttribute('aria-hidden', 'true');
    const plot = svg.querySelector('g[clip-path]') || svg;
    // The original thick state borders are drawn after the seat symbols.
    // Keep the selection above those borders and below the interactive labels.
    const foreground = plot.querySelector('.map-hotspot, .dynamic-map-label-layer');
    plot.insertBefore(layer, foreground);
    const areas = new Map();
    views.set(svg, {layer, areas});
    return function add(id, level, path, note = '') {
      if (!areas.has(id)) areas.set(id, {level, paths: [], note});
      areas.get(id).paths.push(path);
    };
  }

  function prepare(svg, map, {project}) {
    const add = setup(svg);
    for (const {properties: p, geometry} of map.geojson.features) {
      // Exclude combined fiefs, county simulations and undivided shared areas.
      if (!p.entity_id || p.shared_reference || !/^(Multi)?Polygon$/.test(geometry?.type)) continue;
      const level = p.layer === 'province_areas' ? 'state' :
        p.layer === 'prefecture_areas' ? 'prefecture' : null;
      if (level) add(p.entity_id, level, () => root.JIN_MAP_VIEW.paths(geometry, project));
    }
  }

  function prepareLiang(svg, resolved) {
    const add = setup(svg);
    for (const {area, feature} of resolved.boundaries) {
      add(feature.entity_id, 'prefecture', () => area.d, '本年 CHGIS 參考郡面。');
      add(feature.state.id, 'state', () => area.d, '僅高亮本年已定位的所轄郡面，州域可能不完整。');
    }
  }

  function outline(d, halo) {
    const path = svgNode('path');
    path.setAttribute('class', 'is-active-highlight');
    path.setAttribute('d', d);
    path.setAttribute('fill', halo ? 'none' : '#ffbb32');
    path.setAttribute('fill-opacity', '.32');
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('stroke', halo ? '#fff' : '#a52a46');
    path.setAttribute('stroke-width', halo ? '5' : '2.4');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    path.setAttribute('pointer-events', 'none');
    return path;
  }

  function select(svg, entityId, level) {
    const view = views.get(svg);
    if (!view || !svg.contains(view.layer)) return null;
    const area = entityId && view.areas.get(entityId);
    if (!area || (level && area.level !== level)) {
      view.layer.replaceChildren();
      view.selected = null;
      return null;
    }
    if (view.selected === area) return view.bounds;
    // Both renderers emit absolute M/L/Z paths. Read their coordinates even
    // while the pane is hidden, when getBBox() can give a zero-sized box.
    const paths = area.paths.map(makePath => makePath());
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const d of paths) {
      for (const [, a, b] of d.matchAll(/(-?[\d.]+)[,\s]+(-?[\d.]+)/g)) {
        left = Math.min(left, +a);
        right = Math.max(right, +a);
        top = Math.min(top, +b);
        bottom = Math.max(bottom, +b);
      }
    }
    view.layer.replaceChildren(...paths.map(d => outline(d, true)), ...paths.map(d => outline(d, false)));
    view.selected = area;
    view.bounds = {x: (left + right) / 2, y: (top + bottom) / 2,
      width: right - left, height: bottom - top, note: area.note};
    return view.bounds;
  }

  root.LegacyMapFocus = {prepare, prepareLiang, select};
})(window);
