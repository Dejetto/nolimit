# DOKUMENTASI PERBAIKAN SISTEM DISKON

## 🔧 RINGKASAN PERBAIKAN

Sistem diskon telah diperbaiki dengan menyelesaikan **5 BUG KRITIS** yang menyebabkan diskon tidak berfungsi.

---

## 🐛 BUG YANG DITEMUKAN & DIPERBAIKI

### 1. **BUG: Inkonsistensi Database vs JSON File**
**Lokasi**: `/routes/api/api.js` - endpoint `/api/payment`

**Masalah**: 
- Endpoint menggunakan `calculateAutoDiscount()` yang membaca dari JSON file
- Webhook notification menggunakan `calculateAutoDiscountFromDB()` yang membaca dari database
- Ini menyebabkan inkonsistensi data

**Perbaikan**:
```javascript
// SEBELUM (SALAH):
const discountInfo = await diskonHelper.calculateAutoDiscount(totalAmount);

// SESUDAH (BENAR):
const discountInfo = await diskonHelper.calculateAutoDiscountFromDB(totalAmount);
```

---

### 2. **BUG: Endpoint /api/bayar-gabungan TIDAK Menerapkan Diskon**
**Lokasi**: `/routes/api/api.js` - endpoint `/api/bayar-gabungan`

**Masalah**: 
- Endpoint ini digunakan untuk checkout cuci mobil + makanan
- **TIDAK ADA** logika penerapan diskon sama sekali
- Parameter `useDiscount` tidak diproses
- Tidak ada query untuk mengambil voucher diskon aktif
- Tidak ada perhitungan potongan diskon

**Perbaikan**:
✅ Menambahkan parameter `useDiscount` di request body
✅ Menambahkan query untuk mengambil diskon aktif pelanggan
✅ Menghitung total SEBELUM membuat pembayaran
✅ Menerapkan potongan diskon jika `useDiscount = true`
✅ Menambahkan item diskon ke `itemDetails` untuk Midtrans
✅ Menyimpan `id_diskon` di record pembayaran

**Kode yang ditambahkan**:
```javascript
// 3. Apply diskon jika diminta
if (useDiscount) {
  diskonDb = await prisma.diskon.findFirst({
    where: {
      status: 'aktif',
      id_pelanggan: id_pelanggan
    }
  });

  if (diskonDb) {
    diskon = diskonDb.persen;
    const potongan = Math.floor(total * (diskon / 100));
    total = total - potongan;

    // Tambahkan item diskon ke itemDetails
    itemDetails.push({
      id: 'diskon',
      price: -potongan, // nilai diskon harus negatif
      quantity: 1,
      name: `Diskon ${diskon}%`
    });
  }
}

// 4. Buat pembayaran dengan total yang sudah dikurangi diskon
const pembayaran = await prisma.pembayaran.create({
  data: {
    id_pelanggan,
    id_diskon: useDiscount ? diskonDb?.id_diskon : null, // PENTING!
    metode_pembayaran: 'midtrans',
    gross_amount: total,
    payment_type: 'midtrans',
    transaction_status: 'pending',
    transaction_time: new Date()
  }
});
```

---

### 3. **BUG: Endpoint /api/bayar-cash-user TIDAK Menerapkan Diskon**
**Lokasi**: `/routes/api/api.js` - endpoint `/api/bayar-cash-user`

**Masalah**:
- Endpoint menerima parameter `useDiscount` tapi **TIDAK diproses**
- Pembayaran cash user tidak bisa menggunakan diskon

**Perbaikan**:
✅ Menambahkan logika untuk mengambil diskon aktif
✅ Menghitung potongan diskon
✅ Update total pembayaran setelah diskon
✅ Menyimpan `id_diskon` di pembayaran

**Kode yang ditambahkan**:
```javascript
// 4. Apply diskon jika diminta
let diskonDb = null;
let diskon = 0;

if (useDiscount) {
  diskonDb = await prisma.diskon.findFirst({
    where: {
      status: 'aktif',
      id_pelanggan: id_pelanggan
    }
  });

  if (diskonDb) {
    diskon = diskonDb.persen;
    const potongan = Math.floor(total * (diskon / 100));
    total = total - potongan;
    console.log(`Diskon ${diskon}% applied. Potongan: Rp ${potongan}. New total: Rp ${total}`);
  }
}

// 5. Update pembayaran dengan total yang sudah dikurangi diskon dan id_diskon
await prisma.pembayaran.update({
  where: { id_pembayaran: pembayaran.id_pembayaran },
  data: { 
    gross_amount: total,
    id_diskon: useDiscount ? diskonDb?.id_diskon : null // PENTING!
  }
});
```

---

### 4. **BUG: Ketentuan Diskon Tidak Ada di Database**
**Masalah**:
- Sistem sudah beralih menggunakan database
- Tapi tidak ada cara mudah untuk menginisialisasi data default ke database
- Admin harus manual insert data satu per satu

