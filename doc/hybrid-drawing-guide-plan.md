# Rencana Pengembangan: Hybrid Drawing Guide for Kids

Dokumen ini merangkum konsep produk, desain sistem asset SVG berarah (pengganti GIF/Video), perbandingan tech stack, serta roadmap implementasi untuk **Drawing Guide for Kids (Hybrid Edition)**.

---

## 1. Visi & Konsep Produk (Hybrid)

Aplikasi ditujukan untuk **balita dan anak usia 4–9 tahun** dengan prinsip UI ramah anak:
- Tombol sentuh besar (minimum `48x48dp`).
- Warna cerah berkontras tinggi & ikon visual yang jelas (teks seminimal mungkin).
- Animasi panduan berjalan **non-blocking** (tidak mengunci tombol atau interaksi jari anak).

### Dua Mode Belajar dalam Satu Aplikasi (Hybrid)
Berbeda dari gambar *storyboard* statis (semua tahap tampil sekaligus dalam satu papan), anak dibimbing **satu langkah dan satu arah goresan dalam satu waktu**:

1. **Mode Kertas (Lihat & Tiru — ala *Simply Draw*)**
   - Layar memutar animasi pensil menggambar stroke aktif secara berulang (*loop*) dengan tanda titik mulai dan panah arah.
   - Anak meniru goresan di atas kertas fisik, lalu menekan tombol **Lanjut** atau **Ulang**.
   - Setelah selesai, anak dapat memotret hasil gambarnya ke **Jurnal Karya**.
2. **Mode Kanvas Layar (Tracing & Free-Draw — ala *Simple Draw* + Panduan)**
   - Anak dapat langsung mencorat-coret / *tracing* menggunakan jari di atas layar kanvas digital yang menampilkan panduan stroke aktif.
   - Dilengkapi fitur kanvas ramah anak: **Undo**, **Clear Screen**, pemilih warna/ketebalan kuas, dan simpan hasil kanvas ke **Jurnal Karya**.
   - *Opsional (untuk latihan menulis angka/huruf/bentuk)*: mode **Guided Tracing** yang memverifikasi arah tarikan jari anak dari awal hingga akhir stroke dengan toleransi lebar (*forgiving hit-area*) agar anak usia 4 tahun tidak frustrasi.

---

## 2. Solusi Asset & Animasi Arah Goresan (Vector Path vs GIF/Video)

### Mengapa TIDAK Memakai GIF atau Video?
| Kriteria | GIF / Video | SVG Vector Path + Animasi Real-Time |
|---|---|---|
| **Ukuran Aplikasi** | Besar (puluhan–ratusan MB untuk puluhan gambar × banyak step) | Sangat kecil (< 2 KB per karakter lengkap) |
| **Interaksi Tracing** | Tidak mungkin (hanya piksel bergerak, aplikasi tidak tahu posisi garis) | Penuh (aplikasi tahu koordinat awal, arah, dan jalur akurat) |
| **Kontrol Pembelajaran** | Kaku (sulit ubah kecepatan/warna/pause per stroke) | Fleksibel (bisa atur kecepatan 0.5x/1x, replay per stroke, ubah warna) |
| **Ketajaman Visual** | Bisa pecah/blur di tablet layar besar | Tajam 100% di semua resolusi layar |

### Cara Kerja Animasi Arah Goresan (Path Parameterization `0.0 → 1.0`)
Setiap string SVG path (`d="M x y ..."`) secara matematis sudah merekam urutan kurva dari **titik awal (`t = 0.0`)** hingga **titik akhir (`t = 1.0`)**:

1. **Titik Mulai Otomatis (`t = 0.0`)**
   - Aplikasi mengambil koordinat `pos(0)` lalu otomatis merender **titik hijau berkedip / nomor urutan** di lokasi tempat pensil harus mulai diletakkan.
   - Contoh:
     - **Angka `0` / Lingkaran**: mulai dari atas (arah jam 12), melingkar penuh hingga bertemu kembali di titik start.
     - **Angka `1`**: mulai dari puncak atas, lalu menarik lurus ke bawah (titik start & arah berbeda otomatis dari angka `0`).
     - **Siput (Step 1 — Cangkang)**: mulai dari titik tengah spiral, memutar keluar hingga ujung lingkaran.
2. **Panah Arah Otomatis (*Tangent Vector*)**
   - Dari vektor singgung (*tangent*) di awal path (`pos(0)` → `pos(0.05)`), aplikasi menghitung sudut rotasi panah penunjuk arah secara otomatis tanpa perlu menuliskan koordinat panah secara manual.
3. **Animasi Pensil Bergerak (Pengganti GIF/Video)**
   - Jalankan variabel `progress` dari `0.0` ke `1.0`.
   - Render potongan kurva dari `0` sampai `progress * totalLength`.
   - Tempatkan ikon **pensil / tangan** tepat di koordinat `pos(progress)`.

