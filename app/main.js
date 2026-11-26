// main.js — ハッシュルーティングと画面の描画、すべての操作の受け付け口。
(function () {
  'use strict';
  var D = window.KakeiboData;
  var V = window.KakeiboViews;

  var state = D.load();
  var root = document.getElementById('view');
  var currencySel = document.getElementById('currency');

  function currentRoute() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('/').filter(Boolean);
    return { page: parts[0] || '', filter: parts[1] || 'all' };
  }

  function render() {
    var r = currentRoute();
    var html;
    if (r.page === 'ledger') html = V.ledger(state, r.filter);
    else if (r.page === 'budgets') html = V.budgets(state);
    else if (r.page === 'charts') html = V.charts(state);
    else if (r.page === 'goals') html = V.goals(state);
    else if (r.page === 'subs') html = V.subs(state);
    else html = V.dashboard(state);
    root.innerHTML = html;

    document.querySelectorAll('nav a').forEach(function (a) {
      var href = a.getAttribute('href');
      var active = (r.page === '' && href === '#/') || (r.page !== '' && href === '#/' + r.page);
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.getElementById('rate-note').textContent = D.rateNote();
    window.scrollTo(0, 0);
  }

  function persist() { D.save(state); }

  function num(v) {
    var n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  }

  // ---- 取引フォーム ----
  function onTxSubmit(e) {
    e.preventDefault();
    var f = e.target;
    var date = f.date.value;
    var kind = f.kind.value;
    var category = kind === 'income' ? null : f.category.value;
    var label = f.label.value.trim();
    var amount = num(f.amount.value);
    var editId = num(f['editId'].value);
    if (!date || !label || !Number.isFinite(amount) || amount <= 0) return;
    if (Number.isFinite(editId) && editId > 0) {
      var t = state.transactions.find(function (x) { return x.id === editId; });
      if (t) { t.date = date; t.kind = kind; t.category = category; t.label = label; t.amount = Math.round(amount); }
    } else {
      state.transactions.push({
        id: D.nextId(state.transactions), date: date, kind: kind,
        category: category, label: label, amount: Math.round(amount)
      });
    }
    state.isSample = false;
    persist();
    render();
  }

  function startTxEdit(id) {
    var t = state.transactions.find(function (x) { return x.id === id; });
    if (!t) return;
    var f = document.getElementById('tx-form');
    if (!f) return;
    f.date.value = t.date;
    f.kind.value = t.kind;
    f.category.value = t.category || 'food';
    f.label.value = t.label;
    f.amount.value = t.amount;
    f['editId'].value = String(t.id);
    document.getElementById('tx-submit').textContent = '保存する';
    document.getElementById('tx-cancel').hidden = false;
    document.getElementById('tx-form-note').textContent = '編集中：' + t.label + '（保存すると上書きされます）';
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---- サブスクフォーム ----
  function onSubSubmit(e) {
    e.preventDefault();
    var f = e.target;
    var name = f.name.value.trim();
    var amount = num(f.amount.value);
    var day = num(f.day.value);
    var note = f.note.value.trim();
    var editId = num(f['editId'].value);
    if (!name || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(day) || day < 1 || day > 31) return;
    if (Number.isFinite(editId) && editId > 0) {
      var s = state.subs.find(function (x) { return x.id === editId; });
      if (s) { s.name = name; s.amount = Math.round(amount); s.day = Math.round(day); s.note = note; }
    } else {
      state.subs.push({ id: D.nextId(state.subs), name: name, amount: Math.round(amount), day: Math.round(day), note: note });
    }
    state.isSample = false;
    persist();
    render();
  }

  function startSubEdit(id) {
    var s = state.subs.find(function (x) { return x.id === id; });
    if (!s) return;
    var f = document.getElementById('sub-form');
    if (!f) return;
    f.name.value = s.name;
    f.amount.value = s.amount;
    f.day.value = s.day;
    f.note.value = s.note || '';
    f['editId'].value = String(s.id);
    document.getElementById('sub-submit').textContent = '保存する';
    document.getElementById('sub-cancel').hidden = false;
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---- ゴール計算 ----
  function monthsBetween(fromYm, toYm) {
    var a = fromYm.split('-').map(Number), b = toYm.split('-').map(Number);
    return (b[0] - a[0]) * 12 + (b[1] - a[1]);
  }

  function onGoalCalc(e) {
    e.preventDefault();
    var f = e.target;
    var target = num(f.target.value);
    var saved = num(f.saved.value);
    var deadline = f.deadline.value;
    var out = document.getElementById('calc-result');
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved < 0 || !deadline) {
      out.innerHTML = '<p>入力を確認してください。</p>';
      return;
    }
    var months = monthsBetween(state.month, deadline);
    var remain = Math.max(target - saved, 0);
    if (remain === 0) {
      out.innerHTML = '<p><strong>すでに目標を達成しています！</strong> 目標 ' + D.fmt(target, state.currency) + ' に対して貯蓄 ' + D.fmt(saved, state.currency) + ' です。</p>';
      return;
    }
    if (months <= 0) {
      out.innerHTML = '<p>期限は今月より先の年月を入れてください。残り ' + D.fmt(remain, state.currency) + ' を今月中に積み立てる必要があります。</p>';
      return;
    }
    var monthly = Math.ceil(remain / months);
    out.innerHTML = '<p>目標 ' + D.fmt(target, state.currency) + '、貯蓄 ' + D.fmt(saved, state.currency) + '、期限 ' + deadline.replace('-', '年') + '月（あと' + months + 'か月）の場合、<strong>毎月 ' + D.fmt(monthly, state.currency) + '</strong> の積立が必要です。（残り ' + D.fmt(remain, state.currency) + ' ÷ ' + months + 'か月）</p>';
  }

  function onGoalAdd(e) {
    e.preventDefault();
    var f = e.target;
    var name = f.name.value.trim();
    var target = num(f.target.value);
    var saved = num(f.saved.value);
    var deadline = f.deadline.value;
    if (!name || !Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved < 0 || !deadline) return;
    state.goals.push({ id: D.nextId(state.goals), name: name, target: Math.round(target), saved: Math.round(saved), deadline: deadline });
    state.isSample = false;
    persist();
    render();
  }

  // ---- クリック委譲 ----
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    var id = num(el.getAttribute('data-id'));
    if (action === 'del-tx') {
      if (confirm('この取引を削除しますか？')) {
        state.transactions = state.transactions.filter(function (x) { return x.id !== id; });
        state.isSample = false; persist(); render();
      }
    } else if (action === 'edit-tx') {
      startTxEdit(id);
    } else if (action === 'cancel-edit') {
      render();
    } else if (action === 'reset-data') {
      if (confirm('サンプルデータに戻しますか？ 追加・編集した内容は消えます。')) {
        state = D.freshState(); persist(); render();
      }
    } else if (action === 'del-sub') {
      if (confirm('この契約を削除しますか？')) {
        state.subs = state.subs.filter(function (x) { return x.id !== id; });
        state.isSample = false; persist(); render();
      }
    } else if (action === 'edit-sub') {
      startSubEdit(id);
    } else if (action === 'cancel-sub-edit') {
      render();
    } else if (action === 'del-goal') {
      if (confirm('このゴールを削除しますか？')) {
        state.goals = state.goals.filter(function (x) { return x.id !== id; });
        state.isSample = false; persist(); render();
      }
    }
  });

  // ---- 予算入力（変更時に即保存） ----
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-action="budget-input"]');
    if (!el) return;
    var v = num(el.value);
    if (!Number.isFinite(v) || v < 0) { render(); return; }
    state.budgets[el.getAttribute('data-cat')] = Math.round(v);
    state.isSample = false;
    persist();
    render();
  });

  // ---- フォーム送信 ----
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'tx-form') onTxSubmit(e);
    else if (e.target.id === 'sub-form') onSubSubmit(e);
    else if (e.target.id === 'goal-calc') onGoalCalc(e);
    else if (e.target.id === 'goal-add') onGoalAdd(e);
  });

  // ---- 収入選択時はカテゴリ欄を無効化 ----
  document.addEventListener('change', function (e) {
    if (e.target.id === 'tx-kind') {
      var sel = document.getElementById('tx-category');
      if (sel) sel.disabled = e.target.value === 'income';
    }
  });

  // ---- 通貨切替 ----
  currencySel.value = state.currency;
  currencySel.addEventListener('change', function () {
    state.currency = currencySel.value;
    persist();
    render();
  });

  window.addEventListener('hashchange', render);
  render();
})();
