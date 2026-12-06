# 合成保守ジョブと受付停止 2026-12-06
前工程 run 47626837138 success: 41 files、14日消去、若い記録維持、証跡不足拒否、旧許可拒否、分割障害時複製/復元停止。
今回: 1時間間隔推奨、2時間の正常検査鮮度上限（技術候補、未承認の運用値）。単回ジョブは別のsession advisory lockで重複を除外、受付と同じxact lockで保守状態を閉じ、82日回答削除→独立DB複製/照合→14日記録消去→再複製/照合→正常時のみ検査時刻付きで開く。署名付き受付に任意の非同期DBガードを追加し、トランザクション内で鮮度/停止状態を検証した後に署名期限を再確認する。通常撤回は閉鎖時も妨げない。試験: 初期停止、正常完了、証跡欠損、期限鮮度、並行保守除外。従来合成回帰経路は意図的に任意ガードなし。実行スケジューラ、実HTTP接続、実ログ消去、独立障害ドメイン、即時障害検出/永続停止の全経路適用、14日前に消去完了する余裕管理、障害復旧は未実装。合成ジョブだけでは本番受付可否を決めない。追加CI未確認。実回答・課金・公開版変更なし。

## 初回不合格と修正 (2026-12-06)
Run 47627495533: 43ファイル、既存回帰と独立チェックポイント完了確認までPASS。保守再開後の受付で consent_precedes_received (SQLSTATE 23514) が発生。テストでアプリ時計のみ2時間進め、DBの実時刻より同意時刻が未来になった。DB制約は正常に働いている。検査時刻を進めず、合成保守heartbeatのverified_atだけを2時間前に設定し、鮮度境界で拒否・生回答0件を検査。その後の再開、同意時刻制約、既存障害検査は維持。新CI未確認。課金・実回答収集・公開版変更なし。

## 修正後合格
Run 47627658692 success. 43 files, default closed, success allows signed intake, evidence failure stops, withdrawal remains available, stale verification rejected, concurrent job excluded. 14-day erasure regression passed. Synthetic only. Transition checkpoint: PRODUCTION_TRANSITION_CHECKPOINT_20261206.md.
