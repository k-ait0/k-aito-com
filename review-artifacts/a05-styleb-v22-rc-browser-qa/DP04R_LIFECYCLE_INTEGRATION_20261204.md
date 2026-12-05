# DP04-R 82日削除と世代期限の合成統合（2026-12-04）
前回の署名/設定 run 47281808129 success、29不正設定拒否、署名と15分境界、6項目結合。
承認済み82日を組立後の隔離されたDB処理に反映。既存90日検査の原本は歴史証跡として維持。新しい試験では82日ちょうどの回答を削除し、1ms新しい回答を残す。撤回/期限/集計/旧バックアップ復元の既存検査も維持。提出許可モジュールと世代期限判定をマニフェストに組込。署名付き許可はまだDB受付に接続していない。
世代判定は7日ちょうどで復元を拒否、復元開始後24hで拒否、14日到達時の削除済み受付記録の消去可否はバックアップ消滅・復元候補処理・旧許可失効・ジャーナル複製確認・全体棚卸しの5条件を要求。確認できない場合は受付停止・是正を返す。これらは合成判定関数であり、実際の世代削除・ジャーナル書込み・ジョブ運行・期限超過の阻止・連続監視を実施しない。14日以内の実消去は保証されない。期限前に是正する運用と実証が必要。D-P05/06未承認、実データなし、公開版不変。統合CI結果未確定。

## 2026-12-06 JST 初回不合格と修正
Run 47282474358: manifest 34 files, policy 29 cases, intent, lifecycle boundaries, synthetic HTTP expiry all passed. Restore test did not execute because the fixture generator truncated the closing quote in pg_dump. Replace the whole statement with an insertion plus the exact unchanged pg_dump statement. Add node --check for all assembled .mjs files before schema setup. No acceptance criteria relaxed. Integrated run remains unaccepted until the new run succeeds. No provider, main, public app or real data changes.

## 2026-12-06 修正後合格
Run 47571264850 success. 34 files, exact 82-day cutoff, 1ms newer record retained, exact eight-table comparison, six replay refusals. Initial syntax failure superseded. Synthetic integration passed; no provider enforcement.
