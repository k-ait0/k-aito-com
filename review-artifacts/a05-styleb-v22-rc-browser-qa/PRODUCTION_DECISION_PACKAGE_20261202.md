# A05 Style B 本番化判断パッケージ（2026-12-02）
状態: 限定配信済み診断と合成研究基盤を明確に分離。本番収集未承認。
## 公開の残ゲート
- T09: 既存導線候補 2dd1fb8af6c106b6d31870dcac9307659bba7ee7、ブラウザ8/8合格 https://github.com/k-ait0/k-aito-com/actions/runs/46702187894 。LIFE DESIGN LABに研究版へのリンク1件追加。未反映。
- T10: 推奨は診断ページのnoindex/nofollow/noarchive、sitemap非掲載を維持。検索公開は独立判断。
- T11: 研究版としての一般閲覧を承認するか。心理測定の妥当性は未検証、データ収集なし。T09〜11は限定配信T05承認とは別。
## 研究基盤の検証済み成果
- R01/02: 1024基本ケース・2402 Y/N照合 https://github.com/k-ait0/k-aito-com/actions/runs/46703679570 、DB投影 https://github.com/k-ait0/k-aito-com/actions/runs/46711008983 、同時保存 https://github.com/k-ait0/k-aito-com/actions/runs/46711425241 。
- R04/05/06: DB集計と画面 https://github.com/k-ait0/k-aito-com/actions/runs/46712749261 、ブラウザ24ケース https://github.com/k-ait0/k-aito-com/actions/runs/46712000750 。
- R03: 同意UX6ケース https://github.com/k-ait0/k-aito-com/actions/runs/46713569102 、DB権限 https://github.com/k-ait0/k-aito-com/actions/runs/46714263435 、期限削除 https://github.com/k-ait0/k-aito-com/actions/runs/46715430581 、削除後バックアップ復旧 https://github.com/k-ait0/k-aito-com/actions/runs/46716891536 、架空IdP署名/MFA claim検査 https://github.com/k-ait0/k-aito-com/actions/runs/46717050331 。HTTP統合は今回追加、検査待ち。
## 本番構成（提案、サービス未選定）
- 既存静的診断は現行URL・CSPを維持し無送信。収集版は独立した承認済み版。結果閲覧と任意提供を分離。
- HTTPS API、管理者IdP（OIDC/MFA）、非公開PostgreSQL、限定管理画面。管理用APIと提出用APIは権限分離。DB接続情報をブラウザに配置しない。現行の架空issuer・合成APIを本番へ転用しない。
- 実装前に提供目的/項目/連絡窓口/同意版、個別回答90日（仮）、集計最大24か月（仮）、撤回と集計の整合、ログ・受領墓標・バックアップの期限と古いバックアップの削除再適用を確定。法令・サービス規約の確認が必要。
- 無料/有料の選択、予算、ホスティング/IdP、データ所在・バックアップ、稼働担当・管理者の指定は未承認。実環境へのサービス作成・課金・秘密情報発行なし。
## 次の区切り
1. T09〜11の公開判断。2. 収集範囲・保持/削除・管理者/予算を確定。3. 非公開ステージングで実IdP、実権限、同意・API・レート制限・監査・復旧を統合検証。4. 実回答収集を別途承認。R07〜09は実データ待ち、R10の改定閾値は未承認・自動置換なし。