### Susunan Layer di Kanvas
Dari bawah ke atas:
1. **Ghost Layer *(opsional / dapat di-toggle)***: Sketsa utuh sangat tipis (`opacity ~0.12`) agar anak bisa melihat gambaran besar saat belajar bentuk awal (misal lingkaran kepala panda), atau dimatikan penuh agar anak fokus hanya pada langkah yang sedang digambar.
2. **Completed Steps Layer**: Semua langkah sebelumnya (`step < activeStep`) dirender dengan garis solid gelap (`#222222`).
3. **Active Guide Layer**:
   - Garis putus-putus (*dashed*) untuk stroke aktif.
   - Titik mulai (*start dot*) + panah arah.
   - Animasi pensil yang menelusuri jalur (otomatis meredup/berhenti saat jari anak mulai menyentuh kanvas di Mode Tracing).
4. **User Drawing Layer *(khusus Mode Kanvas Layar)***: Goresan jari anak secara real-time di atas panduan.

---

## 3. Contoh Dekomposisi Asset & Rancangan Skema Data

### Contoh Dekomposisi: Gambar Siput (6 Step)
| Step | Nama Bagian | Jumlah Stroke | Arah Goresan yang Diajarkan |
|---|---|---|---|
| 1 | Cangkang | 1 stroke | Mulai dari tengah spiral → memutar keluar hingga membentuk lingkaran cangkang |
| 2 | Badan | 1 stroke | Mulai dari bawah cangkang → melengkung ke kanan lalu naik membentuk kepala |
| 3 | Antena | 2 stroke | Antena kiri (bawah → atas), lalu antena kanan (bawah → atas) |
| 4 | Tunas Daun | 2 stroke | Daun kecil kiri, lalu daun kecil kanan di antara antena |
| 5 | Wajah | 4+ stroke | Mata kiri, mata kanan, lengkungan senyum, dan pipi |
| 6 | Selesai / Mewarnai | — | Menampilkan hasil utuh / membuka palet warna untuk mewarnai |

### Rancangan Format JSON Asset
Semua karakter disarankan memakai **satu `viewBox` seragam** (misalnya `0 0 300 300`) agar posisi dan skala konsisten di semua perangkat:

```json
{
  "id": "siput",
  "name": "Siput",
  "icon": "🐌",
  "category": "hewan",
  "viewBox": "0 0 300 300",
  "steps": [
    {
      "step": 1,
      "part_name": "Cangkang",
      "strokes": [
        {
          "id": "shell_spiral",
          "d": "M 135 160 ...",
          "reverse": false,
          "durationMs": 2200
        }
      ]
    },
    {
      "step": 2,
      "part_name": "Badan",
      "strokes": [
        {
          "id": "body_curve",
          "d": "M 75 215 ...",
          "reverse": false,
          "durationMs": 1800
        }
      ]
    }
  ]
}
```

### Workflow Pembuatan Asset (Cepat & Tanpa Tulis Koordinat Manual)
1. Buat atau *trace* 1 gambar utuh di **Figma** atau **Inkscape** di artboard `300x300`.
2. Gunakan *Pen Tool* sesuai arah tarikan tangan yang ingin diajarkan (urutan klik = arah `0% → 100%`). Jika terbalik, di Inkscape cukup jalankan `Path → Reverse` (atau set `"reverse": true` di JSON).
3. Kelompokkan elemen ke grup bernama `step-1`, `step-2`, dst. lalu export sebagai `.svg`.
4. Jalankan script konverter (Node/Python) untuk mengekstrak setiap grup `<g id="step-...">` menjadi entri JSON secara otomatis.

---

## 4. Evaluasi & Perbandingan Tech Stack

Pertimbangan utama: kebutuhan animasi `PathMeasure` + kanvas sentuh jari 60fps + ketersediaan **ADB**, **Android CLI**, dan kemampuan **Kotlin** di mesin lokal.

| Aspek | Kotlin + Jetpack Compose (Android Native) | React Native + Expo SDK 54 (Repo Saat Ini) |
|---|---|---|
| **Target Platform** | Android saja (HP & tablet Android) | Android + iOS (1 codebase) |
| **Parse SVG `d` ke Path** | Built-in (`androidx.compose.ui.graphics.vector.PathParser`) | Butuh `@shopify/react-native-skia` (`Skia.Path.MakeFromSVGString`) |
| **Animasi Garis, Pensil & Panah** | Built-in (`PathMeasure`: `getSegment`, `getPosition`, `getTangent`) | Butuh Skia (`trim` + `ContourMeasureIter`) + `react-native-reanimated` |
| **Finger Canvas (Tracing/Clear/Undo)** | Built-in (`Canvas` + `pointerInput`) — mulus tanpa library berat | Butuh Skia + `react-native-gesture-handler` (`react-native-svg` saja kurang optimal untuk free-draw) |
| **Kemudahan Build & Gradle** | **Simpel & stabil** (1 stack: Kotlin + AGP + Gradle; cocok dengan ADB & Android CLI) | Untuk Skia + Reanimated + Gesture Handler, wajib **Dev Build / Prebuild** (JS Metro + autolinking + Gradle + C++/NDK) |

