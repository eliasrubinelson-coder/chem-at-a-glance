/*
  Chemistry at a Glance: shared script for every page.

  How the "boxes left to fill" counter works:
  it counts every element that has the class "fill". When you finish a box,
  rewrite its text in your own words, then delete the word fill from its
  class attribute. The dashed border and gray hint go away and the counter
  drops by one. At 0 the counter hides itself.
*/
(function () {
  'use strict';

  var C = {
    accent: '#1f5fc9',
    accentDark: '#17489a',
    ink: '#172033',
    ink2: '#2b3445',
    muted: '#5a6474',
    grid: '#e7ebf1',
    axis: '#c3cad6',
    wall: '#475569'
  };
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function minus(s) { return String(s).replace(/^-/, '−'); }
  function gauss() {
    var u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function setupCanvas(canvas, ctx) {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h };
  }
  function watchVisible(el, cb) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) { cb(entries[0].isIntersecting); }).observe(el);
  }
  function onResize(el, cb) {
    if ('ResizeObserver' in window) new ResizeObserver(cb).observe(el);
    else window.addEventListener('resize', cb);
  }

  /* ---------- Phone menu ---------- */
  function initNav() {
    var btn = $('.nav-toggle'), nav = $('#site-nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------- Fill box counter ---------- */
  var counter = null;
  function refreshCounter() {
    var n = $$('.fill').length;
    if (!counter) {
      counter = document.createElement('button');
      counter.type = 'button';
      counter.className = 'fill-counter';
      counter.title = 'Jump to the next box to fill';
      counter.addEventListener('click', jumpToNextFill);
      document.body.appendChild(counter);
    }
    counter.textContent = n + (n === 1 ? ' box' : ' boxes') + ' left to fill';
    counter.hidden = n === 0;
  }
  function jumpToNextFill() {
    var boxes = $$('.fill');
    if (!boxes.length) return;
    var line = window.innerHeight * 0.55, target = boxes[0];
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].getBoundingClientRect().top > line) { target = boxes[i]; break; }
    }
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    target.classList.remove('flash');
    void target.offsetWidth;
    target.classList.add('flash');
  }

  /* Column labels so tables can stack into cards on phones */
  function labelTables() {
    $$('table.stack').forEach(function (table) {
      var heads = $$('thead th', table).map(function (th) { return th.textContent.trim(); });
      $$('tbody tr', table).forEach(function (tr) {
        Array.prototype.forEach.call(tr.cells, function (cell, i) {
          if (cell.tagName === 'TD' && heads[i] && !cell.hasAttribute('data-label')) cell.setAttribute('data-label', heads[i]);
        });
      });
    });
  }

  /* Image slots: show the file name until the image file exists */
  function initImageSlots() {
    $$('img[data-placeholder]').forEach(function (img) {
      var swapped = false;
      function swap() {
        if (swapped) return;
        swapped = true;
        var box = document.createElement('div');
        box.className = 'img-placeholder';
        var msg = document.createElement('span');
        msg.textContent = 'Hand drawn image goes here. Add this file:';
        var file = document.createElement('code');
        file.textContent = img.getAttribute('src');
        box.appendChild(msg);
        box.appendChild(file);
        img.parentNode.replaceChild(box, img);
      }
      if (img.complete && img.naturalWidth === 0) swap();
      else img.addEventListener('error', swap);
    });
  }

  /* ---------- Chart helpers ---------- */
  function hasChart() { return typeof window.Chart === 'function'; }
  function chartMissing(canvas) {
    var p = document.createElement('p');
    p.className = 'chart-missing';
    p.textContent = 'This graph needs an internet connection to load Chart.js. Check the connection and refresh the page.';
    canvas.parentNode.replaceChild(p, canvas);
  }
  var defaultsDone = false;
  function chartDefaults() {
    if (defaultsDone || !hasChart()) return;
    defaultsDone = true;
    var d = Chart.defaults;
    d.font.family = FONT;
    d.font.size = 13;
    d.color = C.muted;
    d.borderColor = C.grid;
    d.maintainAspectRatio = false;
    if (reduceMotion) d.animation = false;
    else d.animation.duration = 450;
    var tt = d.plugins.tooltip;
    tt.backgroundColor = '#ffffff';
    tt.borderColor = C.axis;
    tt.borderWidth = 1;
    tt.titleColor = C.muted;
    tt.bodyColor = C.ink;
    tt.titleFont = { family: FONT, size: 12, weight: '500' };
    tt.bodyFont = { family: FONT, size: 14, weight: '700' };
    tt.padding = 10;
    tt.cornerRadius = 6;
    tt.displayColors = false;
    tt.caretSize = 5;
  }
  function axis(title, o) {
    o = o || {};
    var ticks = { color: C.muted, font: { family: FONT, size: 12 } };
    if (o.step !== undefined) ticks.stepSize = o.step;
    if (o.cb) ticks.callback = o.cb;
    var a = {
      type: 'linear',
      title: { display: true, text: title, color: C.ink, font: { family: FONT, size: 13, weight: '600' } },
      grid: { color: C.grid, lineWidth: 1 },
      border: { color: C.axis },
      ticks: ticks
    };
    if (o.min !== undefined) a.min = o.min;
    if (o.max !== undefined) a.max = o.max;
    if (o.suggestedMax !== undefined) a.suggestedMax = o.suggestedMax;
    return a;
  }
  var crosshair = {
    id: 'crosshair',
    afterDatasetsDraw: function (chart) {
      var active = chart.tooltip ? chart.tooltip.getActiveElements() : [];
      if (!active.length) return;
      var x = active[0].element.x, a = chart.chartArea, ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = 'rgba(23, 32, 51, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, a.top);
      ctx.lineTo(x, a.bottom);
      ctx.stroke();
      ctx.restore();
    }
  };
  function dataTable(holder, headers, rows) {
    if (!holder) return;
    var table = document.createElement('table');
    table.className = 'data-table';
    var head = table.createTHead().insertRow();
    headers.forEach(function (h) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.textContent = h;
      head.appendChild(th);
    });
    var body = table.createTBody();
    rows.forEach(function (r) {
      var tr = body.insertRow();
      r.forEach(function (v) { tr.insertCell().textContent = v; });
    });
    holder.textContent = '';
    holder.appendChild(table);
  }

  /* ---------- Heating curve (heating.html) ---------- */
  function initHeating() {
    var canvas = $('#heatingChart');
    if (!canvas) return;

    // 10.0 g of water from -40 C to 140 C, drawn to scale
    var m = 10.0;
    var cIce = 2.09, hFus = 334, cWater = 4.184, hVap = 2260, cSteam = 2.01;
    var kJ = [m * cIce * 40, m * hFus, m * cWater * 100, m * hVap, m * cSteam * 40].map(function (j) { return j / 1000; });
    var X = [0];
    kJ.forEach(function (q, i) { X.push(X[i] + q); });
    var T = [-40, 0, 0, 100, 100, 140];
    var SEG = [
      { id: 'A', phase: 'solid (ice) warming', label: 'Solid (ice)' },
      { id: 'B', phase: 'solid + liquid (melting)', label: 'Melting: solid + liquid' },
      { id: 'C', phase: 'liquid (water) warming', label: 'Liquid (water)' },
      { id: 'D', phase: 'liquid + gas (boiling)', label: 'Boiling: liquid + gas' },
      { id: 'E', phase: 'gas (steam) warming', label: 'Gas (steam)' }
    ];
    function seg(q) { for (var i = 0; i < 4; i++) { if (q < X[i + 1]) return i; } return 4; }
    function temp(q) { var i = seg(q); return T[i] + (T[i + 1] - T[i]) * (q - X[i]) / (X[i + 1] - X[i]); }

    dataTable($('#heatTable'), ['Point on the curve', 'Total heat added (kJ)', 'Temperature (°C)'],
      ['Start of A', 'End of A, start of B', 'End of B, start of C', 'End of C, start of D', 'End of D, start of E', 'End of E']
        .map(function (name, i) { return [name, X[i].toFixed(3), minus(T[i].toFixed(1))]; }));

    var out = $('#heatReadout');
    function readout(q) {
      if (!out) return;
      var i = seg(q), extra = '';
      if (i === 1) extra = ', ' + Math.round((q - X[1]) / kJ[1] * 100) + '% melted';
      if (i === 3) extra = ', ' + Math.round((q - X[3]) / kJ[3] * 100) + '% boiled';
      $('[data-r="s"]', out).textContent = SEG[i].id;
      $('[data-r="q"]', out).textContent = q.toFixed(2) + ' kJ';
      $('[data-r="t"]', out).textContent = minus(temp(q).toFixed(1)) + ' °C';
      $('[data-r="p"]', out).textContent = SEG[i].phase + extra;
      out.classList.add('live');
    }

    if (!hasChart()) { chartMissing(canvas); return; }
    chartDefaults();

    var cursorQ = null;
    var extras = {
      id: 'heatExtras',
      beforeDatasetsDraw: function (chart) {
        // dashed reference lines at the melting and boiling points
        var ctx = chart.ctx, a = chart.chartArea, y = chart.scales.y;
        ctx.save();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#111111';
        ctx.setLineDash([6, 4]);
        [0, 100].forEach(function (t) {
          var py = y.getPixelForValue(t);
          ctx.beginPath();
          ctx.moveTo(a.left, py);
          ctx.lineTo(a.right, py);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.fillStyle = '#111111';
        ctx.font = '600 12px ' + FONT;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('Melting point 0 °C', a.right - 6, y.getPixelForValue(0) + 5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Boiling point 100 °C', a.left + 6, y.getPixelForValue(100) - 5);
        ctx.restore();
      },
      afterDatasetsDraw: function (chart) {
        var ctx = chart.ctx, xs = chart.scales.x, ys = chart.scales.y, a = chart.chartArea;
        var compact = chart.width < 560;
        // [segment, x (kJ), temperature, x offset px, y offset px]
        var spots = [
          [0, X[0] + kJ[0] * 0.25, -30, 15, 0],
          [1, (X[1] + X[2]) / 2, 0, 0, compact ? -17 : 17],
          [2, (X[2] + X[3]) / 2, 50, 15, 0],
          [3, X[3] + kJ[3] * 0.4, 100, 0, -17],
          [4, X[4] + kJ[4] * 0.75, 130, -15, 0]
        ];
        ctx.save();
        spots.forEach(function (s) {
          var px = xs.getPixelForValue(s[1]) + s[3];
          var py = ys.getPixelForValue(s[2]) + s[4];
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#111111';
          ctx.stroke();
          ctx.fillStyle = C.ink;
          ctx.font = '700 12px ' + FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(SEG[s[0]].id, px, py + 0.5);
          if (!compact) {
            var right = s[3] >= 0;
            ctx.font = '500 12px ' + FONT;
            ctx.fillStyle = '#111111';
            ctx.textAlign = right ? 'left' : 'right';
            ctx.fillText(SEG[s[0]].label, px + (right ? 14 : -14), py + 0.5);
          }
        });
        if (cursorQ !== null) {
          var cx = xs.getPixelForValue(cursorQ), cy = ys.getPixelForValue(temp(cursorQ));
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, a.top);
          ctx.lineTo(cx, a.bottom);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#6d28d9';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        }
        ctx.restore();
      },
      afterEvent: function (chart, args) {
        var e = args.event;
        if (e.type === 'mouseout' || !args.inChartArea) {
          if (cursorQ !== null) { cursorQ = null; args.changed = true; }
          return;
        }
        var q = chart.scales.x.getValueForPixel(e.x);
        cursorQ = Math.max(0, Math.min(X[5], q));
        readout(cursorQ);
        args.changed = true;
      }
    };

    new Chart(canvas, {
      type: 'line',
      data: {
        datasets: [{
          data: X.map(function (x, i) { return { x: x, y: T[i] }; }),
          borderColor: '#6d28d9',
          borderWidth: 2,
          borderJoinStyle: 'round',
          borderCapStyle: 'round',
          pointRadius: 4,
          pointHoverRadius: 4,
          pointBackgroundColor: '#6d28d9',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          tension: 0,
          fill: false
        }]
      },
      options: {
        events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'],
        layout: { padding: { top: 6, right: 10 } },
        scales: {
          x: axis('Heat added (kJ)', { min: 0, max: 32, step: 4 }),
          y: axis('Temperature (°C)', { min: -60, max: 160, step: 20, cb: function (v) { return minus(v); } })
        },
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
      },
      plugins: [extras]
    });
  }

  /* ---------- Gas law graphs (gases.html) ---------- */
  function initGasLaws() {
    var R = 0.08206;
    var specs = [
      {
        id: 'boyleChart', table: 'boyleTable',
        x: { title: 'Volume (L)', min: 0, max: 10, step: 1, name: 'V', unit: 'L', dec: 2 },
        y: { title: 'Pressure (atm)', min: 0, max: 5, step: 1, name: 'P', unit: 'atm', dec: 3 },
        from: 0.5, to: 10, dx: 0.05,
        f: function (V) { return 0.100 * R * 300 / V; },
        rows: [0.5, 1, 2, 2.5, 4, 5, 8, 10]
      },
      {
        id: 'charlesChart', table: 'charlesTable',
        x: { title: 'Temperature (K)', min: 0, max: 600, step: 100, name: 'T', unit: 'K', dec: 0 },
        y: { title: 'Volume (L)', min: 0, max: 5, step: 1, name: 'V', unit: 'L', dec: 2 },
        from: 150, to: 600, dx: 5, extrap: 150,
        f: function (T) { return 0.100 * R * T / 1.00; },
        rows: [0, 100, 150, 200, 273, 300, 400, 500, 600]
      },
      {
        id: 'gayChart', table: 'gayTable',
        x: { title: 'Temperature (K)', min: 0, max: 600, step: 100, name: 'T', unit: 'K', dec: 0 },
        y: { title: 'Pressure (atm)', min: 0, max: 2, step: 0.5, name: 'P', unit: 'atm', dec: 3 },
        from: 150, to: 600, dx: 5, extrap: 150,
        f: function (T) { return 0.100 * R * T / 2.50; },
        rows: [0, 100, 150, 200, 273, 300, 400, 500, 600]
      }
    ];

    specs.forEach(function (s) {
      var canvas = document.getElementById(s.id);
      if (!canvas) return;

      dataTable(document.getElementById(s.table),
        [s.x.name + ' (' + s.x.unit + ')', s.y.name + ' (' + s.y.unit + ')'],
        s.rows.map(function (x) {
          var note = s.extrap && x < s.extrap ? ' (extrapolated)' : '';
          return [x.toFixed(s.x.dec === 0 ? 0 : 1), s.f(x).toFixed(s.y.dec) + note];
        }));

      if (!hasChart()) { chartMissing(canvas); return; }
      chartDefaults();

      function points(a, b, step) {
        var pts = [], n = Math.round((b - a) / step);
        for (var i = 0; i <= n; i++) {
          var x = Math.round((a + i * step) * 1000) / 1000;
          pts.push({ x: x, y: s.f(x) });
        }
        return pts;
      }
      var datasets = [{
        label: 'PV = nRT',
        data: points(s.from, s.to, s.dx),
        borderColor: C.accent,
        borderWidth: 2,
        borderCapStyle: 'round',
        borderJoinStyle: 'round',
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: C.accent,
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        tension: 0
      }];
      if (s.extrap) {
        datasets.push({
          label: 'Extrapolated',
          data: points(0, s.extrap, s.dx),
          borderColor: C.accent,
          borderWidth: 2,
          borderDash: [6, 5],
          pointRadius: function (ctx) { return ctx.dataIndex === 0 ? 4 : 0; },
          pointBackgroundColor: '#ffffff',
          pointBorderColor: C.accent,
          pointBorderWidth: 2,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: C.accent,
          pointHoverBorderColor: '#ffffff',
          tension: 0
        });
      }

      new Chart(canvas, {
        type: 'line',
        data: { datasets: datasets },
        options: {
          interaction: { mode: 'nearest', axis: 'x', intersect: false },
          layout: { padding: { top: 6, right: 10 } },
          scales: {
            x: axis(s.x.title, { min: s.x.min, max: s.x.max, step: s.x.step }),
            y: axis(s.y.title, { min: s.y.min, max: s.y.max, step: s.y.step })
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              filter: function (item, i, all) {
                return !(item.datasetIndex === 1 && all.some(function (o) { return o.datasetIndex === 0; }));
              },
              callbacks: {
                title: function (items) { return s.x.name + ' = ' + items[0].parsed.x.toFixed(s.x.dec) + ' ' + s.x.unit; },
                label: function (item) {
                  return s.y.name + ' = ' + item.parsed.y.toFixed(s.y.dec) + ' ' + s.y.unit + (item.datasetIndex === 1 ? ' (extrapolated)' : '');
                }
              }
            }
          }
        },
        plugins: [crosshair]
      });
    });
  }

  /* ---------- Gas simulation (gases.html) ---------- */
  function initGasSim() {
    var canvas = $('#gasCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var inT = $('#gasT'), inV = $('#gasV'), inN = $('#gasN');
    var R = 0.08206, VMAX = 5, MOL_PER = 0.001, FLASH = 0.3;
    var st = { T: +inT.value, V: +inV.value, N: +inN.value };
    var parts = [], flashes = [];
    var W = 0, H = 0, k = 1, HW = 1, bx = 14, by = 16, bh = 1, rad = 3;
    var SIG300 = 0.8;   // spread of each velocity component at 300 K (box units per second)
    var running = !reduceMotion, visible = true;

    function sigma() { return SIG300 * Math.sqrt(st.T / 300); }
    function pressure() { return st.N * MOL_PER * R * st.T / st.V; }
    function newParticle() {
      var r = rad / k;
      return {
        x: r + Math.random() * (st.V - 2 * r),
        y: r + Math.random() * (HW - 2 * r),
        vx: gauss() * sigma(),
        vy: gauss() * sigma()
      };
    }
    function setCount(n) {
      while (parts.length < n) parts.push(newParticle());
      if (parts.length > n) parts.length = n;
    }
    function layout() {
      var size = setupCanvas(canvas, ctx);
      var oldHW = HW;
      W = size.w;
      H = size.h;
      var maxW = W - bx - 52;
      bh = H - by - 46;
      k = maxW / VMAX;
      HW = bh / k;
      rad = Math.max(2.2, Math.min(3.6, W / 220));
      if (parts.length && oldHW > 0) parts.forEach(function (p) { p.y = p.y * HW / oldHW; });
    }
    function updateReadout() {
      $('#readP').textContent = pressure().toPrecision(3) + ' atm';
      $('#readV').textContent = st.V.toFixed(2) + ' L';
      $('#readT').textContent = st.T + ' K';
      $('#readN').textContent = (st.N * MOL_PER).toFixed(3) + ' mol';
      $('#gasTOut').textContent = st.T + ' K';
      $('#gasVOut').textContent = st.V.toFixed(1) + ' L';
      $('#gasNOut').textContent = st.N + ' particles';
    }
    function hit(wall, pos) {
      if (flashes.length > 500) flashes.shift();
      flashes.push({ w: wall, s: pos, age: 0 });
    }
    function step(dt) {
      var r = rad / k, V = st.V;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < r) { p.x = Math.min(V - r, 2 * r - p.x); p.vx = Math.abs(p.vx); hit(0, p.y); }
        else if (p.x > V - r) { p.x = Math.max(r, 2 * (V - r) - p.x); p.vx = -Math.abs(p.vx); hit(1, p.y); }
        if (p.y < r) { p.y = Math.min(HW - r, 2 * r - p.y); p.vy = Math.abs(p.vy); hit(2, p.x); }
        else if (p.y > HW - r) { p.y = Math.max(r, 2 * (HW - r) - p.y); p.vy = -Math.abs(p.vy); hit(3, p.x); }
      }
      for (var j = flashes.length - 1; j >= 0; j--) {
        flashes[j].age += dt;
        if (flashes[j].age > FLASH) flashes.splice(j, 1);
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var x0 = bx, y0 = by, y1 = by + bh, x1 = bx + st.V * k, xm = bx + VMAX * k;

      // gas region
      ctx.fillStyle = '#eef3fc';
      ctx.fillRect(x0, y0, x1 - x0, bh);

      // wall flashes where particles hit
      ctx.lineCap = 'butt';
      ctx.lineWidth = 6;
      ctx.strokeStyle = C.accent;
      flashes.forEach(function (f) {
        ctx.globalAlpha = Math.max(0, 1 - f.age / FLASH);
        ctx.beginPath();
        if (f.w === 0) { var ya = y0 + f.s * k; ctx.moveTo(x0, ya - 9); ctx.lineTo(x0, ya + 9); }
        else if (f.w === 1) { var yb = y0 + f.s * k; ctx.moveTo(x1, yb - 9); ctx.lineTo(x1, yb + 9); }
        else if (f.w === 2) { var xa = x0 + f.s * k; ctx.moveTo(xa - 9, y0); ctx.lineTo(xa + 9, y0); }
        else { var xb = x0 + f.s * k; ctx.moveTo(xb - 9, y1); ctx.lineTo(xb + 9, y1); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // cylinder walls (fixed)
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = C.wall;
      ctx.beginPath();
      ctx.moveTo(xm + 8, y0);
      ctx.lineTo(x0, y0);
      ctx.lineTo(x0, y1);
      ctx.lineTo(xm + 8, y1);
      ctx.stroke();

      // piston, rod, handle (the right wall moves with volume)
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x1, y0 + 1.5, 8, bh - 3);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1 + 8, y0 + bh / 2);
      ctx.lineTo(W - 12, y0 + bh / 2);
      ctx.stroke();
      ctx.fillRect(W - 14, y0 + bh / 2 - 18, 7, 36);

      // particles
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      for (var i = 0; i < parts.length; i++) {
        var px = x0 + parts[i].x * k, py = y0 + parts[i].y * k;
        ctx.moveTo(px + rad, py);
        ctx.arc(px, py, rad, 0, Math.PI * 2);
      }
      ctx.fill();

      // volume ruler under the cylinder
      var ry = y1 + 14;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, ry);
      ctx.lineTo(xm, ry);
      for (var v = 0; v <= VMAX * 2; v++) {
        var tx = x0 + (v / 2) * k;
        ctx.moveTo(tx, ry);
        ctx.lineTo(tx, ry + (v % 2 === 0 ? 7 : 4));
      }
      ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.font = '12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (var L = 0; L <= VMAX; L++) ctx.fillText(L === VMAX ? '5 L' : String(L), x0 + L * k, ry + 9);
      // marker for the current volume
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.moveTo(x1, ry - 1);
      ctx.lineTo(x1 - 5, ry - 8);
      ctx.lineTo(x1 + 5, ry - 8);
      ctx.closePath();
      ctx.fill();
    }

    inT.addEventListener('input', function () {
      var T = +inT.value, f = Math.sqrt(T / st.T);
      parts.forEach(function (p) { p.vx *= f; p.vy *= f; });   // speed scales with the square root of T
      st.T = T;
      updateReadout();
    });
    inV.addEventListener('input', function () {
      var V = +inV.value, f = V / st.V, r = rad / k;
      parts.forEach(function (p) { p.x = Math.min(V - r, Math.max(r, p.x * f)); });
      st.V = V;
      updateReadout();
    });
    inN.addEventListener('input', function () {
      st.N = +inN.value;
      setCount(st.N);
      updateReadout();
    });

    // recorded P vs V points
    var recorded = [], recChart = null, recCanvas = $('#recordChart');
    if (recCanvas) {
      if (hasChart()) {
        chartDefaults();
        recChart = new Chart(recCanvas, {
          type: 'scatter',
          data: {
            datasets: [{
              data: [],
              backgroundColor: C.accent,
              borderColor: '#ffffff',
              borderWidth: 2,
              pointRadius: 5,
              pointHoverRadius: 6,
              pointHitRadius: 12
            }]
          },
          options: {
            layout: { padding: { top: 6, right: 10 } },
            scales: {
              x: axis('Volume (L)', { min: 0, max: 5, step: 1 }),
              y: axis('Pressure (atm)', { min: 0, suggestedMax: 2 })
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: function (items) { var r = items[0].raw; return 'T = ' + r.T + ' K, n = ' + r.n.toFixed(3) + ' mol'; },
                  label: function (item) { return 'P = ' + item.raw.y.toPrecision(3) + ' atm at V = ' + item.raw.x.toFixed(2) + ' L'; }
                }
              }
            }
          }
        });
      } else {
        chartMissing(recCanvas);
      }
    }
    function renderList() {
      var list = $('#recordList');
      if (!list) return;
      list.textContent = '';
      if (!recorded.length) {
        var li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'No points yet. Keep T and n the same, change V, and record P each time.';
        list.appendChild(li);
        return;
      }
      recorded.forEach(function (p) {
        var item = document.createElement('li');
        item.textContent = 'V = ' + p.x.toFixed(2) + ' L, P = ' + p.y.toPrecision(3) + ' atm (T = ' + p.T + ' K, n = ' + p.n.toFixed(3) + ' mol)';
        list.appendChild(item);
      });
    }
    $('#recordBtn').addEventListener('click', function () {
      var pt = { x: st.V, y: pressure(), T: st.T, n: st.N * MOL_PER };
      recorded.push(pt);
      if (recChart) { recChart.data.datasets[0].data.push(pt); recChart.update(); }
      renderList();
    });
    $('#clearBtn').addEventListener('click', function () {
      recorded = [];
      if (recChart) { recChart.data.datasets[0].data = []; recChart.update(); }
      renderList();
    });
    var pauseBtn = $('#gasPause');
    function setPauseLabel() { if (pauseBtn) pauseBtn.textContent = running ? 'Pause' : 'Play'; }
    if (pauseBtn) pauseBtn.addEventListener('click', function () { running = !running; setPauseLabel(); });

    layout();
    setCount(st.N);
    updateReadout();
    renderList();
    setPauseLabel();
    onResize(canvas, function () { layout(); draw(); });
    watchVisible(canvas, function (v) { visible = v; });

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (visible) {
        if (running) { step(dt / 2); step(dt / 2); }
        draw();
      }
      requestAnimationFrame(frame);
    }
    draw();
    requestAnimationFrame(frame);
    canvas.simDebug = { state: st, particles: function () { return parts; } };
  }

  /* ---------- States of matter animation (matter.html) ---------- */
  function initMatter() {
    var root = $('#matterSim');
    if (!root) return;
    var slider = $('#matterTemp'), out = $('#matterTempOut');
    var btnC = $('#compressBtn'), btnP = $('#matterPause'), status = $('#compressStatus');
    var RAD = 3.6, SIZE = 100;
    var level = +slider.value;
    function sf() { return Math.sqrt(level / 40); }   // speed grows with the square root of temperature

    var panels = ['solidCanvas', 'liquidCanvas', 'gasPanelCanvas'].map(function (id) {
      var c = document.getElementById(id);
      return { canvas: c, ctx: c.getContext('2d'), w: 0, h: 0, s: 1, ox: 0, oy: 0 };
    });
    function sizePanels() {
      panels.forEach(function (p) {
        var size = setupCanvas(p.canvas, p.ctx);
        p.w = size.w;
        p.h = size.h;
        var pad = Math.max(8, p.w * 0.08);
        p.s = (Math.min(p.w, p.h) - 2 * pad) / SIZE;
        p.ox = (p.w - SIZE * p.s) / 2;
        p.oy = pad * 1.4;
      });
    }

    // solid: fixed lattice, each particle vibrates about its own spot
    var solid = [];
    (function () {
      var cols = 7, rows = 6, gap = 2 * RAD + 2;
      var x0 = SIZE / 2 - (cols - 1) * gap / 2, yb = SIZE - RAD - 1;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          solid.push({
            hx: x0 + c * gap, hy: yb - r * gap,
            a: Math.random() * 6.283, b: Math.random() * 6.283,
            fa: 0.75 + Math.random() * 0.5, fb: 0.75 + Math.random() * 0.5
          });
        }
      }
    })();

    // liquid: same number of particles, close together, free to slide past each other
    var liquid = [];
    (function () {
      var perRow = 12, gap = 2 * RAD + 0.6;
      for (var i = 0; i < 42; i++) {
        var row = Math.floor(i / perRow), col = i % perRow;
        liquid.push({
          x: RAD + 1 + col * gap + (row % 2) * gap / 2,
          y: SIZE - RAD - 1 - row * gap * 0.88,
          vx: gauss() * 8, vy: 0
        });
      }
    })();

    // gas: far apart, fast, random
    var gas = [];
    for (var g = 0; g < 12; g++) {
      gas.push({ x: 8 + Math.random() * 84, y: 8 + Math.random() * 84, vx: gauss() * 30, vy: gauss() * 30 });
    }
    var piston = 0, pistonTarget = 0;

    function collide(list) {
      var min = 2 * RAD, min2 = min * min;
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        for (var j = i + 1; j < list.length; j++) {
          var b = list[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 < min2 && d2 > 1e-9) {
            var d = Math.sqrt(d2), push = (min - d) / 2, nx = dx / d, ny = dy / d;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
            var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rv < 0) { a.vx += rv * nx; a.vy += rv * ny; b.vx -= rv * nx; b.vy -= rv * ny; }
          }
        }
      }
    }
    function walls(list, top) {
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        if (p.x < RAD) { p.x = RAD; p.vx = Math.abs(p.vx); }
        else if (p.x > SIZE - RAD) { p.x = SIZE - RAD; p.vx = -Math.abs(p.vx); }
        if (p.y < top + RAD) { p.y = top + RAD; p.vy = Math.abs(p.vy); }
        else if (p.y > SIZE - RAD) { p.y = SIZE - RAD; p.vy = -Math.abs(p.vy); }
      }
    }
    function cohesion(list, dt) {
      // short range attraction: neighbors that drift slightly apart are pulled back together
      var r0 = 2 * RAD, rc = 3 * RAD, A = 400;
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        for (var j = i + 1; j < list.length; j++) {
          var b = list[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 <= r0 * r0 || d2 >= rc * rc) continue;
          var d = Math.sqrt(d2), t = (d - r0) / (rc - r0), f = A * 4 * t * (1 - t) * dt;
          var nx = dx / d, ny = dy / d;
          a.vx += nx * f; a.vy += ny * f;
          b.vx -= nx * f; b.vy -= ny * f;
        }
      }
    }
    function stepLiquid(dt) {
      // random thermal kicks with friction (a simple thermostat), gravity, and cohesion
      var spread = 18 * sf(), gamma = 2.5, grav = 90;
      var kick = Math.sqrt(2 * gamma * dt) * spread;
      cohesion(liquid, dt);
      for (var i = 0; i < liquid.length; i++) {
        var p = liquid[i];
        p.vx += -gamma * p.vx * dt + kick * gauss();
        p.vy += (grav - gamma * p.vy) * dt + kick * gauss();
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (var it = 0; it < 3; it++) { collide(liquid); walls(liquid, 0); }
    }
    function stepGas(dt) {
      piston += (pistonTarget - piston) * Math.min(1, dt * 3);
      for (var i = 0; i < gas.length; i++) {
        var p = gas[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      collide(gas);
      walls(gas, piston);
      // keep the average speed matched to the temperature
      var target = 2 * Math.pow(30 * sf(), 2), sum = 0;
      gas.forEach(function (p) { sum += p.vx * p.vx + p.vy * p.vy; });
      var f = 1 + (Math.sqrt(target / Math.max(1e-6, sum / gas.length)) - 1) * Math.min(1, dt * 2);
      gas.forEach(function (p) { p.vx *= f; p.vy *= f; });
    }

    var phase = 0;
    function solidPositions() {
      var amp = Math.min(1, 0.65 * sf());
      return solid.map(function (q) {
        return {
          x: q.hx + amp * Math.sin(phase * q.fa + q.a),
          y: q.hy + amp * Math.sin(phase * q.fb + q.b)
        };
      });
    }
    function drawPanel(p, list, kind) {
      var ctx = p.ctx, s = p.s, ox = p.ox, oy = p.oy, size = SIZE * s;
      ctx.clearRect(0, 0, p.w, p.h);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = C.wall;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox - 1, oy - (kind === 'gas' ? 0 : 2));
      ctx.lineTo(ox - 1, oy + size + 1);
      ctx.lineTo(ox + size + 1, oy + size + 1);
      ctx.lineTo(ox + size + 1, oy - (kind === 'gas' ? 0 : 2));
      ctx.stroke();
      if (kind === 'gas') {
        var py = oy + piston * s;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(ox, py - 5, size, 5);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ox + size / 2, py - 5);
        ctx.lineTo(ox + size / 2, 1);
        ctx.stroke();
      }
      ctx.fillStyle = C.accent;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      for (var i = 0; i < list.length; i++) {
        ctx.beginPath();
        ctx.arc(ox + list[i].x * s, oy + list[i].y * s, RAD * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    function drawAll() {
      drawPanel(panels[0], solidPositions(), 'solid');
      drawPanel(panels[1], liquid, 'liquid');
      drawPanel(panels[2], gas, 'gas');
    }

    function showLevel() { out.textContent = 'speed ×' + sf().toFixed(2); }
    slider.addEventListener('input', function () {
      var old = sf();
      level = +slider.value;
      var f = sf() / old;
      gas.forEach(function (p) { p.vx *= f; p.vy *= f; });
      showLevel();
    });
    btnC.addEventListener('click', function () {
      var on = pistonTarget === 0;
      pistonTarget = on ? 50 : 0;
      btnC.textContent = on ? 'Release gas' : 'Compress gas';
      btnC.setAttribute('aria-pressed', String(on));
      status.textContent = on ? 'Gas box volume: 50% (compressed). Solid and liquid boxes: unchanged.' : 'Gas box volume: 100%.';
    });
    var running = !reduceMotion, visible = true;
    function setPause() { btnP.textContent = running ? 'Pause' : 'Play'; }
    btnP.addEventListener('click', function () { running = !running; setPause(); });

    sizePanels();
    showLevel();
    setPause();
    onResize(root, function () { sizePanels(); drawAll(); });
    watchVisible(root, function (v) { visible = v; });

    // let the liquid settle before the first frame
    for (var w = 0; w < 120; w++) stepLiquid(1 / 60);

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (visible) {
        if (running) {
          stepLiquid(dt / 2); stepLiquid(dt / 2);
          stepGas(dt / 2); stepGas(dt / 2);
          phase += dt * 2 * Math.PI * (1.4 + 1.0 * sf());
        }
        drawAll();
      }
      requestAnimationFrame(frame);
    }
    drawAll();
    requestAnimationFrame(frame);
    root.simDebug = { solid: solid, liquid: liquid, gas: gas, piston: function () { return piston; }, sf: sf };
  }

  /* ---------- Start ---------- */
  function safe(fn) {
    try { fn(); } catch (err) { if (window.console) console.error(err); }
  }
  function init() {
    safe(initNav);
    safe(labelTables);
    safe(initImageSlots);
    safe(refreshCounter);
    safe(initHeating);
    safe(initGasLaws);
    safe(initGasSim);
    safe(initMatter);
    window.ChemGuide = { refreshCounter: refreshCounter };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
