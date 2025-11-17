# 📖 DOKUMENTASI LENGKAP PEMBAYARAN CASH

## 🎯 OVERVIEW

Sistem memiliki **2 METODE PEMBAYARAN CASH** dengan alur yang berbeda:

1. **Cash dari Pelanggan (User)** → Status PENDING → Kasir Konfirmasi
2. **Cash dari Kasir Langsung** → Status SETTLEMENT (Lunas langsung)

---

## 📱 METODE 1: CASH DARI PELANGGAN (USER)

### **Alur Lengkap:**

```
[PELANGGAN] --pesan--> [PENDING] --kasir konfirmasi--> [SETTLEMENT] --sistem--> [VOUCHER OTOMATIS]
```

### **Step-by-Step:**

#### **STEP 1: Pelanggan Pesan (Frontend)**

**Halaman**: `/views/cuci.html`  
**Fungsi**: `processCashPayment()`

```javascript
// User klik "Bayar Cash"
function processCashPayment() {
    const paymentData = {
        id_pelanggan: id_pelanggan,  // Dari session
        pesanan: pesanan.length > 0 ? pesanan : null,  // Menu kafe (optional)
        antrian_cuci: antrianCuci,  // Cuci mobil (wajib)
        useDiscount: $('#useDiscount').is(':checked')  // Apply voucher?
    };
    
    fetch('/api/bayar-cash-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData)
    })
    .then(res => res.json())
    .then(result => {
        // Alert: "Pesanan berhasil! ID: 123, Total: Rp 50.000"
        // Instruksi: "Silakan datang ke kasir untuk bayar"
    });
}
```

---

#### **STEP 2: Backend Proses Pesanan (API)**

**Endpoint**: `POST /api/bayar-cash-user`  
**File**: `/routes/api/api.js` line 826-985

**Proses**:

```javascript
// 1. Buat pembayaran dengan status PENDING
const pembayaran = await prisma.pembayaran.create({
  data: {
    id_pelanggan,
    metode_pembayaran: 'cash',
    gross_amount: 0, // akan diupdate
    payment_type: 'manual',
    transaction_status: 'pending',  // ⚠️ STATUS: PENDING
    transaction_time: new Date()
  }
});

// 2. Proses pesanan makanan (jika ada)
if (pesanan && pesanan.length > 0) {
  for (const item of pesanan) {
    const menu = await prisma.menu_kafe.findUnique({ 
      where: { id_menu: item.id_menu } 
    });
    const subtotal = parseInt(menu.harga_menu) * item.jumlah;
    total += subtotal;
  }
  
  await prisma.pesanan_kafe.createMany({
    data: pesanan.map(item => ({
      id_menu: item.id_menu,
      jumlah: item.jumlah,
      id_pembayaran: pembayaran.id_pembayaran
    }))
  });
}

// 3. Proses antrian cuci mobil
if (antrian_cuci && antrian_cuci.length > 0) {
  const hargaCuciData = await prisma.harga_cuci.findMany();
  const layananTerpilih = antrian_cuci[0].jenis_layanan || 'Cuci Mobil';
  const hargaData = hargaCuciData.find(item => item.nama_layanan === layananTerpilih);
  const hargaCuci = hargaData ? hargaData.harga : 30000;
  
  total += hargaCuci;
  
  // Generate nomor antrian (1, 2, 3, ...)
  const noAntrian = todayQueueCount + 1;
  
  await prisma.antrian_cuci.create({
    data: {
      plat_nomor: antrian_cuci[0].plat_nomor,
      merek_mobil: antrian_cuci[0].merek_mobil,
      no_antrian: noAntrian,
      status: 'antrian',  // Status: antrian (menunggu bayar)
      tgl_waktu: new Date(),
      id_pembayaran: pembayaran.id_pembayaran
    }
  });
}

// 4. Apply diskon jika ada
if (useDiscount) {
  diskonDb = await prisma.diskon.findFirst({
    where: {
      status: 'aktif',
      id_pelanggan: id_pelanggan
    }
  });

  if (diskonDb) {
    const potongan = Math.floor(total * (diskonDb.persen / 100));
    total = total - potongan;
  }
}

// 5. Update pembayaran dengan total final
await prisma.pembayaran.update({
  where: { id_pembayaran: pembayaran.id_pembayaran },
  data: { 
    gross_amount: total,
    id_diskon: useDiscount ? diskonDb?.id_diskon : null
  }
});

// 6. Response ke user
res.status(201).json({
  message: 'Pesanan berhasil dibuat. Silakan lakukan pembayaran di kasir.',
  pembayaran_id: pembayaran.id_pembayaran,
  total: total,
  status: 'pending',
  payment_instructions: 'Silakan datang ke kasir untuk melakukan pembayaran tunai. Tunjukkan ID pembayaran: ' + pembayaran.id_pembayaran
});
```

