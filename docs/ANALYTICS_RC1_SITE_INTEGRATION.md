# K. Aito Analytics RC1 — 静的サイト統合候補

- 方針: Railwayの新規サービスは作成しない。既存K. Aito GitHub Pagesへ直接統合する。
- 配置候補: /lab/analytics/app/。入口は /money/ の「暮らしとお金を整理する」。HOME/お金・税務への戻りリンク。
- ベース: main 8ec7075f27802810e3a6f0873d9ce32e7bb78eb3。研究枝の317コミット・224ファイルを一括マージしない。
- RC1正本: 8d66a6ca3eed7a2a07fb19ee885b3575015a0481（analytics-mvp-main-development-20261130）。元の自己完結HTML SHA256 124acacdec401df400787172d5dbdb2b9eadefde1e91d2208e9c2768f0019c8e。
- 統合ページ: meta description、noindex/nofollow、サイト内ナビゲーションのみ追加。逆変換でRC1完全一致を確認。SHA256 b45b43a88346ef01d1fef56a0e78b82b699ebf66a88c0bd3de347a803e71add7。JS・CSS・CSPは変更しない。
- noindexは検索除外であり認証ではない。統合ブランチのソースは公開リポジトリから閲覧可能。本番URLへの配備とリンク公開は所有者の別途承認を要する。
- 合成データ専用。市場原本・秘密鍵・実データ・ユーザー情報を含まない。実データ版の承認は別工程。
- 検査: scripts/test-analytics-site-integration.cjs、scripts/test-analytics-site-browser.cjs、.github/workflows/analytics-site-integration-qa.yml。既存静的サイト検査も実行。
- 将来の更新は正本のビルダーで再生成し、明示されたメタ情報・ナビゲーション差分のみを適用する。計算コードを統合ページ上で独自改変しない。
- main・本番・他案件は未変更。Draft PRで受入判断する。
