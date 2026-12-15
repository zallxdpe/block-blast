# Sumber efek suara

Semua berkas `*.mp3` di folder ini adalah hasil olahan (transcode ulang ke mono
32 kHz, 64 kbps) dari kumpulan efek suara berlisensi **CC0 / public domain**:

- Sumber: repo GitHub [`engincanklmci/cozy-arcade-sfx`](https://github.com/engincanklmci/cozy-arcade-sfx)
  (kumpulan sfx arcade berlisensi CC0, bebas dipakai termasuk untuk proyek komersial).
- CC0 artinya karya dilepas ke public domain: boleh dipakai, diubah, dan
  didistribusikan ulang tanpa syarat atribusi. Kredit ini ditulis sebagai
  bentuk terima kasih dan supaya asal-usulnya jelas.

Pengolahan yang dilakukan: memilih 13 bunyi yang cocok, memotong bagian yang
perlu, menormalkan volume, lalu menyimpannya sebagai MP3 mono 32 kHz 64 kbps
supaya totalnya hanya ~80 KB dan tetap enak didengar di HP.

| Berkas | Dipakai untuk |
| --- | --- |
| `place.mp3` | blok mendarat di papan |
| `clear.mp3` | satu baris/kolom terhapus |
| `explode.mp3` | baris + kolom terhapus bersamaan (cross) atau beberapa garis sekaligus |
| `combo.mp3` | kombo x2 dan seterusnya |
| `combo2.mp3` | kombo x3 ke atas (lebih ramai) |
| `praise1.mp3` `praise2.mp3` `praise3.mp3` | bunyi untuk tiap tingkat kata pujian (Good/Nice, Great, Awesome, Excellent, Unbelievable) |
| `jackpot.mp3` | kombo tinggi / pujian tingkat paling atas |
| `win.mp3` | rekor baru |
| `over.mp3` | game over |
| `unlock.mp3` | gaya blok baru kebuka / gaya berganti |
| `ui.mp3` | tombol dan interaksi antarmuka |

Bunyi `undo` dan bunyi galat tidak memakai berkas: keduanya disintesis langsung
dengan Web Audio API di `index.html` (lebih ringan, tidak perlu berkas tambahan).

Catatan teknis: berkas-berkas ini **tidak** diunduh saat halaman dibuka. Suara
mati secara default, dan berkas baru diambil setelah pemain menekan tombol
suara. Kalau ada berkas yang gagal dimuat (offline/404), bunyinya otomatis
jatuh ke sintesis Web Audio, jadi tidak pernah muncul error di console.