**Perbaikan**:
✅ Menambahkan endpoint `POST /api-adm/init-ketentuan-db`
✅ Menambahkan tombol "Init Database" di halaman admin
✅ Endpoint otomatis cek apakah data sudah ada (prevent duplicate)
✅ Insert data default: Bronze (100k/5%), Silver (300k/10%), Gold (500k/20%)

**File yang dimodifikasi**:
- `/routes/api-adm/api-adm.js` - Endpoint baru
- `/views/adm/manage-ketentuan-diskon.html` - Tombol UI baru

---

### 5. **BUG: Struktur Kode Tidak Optimal di /bayar-gabungan**
**Masalah**:
- Pembayaran dibuat di awal dengan `gross_amount: 0`
- Pesanan dan antrian dibuat setelah pembayaran
- Total dihitung setelah pembayaran
- Pembayaran di-update lagi untuk set `gross_amount`

**Perbaikan**:
✅ Hitung total DULU dari semua item
✅ Apply diskon pada total
✅ Baru buat pembayaran dengan `gross_amount` yang sudah benar
✅ Simpan pesanan dan antrian setelahnya

**Flow yang benar**:
```
1. Hitung total dari menu
2. Hitung total dari cuci mobil
3. Apply diskon jika ada
4. Buat pembayaran dengan total final ✅
5. Simpan pesanan
6. Simpan antrian cuci
7. Kirim ke Midtrans
```

---

## 📋 CARA MENGGUNAKAN SETELAH PERBAIKAN

### **LANGKAH 1: Inisialisasi Database Ketentuan Diskon**

1. Login sebagai **Admin**
2. Buka menu: **Ketentuan Diskon**
3. Klik tombol **"Init Database"** (tombol biru di pojok kanan atas)
4. Sistem akan menambahkan 3 tier diskon default:
   - **Bronze**: Min. transaksi Rp 100.000 → Diskon 5%
   - **Silver**: Min. transaksi Rp 300.000 → Diskon 10%
   - **Gold**: Min. transaksi Rp 500.000 → Diskon 20%

> **PENTING**: Tombol ini hanya perlu diklik **SEKALI**. Jika database sudah ada data, akan muncul pesan "Database sudah memiliki data ketentuan diskon".

---

### **LANGKAH 2: Testing Sistem Diskon**

#### **A. Beri Voucher Manual (Admin)**
1. Login sebagai **Admin**
2. Buka menu: **Pelanggan**
3. Klik tombol **"Beri Voucher"** pada pelanggan
4. Masukkan persentase diskon (contoh: 15)
5. Pelanggan sekarang memiliki voucher 15%

#### **B. Gunakan Voucher (Pelanggan)**

**Untuk Pesanan Kafe:**
1. Login sebagai **Pelanggan**
2. Pilih menu yang ingin dipesan
3. **CENTANG checkbox "Gunakan Diskon"** ✅
4. Total otomatis terkurangi sesuai persentase diskon
5. Proses pembayaran
6. Voucher otomatis menjadi "nonaktif" setelah pembayaran berhasil

**Untuk Cuci Mobil + Makanan:**
1. Login sebagai **Pelanggan**
2. Buka halaman **Cuci Mobil**
3. Isi data mobil (plat nomor, merek, jenis layanan)
4. (Opsional) Tambahkan pesanan makanan
5. **CENTANG checkbox "Gunakan Diskon"** ✅
6. Total otomatis terkurangi
7. Proses pembayaran

---

### **LANGKAH 3: Verifikasi Diskon Otomatis**

Sistem diskon otomatis **TIDAK langsung memberikan diskon pada transaksi saat ini**, tapi **membuat voucher untuk transaksi berikutnya**.

**Contoh Skenario**:

1. **Transaksi 1**: Rp 150.000
   - Total 30 hari: Rp 150.000
   - ❌ Belum dapat voucher

2. **Transaksi 2**: Rp 200.000 (settlement berhasil)
   - Total 30 hari: Rp 350.000
   - ✅ **Dapat voucher 10%** (Silver)

3. **Transaksi 3**: Rp 100.000
   - Centang "Gunakan Diskon"
   - Potongan: Rp 10.000
   - Bayar: Rp 90.000
   - Voucher 10% menjadi nonaktif
   - Total 30 hari: Rp 440.000

4. **Transaksi 4**: Rp 200.000 (settlement berhasil)
   - Total 30 hari: Rp 640.000
   - ✅ **Dapat voucher 20%** (Gold)

---

## 🧪 TESTING ENDPOINTS

### **Test Perhitungan Diskon**
```bash
# Test dengan jumlah tertentu (untuk kasir)
GET /api-kasir/test-diskon/350000

# Response:
{
  "test_amount": 350000,
  "discount_info": {
    "nama_ketentuan": "Silver",
    "persen": 10,
    "min_transaksi": 300000,
    "total_amount": 350000
  },
  "message": "Orderan Rp 350.000 berhak mendapat diskon 10% (Silver)"
}
```

