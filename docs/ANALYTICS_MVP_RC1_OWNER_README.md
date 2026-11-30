# K. Aito Analytics RC1 — 所有者確認用

## 最短の確認方法（推奨）
ZIPを展開し K_Aito_Analytics_App.html をPCブラウザで開く。サーバーやネット接続は不要。スマートフォンはHTMLのローカル実行に対応するブラウザを使用する。

## 認証付きローカルHTTP確認（任意）
Node.js 22以上が必要。Windows PowerShellで展開先に移動して以下を実行する。パスワードはランダム生成し、画面表示以外に保存しない。

```powershell
$env:ANALYTICS_PREVIEW_PASSWORD = [guid]::NewGuid().ToString("N")
$env:ANALYTICS_PREVIEW_PASSWORD
node .\serve-analytics-mvp-private.cjs
```

http://127.0.0.1:8765/lab/analytics/app/ をブラウザで開く。ユーザー名 owner、パスワードは直前に表示された値。終了はCtrl+C、続いて `Remove-Item Env:ANALYTICS_PREVIEW_PASSWORD`。同じPCでのみアクセス可能。LAN・外部への公開、ポート転送を行わない。TLSなしのローカルHTTPであり遠隔用サーバーではない。

## 確認事項
- 条件設定：資産の追加・削除、配分100%と99%の入力検証。
- 年金・臨時収支：月単位で設定し、資産残高・不足月数・年次残高表への反映。
- 計算結果：固定生活費と合成CPI連動、ローリング分析の中央値・最悪ケース・詳細表。
- 比較：同一市場条件の2案を保存し、基準変更・比較グラフを確認。
- PC・スマートフォン：文字、入力、タブ、表の読みやすさ。
- 不具合はタブ名、操作手順、期待結果、実際の結果を記録。個人の資産額やパスワードは送信しない。

検証済みHTML SHA256: 124acacdec401df400787172d5dbdb2b9eadefde1e91d2208e9c2768f0019c8e
既存合格CI: https://github.com/k-ait0/k-aito-com/actions/runs/46347818703

合成データのみ。税・手数料・実市場履歴未対応。比較条件は再読込で消える。所有者の承認、本番公開、遠隔認証付き環境の設置は未実施。
