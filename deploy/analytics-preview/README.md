# Analytics RC1 認証付き遠隔ステージング（未配備）

本番サイトとは別サービス。合成RC1のみ。既存Railwayの他案件、main、公開サイトを変更しない。新規サービス起動は費用が発生し得るため、所有者承認後に行う。

Railway設定候補:
- GitHub: k-ait0/k-aito-com / analytics-mvp-main-development-20261130
- ビルド対象: リポジトリルート。RAILWAY_DOCKERFILE_PATH=deploy/analytics-preview/Dockerfile
- ANALYTICS_STAGING_MODE=RAILWAY_HTTPS_EDGE
- ANALYTICS_PREVIEW_PASSWORD: 所有者が生成するランダム32バイト以上のhex秘密値。Git・ログ・チャットに記載しない。
- Healthcheck: /healthz（定数okのみ）。PORTはRailway設定。
- 認証変数を設定し正常起動確認した後に限り、Railway提供HTTPSドメインを生成。TCP proxy、別の直接HTTP入口は設定しない。
- URL: HTTPSドメイン + /lab/analytics/app/ 。ユーザー名 owner。認証なし・誤認証は401、正しい認証は固定SHAのHTMLのみ。
- Railway edgeがTLS終端・HTTPS転送ヘッダーを付与する前提。転送ヘッダー単体はTLSの証明ではなく、任意の直接接続を許可しない。公開URLに対する認証はアクセス制限であり、ネットワーク非公開ではない。
- 実配備後にHTTPS、HTTPリダイレクト、401、200、SHA、ブラウザ操作を再検証する。実データ・秘密鍵・原本は配置禁止。受入終了後は停止/削除を判断。

公式資料: https://docs.railway.com/builds/dockerfiles 、https://docs.railway.com/networking/public-networking/specs-and-limits
