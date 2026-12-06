# A05-R 小規模研究収集・追加費用ゼロ優先 再設計候補 (2026-12-06 JST)
状態: DESIGN_REVIEW / PRODUCTION_NO_GO / NO COLLECTION. ユーザーの指示によりVPS前提を撤回し、追加費用0円優先、1000円/月以内を代替目標として再評価。これは設計調査の承認であって課金・デプロイ・実収集の承認ではない。従来案と合成検査11/11 (run 47627658692) は保存点として保持し、削除や改変なし。D-P01〜04-Rの最大期限、明示同意、18歳、初期OFF、削除時集計除外は維持。
## 目的と非目的
少量の研究回答の正当な収集、集計、撤回、期限消去。公開閲覧版は現行無送信のまま。高可用性、データ完全復旧、複数物理障害領域、独自常設APIサーバー、永続外部削除ジャーナル、外部向け管理画面は初期研究には必須としない候補。ただし既承認の削除・復元安全性を弱めるのではなく、旧データを一切復元して稼働させない方式で代替するため、変更方針承認と検証が必要。復元機能を使わないこととバックアップ自体が消滅することを区別。
## 一次情報比較 (2026-12-06)
- XServer https://www.xserver.ne.jp/functions/service_backup.php : MySQL標準14日バックアップ。現行7日以内と不整合、対象データの除外が契約上確認できない限り保存先から除外。既存サイト/共通窓口は維持。
- Cloudflare https://developers.cloudflare.com/d1/reference/time-travel/ : Free Time Travel 7日、Paid 30日。https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/undelete/ : 削除済みDBも7日以内undelete可能。論理削除・DB削除・物理消去を混同しない。Freeを優先、Paidへの切替禁止（30日と費用）。D1/Workersの契約、内部複製、所在地、ログ、削除/undeleteの総合経過時間を提供者確認。https://www.cloudflare.com/cloudflare-customer-dpa/ はDPA一般規定で個別の7日物理消滅を保証しない。
- Cloudflare https://developers.cloudflare.com/workers/platform/pricing/ : Free 100000 Worker requests/day、D1 5M rows read/day、100k rows written/day、5GB storage (account). https://developers.cloudflare.com/workers/platform/limits/ : Free CPU 10ms per invocationの制約、実測要。https://developers.cloudflare.com/workers/configuration/cron-triggers/ scheduled handler利用可、無停止/厳密時刻を保証しない。https://developers.cloudflare.com/workers/observability/logs/workers-logs/ : 観測ログは明示無効、第三者ログやセキュリティログは別途確認。実アカウント存在/残容量は未確認。
- Supabase https://supabase.com/docs/guides/platform/free-project-pausing : 低活動7日で停止。https://supabase.com/docs/guides/platform/backups : Freeは自主バックアップ推奨、これと提供者管理の復旧・停止データ保持は別。代替候補だが期限自動処理/契約確認を要す。Railwayは旧比較を維持し優先順位を下げる。VPSは保留。
## 推奨構成 L1
既存静的閲覧版（無送信・公開変更なし）→ 別の研究協力画面（初期OFF・18歳自己申告・明示送信、後日承認）→ 1 Worker API（Web Crypto署名許可15分、サーバー生成UUID、入力スキーマ、CORS/Origin、rate/容量上限、停止時も撤回可能）→ 1 D1 Free DB（回答・派生分類・墓標・保守状態、集計は有効行のみ計算、管理者経路は集計限定かつ認証/MFA、公開集計なし）。定期処理はCron Trigger候補。DBのトランザクション条件とbatch()で受付/撤回競合を防ぐ。PostgreSQLのadvisory lockをそのまま移植しない。古いバックアップから本番復帰しない。重大障害/ロールバック疑い/最新性不明時、受付を閉鎖し当該DB世代を隔離、古い許可と書込み先を失効、空の新DB世代のみで明示再開。旧データのアクセス/バックアップ復元/再取り込み禁止。旧DBの期限内不可逆消滅が確認できないと本番不可。世代のアンカー・鍵を旧DB復元で巻き戻さない。事業者内部の自動フェイルオーバーで確定済み書込みが失われない保証も確認。元DB失陥時は回答を取り戻さない。短期許可・墓標が必要な受付前撤回/再送防止は残す。
## 保存期限の再計算
- 個別回答: 82日を上限とする運用、定期削除を81日目標（案）としD1 Free履歴7日＋回復余裕1日、全管理下回復可能コピー90日以内。ユーザー承認済み82日/90日は変えない。
- 墓標: 元の14日は全管理下コピーの上限。D1に14日置くと7日履歴を足して21日になる。提案は現役墓標6日（遅延許可15分を大きく上回る）＋履歴7日＝13日、余裕1日。独立外部ジャーナルは復元禁止方式が承認された場合のみ省略。元DBのバックアップ復元を一切使用しない運用に置き換える。
- ログ: 研究本文/ID/秘密/トークンをログに書かない。Workers observability off、運営側に個別アクセスログを新設しない。事業者管理ログの範囲・期限7日以内を別途確認。監視は個人識別子なしの件数/時刻、保持条件は別途確認。
- 無料枠停止・cron遅延: 受付は初期閉鎖、正常保守の鮮度と期限前の残容量を条件に開く。上限接近時に新規提出停止、撤回・期限削除用の余力を確保する。単一Worker/D1が枯渇した場合に撤回/期限消去できることは未証明であり運用開始条件。運営側の受付停止だけで期限遵守は成立しない。実際の事業者履歴/undelete/保守コピーの検証が必須。
## 想定負荷（仮置き、実数/見積保証ではない）
100 submissions/day, 32 answers maximum, row writes budget 100/submission including indexes and receipts = 10000/day plus erasure/withdrawal/maintenance. Free 100000/dayに対し10%の提出書込み予算。81日分8100回答、個別保存2〜10KiB/回答の仮定で16〜81MiB (index/overhead別)。集計を毎リクエスト全件走査しない、ページング/日次制限、再送攻撃時を含め5M reads/day、CPU10msを実測する。100/dayは安全上限案であり研究募集目標や本番承認ではない。
## 軽量版の次工程 L01–L05
L01 設計差分・政策決裁: L-D01復元しない/独立ジャーナル省略、L-D02現役墓標6日/回答81日運用目標、L-D03 Cloudflare Freeのみ・上限100/日仮定、変更承認。予算/収集承認とは別。
L02 provider fit: 無料枠/契約/ログ/履歴/undelete/内部障害/所在地、現アカウント確認。必要なら無償の合成ローカル検証のみ。未確認ならNO_GO。
L03 D1/Worker移植の最小プロトタイプ（ローカルfixture限定、デプロイなし）。SQLite制約、batch条件付き書込み、HMAC、撤回、集計、期限、世代不一致、cap/heartbeat、CPU/IO受入。
L04 非公開実環境試験と既存共通運営基盤M01、G01–13検証。無料構成でも外部リソース作成・接続・認証は別途承認。G09の復元基準はL-D01承認後に非復元/世代廃棄基準へ改訂し、G10は全複製期限を維持。
L05 本番GO/NO_GO、D-P06独立承認。費用発生はD-P05別決裁。現状G01–13 0/13。
旧技術実装は保存。新構成の実装検査は0件、本番プロバイダ確認は未完了。契約・課金・デプロイ・実収集・main/gh-pages変更なし。
