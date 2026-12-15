# Block Blast (web ringan)

Game puzzle blok 8x8 ala Block Blast. **HTML + CSS + JavaScript tulisan tangan, satu halaman, tanpa framework, tanpa build tool, tanpa engine game, tanpa wasm.** Tema dark AMOLED + panel kaca (liquid glass) dengan aksen ungu/neon.

Main langsung: **https://zallxdpe.github.io/block-blast/**

## Cara main

- Tarik (sentuh atau mouse) satu blok dari baki bawah ke papan 8x8. Bisa juga: ketuk blok lalu ketuk papan.
- Blok tidak boleh menumpuk sel yang sudah terisi, dan harus muat di papan.
- Satu **baris** atau satu **kolom** yang penuh langsung terhapus dan memberi skor.
- Baris + kolom terhapus bersamaan = **cross**, dapat bonus besar. Membersihkan berturut-turut = **kombo**, makin tinggi makin meriah.
- Setiap giliran dapat 3 blok. Kalau ketiganya sudah dipakai, muncul set baru.
- Game over kalau tidak ada satu pun blok yang muat. Tekan **Main lagi** untuk mulai ulang.
- **Undo** maksimal 3x per game (`U`).

**Pratinjau "mau pecah"**: saat blok digeser ke posisi yang bakal melengkapi baris/kolom, sel yang tertuju berdenyut ungu lebih dulu, jadi kamu tahu langkah itu bakal menghapus sebelum blok benar-benar dilepas.

Keyboard (desktop): `1`/`2`/`3` pilih blok, panah untuk gerakkan kursor papan, `Enter`/spasi pasang, `U` undo, `R` game baru.

## Gerbang nama

Sebelum bisa main, pemain wajib mengisi nama (2-16 karakter: huruf, angka, spasi, `.`, `_`, `-`). Nama tersimpan di `localStorage` (`bb.name.v1`), jadi tidak ditanya lagi. Tombol nama di kepala halaman untuk menggantinya.

## Animasi dan efek suara

- Kata pujian bertingkat muncul mengikuti pencapaian: *Good! / Nice! / Great! / Awesome! / Excellent! / Unbelievable!* (makin tinggi kombo/pencapaiannya, makin heboh levelnya). Ukurannya diatur lewat kelas `t1`-`t6`.
- Efek ledakan saat baris/kolom terhapus, getaran layar ringan saat kombo besar, angka `+N` melayang dari skor, dan transisi skor yang halus. Semua hanya memakai `transform`/`opacity` supaya tetap 60fps di HP kelas bawah.
- Semua animasi mati otomatis kalau sistem meminta `prefers-reduced-motion`.
- **Suara default MATI.** Ada 13 berkas sfx CC0 (kredit lengkap di [`assets/sfx/CREDITS.md`](assets/sfx/CREDITS.md)) yang baru diunduh setelah pemain menekan tombol suara, jadi nol berkas audio saat suara mati. Pilihan suara disimpan di `localStorage` (`bb.sound.v1`). Kalau ada berkas yang gagal dimuat, bunyinya jatuh ke sintesis Web Audio (tidak pernah muncul error/404 di konsol).

## Gaya blok (skin)

Gaya blok dipasang per blok, jadi blok yang sudah di papan tetap membawa gayanya sendiri.

| Gaya | Isi |
| --- | --- |
| Klasik | gradien bawaan |
| 3D | bevel/tepi terang |
| Jelly | lembut seperti agar-agar |
| Neon | garis glow ungu-cyan |
| Kaca | kilau transparan |
| Pixel | gaya 8-bit bertitik |
| Retro | warna pudar ala kartrid lama |
| Foto | potongan dari satu foto puzzle (`assets/puzzle.jpg`, dipotong mengikuti posisi sel) |
| Meme | tiap potongan memakai meme Indonesia dari repo GitHub publik, dengan cadangan otomatis kalau gambar gagal dimuat |

- Di mode **Auto**, saat pemain mencapai kombo (makin tinggi kombonya makin besar peluangnya), gaya blok berganti sendiri.
- Gaya lanjutan **kebuka lewat pencapaian**: kombo x2 (Neon), x3 (Kaca), x4 (Foto), x5 (Meme), 3 baris sekaligus (Pixel), skor 1000 (Retro).
- Pilihan gaya tersimpan (`bb.skinpref.v1`, `bb.skins.v1`); kalau ingin kembali ke Klasik, buka panel **Gaya blok** dan pilih Chip **Klasik**.

Meme diambil lewat URL raw yang stabil dari repo publik `vandebry10-star/random-meme-lokal` (hanya judul gambar yang sudah disaring: bersih, sopan, tanpa konten dewasa/SARA). Kalau gambarnya gagal dimuat, blok otomatis memakai gaya lain yang kebuka (tidak pernah kosong/rusak).

## Skor

Skor terbaik, jumlah game, kombo terbaik, total baris, dan 10 skor terakhir disimpan di **localStorage** browser (`bb.stats.v1`), jadi tidak hilang saat halaman ditutup atau di-refresh.

