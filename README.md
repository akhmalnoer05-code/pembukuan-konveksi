# Pembukuan Konveksi

Website pembukuan untuk usaha konveksi: order per model dan ukuran, barang masuk per rol, stok bahan, biaya produksi, pengeluaran (bensin, ongkir), pembayaran customer, invoice otomatis, dan laporan laba.

Dibuat dengan Next.js 16 + Supabase (database, login, penyimpanan foto), lalu di-deploy ke Vercel. Untuk usaha kecil, paket gratis ketiganya sudah cukup.

---

## Yang ada di aplikasi

| Menu | Isi |
| --- | --- |
| Beranda | Uang masuk, uang keluar, laba, dan piutang bulan berjalan. Daftar order aktif dan pengeluaran terakhir. |
| Order | Order dengan item per model (warna, lengan, bahan) dan jumlah serta harga per ukuran (XS sampai XXL, bisa ditambah ukuran lain). Harga terakhir untuk desain dan bahan yang sama terisi otomatis. Di dalam order ada tab Bahan, Biaya produksi, Pengeluaran, Pembayaran, dan Laba. |
| Invoice | Dibuat otomatis untuk setiap order (INV/2026/12/001), ikut berubah setiap ada pembayaran. Bisa diunduh sebagai PDF atau dikirim lewat WhatsApp dengan link yang bisa dibuka customer tanpa login. |
| Pengeluaran | Form cepat dari HP: nominal, kategori, order (wajib), dan foto nota. |
| Barang masuk | Nota pembelian. Kain dicatat per rol (berat dan harga diisi sendiri), rib dan bahan lain per kg atau pcs. Ada status lunas atau belum lunas ke supplier. |
| Stok bahan | Sisa per rol. Berkurang saat bahan dipakai di order. Nilai bahan yang dipakai masuk ke modal (HPP) order. |
| Laporan | Laba per order, arus kas, pengeluaran per kategori, piutang, hutang supplier, dan rekap produksi per ukuran. Semua bisa diunduh sebagai Excel. Hanya untuk pemilik. |
| Customer & supplier | Data customer, supplier/maklun, dan kategori pengeluaran. |
| Pengaturan | Data usaha untuk invoice (nama, alamat, rekening, logo), akun staf, dan ganti password. |

**Peran pengguna**

- **Pemilik**: bisa melakukan semuanya.
- **Staf**: melihat order (tanpa nominal uang), mencatat pengeluaran, barang masuk, dan pemakaian bahan. Staf tidak melihat laba, pembayaran, maupun laporan. Pembatasan ini diterapkan langsung di database (Row Level Security), bukan hanya disembunyikan di tampilan.

**Rumus laba per order**

```
Laba = Tagihan − (Bahan terpakai + Maklun × total pcs + Biaya produksi lain + Pengeluaran operasional)
Bahan terpakai = kg dipakai × (harga rol ÷ berat rol)
```

---

## Cara memasang (sekitar 20 menit)

