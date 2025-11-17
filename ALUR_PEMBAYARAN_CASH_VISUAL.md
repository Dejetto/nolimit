# 🎨 ALUR PEMBAYARAN CASH - VISUAL DIAGRAM

## 📱 METODE 1: PELANGGAN PESAN VIA APP (Bayar di Kasir)

```
┌─────────────────────────────────────────────────────────────────┐
│                      PELANGGAN (APP)                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ 1. Pilih menu + cuci mobil
                              │ 2. Centang "Gunakan Diskon" (jika ada)
                              │ 3. Klik "Bayar Cash"
                              │
                              ▼
        ┌────────────────────────────────────────────────┐
        │  API: POST /api/bayar-cash-user                │
        │  ─────────────────────────────────────────     │
        │  ✓ Buat pembayaran (STATUS: PENDING)           │
        │  ✓ Simpan pesanan menu                         │
        │  ✓ Buat antrian cuci (STATUS: antrian)         │
        │  ✓ Apply diskon jika ada voucher               │
        │  ✓ Response: ID Pembayaran #123                │
        └────────────────────┬───────────────────────────┘
                              │
                              │ Alert ke Pelanggan:
                              │ "Pesanan berhasil!"
                              │ "ID: 123, Total: Rp 80.000"
                              │ "Datang ke kasir untuk bayar"
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                         DATABASE                                │
│  ─────────────────────────────────────────────────────────────  │
│  pembayaran:     #123 | status: PENDING    | Rp 80.000         │
│  antrian_cuci:   #3   | status: antrian    | B 1234 XY         │
│  pesanan_kafe:   2 items                                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Pelanggan datang ke kasir
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    KASIR (TAB: ANTRIAN)                         │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #3                           [ANTRIAN]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Budi Santoso                                     ║           │
│  ║ B 1234 XY - Toyota Avanza                        ║           │
│  ║ Status Pembayaran: 🟡 Pending                   ║           │
│  ║                                                  ║           │
│  ║ [▶ Proses]  [❌ Cancel]                          ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Kasir klik "Proses"
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   KASIR (TAB: DIPROSES)                         │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #3                          [DIPROSES]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Budi Santoso                                     ║           │
│  ║ B 1234 XY - Toyota Avanza                        ║           │
│  ║ Status Pembayaran: 🟡 Pending                   ║           │
│  ║                                                  ║           │
│  ║ [✅ Selesai]  [🔊 Panggil]                      ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Cuci selesai
                              │ Kasir klik "Selesai"
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    KASIR (TAB: SELESAI)                         │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #3                           [SELESAI]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Budi Santoso                                     ║           │
│  ║ B 1234 XY - Toyota Avanza                        ║           │
│  ║ Status Pembayaran: 🟡 Pending (Bayar Nanti)     ║           │
│  ║ Total Bayar: Rp 80.000                           ║           │
│  ║                                                  ║           │
│  ║ ┌──────────────────────────────────────────┐    ║           │
│  ║ │ ⚠️ BELUM DIBAYAR                         │ ⚡  ║  ← Berkedip
│  ║ │ Konfirmasi pembayaran terlebih dahulu!   │    ║           │
│  ║ └──────────────────────────────────────────┘    ║           │
│  ║                                                  ║           │
│  ║ [🔊 Panggil]                                     ║           │
│  ║ [💰 Konfirmasi Pembayaran] ⚡⚡⚡               ║  ← Berkedip
│  ║                                                  ║           │
│  ║ ℹ Tombol "Diambil" akan muncul setelah         ║           │
│  ║   pembayaran dikonfirmasi                       ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ ❌ TIDAK BISA AMBIL MOBIL!
                              │
                              │ Customer bayar Rp 80.000
                              │ Kasir terima uang
                              │ Kasir klik "💰 Konfirmasi Pembayaran"
                              │
                              ▼
        ┌────────────────────────────────────────────────┐
        │  API: POST /api-kasir/confirm-payment          │
        │  ────────────────────────────────────────────  │
        │  ✓ Update: PENDING → SETTLEMENT                │
        │  ✓ Nonaktifkan voucher yang dipakai            │
        │  ✓ Hitung total transaksi 30 hari              │
        │  ✓ Calculate discount qualification            │
        │  ✓ Buat voucher baru (Bronze/Silver/Gold)      │
        │  ✓ Alert: "Pembayaran berhasil!"               │
        └────────────────────┬───────────────────────────┘
                              │
                              │ Halaman refresh otomatis
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                KASIR (TAB: SELESAI - REFRESH)                   │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #3                           [SELESAI]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Budi Santoso                                     ║           │
│  ║ B 1234 XY - Toyota Avanza                        ║           │
│  ║ Status Pembayaran: ✅ Lunas                      ║           │
│  ║                                                  ║           │
│  ║ [🔊 Panggil]                                     ║           │
│  ║ [✅ Diambil] ⬅️ SEKARANG MUNCUL!               ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ ✅ SEKARANG BISA AMBIL MOBIL!
                              │ Kasir klik "Diambil"
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   KASIR (TAB: DIAMBIL)                          │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #3                           [DIAMBIL]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Budi Santoso                                     ║           │
│  ║ B 1234 XY - Toyota Avanza                        ║           │
│  ║                                                  ║           │
│  ║ ✅ Mobil sudah diambil pelanggan                 ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🏪 METODE 2: KASIR INPUT LANGSUNG (Bayar Sekarang)

```
┌─────────────────────────────────────────────────────────────────┐
│                  KASIR (INPUT PESANAN)                          │
│  ─────────────────────────────────────────────────────────────  │
│  Form Input:                                                    │
│  - Tipe: ● Member  ○ Guest                                      │
│  - Nama: Ani Wijaya                                             │
│  - Email: ani@email.com                                         │
│  - HP: 08123456789                                              │
│  - Plat: B 5678 CD                                              │
│  - Merek: Honda Jazz                                            │
│  - Menu: Es Teh (Rp 10.000)                                     │
│  - Metode: ● Cash  ○ Midtrans                                   │
│  - Waktu: ● Bayar Sekarang  ○ Bayar Nanti                       │
│                                                                 │
│  [💳 Submit Pembayaran]                                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Customer bayar langsung
                              │ Kasir terima uang
                              │ Kasir klik "Submit"
                              │
                              ▼
        ┌────────────────────────────────────────────────┐
        │  API: POST /api-kasir/bayar-gabungan           │
        │  ────────────────────────────────────────────  │
        │  ✓ Create/Find customer                        │
        │  ✓ Buat pembayaran (STATUS: SETTLEMENT) ✅     │
        │  ✓ Simpan pesanan                              │
        │  ✓ Buat antrian cuci (STATUS: antrian)         │
        │  ✓ Hitung total 30 hari                        │
        │  ✓ Buat voucher otomatis (jika qualified)      │
        │  ✓ Response: "Pembayaran lunas!"               │
        └────────────────────┬───────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         DATABASE                                │
