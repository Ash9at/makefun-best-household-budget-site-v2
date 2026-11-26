// data.js — 家計データと保存・通貨換算。すべての金額の基準は日本円。
(function () {
  'use strict';

  var LS_KEY = 'kakeibo-compass-v1';

  // 参考レート（2026-11-27時点の固定値。画面にも明記する）
  var RATES = { JPY: 1, USD: 155, EUR: 168 }; // 1 USD = 155 JPY, 1 EUR = 168 JPY
  var RATE_DATE = '2026-11-27';
  var SYMBOLS = { JPY: '¥', USD: '$', EUR: '€' };

  var CATEGORIES = [
    { id: 'food',      name: '食費',       color: '#e07856' },
    { id: 'housing',   name: '住居費',     color: '#5b7fa6' },
    { id: 'utility',   name: '光熱費',     color: '#e8b64c' },
    { id: 'comms',     name: '通信費',     color: '#7a9e7e' },
    { id: 'transport', name: '交通費',     color: '#8a6fb8' },
    { id: 'daily',     name: '日用品',     color: '#c98a5e' },
    { id: 'fun',       name: '娯楽',       color: '#d66b8a' },
    { id: 'health',    name: '医療・健康', color: '#4fa3a5' },
    { id: 'clothes',   name: '衣服',       color: '#9c7b54' },
    { id: 'other',     name: 'その他',     color: '#8a8f98' }
  ];

  function catName(id) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i].name;
    return 'その他';
  }
  function catColor(id) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i].color;
    return '#8a8f98';
  }

  // ---- サンプル家計（2026年11月分。現実的な日本の二人暮らし世帯を想定）----
  // 収入合計 338,500円 / 支出合計 204,820円 / 残高 133,680円（合計はコードで算出）
  function sampleTransactions() {
    var t = function (id, date, kind, category, label, amount) {
      return { id: id, date: date, kind: kind, category: category, label: label, amount: amount };
    };
    return [
      t(1,  '2026-11-25', 'income', null,      '給与（11月分）',        320000),
      t(2,  '2026-11-20', 'income', null,      '副業収入',               18500),
      t(3,  '2026-11-01', 'expense', 'housing',   '家賃',                  85000),
      t(4,  '2026-11-01', 'expense', 'transport', '通勤定期代',            12000),
      t(5,  '2026-11-03', 'expense', 'food',      'スーパー（週の買い物）', 12480),
      t(6,  '2026-11-04', 'expense', 'other',     '書籍',                   1980),
      t(7,  '2026-11-05', 'expense', 'food',      'コンビニ',                3420),
      t(8,  '2026-11-06', 'expense', 'daily',     'ドラッグストア',           3680),
      t(9,  '2026-11-07', 'expense', 'health',    '病院（内科）',             2400),
      t(10, '2026-11-08', 'expense', 'food',      '外食（家族で定食）',       4800),
      t(11, '2026-11-09', 'expense', 'fun',       '映画',                   2800),
      t(12, '2026-11-10', 'expense', 'food',      'スーパー（週の買い物）',  9860),
      t(13, '2026-11-10', 'expense', 'comms',     'スマートフォン料金',       4980),
      t(14, '2026-11-11', 'expense', 'comms',     'インターネット料金',       5280),
      t(15, '2026-11-12', 'expense', 'utility',   '電気代',                 7840),
      t(16, '2026-11-13', 'expense', 'utility',   'ガス代',                 4120),
      t(17, '2026-11-14', 'expense', 'utility',   '水道代',                 3980),
      t(18, '2026-11-15', 'expense', 'food',      '外食（寿司）',             6200),
      t(19, '2026-11-16', 'expense', 'fun',       'ゲームソフト',             3500),
      t(20, '2026-11-17', 'expense', 'food',      'スーパー（週の買い物）', 11230),
      t(21, '2026-11-18', 'expense', 'transport', '電車・バス',              2340),
      t(22, '2026-11-19', 'expense', 'daily',     '日用品（洗剤・消耗品）',   2150),
      t(23, '2026-11-21', 'expense', 'food',      'カフェ',                 1850),
      t(24, '2026-11-22', 'expense', 'health',    '薬局',                   1280),
      t(25, '2026-11-23', 'expense', 'clothes',   '衣料品（冬物）',           8900),
      t(26, '2026-11-24', 'expense', 'other',     '雑貨',                   2750)
    ];
  }

  function sampleBudgets() {
    return { food: 55000, housing: 85000, utility: 18000, comms: 11000, transport: 15000,
             daily: 8000, fun: 10000, health: 5000, clothes: 10000, other: 8000 };
  }

  function sampleSubs() {
    return [
      { id: 1, name: '動画配信サービス', amount: 1490, day: 15, note: '映画・ドラマ見放題' },
      { id: 2, name: '音楽配信サービス', amount: 1080, day: 8,  note: 'ファミリープラン' },
      { id: 3, name: 'クラウドストレージ', amount: 1300, day: 20, note: '写真・書類のバックアップ' },
      { id: 4, name: '新聞・ニュース購読', amount: 4200, day: 1,  note: '電子版' },
      { id: 5, name: 'フィットネスジム', amount: 7980, day: 27, note: '月会費' }
    ];
  }

  function sampleGoals() {
    return [
      { id: 1, name: '夏の旅行基金', target: 300000, saved: 120000, deadline: '2027-06' },
      { id: 2, name: '新しい冷蔵庫', target: 180000, saved: 95000,  deadline: '2027-03' }
    ];
  }

  // 月別収支（2026年6〜11月）。11月は上の取引と一致する。
  function sampleMonthly() {
    return [
      { month: '2026-06', income: 338000, expense: 198400 },
      { month: '2026-07', income: 342000, expense: 210500 },
      { month: '2026-08', income: 335000, expense: 224800 },
      { month: '2026-09', income: 340000, expense: 205300 },
      { month: '2026-10', income: 338500, expense: 198900 },
      { month: '2026-11', income: 338500, expense: 204820 }
    ];
  }

  function freshState() {
    return {
      version: 1,
      isSample: true,
      currency: 'JPY',
      month: '2026-11',
      transactions: sampleTransactions(),
      budgets: sampleBudgets(),
      subs: sampleSubs(),
      goals: sampleGoals(),
      monthly: sampleMonthly()
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return freshState();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.transactions)) return freshState();
      return s;
    } catch (e) {
      return freshState();
    }
  }

  function save(state) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* 保存できない環境では無視 */ }
  }

  // ---- 集計 ----
  function monthTx(state, month) {
    return state.transactions.filter(function (t) { return t.date.slice(0, 7) === month; });
  }
  function sumKind(state, month, kind) {
    var s = 0;
    monthTx(state, month).forEach(function (t) { if (t.kind === kind) s += t.amount; });
    return s;
  }
  function byCategory(state, month) {
    var out = {};
    CATEGORIES.forEach(function (c) { out[c.id] = 0; });
    monthTx(state, month).forEach(function (t) {
      if (t.kind === 'expense' && out.hasOwnProperty(t.category)) out[t.category] += t.amount;
    });
    return out;
  }
  function nextId(list) {
    var m = 0;
    list.forEach(function (x) { if (x.id > m) m = x.id; });
    return m + 1;
  }

  // ---- 通貨 ----
  function convert(jpy, currency) { return jpy / RATES[currency]; }
  function fmt(jpy, currency) {
    var v = convert(jpy, currency);
    if (currency === 'JPY') return '¥' + Math.round(v).toLocaleString('en-US');
    return SYMBOLS[currency] + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtSigned(jpy, currency) {
    var sign = jpy < 0 ? '−' : jpy > 0 ? '+' : '';
    return sign + fmt(Math.abs(jpy), currency);
  }
  function rateNote() {
    return '参考レート（' + RATE_DATE + '時点）：1 USD = 155 JPY ／ 1 EUR = 168 JPY';
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  window.KakeiboData = {
    LS_KEY: LS_KEY, RATES: RATES, RATE_DATE: RATE_DATE, CATEGORIES: CATEGORIES,
    catName: catName, catColor: catColor,
    freshState: freshState, load: load, save: save,
    monthTx: monthTx, sumKind: sumKind, byCategory: byCategory, nextId: nextId,
    convert: convert, fmt: fmt, fmtSigned: fmtSigned, rateNote: rateNote, esc: esc
  };
})();
