# Viewer Euy · Beta 23

Viewer Euy menampilkan penonton TikTok LIVE sebagai avatar pixel di overlay. Versi ini adalah kandidat pengujian Windows x64 dan dashboard web.

## Mulai di Windows

1. Lihat [rilis Windows](https://github.com/Farhan2666/VIEWER-EUY/releases) untuk paket yang sudah diterbitkan. Build uji Beta 23 tersedia di bagian **Artifacts** pada [proses Windows yang berhasil](https://github.com/Farhan2666/VIEWER-EUY/actions/workflows/windows-installer-beta22.yml?query=branch%3Arelease%2Flocal-0.9-beta.23). Nama file workflow dipertahankan agar tautan lama tetap berfungsi.
2. Matikan server dari dashboard dan tunggu konfirmasi. Cadangkan folder `Viewer Euy.data` sebelum memperbarui atau kembali ke versi lama. Versi lama belum mengenali arsip profil Beta 23.
3. Ekstrak `Viewer-Euy-Windows-x64-beta23.zip`, buka folder `Viewer Euy`, jalankan `Instal Viewer Euy.cmd`, lalu buka pintasan Viewer Euy. Gunakan **Salin link TikTok LIVE Studio** untuk menambahkan sumber Link di Studio.
4. Biarkan dashboard utama terbuka. Tab lokal berikutnya bisa memantau tampilan. Pemindahan kendali memerlukan konfirmasi dan menghentikan koneksi tab lama.

## Perubahan Beta 23

- Dashboard mengirim perubahan profil sejak penyimpanan terakhir. Saat dimatikan dari dashboard, server menunggu konfirmasi penyimpanan ke disk. Salinan `progress.json.bak` menyimpan versi sebelumnya.
- Maksimal 1.000 profil berada di daftar kerja lokal. Profil lain masuk arsip dan kembali dengan progresnya saat penonton datang lagi. Pencarian daftar penonton mencakup arsip dan menampilkan 50 baris per halaman.
- Gift dengan ID yang sama dikenali meski diselingi banyak like. Status LIVE memperlihatkan jumlah event yang terlewat jika antrean penuh.
- Paket avatar terpilih tetap aktif setelah dashboard dibuka kembali. Notifikasi update memeriksa nomor revisi dan ketersediaan ZIP di rilis GitHub. Pemasangan tetap manual.

## Pengembangan

Ikuti [panduan bridge lokal](local-bridge/README.md) atau buka [demo web](https://viewer-euy.vercel.app/?demo=1). Dari root repo lengkap, gunakan Node.js 22 dan jalankan `node --test`. Build Windows juga memeriksa aset, dashboard dengan koneksi simulasi, pemasangan baru, dan peningkatan versi. Lihat [checkpoint](PROGRESS.md) untuk batas pengujian.

## Riwayat pengembangan

Bagian berikut mencatat versi terdahulu. Gunakan petunjuk di atas untuk build saat ini.

## Beta 19 — gift visual refinement

Ten distinct 3.6-second authored gift choreography tracks now drive elbows, grounded foot travel, head follow-through and airborne motion using the same body pose channels as the avatar rig. Each effect has original outlined pixel glyphs, anticipation/impact/release timing, body-anchored primary emblems and separate back/front passes. Busy overlays retain their bounded gift effects budget. Gift accounting, XP, trigger deduplication and wardrobe IDs are unchanged. The native rig is also enabled for hosted standard avatars when the source atlas is available; generated fallback sheets remain local-only. Open `gift-preview.html` on a candidate deployment or local server for a 30-avatar isolated animated gallery. No data or gifts are sent. Artwork is still native procedural/rig-based on the original atlas, not 30 newly hand-drawn characters or a RAEA render.

## Beta 19 — shared animation asset upgrade for the original 30 avatars

Preserves all 30 original character identities, cosmetics, wardrobe IDs and progression. The native local renderer has improved alternating foot contact and stride, overlapping articulated elbows and shoulders, planted-foot compensation, head follow-through, eight projected movement headings with hysteresis, and distinct half-beat accents for all ten club dance routines. Non-music dance reactions use the same choreography pack. Original custom atlas and power fallback paths remain available.

Build generates 126 transparent PNG sheets, 1,044 frame cells per original avatar (31,320 avatar frame cells total), including eight 24-frame walk rows; six existing boss packs remain. These are generated from the original roster, not individually redrawn true directional sprites. Diagonal and rear views are projected/approximated. Runtime uses the shared native layered rig for standard costumes; the generated sheets are fallback assets. Frame counts do not imply every cell is unique. The build verifies alpha, nonempty cells, multiple distinct walk/dance poses and regression tests. CI also creates a 30-character contact sheet plus walk and dance GIFs from the actual generated fallback PNGs (not a capture of the live canvas renderer). Windows candidate is a CI artifact, not a published release. Real LIVE visual quality, outfit seams, FPS and hardware performance still need manual inspection. Beta 18 remains unchanged for rollback.


## Beta 17 — keep the original avatars, redraw the earned outfits

Based on Beta 15, not Beta 16. The original 30-character roster, base avatar artwork, boss sprites, avatar IDs, XP rules, and Beta 15 club movement remain unchanged. New authored transparent garment art for existing outfit IDs 30–34 and 60: leather adventurer, ranger, streetwear, royal guard, legendary and gift exclusive. Each has male/female and front/back layers (24 PNG cells). Head area rows 0–30 of each layer are fully transparent. The local shared rig draws the garment with animated limbs and cape; the existing power/custom-atlas fallback remains unchanged. The local wardrobe gallery uses the same rig and includes both gift previews. Real LIVE visual quality and performance require manual testing.

[Actual outfit contact sheet (original character in first column)](assets/wardrobe-v17-preview.png) · [Beta 17 build](https://github.com/Farhan2666/VIEWER-EUY/actions/workflows/windows-installer-beta17.yml) · [Beta 15 rollback](https://github.com/Farhan2666/VIEWER-EUY/releases/tag/v0.9.0-local-beta.15).

## Beta 15 — animation and wardrobe overhaul

Club dance is opt-in; older settings migrate to disabled while preserving songs and queue. Locked beat, Rooftop Club, alternating approach/dance/social phases, 18 dance slots, independent foot travel, and manual demo counts of 10/30/50/100. The shared procedural high-resolution rig animates base outfits, level costumes, accessories and gift outfits; imported atlas and power effects retain compatibility. Raid slots scale to overlay count; no XP rules or viewer IDs change. Art is still derived from the existing roster, not independently hand-drawn. Real LIVE, video quality and performance require manual testing.


## Beta 14 — World Boss Raid and sprite remake (experimental)

Local Windows dashboard: World Boss Raid & Sprite Remake. Enable raid, connect TikTok LIVE, spawn manually or set automatic interval. Tap packets with stable event IDs count toward damage and rank; no gift advantage. Boss escapes without a first hit (15s), or when activity stops (20s), and times out at 150s by default. Clear rewards rank 1–3 500/350/250 XP, ranks 4–10 100 XP, others 25 XP; timeout awards 25 XP, escape/cancel awards none. XP persists for rewarded guests as well as followers. Participants capped at 200 and viewer storage at existing 1000. Dashboard owns event lifecycle; closing or restarting cancels the transient raid. Counterattacks are visual only. Separate isolated demo windows for battle and no-hit escape.

Build generates 126 transparent PNG sheets using tools/build_sprites.py and assets/roster-30.png: 30 avatars × 948 generated frames and 6 bosses. Frames use raster deformation and posed weapon overlays; side/back angles are approximations, not independently drawn. Runtime uses full-frame images with bounded lazy cache. Standard base outfits use remake; custom atlas, unlocked costumes and power effects retain classic renderer. This avoids overwriting existing cosmetics or IDs. Use sprite toggle for rollback. Visual quality, frame rate, true TikTok delivery and Studio capture still require manual validation. Hosted web uses classic renderer until sprite assets are deployed.



Interactive pixel-avatar livestream overlay for TikTok LIVE, with a local Windows application and an experimental hosted web version.

## Beta 13 — ten dance choreographies and gift priority

Music & Rooftop Club offers ten distinct eight-beat pose cycles (Side Shuffle, Disco Point, Robot Pop, Hip Hop Bounce, Double Step, Arm Wave, Heel Toe, Club Jump, Cross Groove, Freestyle). Automatic mode rotates each viewer's style every 16 beats; manual mode selects one style. The clock follows detected beat phase with bounded corrections and interpolates joint poses; existing avatar artwork is unchanged. **Uji dance** and **Uji dance + gift** open isolated, labeled demo overlays using a synthetic beat and simulated connector-format gifts. They do not modify LIVE data or the music queue. Gifts take priority over dance and host gathering for the recipient; busy scenes use detailed particles for the most recent gifts and a lightweight sparkle fallback for others. Actual TikTok LIVE delivery, real audio beat accuracy and visual FPS remain subject to manual validation.

## Beta 12 — independent playlist overlay

On the local dashboard, open Music & Rooftop Club, enable music, choose the number of upcoming tracks (0, 1, 3, or 5), and click **Salin link playlist**. Add that URL as a separate Link source in TikTok LIVE Studio or Browser Source in OBS. The default local URL is `http://127.0.0.1:17851/playlist.html?rows=3`; use the copied URL if your port differs. Start with a 420 × 320 px source for three tracks; use a taller source for five. The overlay is read-only, transparent outside its compact dark panel, and has no avatar canvas or audio output. It updates from the same local music queue approximately once per second, displays the requester and actual player state, and hides when music is disabled or the server is unavailable. **Preview contoh** opens explicitly labeled sample data without changing the live queue. The old Now playing text is removed from the avatar overlay; beat-driven poses, club lighting and host messages remain. Browser/Studio appearance still requires manual validation.

## Beta 11 — simpler song requests

Enable music and pair Music Bridge 0.2.0. Viewers use `!play title artist`; no link or API key required. Brave opens a temporary inactive YouTube search tab and queues the first eligible video, without interrupting the current track. Host can use `!skip`. Search may fail if YouTube changes its page or requires consent; try a more specific title or enter a link manually. Beta 11 real-browser validation is still required.

## Windows desktop · catatan versi lama

- Extract the ZIP, run `Instal Viewer Euy.cmd`, and open the installed Viewer Euy shortcut. Keep the existing `Viewer Euy.data` directory when upgrading; back it up before installing or rolling back.
- Highlights: local LIVE bridge, living pixel worlds, ten gift animations, anime energy commands, host gatherings, editable viewer levels, durable local progress, experimental music requests, Rooftop Club and beat-driven avatar poses.
- The Beta 12 source and historical release branches are retained. Windows packaging and regression checks passed for the released commit; real LIVE playback, Brave capture, and streamer hardware FPS still require manual validation.

## Hosted web edition

- [Web app](https://viewer-euy.vercel.app/) · [Demo without login](https://viewer-euy.vercel.app/?demo=1).
- The hosted deployment can differ from a development branch. Account login requires the server configuration and account schema; music requests, local progress storage and the local LIVE bridge require the Windows/local runtime.
- Do not enter primary TikTok credentials. Hosted LIVE integration uses scoped Euler Stream credentials and remains experimental.

## Historical web Alpha 0.8.1 documentation

The following sections retain the older web setup, simulator instructions and development notes. Some historical limitations predate the 0.9 account and local-runtime features; they are not a complete description of Beta 12.

## LIVE Studio beta (0.8)
1. Visual-only Studio test: add https://viewer-euy.vercel.app/?overlay=1&test=1 as a Link source. It runs a self-contained isolated simulator with party and chat; it is not real LIVE activity and does not persist data.
2. For actual events, obtain a short-lived WebSocket JWT restricted to your own authorized creator and one connection from Euler Stream. Docs: https://www.eulerstream.com/docs/api/authentication/jwt . Provider quota/cost and terms apply. Never enter a primary API key, TikTok password, or session cookie.
3. Enter creator username and JWT on the dashboard. Connect LIVE in dashboard for preview, or use Copy private LIVE Studio link and paste that link into Studio. Do not run both connections unless permitted by your provider quota.
4. Direct Studio mode receives events from the provider without cloud storage and stores progress in that embedded browser, not the dashboard. The private URL fragment contains the scoped JWT, may be saved by Studio, and must not be shared. Recreate the link when the token expires or settings change. No primary credential is stored in the app database.
5. For synchronized dashboard and Studio, configure Supabase as below, connect the dashboard to cloud first, then connect LIVE in dashboard and use the existing read-only cloud overlay link. The current cloud transport is 3-second polling, not WebSocket. Sustained events use a bounded flush timer.
6. Adapter normalizes supported chat, likes, join, follow, share, and gift frames. Final gift streaks are counted once by group/message ID, with conservative rejection of incomplete gifts; provider diamond value is used as the game gift-value metric, not verified billing. Follower/moderator roles depend on actual provider fields. Choose All if unknown roles should display. Inactivity is not proof of leaving; synthetic presence is disabled, watch XP is not inferred. TTS remains off.
7. Reconnect uses bounded backoff and stops on terminal auth/stream-end codes. If a socket takes more than 15 seconds to open, the dashboard or direct Studio overlay reports the timeout and retries. An open socket can wait for events without reconnecting. The dashboard counts accepted events separately. Provider fixtures and mock socket tests passed; no actual authorized live stream or embedded Studio browser has been exercised.

## Try
Open the dashboard on Vercel, choose a username and simulated role, then generate events. The local overlay link (?overlay=1) synchronizes within the same browser profile. OBS has a separate browser context; use the optional cloud overlay only after configuring storage.

- 30 approved pixel avatars included as a low-resolution 180x44 PNG atlas (15 columns x 2 rows). Original 360x88 transparent atlas can be imported as an alternative.
- Optional nickname hidden by default, separate username, level displayed.
- Outfit unlock every ten levels (up to 30 milestone outfits in this alpha), gift unlock, gender and outfit commands. Outfit visuals are temporary recolors of the base sprites, not complete new costume designs.
- Join/chat/like/gift, dance, coins, big head and idle reactions.
- Independent avatar and chat permissions, configurable blocked words, gift reward threshold, XP cooldowns and recent event deduplication.
- TTS postponed and disabled even with old settings. No combat/inventory UI.
- Inactive avatars disappear after 3 minutes without an event. This is not proof that a viewer left.

## Supabase cloud storage beta
Use a new dedicated Supabase project. Execute supabase/setup.sql in its SQL editor, then verify RLS=true, anon_read=false, authenticated_write=false, server_write=true. No public policies or public write access. Preferred deployment: SUPABASE_URL and VIEWER_EUY_BRIDGE_KEY use the dedicated viewer-room Edge Function (the deployed function has a SHA-256 digest of the bridge token, not the raw token). Alternatively use SUPABASE_SECRET_KEY for direct REST. Set VIEWER_EUY_ADMIN_KEY and VIEWER_EUY_OVERLAY_KEY to distinct random strings of at least 32 characters. The Vercel dashboard exposes the admin key only to authorized project operators; users enter it in the app, never a Supabase service key. After connecting as admin, Copy LIVE Studio link requests the read-only key from the authenticated server. Never commit them or use NEXT_PUBLIC_ prefixes. Redeploy and check /api/room?health=1, then connect from the dashboard and test an actual write and read-only overlay. Health reports both configuration and a successful backend database read, without returning room data.
The storage layer persists a single room JSON snapshot with optimistic version matching; progression and settings do not expire after 30 days. This is intentionally compatible with the current engine, not yet a normalized multi-tenant schema. Only backend service access is allowed. The overlay still polls every three seconds. Supabase Realtime and account login are not implemented in this stage. Use one authoritative writing dashboard. Existing Redis storage, if present, is not automatically migrated. The dedicated Singapore project and Edge Function are provisioned separately; confirm the deployment health and actual client write. The streamer dashboard must stay open while receiving LIVE events.

## Animation 0.4
- 32 keyframes for walking, likes and gifts, 48 for dancing, coins and peek, 24 for chat, and 16 for idle. The renderer interpolates between keyframes at the same animation speed. Walking cadence follows distance traveled, arm pieces rotate around shoulder pivots, and avatars pause their movement during reactions.
- All 30 base avatars share the procedural animation system; this is not a complete hand-drawn frame atlas, and directional art remains approximate.
- Free wandering in a shared compact area, with no isolated avatar cells. Avatars can approach, pass and overlap. Depth is ordered by vertical position.
- Idle avatars sometimes take wider walks. Two idle neighbors can briefly wave and laugh together. LIVE reactions and gift parties take priority. The gestures do not generate chat messages or affect XP.
- Only chat bubbles are packed into non-overlapping rectangles above avatars. New messages replace previous messages from the same viewer. Messages that cannot fit wait for a free space, expire after 30 seconds, and display for up to 6.5 seconds after placement. Connector lines render behind all bubbles.
- Explicit leave immediately clears the avatar and chat; subsequent non-join events are ignored until a new join. Timeout and leave are distinct. This remains simulator behavior until an authorized live adapter supplies real events.
- Dashboard includes a simultaneous 12-comment crowd test and adjustable bubble spacing.
- TTS remains disabled. Visual browser/OBS validation and individually drawn directional frames remain pending.

## Face renderer 0.5
- Restores the original 24-pixel-wide facial band from the approved 30-character atlas, with palette matching and correct transparency; the remaining body artwork still uses the existing low-resolution atlas normalized to 24x44.
- Each base has fixed eye and mouth coordinates. Cached expression frames modify only rows 18–24 and preserve the alpha mask, hair above the facial region and overall head silhouette. The normal face remains unchanged. All directions share one fixed head size and a shared torso pivot. Only the special peek reaction scales the head.
- Adds a full expression simulator, reset-to-default artwork control, and safeguards against painting unrelated imported sprites. Custom atlas files retain their original faces without automatic expressions.
- Rear view and profile art are still approximations, not separately hand-drawn sprite sheets. Browser/OBS animation quality still requires end-to-end validation.

## Wardrobe and sprite integrity 0.6
- Repairs enclosed transparent holes and small cracks in the native 24x44 tile while leaving the outside and shoe gaps transparent. Native face band is composited without first clearing the underlying sprite. Torso/legs overlap to reduce visible seams. This is a procedural repair, not a replacement with hand-drawn sprites.
- Five new milestone costume templates (levels 10, 20, 30, 40, 50), plus gift costume. Base identities retained; levels above 50 retain progress but reuse the level-50 visual tier. Costume art is built from pixel overlays, not the generated concept sheet.
- Fifty accessory variants (10 families, 5 colors), one unlock per level through 50. Automatic, manual and off settings; !accessory [1–50|auto|off], !wave, !jump. A gender change keeps unlocked milestone outfits.
- Independent male/female outfit gallery, 12-viewer level simulator, viewer search, and hide-all-demo control. Cloud projection carries accessory selection.
- TTS remains disabled. No actual TikTok LIVE/OBS integration validation or complete hand-drawn directional art yet.

## Gift Party and sprite integrity 0.7
- Stronger opaque head/torso core repair for built-in artwork. Contiguous upper sprite rendering removes most head/torso slicing seams. Exterior overlay remains transparent. Custom atlas uses conservative hole repair. This is procedural repair, not a complete replacement of all source art.
- Eligible visible avatars gather around a gift sender and celebrate together; small/medium/big default thresholds are 1/100/1000 coins. Duration defaults to 4.5/7/10 seconds; repeated gifts from the same host can extend the event up to 18 seconds. A new host replaces the active celebration. Leave cancels the host's party and removes departed participants. No fake viewer activity or additional XP for gift combos.
- Adjustable minimum party/big-party coins, participant count, confetti, balloons, spotlight, combo display, soft disco lighting and level titles. Party can be stopped manually. Big gift test is simulated. All particles are generated deterministically, bounded to 90 confetti and 9 balloons; chat bubbles render last.
- New commands: !cheer, !clap, !spin, !sit, !sleep, !panic. Idle rest poses and dual-arm gestures. Optional familiarity based on co-attendance on distinct days (not proof of real friendship); disabled by default, bounded per viewer, deleted when switched off.
- Cloud read-only projection includes filtered active party and appearance settings. Real-stream verification, actual Supabase setup and visual OBS/browser verification are still pending. TTS remains disabled.

## Natural idle spacing 0.7.1
- Soft crowd-aware destination selection, adaptive compact activity area, and nearby alternate destinations. No fixed lanes, hard collisions, forced separation or avatar culling. Avatars can still pass or overlap temporarily.
- Avatar idle spacing slider: 0 restores free wandering, 55 is balanced (default), 100 is wider when space permits. Separate from chat bubble gap. Party participants are exempt from crowd spacing while celebrating and resume wandering with staggered delays afterward.
- Regression simulations compare crowding across 8 and 24 avatars and mobile viewport sizes. Real browser/OBS visual validation remains pending.

## Tests
node --test engine.test.js motion.test.js faces.test.js wardrobe.test.js party.test.js live.test.js room-store.test.js

## Remaining
Authorized TikTok LIVE event provider, server-owned live ingestion, durable per-viewer database, robust deduplication, account isolation, actual browser/OBS visual tests, full costume sprite art, and production hardening. Do not infer individual watch duration from join events.

## Local 0.9 Beta 6 — Living World

Three original pixel maps: fountain park, oil-palm forest, and red/blue crystal battlefield. Auto mode rotates the three worlds; classic themes remain manual choices. Cached tile scenery, collision-safe waypoint routes, animated water and foliage, depth-ordered objects, time and weather. Original avatar art and LIVE state format unchanged. Light mode anchors the map at the bottom; full mode centers it. Ground/transparent modes retain their original behavior. Stop Server on the localhost dashboard saves the follower snapshot in the same browser/port before requesting shutdown. Reopen via the desktop shortcut. LIVE Studio visuals and FPS require testing on streamer hardware.

## Local 0.9 Beta 7 — Gift animation

Ten original gift reactions (Rose Bloom, Heart Shower, Happy Jump, Groove Dance, Coin Rain, Star Blessing, Magic Orbit, Pixel Fireworks, Crystal Aura, Royal Finale) with interpolated 60-keyframe tracks and capped particles. Choose a fixed mode or rotate automatically, or test each visual in the dashboard without gift XP. Streak previews and incomplete gift metadata show a reaction without awarding XP or inventing value; identified final gift messages remain deduplicated. Non-follower gift senders may appear temporarily (opt-out in settings); local snapshots still only keep followers. Local bridge reports raw/final/preview/ignored gift counts. Existing maps, avatars, port and progression format retained. Installer overlays all runtime source modules onto the verified base package. Actual live payloads, TikTok Studio rendering and hardware FPS still require real-stream validation.

## Local 0.9 Beta 8 — Anime energy commands

`!ssj`, `!supersaiyan`, `!supersaiya`: 6.4-second gold transformation, eased charge and aura flare, temporary gold palette for built-in hair and animated sparks. `!kamehameha`, `!kameha`: 5.4-second charging orb, directional blue-white energy beam, and recovery. Chaining a beam during transformation keeps the golden aura. `!normal` cancels. Commands require avatar visibility, have a 12-second per-command cooldown and 1.8-second shared cooldown, and do not award gift value or cause damage. Effects are bounded by renderer quality; gift poses take precedence. Original custom atlas is not recolored. Toggle the feature and test in the dashboard. Windows installer retries transient directory locks and waits for the old process to exit. The full Beta 7 gift system and all three maps remain. Visual quality, real TikTok event payloads and live hardware FPS still require manual validation.

### Local Beta 9: host announcements and progress
Host identity is matched to the connected TikTok username; an ordinary host comment starts a 12-second gathering of visible avatars. Host rendering bypasses follower permissions, and can be toggled in the dashboard. Viewer Manager can set levels 1–10000 locally, changing XP to the selected level. Persisted progress is written atomically to `Viewer Euy.data/progress.json` alongside the installation, independent of browser and port; a backup retains the previous startup snapshot. First migration from older releases requires the old browser profile and port; previously deleted progress cannot be reconstructed automatically. Real TikTok event delivery and visual quality still require a live test.

### Local Beta 10 — Rooftop Club and music (experimental)
Enable Music in the local dashboard. Install `app/brave-extension` as an unpacked extension in Brave, pair a dedicated YouTube tab, then allow tab audio capture or use control-only mode. Direct video links work without a key; title searches require a user-provided YouTube Data API key (memory only). Requests `!song`, `!sr` and optional `!artist` share a bounded queue; host `!skip` controls it. Existing avatar commands are reserved. Beat frames are separate from viewer progress; music preferences and queue are stored in `Viewer Euy.data/music.json`. No audio recordings or ad skipping. The Rooftop map is selectable manually, with optional automatic switch during playback. The visual effect uses gentle lighting, shared beat analysis and ten deterministic pose variations, and yields to host announcements/gift/power actions. Actual Brave playback and capture continuity remain experimental; use manual Skip if necessary. Only broadcast music you have permission to use. See `brave-extension/README.md`.

## Beta 20 candidate — raid, navigation and world art

Seven authored combat clips (attack, combo, jump attack, hurt, dodge, victory and cheer), original runtime pixel art for all six bosses with distinct telegraphed effects, and direction-aware strikes. Predictive right-side passing with sticky detours is used for normal and living-world locomotion; static map obstacles remain authoritative. Garden, palm plantation, battlefield and rooftop use finer ground clusters, shaded paving/water, detailed props and animated accents; original map graph and avatar progression are unchanged. Runtime boss art works without the CI-generated sheets, in both web and Windows. Native canvas artwork, not hand-drawn high-resolution game assets or a verified RAEA render. Candidate only until browser visual QA and tests pass.

## Beta 21 — raid combat rules (candidate)

Each original avatar keeps a stable sword, bow or magic class (10 per class). Eligible avatars enter a raid with 100 temporary HP. Boss counterattacks resolve once at each authoritative impact time; recent tappers guard (8 damage) and heal with taps, while passive players take 50–60 damage and can faint. A new accepted tap revives a downed avatar at 50 HP and still applies its original tap damage. Raid health is separate from XP, levels, unlocks and rewards. Existing tap deduplication and winner ranking remain intact. Old snapshots without combat state remain accepted.

Beta 21 presentation: stable melee/front, bow/left rear and magic/right rear slots; actual walk-in before a sword swing, authored bow/cast body poses and aimed projectiles, raid-only HP bar, faint rotation, and tap-triggered get-up. Both account dashboards and the local dashboard expose raid controls; web LIVE still needs its configured provider. Test the isolated preview with `?overlay=1&test=1&raidPreview=fight`. Authoritative boss HP still decrements when a tap is accepted; animation follows it without counting damage twice.

## Beta 21 ML 2

67 hero pixel dengan 1.035 klip. Mode Hero Pixel ML dapat diaktifkan pada dashboard lokal, akun, dan demo. `!hero <nama>`, `!hero auto`, dan `!hero classic` tersedia ketika mode aktif; pilihan dan XP tersimpan. Gunakan galeri hero atau uji raid untuk menguji kelima grup. Serangan memakai kelas melee, bow, magic dan aturan raid Viewer Euy (bukan damage skill ML asli).

Installer tetap memakai port default 17851 dan folder data lama. Jalankan `node --test` dan `python3 tools/verify_ml_pages.py`. Pengujian LIVE fisik dan instalasi Windows harus dilakukan pada perangkat.
