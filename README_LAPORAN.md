# Fitur Laporan Piko CarWash & Caffe

## Overview
Fitur laporan ini menyediakan kemampuan untuk melihat dan menganalisis data transaksi cuci mobil dan pesanan makanan dengan berbagai filter dan opsi export.

## Fitur Utama

### 1. Dashboard Statistik
- **Total Pendapatan**: Menampilkan total pendapatan berdasarkan periode yang dipilih
- **Total Cuci Mobil**: Jumlah transaksi cuci mobil
- **Total Pesanan Makanan**: Jumlah item makanan yang dipesan
- **Total Pelanggan**: Jumlah pelanggan unik yang melakukan transaksi

### 2. Filter Laporan
- **Jenis Laporan**: 
  - Semua
  - Cuci Mobil
  - Pesanan Makanan
- **Periode**:
  - Hari Ini
  - Minggu Ini
  - Bulan Ini (default)
  - Tahun Ini
  - Custom (tanggal manual)

### 3. Tab Laporan

#### Tab 1: Laporan Cuci Mobil
Kolom yang ditampilkan:
- No
- Tanggal
- Pelanggan
- Layanan
- Harga
- Status
- Kasir

#### Tab 2: Laporan Pesanan Makanan
Kolom yang ditampilkan:
- No
- Tanggal
- Pelanggan
- Menu
- Jumlah
- Harga Satuan
- Total Harga
- Status

#### Tab 3: Laporan Gabungan
Kolom yang ditampilkan:
- No
- Tanggal
- Pelanggan
- Jenis Transaksi
- Detail
- Total Harga
- Status

### 4. Export Data
- **Copy**: Copy data ke clipboard
- **CSV**: Download dalam format CSV
- **Excel**: Download dalam format Excel
- **PDF**: Download dalam format PDF
- **Print**: Print laporan

## API Endpoints

### 1. Statistik Laporan
```
GET /api-adm/statistik-laporan
```
**Query Parameters:**
- `jenis`: jenis laporan (semua/cuci/makanan)
- `periode`: periode waktu (hari/minggu/bulan/tahun/custom)
- `tanggalMulai`: tanggal mulai (untuk periode custom)
- `tanggalAkhir`: tanggal akhir (untuk periode custom)

**Response:**
```json
{
  "totalPendapatan": 1500000,
  "totalCuci": 25,
  "totalPesanan": 50,
  "totalPelanggan": 30
}
```

### 2. Laporan Cuci Mobil
```
GET /api-adm/laporan-cuci
```
**Query Parameters:** sama dengan statistik

**Response:**
```json
[
  {
    "tanggal": "15/12/2024",
    "nama_pelanggan": "John Doe",
    "nama_layanan": "Cuci Mobil Lengkap",
    "harga": 50000,
    "status": "Selesai",
    "nama_kasir": "Admin"
  }
]
```

### 3. Laporan Pesanan Makanan
```
GET /api-adm/laporan-makanan
```
**Query Parameters:** sama dengan statistik

**Response:**
```json
[
  {
    "tanggal": "15/12/2024",
    "nama_pelanggan": "John Doe",
    "nama_menu": "Nasi Goreng",
    "jumlah": 2,
    "harga_satuan": 25000,
    "total_harga": 50000,
    "status": "settlement"
  }
]
```

### 4. Laporan Gabungan
```
GET /api-adm/laporan-gabungan
```
**Query Parameters:** sama dengan statistik

**Response:**
```json
[
  {
    "tanggal": "15/12/2024",
    "nama_pelanggan": "John Doe",
    "jenis_transaksi": "Cuci Mobil",
    "detail": "Cuci Mobil Lengkap - Rp 50,000",
    "total_harga": 50000,
    "status": "Selesai"
  }
]
```

## Cara Penggunaan

### 1. Akses Halaman Laporan
1. Login sebagai admin
2. Klik menu "Laporan" di sidebar
3. Halaman laporan akan terbuka dengan tab "Laporan Cuci Mobil" aktif

### 2. Filter Data
1. Pilih jenis laporan yang diinginkan
2. Pilih periode waktu
3. Jika memilih "Custom", isi tanggal mulai dan tanggal akhir
4. Klik tombol "Filter" untuk menerapkan filter

### 3. Export Data
1. Pilih tab laporan yang ingin di-export
2. Klik tombol "Export Excel" atau gunakan tombol export di DataTable
3. File akan otomatis terdownload

### 4. Reset Filter
1. Klik tombol "Reset" untuk mengembalikan ke filter default
2. Data akan kembali ke periode "Bulan Ini"

## Struktur Database

Fitur ini menggunakan tabel-tabel berikut:
- `pembayaran`: Data transaksi utama
- `pelanggan`: Data pelanggan
- `antrian_cuci`: Data cuci mobil
- `pesanan_kafe`: Data pesanan makanan
- `harga_cuci`: Data layanan cuci
- `menu_kafe`: Data menu makanan

## Keamanan

- Hanya admin yang dapat mengakses halaman laporan
- Menggunakan middleware `checkLogin` untuk validasi session
- Data yang ditampilkan sesuai dengan role dan akses user

## Teknologi yang Digunakan

- **Frontend**: HTML, CSS, JavaScript, jQuery, Bootstrap, DataTables
- **Backend**: Node.js, Express.js, Prisma ORM
- **Database**: MySQL
- **Export**: DataTables Buttons (CSV, Excel, PDF, Print)

## Troubleshooting

### Masalah Umum

1. **Data tidak muncul**
   - Periksa koneksi database
   - Pastikan ada data transaksi dalam periode yang dipilih
   - Cek console browser untuk error JavaScript

2. **Export tidak berfungsi**
   - Pastikan semua library DataTables Buttons ter-load
   - Cek permission browser untuk download file
   - Pastikan tidak ada error JavaScript

3. **Filter tidak bekerja**
   - Periksa format tanggal yang diinput
   - Pastikan periode yang dipilih valid
   - Cek network tab browser untuk request API

### Log Error

Error akan di-log di console server dengan format:
```
Error fetching [jenis_laporan]: [detail_error]
```

## Pengembangan Selanjutnya

1. **Chart/Graph**: Menambahkan visualisasi data dengan chart
2. **Email Report**: Fitur kirim laporan via email
3. **Scheduled Report**: Laporan otomatis per periode
4. **Custom Column**: User dapat memilih kolom yang ditampilkan
5. **Advanced Filter**: Filter berdasarkan status, pelanggan, dll
6. **Report Template**: Template laporan yang dapat dikustomisasi

## Support

Untuk bantuan teknis atau pertanyaan, silakan hubungi tim development atau buat issue di repository project.