**Database Setelah Step 2:**

```sql
-- Tabel: pembayaran
id_pembayaran | id_pelanggan | gross_amount | transaction_status | id_diskon
123          | 5            | 80000        | pending           | 3

-- Tabel: antrian_cuci
id_antrian | no_antrian | plat_nomor | status   | id_pembayaran
45         | 3          | B 1234 XY  | antrian  | 123

-- Tabel: pesanan_kafe
id_pesanan | id_menu | jumlah | id_pembayaran
67         | 2       | 1      | 123
68         | 5       | 2      | 123
```

---

#### **STEP 3: Kasir Lihat Pending Payments**

**Halaman**: `/views/kasir/pending-payments.html`  
**Endpoint**: `GET /api-kasir/get-pending-payments`

**Query Database**:

```javascript
const pendingPayments = await prisma.pembayaran.findMany({
  where: {
    transaction_status: 'pending',  // ⚠️ Filter: PENDING
    metode_pembayaran: 'cash'
  },
  include: {
    pelanggan: true,
    antrian_cuci: true,
    pesanan_kafe: {
      include: {
        menu: true
      }
    },
    diskon: true
  },
  orderBy: {
    transaction_time: 'desc'
  }
});
```

**Tampilan Kasir**:
```
╔════════════════════════════════════════╗
║  PEMBAYARAN PENDING                    ║
╠════════════════════════════════════════╣
║ ID: #123                               ║
║ Pelanggan: Budi Santoso                ║
║ Plat: B 1234 XY (Toyota Avanza)        ║
║ ─────────────────────────────────────  ║
║ Pesanan:                               ║
║  - Kopi Latte x1 = Rp 25.000           ║
║  - Nasi Goreng x2 = Rp 40.000          ║
║ Cuci Mobil (Sedang) = Rp 30.000        ║
║ ─────────────────────────────────────  ║
║ Diskon 10% = -Rp 9.500                 ║
║ ─────────────────────────────────────  ║
║ TOTAL: Rp 80.000                       ║
║                                        ║
║ [✅ Konfirmasi Bayar] [❌ Batal]       ║
╚════════════════════════════════════════╝
```

---

#### **STEP 4: Kasir Konfirmasi Pembayaran**

**Endpoint**: `POST /api-kasir/confirm-payment`  
**File**: `/routes/api-kasir/api-kasir.js` line 1252-1279

**Proses**:

```javascript
router.post('/confirm-payment', checkLogin, async (req, res) => {
  const { id_pembayaran, id_antrian } = req.body;
  
  try {
    // ✅ UPDATE: Status PENDING → SETTLEMENT
    const updatedPembayaran = await prisma.pembayaran.update({
      where: { id_pembayaran: parseInt(id_pembayaran) },
      data: { 
        transaction_status: 'settlement',  // ⚠️ LUNAS!
        payment_type: 'cash_immediate'
      }
    });
    
    console.log('Payment confirmed successfully:', updatedPembayaran.id_pembayaran);
    
    res.json({
      message: 'Pembayaran berhasil dikonfirmasi',
      pembayaran: updatedPembayaran
    });
  } catch (error) {
    console.error('Error confirming payment:', error);
    res.status(500).json({ error: 'Gagal mengkonfirmasi pembayaran' });
  }
});
```

**PENTING**: Setelah status berubah ke `settlement`, **tidak ada trigger otomatis untuk create voucher diskon!**

⚠️ **BUG POTENSIAL**: Voucher otomatis hanya dibuat di webhook Midtrans (endpoint `/api/notification`). Untuk pembayaran cash yang dikonfirmasi kasir, **voucher tidak otomatis dibuat**.

---

#### **STEP 5: Sistem Buat Voucher Otomatis? (TIDAK OTOMATIS!)**

**Masalah**: Endpoint `confirm-payment` HANYA update status, **TIDAK** ada logika untuk create voucher otomatis!

