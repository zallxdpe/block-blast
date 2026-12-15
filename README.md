# Block Blast (web ringan)

Game puzzle blok 8x8 ala Block Blast. **HTML + CSS + JavaScript murni, satu halaman, tanpa framework, tanpa build tool, tanpa engine game.** Tema dark AMOLED + panel kaca (liquid glass) dengan aksen ungu/neon.

Main langsung: **https://zallxdpe.github.io/block-blast/**

## Cara main

- Tarik (sentuh atau mouse) satu blok dari baki bawah ke papan 8x8.
- Blok tidak boleh menumpuk sel yang sudah terisi.
- Satu **baris** atau satu **kolom** yang penuh langsung terhapus dan memberi skor.
- Baris + kolom terhapus bersamaan = **cross**, dapat bonus besar. Terus membersihkan berturut-turut = **kombo**.
- Setiap giliran dapat 3 blok. Kalau ketiganya sudah dipakai, muncul set baru (baki kosong = blok sudah terpakai).
- Game over kalau tidak ada satu pun blok yang muat. Tekan **Main lagi** untuk mulai ulang.
- **Undo** maksimal 3x per game (tombol atau tombol `U`).

Keyboard (desktop): `1`/`2`/`3` pilih blok, panah untuk gerakkan kursor, `Enter`/spasi pasang, `U` undo, `R` game baru.

## Skor kamu

Skor terbaik, jumlah game, kombo terbaik, total baris, dan 5 skor terakhir disimpan di **localStorage browser** (`bb.stats.v1`), jadi tidak hilang saat halaman ditutup atau di-refresh. Data ini tersimpan per perangkat/browser, bukan di server.

## Papan skor global (opsional, struktur saja)

`scores.json` di root repo berisi struktur daftar skor global:

```json
{
  "schema": 1,
  "type": "block-blast-leaderboard",
  "updated": null,
  "top": [
    { "name": "Pemain", "score": 1234, "date": "2026-12-16" }
  ]
}
```

Halaman hanya **membaca** berkas ini (kalau `top` kosong, panel papan skor global tidak tampil sama sekali). Cara mengisinya: para pemain menekan tombol **Salin skor (JSON)** di layar game over lalu mengirim hasilnya ke pemilik repo, dan pemilik repo menambahkan entrinya dan commit manual.

Repo ini sengaja **tidak** punya kode yang menulis ke GitHub dari halaman publik: tidak ada token, tidak ada kredensial, dan tidak ada alur otomatis yang mengubah isi repo. Kalau nanti mau otomatis, itu harus jalan di sisi pemilik repo (misalnya Action/workflow dengan secret milik pemilik), bukan dari situs.

## Struktur

```
index.html    # seluruh game (HTML + CSS + JS, self-contained)
favicon.svg   # ikon sederhana nuansa blok ungu
scores.json   # struktur papan skor global (opsional)
.nojekyll     # supaya GitHub Pages tidak memproses file dengan Jekyll
```

## Deploy di GitHub Pages (yang dipakai sekarang)

- Repo publik `block-blast`. Branch **`main`** = sumber kode, branch **`gh-pages`** = yang dipublikasikan GitHub Pages (isi kedua branch saat ini sama).
- Pages aktif dengan Source: **Deploy from a branch** → Branch: `gh-pages` / `/ (root)`.
- Situs jadi di **https://zallxdpe.github.io/block-blast/**.
- Kalau mengubah berkas: ubah dulu di `main`, lalu samakan perubahannya di `gh-pages`. GitHub Pages build ulang otomatis sekitar 1 menit.

## Menjalankan lokal

Buka `index.html` langsung di browser sudah jalan. Kalau ingin lewat server statis (disarankan supaya `scores.json` bisa dibaca):

```bash
npx serve .          # atau: python3 -m http.server 8080
```

Catatan: repo ini **bukan** server Node.js. Tidak ada `server.js`/`package.json`, karena hosting-nya statis (GitHub Pages). Kalau suatu saat mau dititipkan ke hosting bot WhatsApp yang berjalan di Node.js 20, cukup taruh berkas statis ini di folder publik yang disajikan framework bot tersebut (mis. `express.static`), tanpa mengubah kode bot.

## Catatan teknis

- Ringan: satu permintaan HTML, satu SVG favicon, satu JSON opsional. Tidak ada dependensi eksternal.
- Papan memakai CSS Grid 8x8 dan hanya mengubah kelas sel, bukan membuat ulang DOM, supaya tetap lancar di HP kelas bawah.
- Kontrol pakai Pointer Events (satu jalur untuk sentuh + mouse), `touch-action: none` di papan dan baki supaya tidak bentrok dengan scroll.
- Papan selalu muat lebar layar (320px sampai desktop), tidak ada scroll horizontal.
- Menghormati `prefers-reduced-motion`: animasi penghapusan dan getaran dimatikan otomatis.
