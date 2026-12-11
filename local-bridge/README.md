# Viewer Euy Local beta (free connector experiment)

This is an alternative local mode, separate from the hosted account beta. It does not require a paid Viewer Euy server, a TikTok password, cookie, or manually supplied API key.

Requirements: Windows/macOS/Linux, Node.js 22 or newer, npm, and internet access. The pinned TikTok-Live-Connector dependency is unofficial; signing still uses its upstream signing service, which may impose quotas or require a key. Actual TikTok LIVE has not been verified. Do not enter TikTok login credentials or session cookies.

1. Download or clone the feat/account-onboarding-09 branch of Viewer Euy.
2. Open a terminal inside the local-bridge directory.
3. Run npm install --ignore-scripts, then npm start.
4. Open http://127.0.0.1:17851/ in your browser.
5. Enter your own currently live TikTok username and click Hubungkan LIVE.
6. Copy the overlay URL into OBS Browser Source or TikTok LIVE Studio Link source: http://127.0.0.1:17851/?overlay=1&local=1#key=local
7. Keep the terminal and dashboard open. Disconnect before changing creator.

Local mode keeps dashboard progress in the same browser's localStorage and shares the projected snapshot with the local overlay. It does not use Supabase accounts or sync to the public Vercel website. Only use the loopback address on the same computer; never expose this server to the internet. One connection per bridge. Overlay polling is approximately 300 ms in healthy conditions plus write batching; not a measured end-to-end latency.

Local progress is saved only for LIVE viewers identified as following the streamer. If avatar permissions admit other viewers, up to 24 guest avatars are kept during the current session and excluded from saved progress. Old non-follower character records are excluded when loading and resaving local progress. Demo data is unaffected.

If the connector rejects the connection, verify the streamer is live, the dependency installed successfully, and upstream signing availability. Do not attempt to bypass provider limits. Reconnect manually after disconnection. The local demo can be tested without a live stream using http://127.0.0.1:17851/?overlay=1&test=1&local=1 (not real LIVE).

Tests: npm test in local-bridge (mock connector only). Dependency lockfile and browser/real-live verification remain pending.

## Local 0.9 Beta 3 animation upgrade (development)
- Presentation-only action queue: consecutive chat/likes coalesce, priority reactions can interrupt lower-priority actions, and at most three recent distinct reactions wait. Snapshot polling may still coalesce events before rendering.
- Chat and likes no longer stop walking. Blended poses, independent foot lift/stride, braking and direction hysteresis reduce abrupt movement. Built-in avatars use articulated original-palette arms, torso, legs and head; custom atlases retain their legacy rendering.
- Original character identities, outfits, XP, follower storage, connector and overlay protocol stay unchanged. This is an articulated procedural renderer, not a hand-drawn directional sprite sheet. Actual LIVE Studio visual and performance verification remains pending.
