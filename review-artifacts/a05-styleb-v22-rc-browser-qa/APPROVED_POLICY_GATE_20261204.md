# P03 設定検証と受付停止境界 — 2026-12-04
P02: run 47174495653 success, Chromium/WebKit 3幅ずつ6/6。独立無送信操作見本での合格。
P03: 承認済みJSONの厳密な構造・方針検証を実装。年齢18、初期OFF、明示操作、90日上限、集計除外、削除秘密32バイト、ハッシュ、復元時削除を検証する。未確定値をnullで扱い、必須運用条件をblockersに列挙。設定を埋めるだけで承認済みとはみなさない。受付記録の期間は未承認。バックアップ/提出許可期間との最小整合条件は暫定の必要条件であり十分条件ではない。復旧余裕・ジャーナル実証は別。
準備版は設定で収集ONへ切り替えられない。closedIntakeは503固定、リクエストに触れずログ・DB・通信を持たない純粋関数。実HTTPサーバー、認証、実回答APIは未実装であり、ネットワーク境界の検証とは異なる。設定変更で承認を偽装できる設計を採用しない。テスト23変異、欠落構造、未承認の仮埋め、入力非参照を登録。結果未確認。
P04は承認済み削除・保持・復元契約を統合した本番候補の準備。既存試験を再利用する。未確定の保存期間や本番認証・耐久ジャーナルを実装済みとしない。main/gh-pages、公開版、クラウド、課金、実回答収集に変更なし。

## 検査結果
Run 47255201915 success. Approved baseline and all 23 invalid configuration variants, missing schema, populated-but-unapproved configuration, closed intake without inspection passed. This is a pure-function test, not production HTTP acceptance.
