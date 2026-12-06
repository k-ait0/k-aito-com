# 独立DB削除ジャーナル・復元候補 2026-12-06
前工程 run 47624232105 success（38ファイル、削除記録と墓標一致、障害時8テーブル巻戻し）。今回は別DBへの最小3列の複製、ソースと複製先のロックと完全行照合、件数/SHA-256チェックポイント、再同期、欠損・相違拒否、古いバックアップへの再適用を実装。未受付の撤回も元のバックアップに行がなければ消去済み受付行を作成し、遅延提出を防止。既存行の作成時刻は保持、欠落行の作成時刻は削除時刻を代用（生回答の受付時刻とはみなさない）。9テーブル完全照合、遅延提出2件、古い/改変チェックポイント拒否を試験する。
CIは同一PostgreSQLコンテナ内の別DBを利用するため物理的障害ドメイン分離ではない。チェックポイントは今回のテスト内で保持し、最新性を信頼する前提。ソースが失われる前の全削除が複製済みと保証する永続ACK・独立チェックポイント保存、実鍵/権限、復元切替時の受付停止、期限前消去・複製管理は未実装。実際の運用でチェックポイント欠損時に復元公開しない。旧合成経路は検査のみ。課金・実回答・公開版変更なし。CI結果未確認。

## 初回不合格と修正 (2026-12-06)
Run 47625282027: 40-file manifest, syntax, existing regression, outbox transaction and replication/checkpoint checks passed; replay stopped before the intended database guard because a generated regex matched literal backslashes instead of digits. Replace with explicit digit and dot character classes, avoiding Python/JS nested escaping. Add positive PostgreSQL UTC microsecond format check and three negative-format assertions, retaining the original restore database guard, exact nine-table comparison, replay rejection and no production intake. New run pending. No criteria relaxed or provider changes.

## 修正後合格
Run 47625424809 success. 40 files, nine tables exact, missing pre-acceptance receipt restored, two delayed submissions rejected. Synthetic only.
