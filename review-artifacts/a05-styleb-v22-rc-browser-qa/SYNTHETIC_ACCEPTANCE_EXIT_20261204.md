# A05 研究基盤・合成検査終了判定 2026-12-04 JST
## 判定
既知の削除・再送・復元契約の不整合を解消したため、この範囲の追加合成検査を終了する。技術検証の完了と本番収集可能性は別。現時点で本番の実回答収集は不可。
- 端末生成削除キー: run 47151623691 success.
- 期限削除時のクリア済み受領記録: run 47156149709 success.
- 両契約と旧バックアップ復元の統合: run 47159945000 success. 8テーブルの厳密比較、復元後6再送拒否、再適用no-op。先行失敗47158693313はマイクロ秒切捨てであり修正済み。
- 原本・既存合成契約・公開版は変更せず、試験用に組み立てたコピーで検証。新契約を恒久実装として採用する承認は未取得。
## 公開状態
確認時main 2dd1fb8af6c106b6d31870dcac9307659bba7ee7, gh-pages ad04d795128bfd23c52fc9337397b103a04b6638. 承認済みT09–11の公開済み導線・noindex・無回答送信の実サイト検査 46724397271 success。本体ブラウザ156/156、ローカル導線8/8合格。追加の実サイト導線ブラウザ検査46724397382は2回cancelledのまま。公開を撤回する根拠はないが、全検査合格とは記載しない。
## 次の判断を集約
|決定ID|判断事項|推奨案|状態|
|---|---|---|---|
|D-P01|共通運営者・窓口|K. Aito全体の管理へ引継ぎ。既存契約で専用メールが可能か実確認|K01–04未確定|
|D-P02|研究協力方針|18歳以上の任意提供、初期OFF、診断結果と独立、個人属性・自由記述なし|未承認|
|D-P03|個別回答・集計|個別90日以内案、削除で集計からも除外、独立24か月集計保管は当面なし|未承認|
|D-P04|撤回・復旧|端末生成削除秘密、ハッシュのみ保存、削除済みIDを必要期間保持、期限後再送の制御|技術案合格・保持期間未決|
|D-P05|本番インフラ・費用|非公開環境の構築費・契約・保管国・実認証確認。月10USDは仮予算で上限設定済みではない|未承認|
|D-P06|実収集開始|R03本番受入13項目、実運用・法令等の確認後に独立承認|禁止のまま|
## 重要な設計残件
削除墓標の期限をバックアップ世代・提出許可の有効期限と整合させる。無期限保持や期限を仮定して本番実装しない。耐久削除記録の完全性、鍵管理、保存/復元、実IdP/MFA、受付停止、ブラウザの秘密保存と紛失対応は未実施。実際の運営者情報・窓口とホスティングの確認が先。
## 引継ぎと作業境界
共通基盤: KAITO_PRIVACY_HANDOFF_20261204.md、KAITO_COMMON_PRIVACY_TEXT_DRAFT_V2_20261204.md。実引継ぎ未実施。
A05: PRIVACY_CONSENT_POLICY_DRAFT_20261203.md、R03_PRODUCTION_ACCEPTANCE_20261203.md、PRIVACY_OPERATIONS_RUNBOOK_20261203.md、HOSTED_STAGING_APPROVAL_20261202.md。本番環境がないため実運用受入未着手。R07–09は実回答なし、R10は仮案のみ。
本判断記録は追加の研究機能・課金・データ収集を許可しない。main/gh-pagesへの変更なし。次の実作業は上記判断の確定後。不要な合成検査を反復しない。

## 2026-12-04 JST — final live navigation acceptance (supersedes pending/cancelled status above)
Run [47164896373](https://github.com/k-ait0/k-aito-com/actions/runs/47164896373), job 144462166728 completed success. Chromium/WebKit × 320×568, 390×844, 768×1024, 1280×800 = 8/8 PASS. Live unique link, section disclaimers, previous prototype link, no horizontal overflow, keyboard focus/Enter, target HTTP 200, robots/CSP headers, exact RC SHA-256, start question 1/30, back navigation and no page errors verified in tested configurations. Previous cancelled attempts are historical, superseded by this passing test. T09–T11 approved scope is technically accepted; no new changes to main or public app. Browser emulation is not universal device certification; indexing compliance is not guaranteed. No data collection or production research infrastructure authorization.

## 方針承認後の状態（2026-12-04 JST）
D-P01〜04は明示承認済み（POLICY_APPROVAL_DP01_DP04_20261204.md）。上記の承認待ち記述を更新する。墓標保存期間・実連絡先等は未確定。D-P05/06未承認、課金・実回答収集なし。PRODUCTION_CANDIDATE_CONTRACT_20261204.md に準備範囲を定義。
