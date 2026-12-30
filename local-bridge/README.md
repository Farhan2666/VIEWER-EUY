# Viewer Euy Local beta (free connector experiment)

This is an alternative local mode, separate from the hosted account beta. It does not require a paid Viewer Euy server, a TikTok password, cookie, or manually supplied API key.

Requirements: Windows/macOS/Linux, Node.js 22 or newer, npm, and internet access. The pinned TikTok-Live-Connector dependency is unofficial; signing still uses its upstream signing service, which may impose quotas or require a key. Actual TikTok LIVE has not been verified. Do not enter TikTok login credentials or session cookies.

1. Download or clone the release/local-0.9-beta.23 branch of Viewer Euy.
2. Open a terminal inside the local-bridge directory.
3. Run npm install --ignore-scripts, then npm start.
4. Open http://127.0.0.1:17851/ in your browser.
5. Enter your own currently live TikTok username and click Hubungkan LIVE.
6. Copy the overlay URL into OBS Browser Source or TikTok LIVE Studio Link source: http://127.0.0.1:17851/?overlay=1&local=1#tiktok.studio
7. Keep the terminal and dashboard open. Disconnect before changing creator.

The loopback bridge stores confirmed progress in the sibling data directory (`Viewer Euy.data` on Windows). The browser holds a recovery draft for interrupted edits. Keep the same port and browser for local preferences. Use the shutdown button and wait for confirmation before closing the browser. Back up the data directory before upgrades or downgrades.

One dashboard controls the bridge at a time. Extra tabs monitor the overlay and cannot send commands. Confirming takeover disconnects the old session. When a tab stops renewing its lease, another tab can claim control after two minutes. Keep the bridge on loopback. This local mode does not sync to Supabase.

Local progress includes followers, friends, the host, profiles with manually edited progress or raid rewards, and demo data. Ordinary guests are temporary. The 1,000-profile working set can rotate older entries to an inactive archive. Search the viewer manager to edit archived profiles. The 16,384-event queue is read in pages of 250. If the cursor falls behind the oldest available event, the dashboard reports the loss.

If the connector rejects the connection, verify the streamer is live, the dependency installed successfully, and upstream signing availability. Do not attempt to bypass provider limits. Reconnect manually after disconnection. The local demo can be tested without a live stream using http://127.0.0.1:17851/?overlay=1&test=1&local=1 (not real LIVE).

Run `npm test` inside local-bridge for connector and HTTP tests. These tests use simulated events. Real TikTok LIVE and Brave checks still require a streaming setup.

## Local 0.9 Beta 3 animation upgrade (development)
- Presentation-only action queue: consecutive chat/likes coalesce, priority reactions can interrupt lower-priority actions, and at most three recent distinct reactions wait. Snapshot polling may still coalesce events before rendering.
- Chat and likes no longer stop walking. Blended poses, independent foot lift/stride, braking and direction hysteresis reduce abrupt movement. Built-in avatars use articulated original-palette arms, torso, legs and head; custom atlases retain their legacy rendering.
- Original character identities, outfits, XP, follower storage, connector and overlay protocol stay unchanged. This is an articulated procedural renderer, not a hand-drawn directional sprite sheet. Actual LIVE Studio visual and performance verification remains pending.
