# Social Media Growth Booster v2.0 — API backend setup

The GitHub Pages site is static. OAuth secrets and access tokens must live only on the backend.

## 1. Deploy the backend on Render

1. Open Render and choose **New → Blueprint**.
2. Select `ngovibol/social-media-growth-booster`.
3. Render reads `render.yaml` and creates the Node web service plus persistent disk.
4. Copy the service URL, for example `https://your-service.onrender.com`.

Do not use a static-site service for the API. The persistent disk stores encrypted OAuth tokens.

## 2. Add Render environment variables

Set these in the Render service's Environment page:

- `FRONTEND_URL=https://ngovibol.github.io`
- `API_BASE_URL=https://YOUR-SERVICE.onrender.com` (your real Render URL)
- `DATA_DIR=/var/data`
- `TOKEN_ENCRYPTION_KEY`: exactly 64 hexadecimal characters (32 random bytes)
- `STATE_SECRET`: a long random secret
- `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `META_APP_ID`, `META_APP_SECRET`
- `META_GRAPH_VERSION=v23.0` (change only to a version supported by your Meta app)

Generate secrets on a trusted computer, for example:
`openssl rand -hex 32` for TOKEN_ENCRYPTION_KEY and `openssl rand -hex 48` for STATE_SECRET.
Never put actual secrets in GitHub files, frontend code, screenshots, or this chat.

## 3. Register these exact OAuth callback URLs in each developer app

- TikTok: `https://YOUR-SERVICE.onrender.com/api/oauth/tiktok/callback`
- Google: `https://YOUR-SERVICE.onrender.com/api/oauth/youtube/callback`
- Meta: `https://YOUR-SERVICE.onrender.com/api/oauth/facebook/callback`

Replace the hostname with your real Render service URL. The redirect URI must match exactly in each developer console.

## 4. Configure product permissions

- TikTok: request the approved Login Kit / Display API scopes used by your app. TikTok must approve the relevant scopes and API products.
- Google: enable YouTube Data API v3 and configure the OAuth consent screen. Use the YouTube read-only scope; external apps may need Google verification.
- Meta: configure Facebook Login and request Page permissions such as `pages_show_list`, `pages_read_engagement`, and `read_insights` as required. Meta App Review / business verification may be required.

Only accounts and Page insights allowed by each platform's approved permissions will be returned. The API does not buy views, subscribers, followers, or generate artificial engagement.

## 5. Connect from the website

1. Open https://ngovibol.github.io/social-media-growth-booster/
2. In **Official account connections**, enter your Render service URL and tap **Save server URL**.
3. Tap **Refresh status**, then connect each platform.
4. Approve the official consent screen and return to the dashboard.

The current API returns channel-level YouTube statistics, TikTok profile statistics, and the list of Facebook Pages available to the authorized user. Availability varies with app review, scopes, account type, and platform API limits. It does not yet publish or schedule posts on the platforms.
