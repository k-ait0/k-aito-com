# 提出許可とDB受付の統合候補 (2026-12-06)
前回統合 run 47571264850 success: 34 files, syntax, 29 policy violations, 82-day exact/1ms boundary, eight tables exact and six restored replay refusals. 本変更は独立合成受付アダプタと既存DB書込のロック取得後ガード。発行時にサーバー生成2IDと正規化された全回答（同意時刻/版、出題順、コミットメント含む）を拘束。期限切れ/変更/署名欠落をDB書込前に拒否、ロック取得後にも期限再検査。テストは合成DBで受領、冪等再送、撤回後再送、期限境界・ロック時期限切れを検証する。元の合成HTTP経路は回帰検証のため残す（新規アダプタには公開HTTP接続なし）。本番ルートに旧無署名経路を露出しないことが別途必要。提出許可発行後・初回受付前の撤回競合、耐久ジャーナル、実時計/実鍵管理、実認証、HTTP境界は未実装。利用者向け画面には未接続。実データ・課金・main変更なし。新CI未確認。

## 合格記録
Run 47571533796 success. 36 files, missing/modified intent rejection, one write on retry, withdrawal replay denial and exact expiry/lock-time expiry no write. Synthetic only. Subsequent pre-acceptance withdrawal candidate documented separately.