## Papan peringkat (scores.json) tanpa token di halaman

Semua skor pemain dikumpulkan di berkas `scores.json` di repo ini, dan halaman **hanya membaca** berkas itu.

Alurnya:

1. Pemain menekan **Kirim skor** (di panel Papan peringkat atau di layar game over). Halaman membuka halaman **GitHub Issue baru** dengan judul/isi yang sudah terisi otomatis (nama, skor, kombo, baris, tanggal).
2. Pemain menekan *Submit new issue*. Itu saja.
3. Workflow [`.github/workflows/scores.yml`](.github/workflows/scores.yml) berjalan di server GitHub memakai `GITHUB_TOKEN` milik repo (rahasia, tidak pernah sampai ke browser). Skrip `.github/scripts/update-scores.mjs` memvalidasi isi issue, menolak yang ngawur, lalu memperbarui `scores.json` di branch `main` **dan** `gh-pages`.
4. Workflow membalas issue dengan peringkat pemain lalu menutupnya.

**Keamanan:** halaman publik tidak menyimpan token/kredensial apa pun dan tidak punya kode yang bisa menulis ke repo. Satu-satunya penulis ke repo adalah Actions milik pemilik repo.

Berkas `scores.json` sengaja **kosong** (`top: []`) sampai ada kiriman asli. Kalau GitHub Issue tidak memungkinkan, pilihannya adalah memakai layanan leaderboard gratis (mis. Supabase/Firebase) yang juga butuh rahasia di sisi server, atau menerima kiriman manual pemilik repo; jalur issue + Actions dipilih karena tidak butuh rahasia di klien dan tidak ada skor yang hilang.

## Struktur

```
index.html                     # seluruh game (HTML + CSS + JS, self-contained)
favicon.svg                    # ikon sederhana nuansa blok ungu
scores.json                    # papan peringkat (dibaca halaman, ditulis bot Actions)
assets/puzzle.jpg              # foto untuk gaya blok "Foto" (self-hosted)
assets/sfx/*.mp3               # 13 efek suara CC0 (default tidak diunduh)
assets/sfx/CREDITS.md          # lisensi + keterangan tiap bunyi
.github/workflows/scores.yml   # bot papan peringkat
.github/scripts/update-scores.mjs
server.js                      # server statis Node.js 20 (opsional, untuk hosting sendiri)
package.json                   # engines: node >=20, script start
.nojekyll                      # supaya GitHub Pages tidak memproses Jekyll
```

## Deploy di GitHub Pages (yang dipakai sekarang)

- Repo publik `block-blast`, isi di branch `main`, dan branch `gh-pages` disimpan identik.
- Settings → Pages → Source: **Deploy from a branch** → Branch: `gh-pages` / `/ (root)`.
- Situs jadi di `https://zallxdpe.github.io/block-blast/`.

## Menjalankan sebagai server Node.js 20 (opsional)

Bisa juga dijalankan sendiri, misalnya dititipkan ke hosting bot WhatsApp yang berjalan di Node.js 20 (panel, VPS, Railway, Render) **tanpa mengubah kode bot**:

```bash
npm install     # tidak mengunduh dependensi apa pun (server.js tanpa dependensi)
npm start       # jalan di PORT (default 3000), bind 0.0.0.0
curl localhost:3000/healthz   # cek cepat: balas "ok"
```

- `PORT` diambil dari `process.env.PORT` (fallback `3000`); `HOST` default `0.0.0.0`.
- Sudah termasuk gzip, ETag/304, cache 7 hari untuk aset, dan penjagaan path traversal.
- Agar bisa diakses semua orang, hosting harus punya **domain atau port publik** (Railway/Render/VPS dengan reverse proxy seperti Nginx/Caddy ke port itu). Kalau hanya dijalankan lokal, game hanya bisa dibuka di jaringan sendiri.
- Kalau mau digabung ke server bot yang sudah ada, cukup sajikan folder ini sebagai statis (mis. `app.use(express.static(__dirname))`) dan jangan ubah apa pun di sisi bot. Berkas repo ini **tidak** menyentuh server bot WhatsApp milikmu.

Menjalankan lokal tanpa Node juga bisa: buka `index.html` langsung, atau `npx serve .` / `python3 -m http.server 8080` (disarankan lewat server supaya `scores.json` terbaca).

## Catatan teknis

- Ringan: satu permintaan HTML, satu SVG favicon, satu JSON, dan audio hanya saat dinyalakan.
- Papan memakai CSS Grid 8x8 dan hanya mengubah kelas sel, bukan membuat ulang DOM, supaya tetap lancar di HP kelas bawah (Snapdragon 450).
- Kontrol pakai Pointer Events (satu jalur untuk sentuh + mouse), `touch-action: none` di papan dan baki supaya tidak bentrok dengan scroll.
- Layar sentuh kecil: papan selalu muat lebar layar 320px sampai desktop, tombol minimal 48px, tidak ada scroll horizontal.
- Tipografi memakai font sistem (tanpa font eksternal), angka skor memakai `tabular-nums` supaya tidak goyang.
