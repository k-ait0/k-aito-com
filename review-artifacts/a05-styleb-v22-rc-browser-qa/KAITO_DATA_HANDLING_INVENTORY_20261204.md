# K. Aito データ取扱棚卸し（2026-12-04）
対象: main 2dd1fb8a。静的コード確認の所見であり全実サーバー・ブラウザ通信監査ではない。
|対象|確認内容|ポリシーへの反映|
|---|---|---|
|A05 Style B v2.2|過去の実サイトCSP・ブラウザ156/156、無送信|現行版の外部回答送信なしを維持|
|旧A05|storage.mjsでIndexedDB、app.mjsでファイル出力。CSP connect-src none|端末内の回答保存、削除・出力の個別説明|
|LIFE DESIGN LAB P0|localStorageに選択・時刻・undo、クリップボード|端末内保存、初期化、手動共有|
|LIFE DESIGN LAB test-console/test-review|CSVをlocalStorageへ保存、クリップボード|参加者データやCSVを共用端末に残さない、管理用途を明示|
|KIDP test-ops|参加者ID別の進捗・募集元・タイプ・受領状態のlocalStorage|研究運用データの端末保存、アクセス制限要否|
|Board Game Balancer / Building Transformer / Station Life|テストモードで操作・設定をlocalStorage保存、手動コピー|テスト用保存と通常利用の区別|
|WHYNOT|反応ID・テスト時のdraftText等のlocalStorage|自由記述の端末保存とリセット、機密入力への注意|
|やりたいことルーレット|自由記述リスト等のlocalStorage、JSON出力、service workerと同一オリジンキャッシュ/通信|端末内保存、ファイル出力、オフラインキャッシュの説明|
|MONO BASE CAD viewer|jsDelivrのThree.js 0.170.0 import map|外部CDNへの通信可能性、IP等の扱い・委託関係の確認。回答送信とは異なる|
|サイト検索|site-search.jsのformはイベントpreventDefaultでローカル検索|フォームの存在だけを外部送信とみなさない|
|Analytics RC1|scenario-formあり、確認した箇所はローカル処理|アクセス解析サービス稼働と混同しない。詳細検査待ち|
## 未確認
全候補ファイルの一括取得は呼出上限に到達。再現可能な静的スキャナを用いて固定commitのHTML/JS/CSS/.htaccessを全件走査するCIを登録。コードの文字列一致はコメント・未使用コードも含むため要個別確認。動的通信、Cookie/Set-Cookie、第三者CDNの実ログ、XServer/CDNの管理画面、問い合わせメールの設定・保存期間、全ページの公開到達性は別途確認。noindexはアクセス制御ではない。テスト管理画面を実回答に利用する場合は認証の要否を評価する。
## 決定
共通方針では「サイト全体が保存・外部通信を行わない」と記載しない。端末内保存、手動ファイル出力/コピー、外部CDN、サーバーログ、問い合わせを別区分とする。利用者の回答・問い合わせ内容を公開リポジトリやCI成果物に入れない。今回の検査はソースコードのパス・ハッシュ・件数・ホストのみ出力し、秘密や回答を抽出しない。main/gh-pages・DNS・メール・クラウド変更なし。ポリシーは未公開。
