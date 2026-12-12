# FINTRACK — SHARED ACCESS & PERMISSION SPECIFICATION

## 1. Application Concept

Fintrack menggunakan sistem shared personal finance.

Aplikasi digunakan oleh dua pengguna:
- Satrio
- Casviana

Kedua pengguna mempunyai akun pribadi, tetapi diberikan akses untuk melihat seluruh transaksi dalam satu shared space.

## 2. Data Ownership

Setiap transaksi wajib memiliki `user_id` sebagai identitas pemilik transaksi.

Bim hanya memiliki transaksi yang dibuat oleh akun Bim.

Via hanya memiliki transaksi yang dibuat oleh akun Via.

## 3. Access Permissions

### Bim
- Dapat melihat transaksi Bim.
- Dapat melihat transaksi Via.
- Dapat menambahkan transaksi.
- Dapat mengedit transaksi miliknya.
- Dapat menghapus transaksi miliknya.
- Tidak dapat mengedit transaksi Via.
- Tidak dapat menghapus transaksi Via.

### Via
- Dapat melihat transaksi Via.
- Dapat melihat transaksi Bim.
- Dapat menambahkan transaksi.
- Dapat mengedit transaksi miliknya.
- Dapat menghapus transaksi miliknya.
- Tidak dapat mengedit transaksi Bim.
- Tidak dapat menghapus transaksi Bim.

## 4. Shared Dashboard

Overview menyediakan:
- Total pemasukan Bim.
- Total pengeluaran Bim.
- Total pemasukan Via.
- Total pengeluaran Via.
- Total pemasukan gabungan.
- Total pengeluaran gabungan.
- Ringkasan saldo gabungan.

## 5. Transaction Management

Setiap transaksi harus menampilkan:
- Transaction ID.
- Owner name.
- Description.
- Category.
- Transaction type.
- Amount.
- Date.

Setiap operasi edit dan delete wajib memverifikasi kepemilikan transaksi di backend.

## 6. Security Requirements

- Gunakan Supabase Auth.
- Gunakan shared membership untuk mengatur akses.
- Backend wajib memverifikasi identitas pengguna.
- Backend wajib memverifikasi kepemilikan sebelum edit dan delete.
- Jangan mempercayai `user_id` yang dikirim client.
- Jangan membagikan Google Sheets secara publik.
- Semua operasi harus melewati backend.

## 7. Final Permission Rule

Both users can view all shared financial transactions.

Each user can only create, edit, and delete their own transactions.

**Data Visibility: Shared.**

**Data Ownership: Individual.**

**Modification Permission: Owner Only.**
