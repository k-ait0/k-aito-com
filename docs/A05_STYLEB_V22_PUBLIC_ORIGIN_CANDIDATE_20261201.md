# A05 Style B v2.2 — 本サイト公開候補・未承認（2026-12-01 JST）

## 範囲
- 候補URL: https://k-aito.com/projects/kidp/life-design-lab/a05-styleb-v22/（未配信）
- 既存A05 /projects/kidp/life-design-lab/a05/ の履歴・10ページレポート・設問・保存は変更しない。Style Bは別実装であり同一機能ではない。
- 現行GitHub Pagesの独立プレビューも変更しない。
- 承認済みRC HTMLを同一Git blob 4f80c0737b36f7cb257965af02d7024cfceb7d89 で配置。SHA-256 28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3。
- .htaccess は新ディレクトリ限定のHTTPヘッダー候補。HTMLのインラインスクリプトとの互換性を維持するため unsafe-inline を残す。厳格なスクリプトハッシュ化は別変更・別検査とする。
- noindex/nofollow、外部送信なし。noindexは認証・アクセス制限ではない。実回答収集、DB連携、SEO掲載、恒久導線の追加は含めない。

## 根拠
- GitHub Pages配信・原本一致: https://github.com/k-ait0/k-aito-com/actions/runs/46474465065
- 配信後のChromium/WebKit 156/156: https://github.com/k-ait0/k-aito-com/actions/runs/46474958216
- これらは新しい本サイトURLやApache設定の検査結果ではない。

## 別途承認する公開導線の文案（未実装）
設置候補: /projects/kidp/life-design-lab/ のP0 PROTOTYPEセクション直後。既存リンクを保つ。
見出し: 人生価値観診断（16カード・研究版）
説明: 30問と任意の追加質問で、4軸の価値観の方向を振り返る自己理解ツールです。結果は研究用の参考情報で、標準化された心理検査・適職判定ではありません。回答は外部サーバーへ送信しません。
リンク: 研究版を試す → /projects/kidp/life-design-lab/a05-styleb-v22/
実装時もsitemap/サイト検索への追加は別途判断。

## 公開ゲート
1. 最新RCの実機受入（実機Safari/VoiceOver未実施なら明記）。
2. 本サイトの独立研究版配信承認（プレビュー承認と別）。
3. main差分を再確認し、許可されたファイルだけマージ・配信。
4. HTTPS 200、MIME、SHA-256、HTTP CSP/noindex/nosniff/frame-ancestors、ブラウザ操作と既存A05の不変性を実測。
5. 恒久導線、検索公開、外部収集は個別承認。一般向けの正式な心理診断としての公開は妥当性の実証まで行わない。

現時点: 未マージ・未配信・実機未合格・正式公開未承認。

## 2026-12-01 Apache配信前受入結果
- 固定候補38390ed88ea95d00b928cd30c52f596cec501564をApache 2.4 Docker環境で検証。https://github.com/k-ait0/k-aito-com/actions/runs/46488607861 成功。実HTTPで構文、5個のセキュリティヘッダー、CSP全指令、MIME、原本一致、既存A05バイト一致、設定のスコープを確認。
- 本サイト読み取り専用HTTPS検査: /, /projects/kidp/life-design-lab/, /projects/kidp/life-design-lab/a05/ は200、新規予定先は404。既存A05のnoindexとCSPも確認。
- Apacheテスト環境での合格は本番XServerへの配信成功を保証しない。本番で同一ヘッダーと原本一致を再確認する。
- 最終判断: 技術的な配信準備は合格。実機受入・本サイト配信承認・実配信後QAは保留。正式一般公開、恒久導線、SEO、収集は未承認。

## 2026-12-01 ユーザー受入更新
- T01 スマホ実機での操作・表示確認: ユーザーからOKの報告を受領、合格。
- T02 16種類の画像・結果文章の最終確認: ユーザーからOKの報告を受領、合格。
- T03: 今回の報告に修正指摘なし。修正は現時点で不要、追加指摘があれば対応。
- T04: Safari・VoiceOver個別の実機検証結果は未報告。T01の合格をT04へ拡張しない。
- T05以降: 本サイトへの限定配信承認は未取得。main/gh-pages、公開導線、データ収集設定は変更しない。

## 2026-12-01 15:31 JST 追加承認
- T04 Safari・VoiceOver実機検証: ユーザーからOKの報告を受領、合格（個別端末・OS・操作ログは未提示）。
- T05 本サイトへの独立限定配信: ユーザー承認。T06〜T08の限定配信、配信後HTTPS/ヘッダー、既存ページの保全検査を実施する。
- 対象は既存の新規3ファイルのみ。恒久導線、SEO一般公開、外部データ収集、DB本番化は承認範囲外。
