/* Small dependency-free SVG charts: line (time series) and bars.
   Spec: 2px lines, >=8px markers with a surface ring, <=24px bars with 4px rounded tops,
   hairline grid, one y-axis, crosshair/tooltips, legend for 2+ series and a table view. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  const NS = 'http://www.w3.org/2000/svg';
  const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)']; // fixed order, never cycled

  function niceMax(v) {
    if (v <= 0) return 1;
    const exp = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / exp;
    const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nf * exp;
  }
  function fmtNum(v) {
    if (v === null || v === undefined) return '—';
    return Math.abs(v) >= 10000 ? (v / 1000).toFixed(0) + 'K' : (Math.round(v * 10) / 10).toLocaleString();
  }
  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(el);
    return el;
  }
  function shortDate(iso) { return WT.fmtDate(iso, { day: 'numeric', month: 'short' }); }

  function observe(el, draw) {
    if (el._ro) el._ro.disconnect();
    let lastW = 0;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (Math.abs(w - lastW) > 4) { lastW = w; draw(); }
    });
    ro.observe(el);
    el._ro = ro;
  }

  function tooltipEl(el) {
    let tip = el.querySelector('.chart-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true; el.appendChild(tip); }
    return tip;
  }
  function showTip(el, tip, title, rows, x, y) {
    tip.textContent = '';
    const h = document.createElement('div'); h.className = 'tip-title'; h.textContent = title; tip.appendChild(h);
    rows.forEach((r) => {
      const row = document.createElement('div'); row.className = 'tip-row';
      if (r.color) { const k = document.createElement('span'); k.className = 'tip-key'; k.style.background = r.color; row.appendChild(k); }
      const b = document.createElement('b'); b.textContent = r.value; row.appendChild(b);
      const s = document.createElement('span'); s.textContent = ' ' + r.name; row.appendChild(s);
      tip.appendChild(row);
    });
    tip.hidden = false;
    const w = el.clientWidth, tw = tip.offsetWidth;
    tip.style.left = Math.max(4, Math.min(w - tw - 4, x + 12)) + 'px';
    tip.style.top = Math.max(0, y - 10) + 'px';
  }

  function legendHtml(series, kind) {
    if (series.length < 2) return '';
    return '<div class="legend">' + series.map((s, i) =>
      '<span class="legend-item"><span class="' + (kind === 'bar' ? 'lg-rect' : 'lg-line') + '" style="background:' + SERIES[i] + '"></span>' + WT.esc(s.name) + '</span>'
    ).join('') + '</div>';
  }

  /**
   * Time-series line chart.
   * opts: { series: [{ name, points: [{ x: 'YYYY-MM-DD', y }] }], unit, height }
   */
  function line(el, opts) {
    const series = opts.series.slice(0, 3).filter(Boolean);
    const height = opts.height || 200;
    const unit = opts.unit ? ' ' + opts.unit : '';
    el.classList.add('chart');

    function draw() {
      el.innerHTML = legendHtml(series, 'line');
      const width = Math.max(260, el.clientWidth || 320);
      const pad = { l: 38, r: 16, t: 14, b: 26 };
      const svg = svgEl('svg', { viewBox: '0 0 ' + width + ' ' + height, width: '100%', height, role: 'img', 'aria-label': opts.label || 'Line chart' });
      el.appendChild(svg);

      const dates = Array.from(new Set([].concat.apply([], series.map((s) => s.points.map((p) => p.x))))).sort();
      if (!dates.length) return;
      let x0 = WT.parseISO(dates[0]).getTime(), x1 = WT.parseISO(dates[dates.length - 1]).getTime();
      if (x0 === x1) { x0 -= 3 * 86400000; x1 += 3 * 86400000; }
      const ys = [].concat.apply([], series.map((s) => s.points.map((p) => p.y))).filter((v) => v !== null);
      const yMaxRaw = Math.max.apply(null, ys.concat([0]));
      // Clean tick step (1, 2, 2.5, 5 × 10^k). With fitMin the axis starts near the data
      // (used for body weight, arm size and load, where zero is not meaningful).
      let yMin = 0, yMax, step;
      if (opts.fitMin && ys.length) {
        const lo = Math.min.apply(null, ys);
        step = niceMax(Math.max(yMaxRaw - lo, Math.abs(yMaxRaw) * 0.04, 0.4) / 3);
        yMin = Math.max(0, Math.floor(lo / step) * step - step);
        yMax = yMin + step * 4;
        while (yMax < yMaxRaw) { yMax += step; }
      } else {
        yMax = niceMax(Math.max(1, yMaxRaw) * 1.1);
        step = yMax / 4;
      }
      const ticks = Math.round((yMax - yMin) / step);
      const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
      const sx = (iso) => pad.l + ((WT.parseISO(iso).getTime() - x0) / (x1 - x0)) * W;
      const sy = (v) => pad.t + H - ((v - yMin) / (yMax - yMin)) * H;

      // Grid + y ticks
      for (let i = 0; i <= ticks; i++) {
        const v = yMin + step * i;
        const y = sy(v);
        svgEl('line', { x1: pad.l, x2: width - pad.r, y1: y, y2: y, class: i === 0 ? 'axis' : 'grid' }, svg);
        const t = svgEl('text', { x: pad.l - 6, y: y + 4, class: 'tick', 'text-anchor': 'end' }, svg);
        t.textContent = fmtNum(v);
      }
      // X ticks (max 4)
      const tickIdx = dates.length <= 4 ? dates.map((_, i) => i) : [0, Math.round((dates.length - 1) / 3), Math.round((2 * (dates.length - 1)) / 3), dates.length - 1];
      Array.from(new Set(tickIdx)).forEach((i, k, arr) => {
        const anchor = arr.length > 1 && k === 0 ? 'start' : k === arr.length - 1 && arr.length > 1 ? 'end' : 'middle';
        const t = svgEl('text', { x: sx(dates[i]), y: height - 6, class: 'tick', 'text-anchor': dates.length === 1 ? 'middle' : anchor }, svg);
        t.textContent = shortDate(dates[i]);
      });

      // Lines and markers
      series.forEach((s, si) => {
        const pts = s.points.filter((p) => p.y !== null).sort((a, b) => (a.x < b.x ? -1 : 1));
        if (pts.length > 1) {
          svgEl('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + sx(p.x).toFixed(1) + ' ' + sy(p.y).toFixed(1)).join(' '), class: 'series-line', style: 'stroke:' + SERIES[si] }, svg);
        }
        pts.forEach((p) => svgEl('circle', { cx: sx(p.x), cy: sy(p.y), r: 4, class: 'series-dot', style: 'fill:' + SERIES[si] }, svg));
        // Direct label on the last point for single-series charts only
        if (series.length === 1 && pts.length) {
          const last = pts[pts.length - 1];
          const t = svgEl('text', { x: Math.min(sx(last.x), width - pad.r), y: sy(last.y) - 10, class: 'end-label', 'text-anchor': pts.length === 1 ? 'middle' : 'end' }, svg);
          t.textContent = fmtNum(last.y) + unit;
        }
      });

      // Hover layer: crosshair snaps to nearest date
      const cross = svgEl('line', { y1: pad.t, y2: pad.t + H, class: 'crosshair', visibility: 'hidden' }, svg);
      const hit = svgEl('rect', { x: pad.l - 10, y: 0, width: W + 20, height, fill: 'transparent', tabindex: 0, 'aria-label': 'Chart values. Use arrow keys.' }, svg);
      const tip = tooltipEl(el);
      let idx = dates.length - 1;
      const showAt = (i) => {
        idx = Math.max(0, Math.min(dates.length - 1, i));
        const d = dates[idx], x = sx(d);
        cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
        const rows = series.map((s, si) => {
          const p = s.points.find((q) => q.x === d);
          return { name: s.name, value: p && p.y !== null ? fmtNum(p.y) + unit : '—', color: SERIES[si] };
        });
        const scale = el.clientWidth / width;
        showTip(el, tip, WT.fmtDate(d), rows, x * scale, pad.t + (series.length > 1 ? 30 : 0));
      };
      const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; };
      hit.addEventListener('pointermove', (e) => {
        const rect = svg.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * width;
        let best = 0, bd = Infinity;
        dates.forEach((d, i) => { const dd = Math.abs(sx(d) - px); if (dd < bd) { bd = dd; best = i; } });
        showAt(best);
      });
      hit.addEventListener('pointerleave', hide);
      hit.addEventListener('focus', () => showAt(idx));
      hit.addEventListener('blur', hide);
      hit.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { showAt(idx - 1); e.preventDefault(); }
        if (e.key === 'ArrowRight') { showAt(idx + 1); e.preventDefault(); }
      });
    }
    draw();
    observe(el, draw);
  }

  /**
   * Column chart. opts: { bars: [{ label, value, title }], unit, max, height }
   */
  function bars(el, opts) {
    const height = opts.height || 190;
    const unit = opts.unit || '';
    el.classList.add('chart');
    function draw() {
      el.innerHTML = '';
      const width = Math.max(260, el.clientWidth || 320);
      const pad = { l: 34, r: 8, t: 18, b: 26 };
      const svg = svgEl('svg', { viewBox: '0 0 ' + width + ' ' + height, width: '100%', height, role: 'img', 'aria-label': opts.label || 'Bar chart' });
      el.appendChild(svg);
      const data = opts.bars;
      if (!data.length) return;
      const maxV = opts.max || niceMax(Math.max.apply(null, data.map((d) => d.value).concat([1])) * 1.1);
      const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
      const band = W / data.length;
      const bw = Math.min(24, band * 0.6);
      const sy = (v) => pad.t + H - (v / maxV) * H;
      for (let i = 0; i <= 4; i++) {
        const v = (maxV * i) / 4, y = sy(v);
        svgEl('line', { x1: pad.l, x2: width - pad.r, y1: y, y2: y, class: i === 0 ? 'axis' : 'grid' }, svg);
        const t = svgEl('text', { x: pad.l - 6, y: y + 4, class: 'tick', 'text-anchor': 'end' }, svg);
        t.textContent = fmtNum(v) + (unit === '%' ? '%' : '');
      }
      const tip = tooltipEl(el);
      const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(W / 44)));
      data.forEach((d, i) => {
        const cx = pad.l + band * i + band / 2;
        const x = cx - bw / 2, y = sy(Math.max(0, d.value)), h = pad.t + H - y;
        const r = Math.min(4, h);
        const g = svgEl('g', { class: 'bar-g', tabindex: 0, 'aria-label': d.label + ': ' + fmtNum(d.value) + unit }, svg);
        svgEl('rect', { x: pad.l + band * i, y: pad.t, width: band, height: H, fill: 'transparent' }, g); // generous hit area
        if (h > 0) {
          svgEl('path', {
            d: 'M' + x + ' ' + (y + h) + ' V' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' H' + (x + bw - r) + ' Q' + (x + bw) + ' ' + y + ' ' + (x + bw) + ' ' + (y + r) + ' V' + (y + h) + ' Z',
            class: 'bar-mark', style: 'fill:' + SERIES[0]
          }, g);
        }
        if (data.length <= 12) {
          const vt = svgEl('text', { x: cx, y: y - 5, class: 'end-label', 'text-anchor': 'middle' }, svg);
          vt.textContent = fmtNum(d.value) + (unit === '%' ? '%' : '');
        }
        if (i % labelEvery === 0) {
          const lt = svgEl('text', { x: cx, y: height - 8, class: 'tick', 'text-anchor': 'middle' }, svg);
          lt.textContent = d.label;
        }
        const show = () => {
          const scale = el.clientWidth / width;
          showTip(el, tip, d.title || d.label, [{ name: opts.valueName || '', value: fmtNum(d.value) + (unit === '%' ? '%' : unit ? ' ' + unit : '') }], cx * scale, y);
          g.classList.add('hover');
        };
        const hide = () => { tip.hidden = true; g.classList.remove('hover'); };
        g.addEventListener('pointerenter', show); g.addEventListener('pointerleave', hide);
        g.addEventListener('focus', show); g.addEventListener('blur', hide);
      });
    }
    draw();
    observe(el, draw);
  }

  /** Chart card shell with a Table toggle. `tableHtml` must be pre-escaped. */
  function card(id, title, subtitle, tableHtml) {
    return '<section class="card chart-card" id="' + id + '-card">' +
      '<div class="card-head"><div><h3>' + WT.esc(title) + '</h3>' + (subtitle ? '<p class="muted small">' + WT.esc(subtitle) + '</p>' : '') + '</div>' +
      (tableHtml ? '<button class="btn ghost sm" data-toggle-table="' + id + '" aria-expanded="false">Table</button>' : '') + '</div>' +
      '<div class="chart-host" id="' + id + '"></div>' +
      (tableHtml ? '<div class="table-wrap" id="' + id + '-table" hidden>' + tableHtml + '</div>' : '') +
      '</section>';
  }
  function bindTableToggles(root) {
    root.querySelectorAll('[data-toggle-table]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = root.querySelector('#' + b.dataset.toggleTable + '-table');
        t.hidden = !t.hidden;
        b.setAttribute('aria-expanded', String(!t.hidden));
        b.textContent = t.hidden ? 'Table' : 'Hide table';
      });
    });
  }
  /** rows: array of arrays of plain values; header: array of strings */
  function table(header, rows) {
    return '<table class="data-table"><thead><tr>' + header.map((h) => '<th>' + WT.esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c) => '<td>' + WT.esc(c === null || c === undefined ? '—' : c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  }

  WT.charts = { line, bars, card, bindTableToggles, table, fmtNum, SERIES };
})();