### **Test Logika Voucher Customer**
```bash
# Test customer tertentu
GET /api-kasir/test-voucher-logic/1

# Response berisi:
# - Total transaksi 30 hari
# - Voucher yang sudah dimiliki
# - Qualified untuk tier apa
# - Bisa create voucher baru atau tidak
```

### **Inisialisasi Database**
```bash
POST /api-adm/init-ketentuan-db

# Response:
{
  "message": "Berhasil menginisialisasi database dengan data ketentuan diskon default",
  "inserted_count": 3,
  "status": "success"
}
```

---

## 📊 MONITORING & DEBUGGING

### **Cek Diskon Aktif Pelanggan**
```bash
GET /api/diskon
# (dengan session pelanggan yang sudah login)

# Response jika ada diskon:
{
  "id_diskon": 5,
  "id_pelanggan": 1,
  "persen": 10,
  "status": "aktif",
  "created_at": "2025-10-22T10:30:00.000Z"
}

# Response jika tidak ada:
{
  "persen": 0,
  "nama": null
}
```

### **Cek Ketentuan Diskon di Database**
```bash
GET /api-adm/ketentuan-diskon

# Response:
[
  {
    "id_ketentuan": 1,
    "nama_ketentuan": "Bronze",
    "min_pembelian": 100000,
    "persen_diskon": 5,
    "periode_hari": 30,
    "status": "aktif"
  },
  ...
]
```

### **Log Console untuk Debugging**
Sistem sekarang memiliki logging yang lengkap:
```
=== calculateAutoDiscountFromDB called ===
Total amount received: 350000
Active ketentuan from database: [...]
Checking Silver: Rp 350.000 >= Rp 300.000? true
New best discount: Silver (10%)
Returning discount result: {...}
```

---

## ⚠️ CATATAN PENTING

### **1. Diskon vs Voucher**
- **Diskon otomatis** = Membuat voucher BARU untuk transaksi **berikutnya**
- **Voucher** = Dapat digunakan untuk mendapat potongan pada transaksi **saat ini**

### **2. Periode Perhitungan**
- Default: **30 hari**
- Hanya transaksi dengan status: `settlement`, `capture`, atau `success`
- Total transaksi = SUM(`gross_amount`) dalam 30 hari terakhir

### **3. Logika Voucher**
- 1 pelanggan hanya bisa punya **1 voucher aktif** pada satu waktu
- 1 voucher per tier per periode (misal: tidak bisa dapat 2x voucher 10% dalam 30 hari)
- Voucher otomatis menjadi `status: 'nonaktif'` setelah dipakai

### **4. Tier Diskon**
- Sistem pilih tier **TERTINGGI** yang memenuhi syarat
- Contoh: Total Rp 600.000 → memenuhi Bronze, Silver, dan Gold → dapat Gold (20%)

---

## 🎯 HASIL PERBAIKAN

✅ Diskon berfungsi di **semua endpoint pembayaran**:
- `/api/payment` (pesanan kafe)
- `/api/bayar-gabungan` (cuci mobil + makanan via Midtrans)
- `/api/bayar-cash-user` (pembayaran cash user)

✅ Sistem diskon otomatis berfungsi dengan benar

✅ Konsistensi database: semua menggunakan `calculateAutoDiscountFromDB()`

✅ UI admin memiliki tombol "Init Database" untuk setup awal

✅ Logging lengkap untuk debugging

---

## 🔄 FILE YANG DIMODIFIKASI

1. `/routes/api/api.js` - Perbaikan 3 endpoint pembayaran
2. `/routes/api-adm/api-adm.js` - Tambah endpoint init database
3. `/views/adm/manage-ketentuan-diskon.html` - Tambah tombol Init Database
4. `/utils/diskontHelper.js` - Sudah benar, tidak ada perubahan

---

## 📞 TROUBLESHOOTING

**Q: Diskon tidak terpotong saat checkout?**
- ✅ Pastikan checkbox "Gunakan Diskon" sudah **DICENTANG**
- ✅ Pastikan pelanggan memiliki voucher aktif (cek di dashboard)

**Q: Voucher tidak dibuat otomatis setelah transaksi?**
- ✅ Pastikan pembayaran sudah status `settlement` (berhasil)
- ✅ Cek log console untuk melihat proses perhitungan
- ✅ Pastikan ketentuan diskon sudah ada di database

**Q: Pesan "Database sudah memiliki data" saat Init Database?**
- ✅ Ini normal, artinya data sudah ada
- ✅ Jika ingin reset, hapus semua ketentuan dulu baru init lagi

**Q: Total transaksi 30 hari cukup tapi tidak dapat voucher?**
- ✅ Cek apakah sudah punya voucher dengan persen yang sama dalam 30 hari
- ✅ Sistem tidak akan buat voucher duplikat

---

**Tanggal Perbaikan**: 22 Oktober 2025
**Status**: ✅ SELESAI - Semua bug sudah diperbaiki