**Solusi yang Seharusnya**:

Setelah update status ke `settlement`, seharusnya sistem:
1. Hitung total transaksi 30 hari terakhir
2. Cek apakah qualified untuk voucher
3. Buat voucher baru jika memenuhi syarat

**Tapi saat ini TIDAK DIIMPLEMENTASIKAN!**

---

## 🏪 METODE 2: CASH DARI KASIR LANGSUNG

### **Alur Lengkap:**

```
[KASIR] --input pesanan--> [SETTLEMENT langsung] --sistem--> [VOUCHER OTOMATIS]
```

### **Step-by-Step:**

#### **STEP 1: Kasir Input Pesanan**

**Halaman**: `/views/kasir/pesan-makanan.html` atau form kasir lain  
**Fungsi**: Form input customer + pesanan

**Data yang diinput**:
- Customer Type: Member atau Guest
- Nama Customer
- Email (jika member)
- No. Telepon
- Plat Nomor
- Merek Mobil
- Pesanan Menu (optional)
- Metode Pembayaran: Cash atau Midtrans
- Payment Timing: **Bayar Sekarang** atau **Bayar Nanti**

---

#### **STEP 2: Kasir Submit Pembayaran**

**Endpoint**: `POST /api-kasir/bayar-gabungan`  
**File**: `/routes/api-kasir/api-kasir.js` line 647-1100+

**Proses**:

```javascript
router.post('/bayar-gabungan', checkLogin, async (req, res) => {
  const { 
    customer_type,      // 'member' atau 'guest'
    customer_name, 
    customer_email, 
    customer_phone, 
    vehicle_number, 
    vehicle_brand, 
    menu_items,         // Array pesanan menu
    metode_pembayaran,  // 'cash' atau 'midtrans'
    payment_timing      // 'immediate' atau 'later'
  } = req.body;
  
  // 1. Validasi input
  // ... (banyak validasi)
  
  // 2. Handle Customer (Member atau Guest)
  let id_pelanggan;
  
  if (customer_type === 'member' && customer_email) {
    // Cari member existing
    const pelanggan = await prisma.pelanggan.findFirst({ 
      where: { email: customer_email } 
    });
    id_pelanggan = pelanggan.id_pelanggan;
  } else {
    // Buat guest customer temporary
    const guestPelanggan = await prisma.pelanggan.create({
      data: {
        email: `guest_${Date.now()}@temp.com`,
        password: 'guest_password',
        nama: customer_name
      }
    });
    id_pelanggan = guestPelanggan.id_pelanggan;
  }
  
  // 3. Determine transaction status
  let transactionStatus;
  
  if (payment_timing === 'immediate') {
    // ✅ BAYAR SEKARANG = SETTLEMENT langsung
    transactionStatus = 'settlement';
  } else {
    // ⏳ BAYAR NANTI = PENDING (harus konfirmasi nanti)
    transactionStatus = 'pending';
  }
  
  // Override for Midtrans (always pending)
  if (metode_pembayaran === 'midtrans') {
    transactionStatus = 'pending';
  }
  
  // 4. Hitung total
  let total = 0;
  
  // Hitung menu items
  if (menu_items && menu_items.length > 0) {
    for (const item of menu_items) {
      const menu = await prisma.menu_kafe.findUnique({ 
        where: { id_menu: item.id_menu } 
      });
      total += parseInt(menu.harga_menu) * item.jumlah;
    }
  }
  
  // Hitung cuci mobil (hardcoded Rp 30.000)
  total += 30000;
  
  // 5. Apply diskon jika ada
  // ... (sama seperti metode 1)
  
  // 6. Buat pembayaran
  const pembayaran = await prisma.pembayaran.create({
    data: {
      id_pelanggan,
      id_diskon: diskonId,
      metode_pembayaran: 'cash',
      gross_amount: total,
      payment_type: payment_timing === 'immediate' ? 'cash_immediate' : 'cash_later',
      transaction_status: transactionStatus,  // ⚠️ settlement atau pending
      transaction_time: new Date()
    }
  });
  
  // 7. Simpan pesanan & antrian cuci
  // ...
  
  // 8. Apply automatic discount system (HANYA JIKA SETTLEMENT!)
  if (transactionStatus === 'settlement') {
    // Hitung total transaksi 30 hari
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const totalTransactions = await prisma.pembayaran.aggregate({
      where: {
        id_pelanggan: customerId,
        transaction_time: { gte: thirtyDaysAgo },
        transaction_status: { in: ['settlement', 'capture', 'success'] }
      },
      _sum: { gross_amount: true }
    });
    
    const totalAmount = totalTransactions._sum.gross_amount || 0;
    
    // Calculate discount
    const diskonHelper = require('../../utils/diskontHelper');
    const discountInfo = await diskonHelper.calculateAutoDiscountFromDB(totalAmount);
    
    if (discountInfo) {
      // Cek apakah sudah punya voucher yang sama
      const existingVoucher = await prisma.diskon.findFirst({
        where: {
          id_pelanggan: customerId,
          persen: discountInfo.persen,
          created_at: { gte: thirtyDaysAgo }
        }
      });
      
      if (!existingVoucher) {
        // Nonaktifkan voucher lama yang lebih rendah
        await prisma.diskon.updateMany({
          where: {
            id_pelanggan: customerId,
            status: 'aktif',
            persen: { lt: discountInfo.persen }
          },
          data: { status: 'nonaktif' }
        });
        
        // Buat voucher baru
        await prisma.diskon.create({
          data: {
            id_pelanggan: customerId,
            persen: discountInfo.persen,
            status: 'aktif'
          }
        });
      }
    }
  }
  
  // 9. Response
  res.json({
    message: transactionStatus === 'settlement' 
      ? 'Pembayaran berhasil! Transaksi lunas.' 
      : 'Pesanan berhasil dibuat. Menunggu pembayaran.',
    pembayaran_id: pembayaran.id_pembayaran,
    total: total,
    status: transactionStatus
  });
});
```