Siapkan tiga akun gratis: [GitHub](https://github.com), [Supabase](https://supabase.com), dan [Vercel](https://vercel.com). Login Vercel bisa memakai akun GitHub.

### 1. Buat database di Supabase

1. Masuk ke Supabase, lalu klik **New project**. Isi nama (mis. `pembukuan-konveksi`), buat password database, dan pilih region **Southeast Asia (Singapore)**. Tunggu sampai project siap.
2. Buka **SQL Editor**, lalu **New query**. Buka file `supabase/setup.sql` dari folder ini, salin **seluruh** isinya, tempel, lalu klik **Run**. Harus muncul "Success. No rows returned".
3. Buka **Authentication > Sign In / Providers**. Matikan **Allow new users to sign up**, supaya orang lain tidak bisa membuat akun sendiri.
4. Buat akun pemilik: **Authentication > Users > Add user > Create new user**. Isi email dan password kamu, lalu centang **Auto Confirm User**.
   **Akun pertama otomatis menjadi Pemilik.** Akun berikutnya otomatis menjadi Staf.
5. Buka **Project Settings > API Keys** (atau **API**) dan catat tiga nilai:
   - **Project URL**, contohnya `https://abcdxyz.supabase.co`
   - **anon public key** (atau **Publishable key**)
   - **service_role key** (atau **Secret key**). Opsional, hanya untuk tombol "Buat akun staf" di aplikasi. Kunci ini rahasia, jangan dibagikan.

### 2. Upload kode ke GitHub

1. Di GitHub, klik **New repository**, beri nama `pembukuan-konveksi`, pilih **Private**, lalu **Create repository**.
2. Klik **uploading an existing file**, lalu seret semua isi folder proyek ini (bukan folder induknya), dan klik **Commit changes**.

### 3. Deploy di Vercel

1. Di Vercel, pilih **Add New > Project**, lalu **Import** repo `pembukuan-konveksi`.
2. Buka **Environment Variables** dan isi:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari langkah 1.5 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key (opsional) |

3. Klik **Deploy**. Setelah selesai, kamu mendapat alamat seperti `https://pembukuan-konveksi.vercel.app`.
4. Opsional: di Supabase, buka **Authentication > URL Configuration** dan isi **Site URL** dengan alamat Vercel tadi.

### 4. Pertama kali dipakai

1. Buka alamat Vercel dan masuk dengan akun pemilik.
2. Buka **Pengaturan** dan isi nama usaha, alamat, nomor WhatsApp, rekening, dan logo. Data ini tampil di invoice.
3. Tambahkan akun staf di **Pengaturan > Pengguna**. Kalau `SUPABASE_SERVICE_ROLE_KEY` tidak diisi, buat lewat Supabase > Authentication > Add user.
4. Supaya terasa seperti aplikasi di HP: buka alamatnya di Chrome HP, lalu pilih menu **⋮ > Tambahkan ke layar utama**.

**Alur harian yang disarankan**

1. Order masuk: **Order > Order baru**.
2. Beli kain: **Barang masuk**, satu baris untuk setiap rol.
3. Kain dipotong untuk order: buka order, tab **Bahan**, lalu **Catat pemakaian**.
4. Bayar bensin atau ongkir: tombol **+** di bawah layar.
5. Customer transfer: buka order, tab **Pembayaran**.
6. Kirim tagihan: buka order, klik **Invoice**, lalu **Kirim via WhatsApp**.

---

## Menjalankan di komputer sendiri (opsional)

Butuh Node.js 20 atau lebih baru.

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev                  # buka http://localhost:3000
```

## Struktur folder

```
app/(app)/            halaman setelah login (beranda, order, pengeluaran, barang-masuk, stok, laporan, master, pengaturan)
app/i/[token]/        invoice publik untuk customer
app/login/            halaman masuk
components/           komponen tampilan (ui, form, invoice, navigasi)
lib/                  koneksi Supabase, format Rupiah & tanggal, hak akses
supabase/setup.sql    seluruh skema database dalam satu file
supabase/migrations/  file skema yang sama, dipisah per bagian
```

## Catatan

- **Unduh PDF** memakai dialog cetak browser. Pilih "Simpan sebagai PDF", ukuran A4.
- Foto nota dikompres otomatis sebelum diunggah. Ukurannya biasanya di bawah 300 KB per foto, sehingga 1 GB penyimpanan gratis Supabase cukup untuk ribuan foto.
- Supabase versi gratis menghentikan sementara project yang tidak dibuka selama 7 hari. Buka aplikasinya minimal seminggu sekali, atau aktifkan kembali dari dashboard Supabase.
- Arus kas mencatat uang masuk (pembayaran customer) dan uang keluar yang benar-benar dicatat (pembelian bahan dan pengeluaran). Maklun dan biaya produksi lain dihitung per order di laporan laba.