│  ─────────────────────────────────────────────────────────────  │
│  pembayaran:     #124 | status: SETTLEMENT ✅ | Rp 40.000      │
│  antrian_cuci:   #4   | status: antrian       | B 5678 CD      │
│  diskon:         Voucher 5% dibuat (jika qualified)             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Kasir proses cuci
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   KASIR (TAB: DIPROSES)                         │
│  (Sama seperti biasa - proses cuci)                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Cuci selesai
                              │ Klik "Selesai"
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    KASIR (TAB: SELESAI)                         │
│  ─────────────────────────────────────────────────────────────  │
│  ╔══════════════════════════════════════════════════╗           │
│  ║ #4                           [SELESAI]           ║           │
│  ╠══════════════════════════════════════════════════╣           │
│  ║ Ani Wijaya                                       ║           │
│  ║ B 5678 CD - Honda Jazz                           ║           │
│  ║ Status Pembayaran: ✅ Lunas                      ║           │
│  ║                                                  ║           │
│  ║ [🔊 Panggil]                                     ║           │
│  ║ [✅ Diambil] ⬅️ LANGSUNG MUNCUL (SUDAH LUNAS)  ║           │
│  ╚══════════════════════════════════════════════════╝           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ ✅ BISA AMBIL MOBIL LANGSUNG!
                              │ Klik "Diambil"
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        SELESAI                                  │
│  Customer dapat voucher 5% (jika qualified)                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎭 PERBANDINGAN VISUAL

### **SEBELUM KONFIRMASI (Pembayaran Pending)**

```
╔════════════════════════════════════════════════════════════════╗
║  #3 - Budi Santoso                       [SELESAI]             ║
╠════════════════════════════════════════════════════════════════╣
║  🚗 B 1234 XY - Toyota Avanza                                  ║
║  ⏱️  10:30 - Durasi: 1 jam 15 menit                            ║
║  💰 Status Pembayaran: 🟡 Pending (Bayar Nanti)               ║
║  💵 Total Bayar: Rp 80.000                                     ║
║                                                                ║
║  ┌──────────────────────────────────────────────────────────┐ ║
║  │ ⚠️⚠️⚠️  BELUM DIBAYAR  ⚠️⚠️⚠️                        │ ║ ⚡
║  │ Konfirmasi pembayaran terlebih dahulu!                   │ ║ Berkedip
║  └──────────────────────────────────────────────────────────┘ ║
║                                                                ║
║  ┌────────────────┐  ┌──────────────────────────────────────┐ ║
║  │ 🔊 Panggil     │  │ 💰 Konfirmasi Pembayaran           │⚡║ Berkedip
║  └────────────────┘  └──────────────────────────────────────┘ ║
║                                                                ║
║  ℹ️  Tombol "Diambil" akan muncul setelah pembayaran          ║
║     dikonfirmasi                                               ║
╚════════════════════════════════════════════════════════════════╝
          ↑
          │
      ❌ MOBIL TIDAK BISA DIAMBIL!
```

