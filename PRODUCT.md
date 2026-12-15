# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + Supabase (Postgres, Auth, Storage), deploy ke Vercel.

## Users

Pemilik usaha konveksi pakaian atasan (kaos/baju) dan stafnya. Dipakai terutama dari HP saat di jalan (bensin, ongkir, ambil kain), dan dari laptop saat input order serta melihat laporan.

## Product Purpose

Menggantikan pembukuan Excel per order dengan satu tempat untuk order, barang masuk per rol, stok bahan, biaya produksi, pengeluaran, pembayaran customer, dan invoice. Laba per order dihitung otomatis.

## Operating Context

Order berisi beberapa model dengan jumlah dan harga per ukuran XS sampai XXL. Kain dibeli per rol dengan berat 23 sampai 25 kg dan harga yang tidak tetap. Satu rol bisa dipakai untuk beberapa order. Maklun dibayar per pcs. Biaya sablon, bordir, label, dan packing bersifat opsional. Pembayaran customer umumnya lewat transfer dengan DP yang nominalnya bebas. Invoice dikirim lewat WhatsApp.

## Capabilities and Constraints

Peran Pemilik dan Staf. Staf tidak melihat laba, pembayaran, atau laporan. Setiap pengeluaran wajib terkait ke satu order. Semua nominal dalam Rupiah bulat.

## Product Principles

- Mencatat lebih cepat daripada menunda: form pengeluaran bisa diisi satu tangan dalam hitungan detik.
- Angka dihitung sistem, tidak diketik ulang.
- Bahasa pemilik usaha, bukan istilah akuntansi.
