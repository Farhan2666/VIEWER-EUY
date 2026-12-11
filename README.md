# Viewer Euy — Web Alpha

A browser-only simulator of a transparent pixel-avatar livestream overlay. No real TikTok connection yet.

## Run
Serve the root with a static HTTP server, or import the GitHub repository into Vercel using framework Other. Open the dashboard, select a simulated username and role, then generate events. The overlay link (?overlay=1) works in another tab of the same browser profile. OBS has its own browser context and is not synchronized by this local demo.

## Appearance
- Optional editable avatar nickname, hidden by default.
- Separate TikTok username, visible by default.
- Persistent local level and outfit unlocks keyed by viewer ID.
- Outfit every 10 levels, up to level 300 in this alpha; additional gift outfit.
- No combat or inventory UI.
- Avatar, chat bubble and TTS permission gates are independent.
- TTS uses browser speech synthesis. Voice availability and autoplay are browser-dependent.
- Approved 30-character atlas: transparent PNG, 360x88, 15 columns x 2 rows of 24x44. Import through dashboard. Renderer has temporary fallback artwork; upgraded outfits and motion still need final assets.

## Tests
Run node --test engine.test.js.

## Production blockers
An authorized TikTok event adapter, persistent database, streamer authentication, independent overlay synchronization, server-side event validation and deduplication, moderation, and verified watch time. Do not trust simulated roles, watch time or events as actual TikTok data. This is a demo, not a production streaming service.
