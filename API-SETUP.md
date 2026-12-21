# Social Media Growth Booster — Free backend setup

The GitHub Pages site is static. OAuth secrets and access tokens must stay on the backend.

## Free Render deployment

1. In Render choose **New → Blueprint**.
2. Select `ngovibol/social-media-growth-booster`.
3. Render reads `render.yaml` and creates a **Free** Node web service.
4. No paid persistent disk is requested.

**Important free-plan limitations:** the service may sleep when idle and take time to wake. Its local filesystem is ephemeral, so encrypted OAuth tokens stored by this starter backend may be lost after a restart/redeploy. This is a zero-cost trial setup, not reliable long-term token storage. Do not connect a critical production account until durable storage is configured. No card is required by this repository configuration; Render may separately apply its current account or product requirements.

## Environment variables

Set these in the Render service's Environment page:

- `FRONTEND_URL=https://ngovibol.github.io`
- `API_BASE_URL=https://YOUR-SERVICE.onrender.com` (your real Render URL)
- `DATA_DIR=/tmp/smgb-data`
- `TOKEN_ENCRYPTION_KEY`: exactly 64 hexadecimal characters (32 random bytes)
- `STATE_SECRET`: a long random secret
- `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `META_APP_ID`, `META_APP_SECRET`
- `META_GRAPH_VERSION=v23.0` (must be supported by your Meta app)

Generate secrets on a trusted computer, e.g. `openssl rand -hex 32` and `openssl rand -hex 48`. Never put secrets in GitHub files, frontend code, screenshots, or this chat.

## OAuth callback URLs

Replace `YOUR-SERVICE` with the exact Render hostname and register these URLs in the matching developer consoles:

- TikTok: `https://YOUR-SERVICE.onrender.com/api/oauth/tiktok/callback`
- Google: `https://YOUR-SERVICE.onrender.com/api/oauth/youtube/callback`
- Meta: `https://YOUR-SERVICE.onrender.com/api/oauth/facebook/callback`

The redirect URI must match exactly.

## Platform permissions

- TikTok: request the required Login Kit / Display API products and scopes. Approval is controlled by TikTok.
- Google: enable YouTube Data API v3 and configure the OAuth consent screen. External apps may need verification.
- Meta: configure Facebook Login and request Page permissions such as `pages_show_list`, `pages_read_engagement`, and `read_insights`; App Review or business verification may be required.

The service reads only metrics permitted by each platform. It does not buy views, subscribers, followers, or generate artificial engagement.

## Connect

1. Open https://ngovibol.github.io/social-media-growth-booster/
2. In **Official account connections**, enter your Render service URL and save it.
3. Refresh status and connect each platform.
4. Approve each official consent screen.

The current backend reads YouTube channel statistics, TikTok profile statistics, and Facebook Pages available to the authorized user. The scheduler/campaign interface does not automatically publish posts yet; that requires additional platform-approved publishing permissions and implementation.