---

## 📊 PERBANDINGAN KEDUA METODE

| Aspek | Metode 1: Cash User | Metode 2: Cash Kasir |
|-------|---------------------|----------------------|
| **Endpoint** | `/api/bayar-cash-user` | `/api-kasir/bayar-gabungan` |
| **Initiator** | Pelanggan (frontend) | Kasir (aplikasi kasir) |
| **Status Awal** | PENDING | SETTLEMENT (jika immediate) atau PENDING (jika later) |
| **Konfirmasi** | Butuh kasir konfirmasi | Tidak butuh (jika immediate) |
| **Endpoint Konfirmasi** | `/api-kasir/confirm-payment` | N/A |
| **Voucher Otomatis** | ❌ TIDAK (BUG!) | ✅ YA (jika settlement) |
| **Customer Type** | Hanya registered member | Member atau Guest |
| **Use Case** | User order via aplikasi pelanggan | Kasir input manual di kasir |

---

## 🐛 BUG YANG DITEMUKAN: Voucher Tidak Otomatis di Confirm Payment!

### **Masalah:**

Ketika pelanggan pesan via aplikasi dengan cash, lalu kasir konfirmasi pembayaran, status berubah menjadi `settlement` TAPI **voucher otomatis TIDAK dibuat!**

### **Penyebab:**

Endpoint `POST /api-kasir/confirm-payment` HANYA update status, tidak ada logika untuk:
- Hitung total transaksi 30 hari
- Cek qualification discount
- Create voucher baru

### **Solusi:**

Tambahkan logika automatic discount di endpoint `confirm-payment` (sama seperti di `/api-kasir/bayar-gabungan`).

---

## 🔄 FLOW DIAGRAM

### **METODE 1: Cash User**

```
┌─────────────┐
│  PELANGGAN  │
│  (APP)      │
└──────┬──────┘
       │ Pilih menu, cuci mobil
       │ Klik "Bayar Cash"
       ▼
┌──────────────────────────────────┐
│ POST /api/bayar-cash-user        │
│ - Buat pembayaran (PENDING)      │
│ - Simpan pesanan                 │
│ - Simpan antrian cuci            │
│ - Apply diskon jika ada          │
└──────┬───────────────────────────┘
       │ Response: "Datang ke kasir"
       ▼
┌─────────────┐
│   KASIR     │
│  (PENDING   │
│  PAYMENTS)  │
└──────┬──────┘
       │ Kasir lihat pending
       │ Klik "Konfirmasi Bayar"
       ▼
┌──────────────────────────────────┐
│ POST /api-kasir/confirm-payment  │
│ - Update status: SETTLEMENT      │
│ ❌ TIDAK buat voucher otomatis!  │
└──────────────────────────────────┘
```

