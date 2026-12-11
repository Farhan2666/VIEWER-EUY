# Viewer Euy — Web Alpha 0.5

Pixel-avatar livestream overlay simulator; no real TikTok LIVE connection yet.

## Try
Open the dashboard on Vercel, choose a username and simulated role, then generate events. The local overlay link (?overlay=1) synchronizes within the same browser profile. OBS has a separate browser context; use the optional cloud overlay only after configuring storage.

- 30 approved pixel avatars included as a low-resolution 180x44 PNG atlas (15 columns x 2 rows). Original 360x88 transparent atlas can be imported as an alternative.
- Optional nickname hidden by default, separate username, level displayed.
- Outfit unlock every ten levels (up to 30 milestone outfits in this alpha), gift unlock, gender and outfit commands. Outfit visuals are temporary recolors of the base sprites, not complete new costume designs.
- Join/chat/like/gift, dance, coins, big head and idle reactions.
- Independent avatar and chat permissions, configurable blocked words, gift reward threshold, XP cooldowns and recent event deduplication.
- TTS postponed and disabled even with old settings. No combat/inventory UI.
- Inactive avatars disappear after 3 minutes without an event. This is not proof that a viewer left.

## Optional cloud demo
Use a Redis REST store from Vercel Marketplace and configure environment variables directly in Vercel:
UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, VIEWER_EUY_ADMIN_KEY, VIEWER_EUY_OVERLAY_KEY.
The two access keys must be distinct, random, and at least 32 characters. Never commit them to GitHub. Connect from the dashboard with admin key; copy the read-only overlay URL with the other key. Keep overlay URLs private. The admin key lives in memory only. Existing cloud data replaces local state on connect. Explicitly sync the initial demo.
The API uses authenticated GET/POST and compare-and-set, returns a filtered overlay projection, and keeps the latest snapshot for 30 days after each write. This is a single-streamer demo, not multi-tenant production storage. The overlay polls every 3 seconds. No live TikTok roles/events are verified by this simulator. Cloud remains disabled if credentials are absent.

## Animation 0.4
- 16 procedural walk/tap/gift poses, 24 dance/coin/peek phases, 12 chat poses, and 8 idle poses. Walking cadence follows distance traveled, arm pieces rotate around shoulder pivots, and avatars pause their movement during reactions.
- All 30 base avatars share the procedural animation system; this is not a complete hand-drawn frame atlas, and directional art remains approximate.
- Free wandering in a shared compact area, with no isolated avatar cells. Avatars can approach, pass and overlap. Depth is ordered by vertical position.
- Only chat bubbles are packed into non-overlapping rectangles above avatars. New messages replace previous messages from the same viewer. Messages that cannot fit wait for a free space, expire after 30 seconds, and display for up to 6.5 seconds after placement. Connector lines render behind all bubbles.
- Explicit leave immediately clears the avatar and chat; subsequent non-join events are ignored until a new join. Timeout and leave are distinct. This remains simulator behavior until an authorized live adapter supplies real events.
- Dashboard includes a simultaneous 12-comment crowd test and adjustable bubble spacing.
- TTS remains disabled. Visual browser/OBS validation and individually drawn directional frames remain pending.

## Face renderer 0.5
- Restores the original 24-pixel-wide facial band from the approved 30-character atlas, with palette matching and correct transparency; the remaining body artwork still uses the existing low-resolution atlas normalized to 24x44.
- Each base has fixed eye and mouth coordinates. Cached expression frames modify only rows 18–24 and preserve the alpha mask, hair above the facial region and overall head silhouette. The normal face remains unchanged. All directions share one fixed head size and a shared torso pivot. Only the special peek reaction scales the head.
- Adds a full expression simulator, reset-to-default artwork control, and safeguards against painting unrelated imported sprites. Custom atlas files retain their original faces without automatic expressions.
- Rear view and profile art are still approximations, not separately hand-drawn sprite sheets. Browser/OBS animation quality still requires end-to-end validation.

## Tests
node --test engine.test.js motion.test.js faces.test.js

## Remaining
Authorized TikTok LIVE event provider, server-owned live ingestion, durable per-viewer database, robust deduplication, account isolation, actual browser/OBS visual tests, full costume sprite art, and production hardening. Do not infer individual watch duration from join events.