### **SETELAH KONFIRMASI (Pembayaran Lunas)**

```
╔════════════════════════════════════════════════════════════════╗
║  #3 - Budi Santoso                       [SELESAI]             ║
╠════════════════════════════════════════════════════════════════╣
║  🚗 B 1234 XY - Toyota Avanza                                  ║
║  ⏱️  10:30 - Durasi: 1 jam 15 menit                            ║
║  💰 Status Pembayaran: ✅ Lunas                                ║
║                                                                ║
║  ┌────────────────┐  ┌────────────────┐                       ║
║  │ 🔊 Panggil     │  │ ✅ Diambil     │                       ║
║  └────────────────┘  └────────────────┘                       ║
╚════════════════════════════════════════════════════════════════╝
          ↑
          │
      ✅ MOBIL BISA DIAMBIL!
```

---

## 🎬 DEMO SKENARIO REAL

### **Skenario: Customer Bayar Nanti**

```
┌───────────────────────────────────────────────────────────────┐
│ 09:00 AM                                                      │
├───────────────────────────────────────────────────────────────┤
│ Budi buka app → Pesan kopi + cuci mobil → Bayar Cash         │
│                                                               │
│ 🖥️ UI Budi:                                                  │
│ "Pesanan berhasil! ID: #123                                   │
│  Total: Rp 80.000                                             │
│  Datang ke kasir untuk pembayaran"                            │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ 09:15 AM                                                      │
├───────────────────────────────────────────────────────────────┤
│ Budi datang ke kasir → Bilang "ID saya 123, mau cuci dulu"   │
│                                                               │
│ 🖥️ Kasir:                                                    │
│ - Buka tab "Antrian"                                          │
│ - Lihat ID #123 (Budi)                                        │
│ - Klik "Proses"                                               │
│ - Budi cuci mobil                                             │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ 09:35 AM                                                      │
├───────────────────────────────────────────────────────────────┤
│ Cuci selesai                                                  │
│                                                               │
│ 🖥️ Kasir:                                                    │
│ - Tab "Diproses" → Klik "Selesai"                            │
│ - Sistem panggil: "Nomor antrian 3, Budi Santoso"            │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ 09:40 AM                                                      │
├───────────────────────────────────────────────────────────────┤
│ Budi datang ambil mobil                                       │
│                                                               │
│ 🖥️ Kasir:                                                    │
│ - Buka tab "Selesai"                                          │
│ - Lihat ID #123 (Budi)                                        │
│                                                               │
│   ┌─────────────────────────────────────────────┐            │
│   │ ⚠️⚠️  BELUM DIBAYAR  ⚠️⚠️              │ ⚡         │
│   │ Total: Rp 80.000                            │            │
│   │ [💰 Konfirmasi Pembayaran] ⚡⚡           │            │
│   └─────────────────────────────────────────────┘            │
│                                                               │
│ - Kasir bilang: "Total Rp 80.000 pak"                         │
│ - Budi bayar Rp 100.000                                       │
│ - Kasir klik "💰 Konfirmasi Pembayaran"                      │
│                                                               │
│   Dialog Konfirmasi:                                          │
│   ┌───────────────────────────────────────────┐              │
│   │ Konfirmasi pembayaran untuk antrian #123? │              │
│   │                                           │              │
│   │ Total: Rp 80.000                          │              │
│   │                                           │              │
│   │ Status akan berubah menjadi "Lunas"       │              │
│   │ dan tombol "Diambil" akan muncul          │              │
│   │                                           │              │
│   │        [Batal]        [OK]                │              │
│   └───────────────────────────────────────────┘              │
│                                                               │
│ - Kasir klik "OK"                                             │
│ - Alert: "Pembayaran berhasil dikonfirmasi!"                  │
│ - Halaman refresh                                             │
│                                                               │
│   ┌─────────────────────────────────────────────┐            │
│   │ Status Pembayaran: ✅ Lunas                │            │
│   │ [🔊 Panggil]  [✅ Diambil]                 │            │
│   └─────────────────────────────────────────────┘            │
│                                                               │
│ - Kasir klik "Diambil"                                        │
│ - Serahkan mobil ke Budi                                      │
│ - Serahkan kembalian Rp 20.000                                │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ 09:45 AM                                                      │
├───────────────────────────────────────────────────────────────┤
│ ✅ TRANSAKSI SELESAI                                          │
│                                                               │
│ Background Process (Otomatis):                                │
│ - Total transaksi Budi 30 hari = Rp 350.000                  │
│ - Qualified untuk Silver (10%)                                │
│ - Voucher 10% dibuat otomatis                                 │
│ - Budi dapat notif di app: "Selamat! Anda dapat voucher 10%" │
└───────────────────────────────────────────────────────────────┘
```