### **METODE 2: Cash Kasir**

```
┌─────────────┐
│   KASIR     │
│  (INPUT)    │
└──────┬──────┘
       │ Input customer + pesanan
       │ Pilih "Bayar Sekarang"
       ▼
┌──────────────────────────────────┐
│ POST /api-kasir/bayar-gabungan   │
│ - Create customer (member/guest) │
│ - Buat pembayaran (SETTLEMENT)   │
│ - Simpan pesanan                 │
│ - Simpan antrian cuci            │
│ - Apply diskon jika ada          │
│ ✅ Buat voucher otomatis!        │
└──────┬───────────────────────────┘
       │ Response: "Pembayaran lunas"
       ▼
┌─────────────┐
│  SELESAI    │
└─────────────┘
```

---

## 🔧 REKOMENDASI PERBAIKAN

### **1. Fix Bug Voucher Otomatis di Confirm Payment**

Tambahkan logika di `/api-kasir/confirm-payment`:

```javascript
router.post('/confirm-payment', checkLogin, async (req, res) => {
  const { id_pembayaran, id_antrian } = req.body;
  
  try {
    // Update payment status
    const updatedPembayaran = await prisma.pembayaran.update({
      where: { id_pembayaran: parseInt(id_pembayaran) },
      data: { 
        transaction_status: 'settlement',
        payment_type: 'cash_immediate'
      },
      include: {
        pelanggan: true
      }
    });
    
    // ✅ TAMBAHKAN: Automatic discount system
    const customerId = updatedPembayaran.id_pelanggan;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const totalTransactions = await prisma.pembayaran.aggregate({
      where: {
        id_pelanggan: customerId,
        transaction_time: { gte: thirtyDaysAgo },
        transaction_status: { in: ['settlement', 'capture', 'success'] }
      },
      _sum: { gross_amount: true }
    });
    
    const totalAmount = totalTransactions._sum.gross_amount || 0;
    const diskonHelper = require('../../utils/diskontHelper');
    const discountInfo = await diskonHelper.calculateAutoDiscountFromDB(totalAmount);
    
    if (discountInfo) {
      const existingVoucher = await prisma.diskon.findFirst({
        where: {
          id_pelanggan: customerId,
          persen: discountInfo.persen,
          created_at: { gte: thirtyDaysAgo }
        }
      });
      
      if (!existingVoucher) {
        // Nonaktifkan voucher lama yang lebih rendah
        await prisma.diskon.updateMany({
          where: {
            id_pelanggan: customerId,
            status: 'aktif',
            persen: { lt: discountInfo.persen }
          },
          data: { status: 'nonaktif' }
        });
        
        // Buat voucher baru
        await prisma.diskon.create({
          data: {
            id_pelanggan: customerId,
            persen: discountInfo.persen,
            status: 'aktif'
          }
        });
        
        console.log(`✅ Voucher ${discountInfo.persen}% created for customer ${customerId}`);
      }
    }
    
    res.json({
      message: 'Pembayaran berhasil dikonfirmasi',
      pembayaran: updatedPembayaran
    });
  } catch (error) {
    console.error('Error confirming payment:', error);
    res.status(500).json({ error: 'Gagal mengkonfirmasi pembayaran' });
  }
});
```

---

## 📝 KESIMPULAN

### **Ringkasan Alur Cash:**

1. **User Order Cash** → Pending → Kasir Konfirmasi → Settlement → **❌ Tidak ada voucher otomatis (BUG!)**
2. **Kasir Input Cash Immediate** → Settlement langsung → **✅ Voucher otomatis dibuat**
3. **Kasir Input Cash Later** → Pending → Kasir Konfirmasi → Settlement → **❌ Tidak ada voucher otomatis (BUG!)**

### **Yang Perlu Diperbaiki:**

✅ Endpoint `/api-kasir/confirm-payment` harus tambahkan logika automatic discount  
✅ Endpoint `/api-kasir/update-payment-status` juga perlu dicek (kemungkinan sama)

---

**Tanggal**: 22 Oktober 2025  
**Status**: ⚠️ BUG DITEMUKAN - Perlu Perbaikan  
**Priority**: MEDIUM (Voucher otomatis tidak dibuat untuk cash user)

