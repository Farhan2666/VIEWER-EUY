# Viewer Euy Music Bridge 0.2.0 (experimental)
1. Install Viewer Euy Beta 11 and open its local dashboard. Enable song requests.
2. Open brave://extensions, enable Developer mode and Load unpacked from the installed app/brave-extension folder. If already installed, click Reload on the extension card.
3. Open one dedicated https://www.youtube.com/ tab, turn off autoplay, then create and paste the pairing code. Click Connect + analyze tab audio or control only.
4. Viewers comment `!play song title artist`. A temporary inactive YouTube search tab finds the first eligible normal video and closes; the playback tab stays separate. No API key needed. The dashboard also accepts a title or direct video link; `!skip` is host-only.
5. Search requires YouTube to load normally. If consent, search layout changes or unavailable videos cause failure, try another title or a direct link. The optional API key is a fallback for older extensions. No ads are skipped, no audio is recorded, no audio is uploaded. Only use tracks you are authorized to broadcast.
6. If capture is lost after navigation, reconnect in the dedicated YouTube tab. Re-pair after server restart. Real Brave browser search, playback, automatic end detection, and capture continuity remain experimental.