### Panduan Keputusan
- **Pilih Kotlin + Jetpack Compose** jika fokus utama adalah **Android**, menginginkan kanvas sentuh paling responsif dengan **Gradle paling sederhana** tanpa layer JS/NDK.
- **Pilih React Native + Expo** jika membutuhkan dukungan **Android & iOS sekaligus** sejak awal (dengan konsekuensi memakai Dev Build/EAS untuk Skia + Reanimated + Gesture Handler).

---

## 5. Catatan Kondisi Repo Saat Ini (Baseline `main` @ `e09cf42`)

Sebagai referensi jika pengembangan dilanjutkan di repo Expo ini:
- Tech stack terpasang di `package.json`: Expo `~54.0.0`, React `19.1.0`, React Native `0.81.5`, `expo-router` `~6.0.24`, `react-native-svg` `15.12.1`, `expo-image-picker` `~17.0.11`, `@react-native-async-storage/async-storage` `2.2.0`, `react-native-pager-view` `6.9.1`.
- Beberapa celah teknis pada implementasi MVP saat ini yang perlu dibenahi:
  1. Belum ada tombol navigasi menuju `/journal` dari `app/index.tsx` maupun viewer; nama route di `app/_layout.tsx` (`"journal"`) perlu dipastikan konsisten dengan `app/journal/index.tsx`.
  2. `DrawingViewer.container.tsx` masih me-`require` `constants/mockData.json` langsung (belum memakai `getDrawingById`) dan belum menangani state *not found* (terjebak di `ActivityIndicator`).
  3. `useJournalUpload.ts` menduplikasi kode `uploadKarya.ts` dan masih menggunakan `ImagePicker.MediaTypeOptions.Images`.
  4. `DrawingViewer.container.tsx` menggunakan `<Button>` standar & `alert(...)` (bukan tombol custom besar ≥ 48dp & `Alert.alert`).
  5. `DrawingViewer.presentational.tsx` men-hardcode path dekoratif merah pada langkah terakhir, belum membedakan warna langkah lama vs baru, dan koordinat SVG `ikan` di `constants/mockData.json` terlalu kecil terhadap `viewBox="0 0 300 200"`.

---

## 6. Roadmap Fase Implementasi

### Fase 0 — Finalisasi Stack & Spesifikasi
- [ ] Putuskan stack final: **Kotlin (Jetpack Compose)** atau **React Native (Expo + Skia)**.
- [ ] Perbarui `AGENTS.md` agar aturan proyek selaras dengan mode **Hybrid** dan stack terpilih.

### Fase 1 — Engine Animasi Stroke (`PathMeasure`)
- [ ] Implementasi parser SVG path (`d`) + utilitas normalisasi `viewBox`.
- [ ] Implementasi animasi goresan (`0.0 → 1.0`), indikator titik start, panah arah otomatis, dan ikon pensil bergerak.
- [ ] Kontrol ramah anak: tombol besar **Ulang ↺**, **Lanjut ▶**, **Kembali ◀**, dan pengaturan kecepatan lambat/normal.
- [ ] Uji prototipe pertama menggunakan karakter **Siput (6 step)** dan **Angka 0 & 1**.

### Fase 2 — Mode Hybrid (Kanvas Layar & Tracing)
- [ ] Tambahkan switcher **Mode Kertas** vs **Mode Gambar di Layar**.
- [ ] Implementasi kanvas jari (*free-draw* di atas panduan) lengkap dengan **Undo**, **Clear**, dan pilihan warna krayon.
- [ ] Tambahkan toggle **Sketsa Tipis (Ghost Guide)** dan uji coba **Guided Tracing** dengan toleransi jarak untuk anak 4–9 tahun.

### Fase 3 — Pipeline Asset & Konten
- [ ] Buat script konverter `.svg` (hasil export Figma/Inkscape dengan grup `step-*`) → JSON.
- [ ] Tambahkan paket gambar awal dalam `viewBox="0 0 300 300"`: Siput, Panda, Ikan, Kucing, serta Angka `0–9`.

### Fase 4 — Jurnal Karya & Reward
- [ ] Simpan hasil karya dari dua sumber: foto kertas fisik (kamera/galeri) dan export gambar dari kanvas digital.
- [ ] Perbaiki tampilan **Jurnal Karya** (akses mudah dari Beranda, preview gambar penuh, hapus karya).
- [ ] Tambahkan umpan balik positif sederhana (bintang/stiker selesai) setelah anak menyelesaikan gambar.
