# A05 削除済み受付記録の復元整合試験（2026-12-04）
先行検査: 47151623691（端末生成削除キー）、47156149709（期限削除の再登録防止）、46722728544（従来のバックアップ復元）合格。
今回、前二者の合成契約を既存復元試験に組み合わせる。撤回・期限削除の両方で回答/派生/集計寄与を削除し、受付ID・冪等キー・時刻のみ残す。旧バックアップへの削除記録再適用時にも同じ処理を実施する。受付行不一致なら復元を中断する。別の使い捨てDBに復元し、7データ/集計テーブルと受付テーブルの内容を現行DBと比較、撤回・期限切れ各3種類の再送を拒否、削除済み秘密による再削除を拒否する。新QA結果は未確定。
適用範囲: 固定元ソースをCI上で組み立てたコピーのみ。旧契約は維持。HMAC付き削除ジャーナルは合成固定fixtureであり、本番の耐久ジャーナル/完全性/鍵管理を実現したものではない。復元後の有効な提出許可、墓標保持期限と削除方式、実ログ・バックアップの保持、管理者認証は承認/本番検証待ち。
この試験で既知の契約差分を閉じる方針。新規機能や有料ステージングは追加しない。合格後はR03本番前の設計決定と運用担当者の確認を優先。現行一般公開版・本番・Railway・実回答収集は未変更。

## 初回不合格と修正
Run 47158693313 failed exact receipt comparison: PostgreSQL deleted_at has microseconds; node-postgres Date/toISOString truncated to milliseconds. Preserve exact UTC timestamp text with six fractional digits from DB for both withdrawal and expiry, sign that text, pass unchanged as SQL parameter. Keep exact eight-table comparison; no tolerance or exclusions. Repeat CI triggered. No change to original sources or live release.

## 修正後の受入結果
Run 47159945000 completed success, job 144444318089. The exact eight-table comparison (including receipt rows) passed without reduced timestamp precision, alongside six replay refusals after restoration, repeat no-op, and 3 -> 1 submissions/2 classifications/30 core exposures. Client-held credential and expiry-receipt scenarios also passed in the composed run. First failure 47158693313 is retained as historical evidence; fixed in 8f8fce006492f7f7a3a8f78de0bb87adc931d9f9. Synthetic-only acceptance; durable production journal and retention periods not implemented or approved.
