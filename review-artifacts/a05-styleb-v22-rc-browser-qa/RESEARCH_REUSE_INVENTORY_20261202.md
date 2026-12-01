# A05 R01〜R10 再利用棚卸し（2026-12-02）
調査基点: research/a05-d276-final-acceptance-20261125 b5c3bf1f57623f915b855242c43a8c9ae8b2b0a3。
## 既存成果物
|ID|根拠|現状|残作業|
|---|---|---|---|
|R01|D261 schema_draft_v1.sql, D267 d267_ephemeral_api_schema.sql, D270 classifier-db|PostgreSQL草案・一時DB統合済み|Style B版識別子・スキーマ差分、保持期限承認、永続DB設計|
|R02|scripts/a05-d267-synthetic-api.mjs, a05-d270-loopback-api.mjs|合成専用・ループバック、入力検証・重複・削除試験済み|本番サービス、認証、制限、秘密管理、同意、負荷・並行性D275|
|R03|docs/A05_D265_PRIVACY_GOVERNANCE_AND_DASHBOARD_20261120.md|任意同意・90日/24か月仮案・権限・削除トークン設計|文言/期限/削除・ログ/アクセス制御の正式承認・実装|
|R04/R05|scripts/a05-d264-quality-rollups.mjs, a05-d270-classifier-db.mjs|版別、BASE_30/FINAL、全完了者/単独分類者、各回答・スキップ集計の合成検証|Style Bのカード/配色・旧分類の別管理、再集計・分母照合|
|R06|research/a05/d265-synthetic-dashboard-template.html, scripts/a05-d265-build-synthetic-dashboard.mjs|合成専用公開プレビュー|認証付き非公開管理面への接続、実データを静的公開しない|
|R07〜09|D261/D265/D270|実回答収集なし、統計的妥当性未証明|承認後の収集、実回答の設問評価・信頼性/妥当性|
|R10|D261設問revision設計|版管理・レビュー候補のみ|閾値承認、変更履歴、置換検証。自動置換禁止|
D270 技術受入: https://github.com/k-ait0/k-aito-com/actions/runs/44659167669 （既存受入文書による1,024ケース等）。D276 は別の研究版であり Style B の本番収集承認を意味しない。
## 次工程
Style B RC（SHA256 28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3）とD270の質問ID/revision・出題manifest・採点・Y/N・カード保留・強弱・P1配色の契約差分を独立合成試験で照合する。旧16分類とStyle B 16寓意カードは別次元で集計する。互換性が証明されるまでDB書込なし。R01〜R06を未着手と扱わないが、本番稼働とは区別する。現行HTML・CSP・main・本番DB・実回答収集は変更しない。
