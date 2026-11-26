[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Ash9at/makefun-best-household-budget-site-v2/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Ash9at/makefun-best-household-budget-site-v2/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# 家計簿コンパス — Kakeibo Compass

ブラウザだけで動く、オフライン対応の家計簿サイト。収入・支出・予算・貯蓄ゴールを一つの画面で管理できます。

[バウンティ：Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457)

## できること

- **ダッシュボード** — 今月の収入・支出・残高と貯蓄率、カテゴリ別支出トップ5、予算の消化状況、直近の取引をひと目で確認
- **取引台帳** — 取引の追加・編集・削除。データはブラウザの localStorage に自動保存。初回は現実的な日本の家計のサンプルデータ入り（「サンプルデータ」である旨を表示）
- **カテゴリ別 予算対実績** — 10カテゴリの月予算を設定・編集でき、実績と比較するバー表示。予算オーバーは赤で警告
- **グラフ** — 月別収支バーとカテゴリ別ドーナツを自作コードで SVG 描画（外部ライブラリ不使用）
- **貯蓄ゴール計算** — 目標金額・期限・現在の貯蓄額から、毎月の必要積立額を計算。ゴールは登録・削除も可能
- **請求・サブスク一覧** — 毎月の固定費・サブスクの一覧。金額・支払日・メモの編集・追加・削除が可能で、月合計を表示
- **通貨切替** — JPY / USD / EUR の表示切替。すべての金額が換算され、参考レート（2026-11-27時点：1 USD = 155 JPY、1 EUR = 168 JPY）を画面に明記

## 起動方法

```sh
node serve.ts
```

ブラウザで http://localhost:8080 を開きます。ビルドは不要で、外部ネットワークへの参照はありません。

## 構成

- `app/index.html` — ページの骨格
- `app/style.css` — デザイン
- `app/data.js` — サンプル家計データ、localStorage 保存、通貨換算、集計
- `app/charts.js` — SVG グラフ（月別収支バー、カテゴリ別ドーナツ）
- `app/views.js` — 各ページの描画
- `app/main.js` — ハッシュルーティングと操作の受け付け
- `main.ts` — make.fun 提出用プログラム（キットのものをそのまま使用）
- `screenshots/` — 実際のレンダリングのスクリーンショット

## ライセンス

MIT License（`LICENSE` を参照）
