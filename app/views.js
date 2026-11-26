// views.js — 各ページの HTML を組み立てる。表示はすべて state から算出する。
(function () {
  'use strict';
  var D = window.KakeiboData;
  var C = window.KakeiboCharts;

  function money(jpy, cur) { return D.fmt(jpy, cur); }

  function sampleBadge(state) {
    return state.isSample
      ? '<p class="sample-note">サンプルデータで表示しています。取引を追加・編集・削除すると、あなたの家計に置き換わります。</p>'
      : '';
  }

  function monthTitle(state) {
    var p = state.month.split('-');
    return Number(p[0]) + '年' + Number(p[1]) + '月';
  }

  // ---------- ダッシュボード ----------
  function dashboard(state) {
    var cur = state.currency;
    var income = D.sumKind(state, state.month, 'income');
    var expense = D.sumKind(state, state.month, 'expense');
    var balance = income - expense;
    var saveRate = income > 0 ? Math.round(balance / income * 100) : 0;
    var byCat = D.byCategory(state, state.month);
    var totalBudget = 0, b;
    for (var k in state.budgets) totalBudget += state.budgets[k];
    var budgetPct = totalBudget > 0 ? Math.round(expense / totalBudget * 100) : 0;

    var rows = D.CATEGORIES.map(function (c) {
      return { id: c.id, name: c.name, color: c.color, amount: byCat[c.id], budget: state.budgets[c.id] || 0 };
    }).sort(function (a, b) { return b.amount - a.amount; });

    var catBars = rows.slice(0, 5).map(function (r) {
      var pct = expense > 0 ? Math.round(r.amount / expense * 100) : 0;
      return '<li class="cat-row"><span class="cat-dot" style="background:' + r.color + '"></span>' +
        '<span class="cat-name">' + D.esc(r.name) + '</span>' +
        '<span class="cat-bar"><span style="width:' + pct + '%;background:' + r.color + '"></span></span>' +
        '<span class="cat-amt">' + money(r.amount, cur) + '</span>' +
        '<span class="cat-pct">' + pct + '%</span></li>';
    }).join('');

    var recent = state.transactions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date) || b.id - a.id;
    }).slice(0, 6).map(function (t) {
      return '<li><span class="tx-date">' + D.esc(t.date.slice(5)) + '</span>' +
        '<span class="tx-label">' + D.esc(t.label) + (t.kind === 'expense' ? ' <em>' + D.esc(D.catName(t.category)) + '</em>' : '') + '</span>' +
        '<span class="tx-amt ' + t.kind + '">' + (t.kind === 'income' ? '+' : '−') + money(t.amount, cur) + '</span></li>';
    }).join('');

    var over = rows.filter(function (r) { return r.budget > 0 && r.amount > r.budget; });
    var warn = over.length
      ? '<p class="warn">予算オーバーのカテゴリ：' + over.map(function (r) { return D.esc(r.name) + '（' + money(r.amount - r.budget, cur) + '超過）'; }).join('、') + '</p>'
      : '<p class="ok-note">すべてのカテゴリが予算内です。</p>';

    return '' +
      '<section class="hero"><h1>今月の家計が、ひと目でわかる。</h1>' +
      '<p class="hero-sub">収入・支出・予算・貯蓄ゴールを一つの画面に。数字はすべてあなたの入力から計算しています。</p>' +
      sampleBadge(state) + '</section>' +
      '<section class="cards">' +
      '<div class="card sum income"><span class="card-label">' + monthTitle(state) + 'の収入</span><strong>' + money(income, cur) + '</strong><span class="card-sub">給与＋副業収入</span></div>' +
      '<div class="card sum expense"><span class="card-label">' + monthTitle(state) + 'の支出</span><strong>' + money(expense, cur) + '</strong><span class="card-sub">予算 ' + money(totalBudget, cur) + ' に対して ' + budgetPct + '%</span></div>' +
      '<div class="card sum balance"><span class="card-label">残高（収入 − 支出）</span><strong>' + money(balance, cur) + '</strong><span class="card-sub">貯蓄率 ' + saveRate + '%</span></div>' +
      '</section>' +
      '<section class="grid-2">' +
      '<div class="card"><h2>カテゴリ別支出トップ5</h2><ul class="cat-list">' + catBars + '</ul>' +
      '<p class="more"><a href="#/budgets">予算対実績を見る →</a></p></div>' +
      '<div class="card"><h2>予算の消化状況</h2>' +
      '<div class="progress-big"><span style="width:' + Math.min(budgetPct, 100) + '%"></span></div>' +
      '<p class="progress-text">支出 ' + money(expense, cur) + ' ／ 月予算 ' + money(totalBudget, cur) + '（' + budgetPct + '%）</p>' + warn +
      '<p class="more"><a href="#/charts">グラフで見る →</a></p></div>' +
      '</section>' +
      '<section class="card"><h2>直近の取引</h2><ul class="tx-list">' + recent + '</ul>' +
      '<p class="more"><a href="#/ledger">取引台帳を開く →</a></p></section>';
  }

  // ---------- 取引台帳 ----------
  function ledger(state, filter) {
    var cur = state.currency;
    var list = state.transactions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date) || b.id - a.id;
    });
    if (filter === 'income') list = list.filter(function (t) { return t.kind === 'income'; });
    if (filter === 'expense') list = list.filter(function (t) { return t.kind === 'expense'; });

    var rows = list.map(function (t) {
      return '<tr><td>' + D.esc(t.date) + '</td>' +
        '<td>' + D.esc(t.label) + '</td>' +
        '<td>' + (t.kind === 'income' ? '収入' : D.esc(D.catName(t.category))) + '</td>' +
        '<td class="num ' + t.kind + '">' + (t.kind === 'income' ? '+' : '−') + money(t.amount, cur) + '</td>' +
        '<td class="row-actions"><button type="button" data-action="edit-tx" data-id="' + t.id + '">編集</button>' +
        '<button type="button" data-action="del-tx" data-id="' + t.id + '">削除</button></td></tr>';
    }).join('');

    var catOptions = D.CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '">' + D.esc(c.name) + '</option>';
    }).join('');

    return '' +
      '<section class="page-head"><h1>取引台帳</h1><p>すべての収入と支出を記録します。変更は自動でブラウザに保存されます。</p>' + sampleBadge(state) + '</section>' +
      '<section class="card"><h2>取引を追加する</h2>' +
      '<form id="tx-form" class="form-grid">' +
      '<label>日付<input type="date" name="date" value="2026-11-27" required></label>' +
      '<label>種類<select name="kind" id="tx-kind"><option value="expense">支出</option><option value="income">収入</option></select></label>' +
      '<label>カテゴリ<select name="category" id="tx-category">' + catOptions + '</select></label>' +
      '<label>内容<input type="text" name="label" placeholder="例：スーパー（週の買い物）" maxlength="40" required></label>' +
      '<label>金額（円）<input type="number" name="amount" min="1" max="10000000" step="1" placeholder="10000" required></label>' +
      '<input type="hidden" name="editId" id="tx-edit-id" value="">' +
      '<button type="submit" class="btn primary" id="tx-submit">追加する</button>' +
      '<button type="button" class="btn" id="tx-cancel" data-action="cancel-edit" hidden>編集をやめる</button>' +
      '</form><p class="form-note" id="tx-form-note">収入を選ぶとカテゴリは不要になります。</p></section>' +
      '<section class="card"><h2>取引一覧 <span class="count">' + list.length + '件</span></h2>' +
      '<div class="filters" role="group" aria-label="絞り込み">' +
      '<a href="#/ledger" class="' + (filter === 'all' ? 'on' : '') + '">すべて</a>' +
      '<a href="#/ledger/income" class="' + (filter === 'income' ? 'on' : '') + '">収入のみ</a>' +
      '<a href="#/ledger/expense" class="' + (filter === 'expense' ? 'on' : '') + '">支出のみ</a></div>' +
      '<div class="table-wrap"><table class="tx-table"><thead><tr><th>日付</th><th>内容</th><th>カテゴリ</th><th class="num">金額</th><th></th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="5">取引がありません。</td></tr>') + '</tbody></table></div>' +
      '<p class="more"><button type="button" class="btn danger" data-action="reset-data">サンプルデータに戻す</button></p></section>';
  }

  // ---------- 予算対実績 ----------
  function budgets(state) {
    var cur = state.currency;
    var byCat = D.byCategory(state, state.month);
    var totalBudget = 0, totalActual = 0;
    var rows = D.CATEGORIES.map(function (c) {
      var budget = state.budgets[c.id] || 0;
      var actual = byCat[c.id];
      totalBudget += budget; totalActual += actual;
      var pct = budget > 0 ? Math.round(actual / budget * 100) : 0;
      var rest = budget - actual;
      var cls = rest < 0 ? 'over' : pct >= 80 ? 'near' : '';
      return '<div class="budget-row">' +
        '<div class="budget-head"><span class="cat-dot" style="background:' + c.color + '"></span>' +
        '<strong>' + D.esc(c.name) + '</strong>' +
        '<span class="budget-nums">実績 ' + money(actual, cur) + ' ／ 予算 ' + money(budget, cur) + '</span></div>' +
        '<div class="progress ' + cls + '"><span style="width:' + Math.min(pct, 100) + '%"></span></div>' +
        '<div class="budget-foot"><span>' + pct + '% 使用</span>' +
        '<span class="' + (rest < 0 ? 'over-text' : '') + '">' + (rest < 0 ? money(-rest, cur) + ' オーバー' : '残り ' + money(rest, cur)) + '</span>' +
        '<label>月予算（円）<input type="number" min="0" max="10000000" step="1000" value="' + budget + '" data-action="budget-input" data-cat="' + c.id + '"></label></div>' +
        '</div>';
    }).join('');
    var totalPct = totalBudget > 0 ? Math.round(totalActual / totalBudget * 100) : 0;

    return '' +
      '<section class="page-head"><h1>カテゴリ別 予算対実績</h1><p>' + monthTitle(state) + 'の実績と月予算を比べます。予算の数字を変えると、すぐに反映されます。</p></section>' +
      '<section class="card summary-line"><strong>合計：実績 ' + money(totalActual, cur) + ' ／ 予算 ' + money(totalBudget, cur) + '（' + totalPct + '%）</strong>' +
      '<span>残り ' + money(totalBudget - totalActual, cur) + '</span></section>' +
      '<section class="card budget-list">' + rows + '</section>' +
      '<p class="form-note">予算はブラウザに自動保存されます。「サンプルデータに戻す」は取引台帳のページにあります。</p>';
  }

  // ---------- グラフ ----------
  function charts(state) {
    var cur = state.currency;
    var byCat = D.byCategory(state, state.month);
    var expense = D.sumKind(state, state.month, 'expense');
    var rows = D.CATEGORIES.map(function (c) {
      return { id: c.id, name: c.name, color: c.color, amount: byCat[c.id] };
    }).sort(function (a, b) { return b.amount - a.amount; });

    var legend = rows.map(function (r) {
      var pct = expense > 0 ? Math.round(r.amount / expense * 1000) / 10 : 0;
      return '<li><span class="cat-dot" style="background:' + r.color + '"></span>' +
        '<span class="cat-name">' + D.esc(r.name) + '</span>' +
        '<span class="cat-amt">' + money(r.amount, cur) + '</span><span class="cat-pct">' + pct + '%</span></li>';
    }).join('');

    var avgExpense = 0;
    state.monthly.forEach(function (m) { avgExpense += m.expense; });
    avgExpense = Math.round(avgExpense / state.monthly.length);
    var avgIncome = 0;
    state.monthly.forEach(function (m) { avgIncome += m.income; });
    avgIncome = Math.round(avgIncome / state.monthly.length);

    return '' +
      '<section class="page-head"><h1>グラフ</h1><p>月ごとの収支の流れと、今月の支出の内訳をグラフで見ます。</p></section>' +
      '<section class="card"><h2>月別収支（2026年6〜11月）</h2>' +
      C.monthlyBarChart(state.monthly, cur, D.fmt) +
      '<p class="legend-inline"><span class="sw income"></span>収入 <span class="sw expense"></span>支出</p>' +
      '<p class="chart-note">6か月平均：収入 ' + money(avgIncome, cur) + ' ／ 支出 ' + money(avgExpense, cur) + '。11月は今月の取引と一致します。</p></section>' +
      '<section class="grid-2"><div class="card"><h2>' + monthTitle(state) + 'の支出内訳</h2>' +
      C.categoryDonut(rows) +
      '<p class="chart-note">支出合計 ' + money(expense, cur) + '</p></div>' +
      '<div class="card"><h2>カテゴリ別 金額と割合</h2><ul class="cat-list">' + legend + '</ul></div></section>';
  }

  // ---------- 貯蓄ゴール ----------
  function monthsBetween(fromYm, toYm) {
    var a = fromYm.split('-').map(Number), b = toYm.split('-').map(Number);
    return (b[0] - a[0]) * 12 + (b[1] - a[1]);
  }

  function goalCard(g, state) {
    var cur = state.currency;
    var months = Math.max(monthsBetween(state.month, g.deadline), 0);
    var remain = Math.max(g.target - g.saved, 0);
    var monthly = months > 0 ? Math.ceil(remain / months) : remain;
    var pct = g.target > 0 ? Math.min(Math.round(g.saved / g.target * 100), 100) : 0;
    var done = g.saved >= g.target;
    return '<div class="card goal-card"><h2>' + D.esc(g.name) + '</h2>' +
      '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
      '<p class="goal-nums">' + money(g.saved, cur) + ' ／ 目標 ' + money(g.target, cur) + '（' + pct + '%）</p>' +
      '<p>期限：' + D.esc(g.deadline.replace('-', '年')) + '月' +
      (done ? ' — <strong class="ok-text">達成しました！</strong>' :
        months > 0 ? '（あと' + months + 'か月）' : '（期限を過ぎています）') + '</p>' +
      (done ? '' : '<p>毎月の積立目安：<strong>' + money(monthly, cur) + ' ／月</strong></p>') +
      '<p><button type="button" class="btn" data-action="del-goal" data-id="' + g.id + '">このゴールを削除</button></p></div>';
  }

  function goals(state) {
    var cur = state.currency;
    var cards = state.goals.map(function (g) { return goalCard(g, state); }).join('');
    return '' +
      '<section class="page-head"><h1>貯蓄ゴール計算</h1><p>目標金額と期限から、毎月いくら積み立てればよいかを計算します。</p></section>' +
      '<section class="card"><h2>毎月の必要積立額を計算する</h2>' +
      '<form id="goal-calc" class="form-grid">' +
      '<label>目標金額（円）<input type="number" name="target" min="1000" max="100000000" step="1000" value="300000" required></label>' +
      '<label>現在の貯蓄額（円）<input type="number" name="saved" min="0" max="100000000" step="1000" value="120000" required></label>' +
      '<label>期限（年月）<input type="month" name="deadline" min="2026-12" max="2040-12" value="2027-06" required></label>' +
      '<button type="submit" class="btn primary">計算する</button></form>' +
      '<div id="calc-result" class="calc-result" aria-live="polite"><p>目標 300,000円、貯蓄 120,000円、期限 2027年6月（あと7か月）の場合、<strong>毎月 25,715円</strong> の積立が必要です。</p></div>' +
      '<form id="goal-add" class="form-grid goal-add"><label>ゴール名<input type="text" name="name" placeholder="例：夏の旅行基金" maxlength="30" required></label>' +
      '<label>目標金額（円）<input type="number" name="target" min="1000" max="100000000" step="1000" required></label>' +
      '<label>現在の貯蓄額（円）<input type="number" name="saved" min="0" max="100000000" step="1000" value="0" required></label>' +
      '<label>期限（年月）<input type="month" name="deadline" min="2026-12" max="2040-12" required></label>' +
      '<button type="submit" class="btn">登録する</button></form></section>' +
      '<section class="grid-2">' + (cards || '<p>登録されたゴールはありません。</p>') + '</section>' +
      '<p class="form-note">計算は「（目標 − 現在の貯蓄額）÷ 残り月数」で行い、1円未満は切り上げます。' + D.rateNote() + '（通貨切替で表示が変わります）。</p>';
  }

  // ---------- 請求・サブスク ----------
  function subs(state) {
    var cur = state.currency;
    var total = 0;
    state.subs.forEach(function (s) { total += s.amount; });
    var rows = state.subs.slice().sort(function (a, b) { return a.day - b.day; }).map(function (s) {
      return '<tr><td>' + D.esc(s.name) + '</td><td>' + D.esc(s.note || '') + '</td>' +
        '<td>毎月' + s.day + '日</td><td class="num">' + money(s.amount, cur) + '</td>' +
        '<td class="row-actions"><button type="button" data-action="edit-sub" data-id="' + s.id + '">編集</button>' +
        '<button type="button" data-action="del-sub" data-id="' + s.id + '">削除</button></td></tr>';
    }).join('');

    return '' +
      '<section class="page-head"><h1>請求・サブスク一覧</h1><p>毎月決まって出ていく固定費を一覧にします。見直しの第一歩は、ここを眺めることです。</p></section>' +
      '<section class="card summary-line"><strong>毎月の固定費合計：' + money(total, cur) + '</strong>' +
      '<span>' + state.subs.length + '件の契約</span></section>' +
      '<section class="card"><h2>固定費・サブスクを追加する</h2>' +
      '<form id="sub-form" class="form-grid">' +
      '<label>名前<input type="text" name="name" placeholder="例：動画配信サービス" maxlength="30" required></label>' +
      '<label>金額（円／月）<input type="number" name="amount" min="1" max="1000000" step="1" required></label>' +
      '<label>支払日<input type="number" name="day" min="1" max="31" step="1" value="1" required></label>' +
      '<label>メモ<input type="text" name="note" placeholder="例：映画・ドラマ見放題" maxlength="40"></label>' +
      '<input type="hidden" name="editId" id="sub-edit-id" value="">' +
      '<button type="submit" class="btn primary" id="sub-submit">追加する</button>' +
      '<button type="button" class="btn" id="sub-cancel" data-action="cancel-sub-edit" hidden>編集をやめる</button>' +
      '</form></section>' +
      '<section class="card"><h2>契約一覧</h2><div class="table-wrap"><table class="tx-table">' +
      '<thead><tr><th>名前</th><th>メモ</th><th>支払日</th><th class="num">月額</th><th></th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="5">登録がありません。</td></tr>') + '</tbody></table></div>' +
      '<p class="form-note">固定費 ' + money(total, cur) + ' は、今月の支出 ' + money(D.sumKind(state, state.month, 'expense'), cur) + ' の一部です（家賃・通信費などは取引台帳に記録されています）。</p></section>';
  }

  window.KakeiboViews = {
    dashboard: dashboard, ledger: ledger, budgets: budgets,
    charts: charts, goals: goals, subs: subs, monthTitle: monthTitle
  };
})();