---

## 🔔 NOTIFIKASI & FEEDBACK

### **Untuk Kasir:**

| Event | Alert Message |
|-------|---------------|
| Konfirmasi bayar berhasil | "Pembayaran berhasil dikonfirmasi! Status berubah menjadi lunas. Tombol 'Diambil' sekarang tersedia." |
| Konfirmasi bayar gagal | "Gagal mengkonfirmasi pembayaran: [error message]" |

### **Console Log (Backend):**

```
========== CONFIRM PAYMENT START ==========
Payment ID: 123, Antrian ID: 45
✓ Payment status updated to settlement
✓ Used voucher (ID: 3) deactivated
→ Checking automatic discount for customer: 5
✓ Found 3 active discount rule(s)
✓ Total transactions in last 30 days: Rp 350.000
✓ Customer qualifies for Silver discount (10%)
→ Creating new discount voucher...
✓ Deactivated 1 lower tier voucher(s)
✓ Voucher 10% created successfully for customer 5
========== CONFIRM PAYMENT END (Success) ==========
```

---

## 🎯 KEUNTUNGAN FITUR INI

✅ **Keamanan Finansial**  
- Mobil tidak bisa diambil sebelum bayar
- Mencegah customer kabur tanpa bayar

✅ **User Experience**  
- Visual indicator jelas (badge berkedip)
- Tombol yang tepat muncul di waktu yang tepat
- Pesan informatif untuk kasir

✅ **Otomasi Voucher**  
- Voucher otomatis dibuat setelah konfirmasi
- Tidak perlu manual tracking
- Customer langsung dapat reward

✅ **Audit Trail**  
- Logging lengkap setiap konfirmasi
- Mudah tracking masalah
- History lengkap di database

---

## 🧪 CARA TESTING

### **Test Manual:**

1. **Login sebagai Pelanggan**
   - Pesan cuci mobil + makanan
   - Klik "Bayar Cash"
   - Catat ID Pembayaran

2. **Login sebagai Kasir**
   - Tab "Antrian" → Lihat pesanan baru
   - Klik "Proses"
   - Tunggu (simulasi cuci)
   - Klik "Selesai"

3. **Cek Tab "Selesai"**
   - ✅ Harus ada badge "BELUM DIBAYAR" (berkedip)
   - ✅ Harus ada tombol "Konfirmasi Pembayaran" (berkedip)
   - ✅ Tombol "Diambil" TIDAK boleh muncul

4. **Konfirmasi Pembayaran**
   - Klik "Konfirmasi Pembayaran"
   - Klik "OK" di dialog
   - Wait for refresh

5. **Verifikasi Setelah Konfirmasi**
   - ✅ Badge berubah: "Lunas"
   - ✅ Tombol "Diambil" sekarang muncul
   - ✅ Klik "Diambil" → berhasil

6. **Cek Database**
   ```sql
   SELECT * FROM pembayaran WHERE id_pembayaran = 123;
   -- Expected: transaction_status = 'settlement'
   
   SELECT * FROM diskon WHERE id_pelanggan = X AND status = 'aktif';
   -- Expected: Voucher baru (jika qualified)
   ```

---

## 📊 RINGKASAN

### **File yang Dimodifikasi:**

| File | Perubahan | Line |
|------|-----------|------|
| `/routes/api-kasir/api-kasir.js` | Tambah automatic discount di confirm-payment | 1251-1380 |
| `/views/kasir/antrian.html` | Tambah CSS animation & badge warning | 428-466, 994-999 |

### **Fitur yang Ditambahkan:**

✅ Visual indicator pembayaran pending (badge berkedip)  
✅ Tombol konfirmasi pembayaran (pulse animation)  
✅ Logika show/hide tombol "Diambil" berdasarkan status bayar  
✅ Automatic discount system di confirm-payment  
✅ Logging lengkap untuk debugging  
✅ Error handling komprehensif  

---

**Status**: ✅ SELESAI - Fitur konfirmasi pembayaran lengkap!  
**Tanggal**: 22 Oktober 2025  
**Ready for**: PRODUCTION 🚀

