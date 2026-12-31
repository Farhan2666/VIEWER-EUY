# Viewer Euy · Beta 23 · 30 Desember 2026

Cabang `release/local-0.9-beta.23` dari [b2e1b12](https://github.com/Farhan2666/VIEWER-EUY/commit/b2e1b1211ae4ef996f8a8fd7a180bc20933b6345). Kandidat uji, belum menjadi rilis publik.

- Satu dashboard lokal mengendalikan koneksi. Tab tambahan memantau overlay. Ambil alih hanya setelah konfirmasi.
- `room-sync.js` mengirim perubahan, menangani balasan yang hilang dan menunggu penyimpanan terakhir. Bridge memverifikasi versi sebelum shutdown dan memperbarui cadangan setiap kali menyimpan.
- Arsip profil lokal menjaga XP saat daftar kerja mencapai 1.000. Daftar penonton mencari di arsip. Profil tamu biasa hanya ada di memori selama sesi.
- Riwayat gift dipisahkan dari like dan chat. Antrean LIVE melaporkan event terlewat. Pilihan paket avatar dan pemeriksaan revisi update sudah diperbaiki.
- Sebanyak 193 tes Node lulus secara lokal tanpa tujuh tes yang memerlukan salinan aset lengkap. Pemeriksaan terpisah mencakup 450 header PNG Naruto dan batas 478.376 frame. Jalankan `node --test` di checkout lengkap untuk semua tes. Lihat hasil build Windows pada commit terakhir cabang ini.
- [Build awal](https://github.com/Farhan2666/VIEWER-EUY/actions/runs/52695447394) lulus 199 tes, simulasi dua tab di Edge, instalasi baru dan upgrade Windows. Revisi berikutnya menyamakan label installer dan halaman, menambahkan tes pemulihan saat penyimpanan gagal dan mengunggah ZIP secara langsung.
- Uji ulang 300 profil × 106 chat menurunkan data kiriman awal dari 1.001.655 menjadi 175.530 byte. Perubahan satu level terkirim dalam 1.697 byte. Level 73 dan semua 300 profil terbaca kembali setelah shutdown. Simulasi 1.500 profil juga memulihkan level dari arsip.
- Ikuti [PR #1](https://github.com/Farhan2666/VIEWER-EUY/pull/1) untuk hasil CI terbaru dan status penggabungan.
- Berikutnya, periksa LIVE asli, pemasangan di PC streamer, pemutaran melalui Brave, dan tampilan Android fisik. Simulasi hanya menggunakan konektor tiruan. Jangan memasukkan data pengguna atau kredensial ke installer. Jangan menimpa arsip dengan versi lama tanpa cadangan.

## Stream Deck · 31 Desember 2026

- Sinkronisasi Beta 23 dari instalasi Windows. Panel, overlay, dan server lokal memakai pengaturan Mulai dan Selesai. Nilai Selesai 0 berarti sampai akhir. Reset Penuh mengembalikan sumber asli.
- FFmpeg di PATH membuat salinan potongan video. Pada Windows encoder yang dipakai adalah h264_mf. Tanpa salinan, overlay Beta 23 memakai batas waktu pada media asli.
- Tes lokal mencakup 39 kasus Node, termasuk pemicu, reset, dan pemilihan sumber overlay. Uji FFmpeg pada video 4 detik menghasilkan potongan 2,2 detik untuk rentang 1,6–3,8 dan membiarkan sumber asli utuh.
- Pengujian overlay dilakukan terpisah. Untuk verifikasi siaran, muat ulang sumber Stream Deck di TikTok LIVE Studio dan cek gambar serta suara sebelum siaran.

## Riwayat Beta 22

### 17 Desember 2026
Base b05e1d9 (Lokal 3), main b3f3499 (Lokal 2). Dashboard studio.js + studio.css reuses legacy controls. Windows and web use identical sources. Local profiles in browser per origin and account. Drag/resize applies to world canvas, including anchored FX, not external playlist sources. Local update notification uses public version.json and requires manual install. Run node --test *.test.js local-bridge/*.test.cjs tools/ml-runtime.test.cjs. Chromium desktop/mobile viewport and local bridge tested including map changes, preset reload and studioBox projection. Before stable release verify Windows installation, LIVE, music bridge and physical Android. Never package Paket.data or credentials.

### Beta 22.1
Dashboard keeps demo controls and avatar spacing visible in both modes. Avatar > Tampilan groups scale, cap and bubble spacing. Event > Simulator permits confirmed deletion scoped to demo: accounts. Hidden advanced settings now expand inline. Prior release 6ada86e. Production promotion still pending.
