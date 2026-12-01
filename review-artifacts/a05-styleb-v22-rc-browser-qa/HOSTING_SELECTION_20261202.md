# A05 ホスティング選定・ステージング計画（2026-12-02）
状態: 提案のみ。アカウント/課金/環境変更なし。
## 実環境の確認
Railway接続済みアカウントの読み取り調査: a05-research-mobile-preview / preview / a05-mobile-review、sfo、SLEEPING、GitHub research/a05-editorial-50-v1-20261113、volume/bucketなし、保留変更なし。既存サービスは変更しない。
管理HTTP統合 CI 46717638455 合格（認証拒否8、並行8、64分類/1920基本回答、権限分離、合成専用ガード）。
## 比較（米ドル/月、2026-12-02確認。従量課金の試算は請求額ではない）
A. Railway Hobby + Cloudflare Access: Hobby最低$5、RAM $10/GB月、CPU $20/vCPU月、volume $0.15/GB月。仮に平均合計RAM 0.75GB、平均0.05 vCPU、volume 1GBなら7.5+1+0.15=$8.65/月（通信・バックアップ・追加サービス等別）。Access無料枠は小規模チーム向け、独立MFA機能あり。Accessアプリケーショントークンの正式なclaim契約とoriginでの署名/issuer/audience検証、MFAポリシー、迂回防止を確認。既存の架空JWTゲートをそのまま本番へ移植しない。
B. Railway API + Supabase PostgreSQL/Auth: Supabase Freeの基本TOTPあり、低活動7日で停止され得るので検証専用。Pro $25/月にRailway利用額を加算。東京リージョン選択可、ただしデータ所在/移転を別途確認。バックアップ・RLS・APIからの最小権限接続・Auth AAL2の実機検証が必要。
C. Supabase単独構成: Pro $25/月から。既存Node分類器/トランザクション/権限契約の移植コストを要評価。初期候補としてAより優先しない。
## 推奨
Aを最初の非公開合成ステージング候補とする。既存Railwayプロジェクトと分離し、管理者画面だけをアクセス保護する。本番データの所在要件が東京ならB/Cを再評価。ドメインDNS権限・Cloudflareアカウントの存在、Railwayプラン・利用枠、MFA無料枠の適用、リージョン、バックアップ料金は未確認。全体の実費上限と契約承認を先に得る。
## 構築順序
1. 設定のみの非公開ステージング、合成データ専用、公開診断無変更、実回答禁止。
2. 専用DBと永続ストレージ、外部接続禁止、API/管理者の接続資格を分離。CIのNOLOGIN roleと実運用LOGIN service roleを混同しない。
3. Accessの管理者許可リスト・MFA・origin token検証、直接originアクセス拒否、期限/失効/鍵更新の実テスト。秘密は環境変数に格納しrepoに置かない。
4. 同意画面と提出APIの統合、正当な同意記録・rate limit・Origin検査・削除/期限/ログ・バックアップの受入。合成ステージングで検証。
5. 保持期限、集計24か月案、削除再適用、データ移転、運用費用、個人情報保護方針の正式承認後のみ、本番候補を準備。収集開始は独立承認。
## 公式資料
https://docs.railway.com/pricing/plans
https://docs.railway.com/pricing/understanding-your-bill
https://www.cloudflare.com/ja-jp/products/access/
https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/independent-mfa/
https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/
https://supabase.com/pricing
https://supabase.com/docs/guides/platform/regions
https://supabase.com/docs/guides/platform/free-project-pausing
https://supabase.com/docs/guides/auth/auth-mfa/totp
