// charts.js — 外部ライブラリを使わず SVG で描く月別収支バーとカテゴリ別ドーナツ。
(function () {
  'use strict';

  function monthLabel(ym) {
    var p = ym.split('-');
    return Number(p[1]) + '月';
  }

  // 月別収支バー：収入（青）と支出（赤）の並列バー
  function monthlyBarChart(monthly, currency, fmt) {
    var W = 640, H = 240, padL = 64, padB = 28, padT = 14;
    var max = 0;
    monthly.forEach(function (m) { max = Math.max(max, m.income, m.expense); });
    max = Math.ceil(max / 50000) * 50000;
    var iw = (W - padL - 16) / monthly.length;
    var bw = Math.min(26, (iw - 18) / 2);
    var parts = [];
    parts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="月別収支グラフ" class="chart-svg">');
    // 目盛り
    for (var g = 0; g <= 4; g++) {
      var v = max * g / 4;
      var y = padT + (H - padB - padT) * (1 - g / 4);
      parts.push('<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - 16) + '" y2="' + y.toFixed(1) + '" class="grid"/>');
      parts.push('<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="axis">' + fmt(v, currency) + '</text>');
    }
    monthly.forEach(function (m, i) {
      var cx = padL + iw * i + iw / 2;
      var base = H - padB;
      var hi = (H - padB - padT) * m.income / max;
      var he = (H - padB - padT) * m.expense / max;
      parts.push('<rect x="' + (cx - bw - 3).toFixed(1) + '" y="' + (base - hi).toFixed(1) + '" width="' + bw + '" height="' + hi.toFixed(1) + '" rx="3" class="bar-income"/>');
      parts.push('<rect x="' + (cx + 3).toFixed(1) + '" y="' + (base - he).toFixed(1) + '" width="' + bw + '" height="' + he.toFixed(1) + '" rx="3" class="bar-expense"/>');
      parts.push('<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="axis">' + monthLabel(m.month) + '</text>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // カテゴリ別ドーナツ：stroke-dasharray で円弧を積み上げる
  function categoryDonut(rows) {
    var total = 0;
    rows.forEach(function (r) { total += r.amount; });
    var R = 70, C = 2 * Math.PI * R;
    var cx = 100, cy = 100;
    var parts = [];
    parts.push('<svg viewBox="0 0 200 200" role="img" aria-label="カテゴリ別支出ドーナツ" class="donut-svg">');
    if (total <= 0) {
      parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="#e3ddd2" stroke-width="34"/>');
    } else {
      var offset = 0;
      rows.forEach(function (r) {
        var frac = r.amount / total;
        var len = frac * C;
        parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + r.color + '" stroke-width="34" stroke-dasharray="' + Math.max(len - 1.5, 0.5).toFixed(2) + ' ' + (C - len + 1.5).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"><title>' + r.name + ' ' + Math.round(frac * 100) + '%</title></circle>');
        offset += len;
      });
      parts.push('<text x="' + cx + '" y="96" text-anchor="middle" class="donut-total-label">支出合計</text>');
      parts.push('<text x="' + cx + '" y="118" text-anchor="middle" class="donut-total">' + Math.round(total / 10000) + '万円</text>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  window.KakeiboCharts = { monthlyBarChart: monthlyBarChart, categoryDonut: categoryDonut, monthLabel: monthLabel };
})();
