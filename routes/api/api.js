// ===== IMPOR MODUL YANG DIPERLUKAN =====
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

// ===== INISIALISASI PRISMA CLIENT =====
const prisma = new PrismaClient();

// ===== IMPOR MIDTRANS CLIENT =====
const midtransClient = require('midtrans-client');

// ===== MIDDLEWARE AUTENTIKASI =====
// Fungsi untuk mengecek apakah pengguna sudah login
function isAuthenticated(req, res, next) {
    if (req.session.userId) {
        next(); // Lanjutkan jika pengguna sudah login
    } else {
        res.status(401).json({ message: "Tidak terotentikasi" });
    }
}

// ==================== AUTENTIKASI PELANGGAN ====================
// Endpoint untuk registrasi pelanggan baru
router.post('/registrasi-pelanggan', async (req, res) => {
  const { email, password, nama } = req.body;
  
  // Validasi input wajib
  if (!email || !password || !nama) {
    return res.status(400).json({ error: 'Semua field (email, password, nama) harus diisi' });
  }
  
  try {
    // Hash password sebelum disimpan ke database
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Membuat akun pelanggan baru
    const pelanggan = await prisma.pelanggan.create({
      data: { email, password: hashedPassword, nama }
    });
    res.json(pelanggan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Endpoint untuk login pelanggan
router.post('/login-pelanggan', async (req, res) => {
  const { email, password } = req.body;

  // Validasi input email dan password
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password harus diisi' });
  }

  try {
    // Mencari pelanggan berdasarkan email
    const pelanggan = await prisma.pelanggan.findUnique({ where: { email } });

    if (!pelanggan) {
      return res.status(401).json({ error: 'Email tidak ditemukan' });
    }

    // Verifikasi password dengan bcrypt
    const isMatch = await bcrypt.compare(password, pelanggan.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password salah' });
    }

    // Simpan status login di session
    req.session.pelanggan = {
      id_pelanggan: pelanggan.id_pelanggan,
      email: pelanggan.email,
      nama: pelanggan.nama,
      role: 'pelanggan'
    };

    res.json({
      message: 'Login berhasil',
      data: req.session.pelanggan
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Endpoint untuk logout
router.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ message: "Gagal logout" });
        }
        res.clearCookie('connect.sid'); // Hapus cookie session
        res.json({ message: "Logout berhasil" });
    });
});

// Get all Pelanggan
router.get('/pelanggan', async (req, res) => {
  const pelanggan = await prisma.pelanggan.findMany();
  res.json(pelanggan);
});

// Get all jenis layanan cuci
router.get('/jenis-layanan', async (req, res) => {
  try {
    const layanan = await prisma.harga_cuci.findMany({
      orderBy: { id_harga: 'asc' }
    });
    res.json(layanan);
  } catch (error) {
    console.error('Error fetching jenis layanan:', error);
    res.status(500).json({ error: 'Gagal mengambil data jenis layanan' });
  }
});

router.get("/dashboard-info", async (req, res) => {
  const { pelanggan } = req.session;

  if (!pelanggan || !pelanggan.id_pelanggan) {
    return res.status(401).json({ error: 'Unauthorized: pelanggan belum login' });
  }

  const id_pelanggan = pelanggan.id_pelanggan;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  try {
    const user = await prisma.pelanggan.findUnique({
      where: { id_pelanggan: Number(id_pelanggan) },
      select: { nama: true, email: true },
    });

    if (!user) return res.status(404).json({ error: "Pelanggan tidak ditemukan." });

    const pembayaranIds = await prisma.pembayaran.findMany({
      where: {
        id_pelanggan: Number(id_pelanggan),
        transaction_time: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      select: { id_pembayaran: true }
    });

    const ids = pembayaranIds.map(p => p.id_pembayaran);
    if (ids.length === 0) {
      //return res.json({ ...user, total_pesanan: 0, total_cuci: 0 });
    }

    const pesananKafe = await prisma.pesanan_kafe.aggregate({
      _sum: { jumlah: true },
      where: { 
        id_pembayaran: { in: ids },
        pembayaran: {
          transaction_status: 'settlement',
          transaction_time: {
            gte: startOfMonth,
            lte: endOfMonth
          }
        }
      }
    });

    const jumlahCuci = await prisma.antrian_cuci.count({
      where: {
        id_pembayaran: { in: ids },
        tgl_waktu: { gte: startOfMonth, lte: endOfMonth },
        status: { not: 'menunggu' }
      }
    });

    res.json({
      ...user,
      id_pelanggan: pelanggan.id_pelanggan, // Tambahkan customer ID ke response
      total_pesanan: pesananKafe._sum.jumlah || 0,
      total_cuci: jumlahCuci
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Terjadi kesalahan server." });
  }
});

// GET menu-kafe
router.get('/menu-kafe', async (req, res) => {
  try {
    const data = await prisma.menu_kafe.findMany({
      orderBy: { id_menu: 'asc' },
      select: {
        id_menu: true,
        nama_menu: true,
        harga_menu: true,
        foto_menu: true
      }
    });
    res.json(data);
  } catch (err) {
    console.error('Gagal mengambil data menu:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data menu.' });
  }
});

//PaymentGateaway////////////////////////////////////////////////////

let snap = new midtransClient.Snap({
  isProduction: false, // ubah jadi true di production
  serverKey: 'SB-Mid-server-1Bc84-WZEI_Tvq8jH3dC9B1X'
});

router.post('/payment', async (req, res) => {
  const { id_pelanggan, nama, email, orders } = req.body;

  try {
    let total = 0;
    const itemDetails = [];

    for (const order of orders) {
      const menu = await prisma.menu_kafe.findUnique({ where: { id_menu: order.id_menu } });
      const subtotal = menu.harga_menu * order.qty;
      total += subtotal;

      itemDetails.push({
        id: 'menu-' + menu.id_menu,
        price: menu.harga_menu,
        quantity: order.qty,
        name: menu.nama_menu
      });
    }

    const pembayaran = await prisma.pembayaran.create({
      data: {
        id_pelanggan,
        metode_pembayaran: 'transfer',
        gross_amount: total,
        payment_type: 'midtrans',
        transaction_status: 'pending',
        transaction_time: new Date()
      }
    });

    // Simpan pesanan ke DB
    const pesananData = orders.map(order => ({
      id_menu: order.id_menu,
      id_pembayaran: pembayaran.id_pembayaran,
      jumlah: order.qty
    }));

    await prisma.pesanan_kafe.createMany({
      data: pesananData
    });

    // Kirim ke Midtrans dengan item_details
    const parameter = {
      transaction_details: {
        order_id: `ORDERS-${pembayaran.id_pembayaran}`,
        gross_amount: total
      },
      item_details: itemDetails,
      customer_details: {
        first_name: nama,
        email: email
      }
    };

    const snapResponse = await snap.createTransaction(parameter);
    res.json({ token: snapResponse.token });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal memproses pembayaran' });
  }
});

router.post('/payment/callback', async (req, res) => {
    const { order_id, transaction_status } = req.body;

    // Validasi: order_id dan transaction_status harus ada
    if (!order_id || !transaction_status) {
      return res.status(400).json({ error: 'order_id dan transaction_status wajib diisi' });
    }

    console.log(order_id, transaction_status);

    const id_pembayaran = parseInt(order_id.replace('ORDERS-', ''));

    // Validasi id_pembayaran
    if (isNaN(id_pembayaran)) {
      return res.status(400).json({ error: 'id_pembayaran tidak valid' });
    }
    const pembayaranAda = await prisma.pembayaran.findUnique({ where: { id_pembayaran } });
    if (!pembayaranAda) {
      return res.status(404).json({ error: 'Pembayaran tidak ditemukan' });
    }

    await prisma.pembayaran.update({
        where: { id_pembayaran },
        data: {
            transaction_status: transaction_status || 'pending',
            transaction_time: new Date()
        }
    });

    if(transaction_status == 'settlement') {
      // Update no_antrian untuk antrian_cuci pada pembayaran ini
      // 1. Ambil semua antrian hari ini (tgl_waktu = hari ini)
      const today = new Date();
      today.setHours(0,0,0,0);
      const besok = new Date(today);
      besok.setDate(today.getDate() + 1);
      // 2. Ambil semua antrian hari ini, urutkan berdasarkan tgl_waktu ASC, id_antrian ASC
      const antrians = await prisma.antrian_cuci.findMany({
        where: {
          tgl_waktu: {
            gte: today,
            lt: besok
          }
        },
        orderBy: [
          { tgl_waktu: 'asc' },
          { id_antrian: 'asc' }
        ]
      });
      // 3. Update no_antrian sesuai urutan
      for (let i = 0; i < antrians.length; i++) {
        await prisma.antrian_cuci.update({
          where: { id_antrian: antrians[i].id_antrian },
          data: { no_antrian: i + 1, status: 'antrian' }
        });
      }
    }

    res.status(200).send('OK');
});

// --- API for Order History ---
router.get('/order-history', async (req, res) => {
    const { pelanggan } = req.session;
    console.log('GET /order-history request received.');

    if (!pelanggan || !pelanggan.id_pelanggan) {
        console.log('Unauthorized: No pelanggan session found for order history.');
        return res.status(401).json({ error: 'Unauthorized: pelanggan belum login' });
    }

    const id_pelanggan = pelanggan.id_pelanggan;
    console.log('Fetching order history for pelanggan ID:', id_pelanggan);

    try {
        const orderHistory = await prisma.pembayaran.findMany({
            where: {
                id_pelanggan: Number(id_pelanggan),
            },
            orderBy: {
                transaction_time: 'desc', // Sort from newest to oldest
            },
            include: {
                // Include pesanan_kafe and its related menu details
                pesanan_kafe: {
                    include: {
                        menu_kafe: {
                            select: {
                                nama_menu: true,
                                harga_menu: true
                            }
                        }
                    }
                },
                // Include antrian_cuci if any
                antrian_cuci: {
                    select: {
                        plat_nomor: true,
                        merek_mobil: true,
                        status: true,
                    }
                }
            },
        });

        // Format data to be easily consumed by the frontend
        const formattedHistory = orderHistory.map(pembayaran => ({
            pembayaran: {
                id_pembayaran: pembayaran.id_pembayaran,
                gross_amount: pembayaran.gross_amount,
                transaction_status: pembayaran.transaction_status,
                transaction_time: pembayaran.transaction_time,
                metode_pembayaran: pembayaran.metode_pembayaran,
            },
            // Ensure pesanan_kafe items always have a 'menu_kafe' property, even if null
            pesanan_kafe: pembayaran.pesanan_kafe.map(pk => ({
                nama_menu: pk.menu_kafe ? pk.menu_kafe.nama_menu : 'Menu Dihapus', // Provide fallback
                harga_menu: pk.menu_kafe ? parseInt(pk.menu_kafe.harga_menu) : 0, // Provide fallback
                jumlah: pk.jumlah,
            })),
            antrian_cuci: pembayaran.antrian_cuci.map(ac => ({
                plat_nomor: ac.plat_nomor,
                merek_mobil: ac.merek_mobil,
                status: ac.status,
            }))
        }));

        // console.log('Successfully fetched and formatted order history for pelanggan ID:', id_pelanggan, '. Count:', formattedHistory.length);
        res.json(formattedHistory);

    } catch (error) {
        console.log('Error fetching order history for pelanggan ID:', id_pelanggan);
        console.error('Error details:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ error: 'Terjadi kesalahan saat mengambil riwayat pesanan.' });
    }
});

// POST /api-kasir/bayar-gabungan
router.post('/bayar-gabungan', async (req, res) => {
  const { id_pelanggan, pesanan, antrian_cuci } = req.body;
  if (!id_pelanggan || (!pesanan && !antrian_cuci)) {
    return res.status(400).json({ error: 'Data tidak lengkap' });
  }
  try {
    let total = 0;
    let itemDetails = [];

    // 1. Hitung total dari pesanan makanan/minuman
    if (pesanan && pesanan.length > 0) {
      for (const p of pesanan) {
        const menu = await prisma.menu_kafe.findUnique({ where: { id_menu: p.id_menu } });
        const subtotal = parseInt(menu.harga_menu) * p.jumlah;
        total += subtotal;
        itemDetails.push({
          id: 'menu-' + menu.id_menu,
          price: parseInt(menu.harga_menu),
          quantity: p.jumlah,
          name: menu.nama_menu
        });
      }
    }

    // 2. Hitung total dari antrian cuci
    if (antrian_cuci && antrian_cuci.length > 0) {
      // Ambil semua harga cuci dari database
      const hargaCuciData = await prisma.harga_cuci.findMany({
        orderBy: { id_harga: 'asc' }
      });
      
      for (const a of antrian_cuci) {
        // Cari harga berdasarkan jenis layanan yang dipilih
        const layananTerpilih = a.jenis_layanan || 'Cuci Kendaraan'; // default ke Cuci Kendaraan
        const hargaData = hargaCuciData.find(item => item.nama_layanan === layananTerpilih);
        const hargaCuci = hargaData ? hargaData.harga : 30000; // fallback default
        
        total += hargaCuci;
        itemDetails.push({
          id: 'cuci-' + a.plat_nomor,
          price: hargaCuci,
          quantity: 1,
          name: `${layananTerpilih} ${a.plat_nomor} (${a.merek_mobil})`
        });
      }
    }

    // 3. Buat pembayaran
    const pembayaran = await prisma.pembayaran.create({
      data: {
        id_pelanggan,
        metode_pembayaran: 'midtrans',
        gross_amount: total,
        payment_type: 'midtrans',
        transaction_status: 'pending',
        transaction_time: new Date()
      }
    });

    // 5. Simpan pesanan makanan/minuman
    if (pesanan && pesanan.length > 0) {
      await prisma.pesanan_kafe.createMany({
        data: pesanan.map(p => ({
          id_menu: p.id_menu,
          jumlah: p.jumlah,
          id_pembayaran: pembayaran.id_pembayaran
        }))
      });
    }

    // 6. Simpan antrian cuci
    if (antrian_cuci && antrian_cuci.length > 0) {
      await prisma.antrian_cuci.createMany({
        data: antrian_cuci.map(a => ({
          plat_nomor: a.plat_nomor,
          merek_mobil: a.merek_mobil,
          no_antrian: 0,
          status: 'menunggu',
          tgl_waktu: new Date(),
          id_pembayaran: pembayaran.id_pembayaran
        }))
      });
    }

    // 7. Buat transaksi ke Midtrans
    let snap = new midtransClient.Snap({
      isProduction: false,
      serverKey: "SB-Mid-server-1Bc84-WZEI_Tvq8jH3dC9B1X"
    });

    // Ambil data pelanggan untuk customer_details
    const pelanggan = await prisma.pelanggan.findUnique({ where: { id_pelanggan } });

    let parameter = {
      transaction_details: {
        order_id: `ORDERS-${pembayaran.id_pembayaran}`,
        gross_amount: total
      },
      item_details: itemDetails,
      customer_details: {
        first_name: pelanggan ? pelanggan.nama : "Pelanggan",
        email: pelanggan ? pelanggan.email : "pelanggan@email.com"
      }
    };

    const midtransRes = await snap.createTransaction(parameter);
    
    // Broadcast update to all connected clients via Socket.IO for realtime updates
    const io = req.app.get('io');
    if (io) {
      try {
        const queueData = await getQueueData();
        io.emit('queue-update', queueData);
        console.log('Socket.IO: Queue update broadcasted after Midtrans transaction');
      } catch (socketError) {
        console.error('Error broadcasting queue update:', socketError);
      }
    }

    res.status(201).json({
      message: 'Silakan lanjutkan pembayaran via Midtrans',
      midtrans: midtransRes,
      id_pembayaran: pembayaran.id_pembayaran
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal membuat pembayaran' });
  }
});

// POST /api/bayar-cash-user (untuk user, pembayaran cash dengan status pending)
router.post('/bayar-cash-user', async (req, res) => {
  const { id_pelanggan, pesanan, antrian_cuci } = req.body;
  
  console.log('=== BAYAR-CASH-USER ENDPOINT CALLED ===');
  console.log('Request body:', req.body);
  console.log('id_pelanggan value:', id_pelanggan);
  console.log('id_pelanggan type:', typeof id_pelanggan);
  console.log('id_pelanggan truthy check:', !!id_pelanggan);
  
  // Validasi input dengan logging yang lebih detail
  if (!id_pelanggan || id_pelanggan === null || id_pelanggan === undefined || id_pelanggan === '') {
    console.log('❌ Validation failed: id_pelanggan is falsy');
    return res.status(400).json({ 
      error: 'ID pelanggan wajib diisi',
      received_value: id_pelanggan,
      received_type: typeof id_pelanggan
    });
  }
  
  if (!pesanan && !antrian_cuci) {
    return res.status(400).json({ error: 'Pesanan atau antrian cuci wajib diisi' });
  }
  
  try {
    // 1. Buat pembayaran dengan status pending
    const pembayaran = await prisma.pembayaran.create({
      data: {
        id_pelanggan,
        metode_pembayaran: 'cash',
        gross_amount: 0, // akan diupdate
        payment_type: 'manual',
        transaction_status: 'pending', // Status pending untuk pembayaran cash user
        transaction_time: new Date()
      }
    });
    
    console.log('Payment created:', pembayaran.id_pembayaran);
    
    let total = 0;
    let pesananResult = null;
    let antrianCuciResult = null;
    
    // 2. Proses pesanan makanan/minuman jika ada
    if (pesanan && pesanan.length > 0) {
      console.log('Processing menu orders:', pesanan);
      
      const validPesanan = [];
      const invalidMenuIds = [];
      
      for (const item of pesanan) {
        const menu = await prisma.menu_kafe.findUnique({ where: { id_menu: item.id_menu } });
        if (menu) {
          const subtotal = parseInt(menu.harga_menu) * item.jumlah;
          total += subtotal;
          validPesanan.push({
            id_menu: item.id_menu,
            jumlah: item.jumlah,
            id_pembayaran: pembayaran.id_pembayaran
          });
          console.log('Menu item processed:', { menu: menu.nama_menu, quantity: item.jumlah, subtotal });
        } else {
          console.log('⚠️ Menu not found:', item.id_menu);
          invalidMenuIds.push(item.id_menu);
        }
      }
      
      if (invalidMenuIds.length > 0) {
        console.log('⚠️ Invalid menu IDs detected:', invalidMenuIds);
        // Rollback pembayaran jika ada menu yang tidak valid
        await prisma.pembayaran.delete({
          where: { id_pembayaran: pembayaran.id_pembayaran }
        });
        return res.status(400).json({ 
          error: 'Beberapa menu tidak valid atau sudah dihapus',
          invalid_menu_ids: invalidMenuIds,
          message: 'Silakan refresh halaman dan coba lagi.'
        });
      }
      
      if (validPesanan.length > 0) {
        pesananResult = await prisma.pesanan_kafe.createMany({
          data: validPesanan
        });
        console.log('Menu orders created successfully');
      }
    }
    
    // 3. Proses antrian cuci jika ada
    if (antrian_cuci && antrian_cuci.length > 0) {
      console.log('Processing car wash queue:', antrian_cuci);
      
      // Ambil semua harga cuci dari database
      const hargaCuciData = await prisma.harga_cuci.findMany({
        orderBy: { id_harga: 'asc' }
      });
      
      // Generate nomor antrian
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const todayQueueCount = await prisma.antrian_cuci.count({
        where: {
          tgl_waktu: {
            gte: today,
            lt: tomorrow
          }
        }
      });
      
      const noAntrian = todayQueueCount + 1;
      console.log('Generated queue number:', noAntrian);
      
      for (const antrian of antrian_cuci) {
        // Cari harga berdasarkan jenis layanan yang dipilih
        const layananTerpilih = antrian.jenis_layanan || 'Cuci Kendaraan'; // default ke Cuci Kendaraan
        const hargaData = hargaCuciData.find(item => item.nama_layanan === layananTerpilih);
        const hargaCuci = hargaData ? hargaData.harga : 30000; // fallback default
        
        total += hargaCuci;
        
        antrianCuciResult = await prisma.antrian_cuci.create({
          data: {
            plat_nomor: antrian.plat_nomor,
            merek_mobil: antrian.merek_mobil,
            no_antrian: noAntrian,
            status: 'antrian', // Status antrian untuk menunggu pembayaran
            tgl_waktu: new Date(),
            id_pembayaran: pembayaran.id_pembayaran
          }
        });
        
        console.log('Car wash queue created:', antrianCuciResult.id_antrian);
      }
    }
    
    // 4. Update pembayaran dengan total
    await prisma.pembayaran.update({
      where: { id_pembayaran: pembayaran.id_pembayaran },
      data: { 
        gross_amount: total
      }
    });
    
    console.log('Payment amount updated to:', total);
    
    // 5. Response sukses dengan status pending
    res.status(201).json({
      message: 'Pesanan berhasil dibuat. Silakan lakukan pembayaran di kasir.',
      pembayaran_id: pembayaran.id_pembayaran,
      total: total,
      status: 'pending',
      pesanan: pesananResult,
      antrian_cuci: antrianCuciResult,
      payment_instructions: 'Silakan datang ke kasir untuk melakukan pembayaran tunai. Tunjukkan ID pembayaran: ' + pembayaran.id_pembayaran
    });
    
    // Broadcast update to all connected clients via Socket.IO for realtime updates
    const io = req.app.get('io');
    if (io) {
      try {
        const queueData = await getQueueData();
        io.emit('queue-update', queueData);
        console.log('Socket.IO: Queue update broadcasted after cash transaction');
      } catch (socketError) {
        console.error('Error broadcasting queue update:', socketError);
      }
    }
    
  } catch (error) {
    console.error('Error in bayar-cash-user:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    
    res.status(500).json({ 
      error: 'Gagal membuat pesanan',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== PASSWORD MANAGEMENT ====================
// PUT update password pelanggan
router.put('/ubah-password', async (req, res) => {
  const { email, password_lama, password_baru } = req.body;

  if (!email || !password_lama || !password_baru) {
    return res.status(400).json({ error: 'Email, password lama, dan password baru harus diisi' });
  }

  try {
    // Cek apakah pelanggan ada
    const pelanggan = await prisma.pelanggan.findUnique({ 
      where: { email } 
    });
    
    if (!pelanggan) {
      return res.status(404).json({ error: 'Pelanggan tidak ditemukan' });
    }

    // Verifikasi password lama
    const isMatch = await bcrypt.compare(password_lama, pelanggan.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password lama salah' });
    }

    // Hash password baru
    const hashedPassword = await bcrypt.hash(password_baru, 10);
    
    // Update password
    await prisma.pelanggan.update({
      where: { id_pelanggan: pelanggan.id_pelanggan },
      data: { password: hashedPassword }
    });

    res.json({ 
      message: 'Password berhasil diubah',
      id_pelanggan: pelanggan.id_pelanggan,
      nama: pelanggan.nama,
      email: pelanggan.email
    });
  } catch (error) {
    console.error('Gagal update password pelanggan:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat update password pelanggan' });
  }
});

// GET profile pelanggan (untuk keperluan ubah password)
router.get('/profile-pelanggan', async (req, res) => {
  try {
    // Cek session pelanggan
    if (!req.session.pelanggan || !req.session.pelanggan.id_pelanggan) {
      return res.status(401).json({ error: 'Pelanggan belum login' });
    }

    const id_pelanggan = req.session.pelanggan.id_pelanggan;
    
    const pelanggan = await prisma.pelanggan.findUnique({
      where: { id_pelanggan: parseInt(id_pelanggan) },
      select: {
        id_pelanggan: true,
        nama: true,
        email: true
      }
    });
    
    if (!pelanggan) {
      return res.status(404).json({ error: 'Pelanggan tidak ditemukan' });
    }
    
    res.json(pelanggan);
  } catch (error) {
    console.error('Gagal mengambil profile pelanggan:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil profile pelanggan' });
  }
});

// ==================== HELPER FUNCTION FOR SOCKET.IO ====================
// Helper function to get queue data for broadcasting
async function getQueueData() {
  try {
    // Get current processing orders
    const current = await prisma.antrian_cuci.findMany({
      where: { status: 'diproses' },
      include: {
        pembayaran: {
          include: {
            pelanggan: { select: { nama: true, email: true } }
          }
        }
      },
      orderBy: { tgl_waktu: 'asc' }
    });

    // Get waiting orders (status 'antrian')
    const waiting = await prisma.antrian_cuci.findMany({
      where: { 
        status: 'antrian'
      },
      include: {
        pembayaran: {
          include: {
            pelanggan: { select: { nama: true, email: true } }
          }
        }
      },
      orderBy: { tgl_waktu: 'asc' }
    });

    // Get completed orders (last 10)
    const completed = await prisma.antrian_cuci.findMany({
      where: { status: 'selesai' },
      include: {
        pembayaran: {
          include: {
            pelanggan: { select: { nama: true, email: true } }
          }
        }
      },
      orderBy: { tgl_waktu: 'desc' },
      take: 10
    });

    // Get running text messages
    const runningTexts = await prisma.pesan_layar.findMany({
      orderBy: {
        id_pesan: 'asc'
      }
    });

    return {
      current: current.map(item => ({
        id: item.id_antrian,
        nama_pelanggan: item.pembayaran?.pelanggan?.nama || 'Guest',
        email_pelanggan: item.pembayaran?.pelanggan?.email || null,
        jenis_layanan: 'Cuci Standar',
        status: item.status,
        created_at: item.tgl_waktu,
        updated_at: item.tgl_waktu,
        plat_nomor: item.plat_nomor,
        merek_mobil: item.merek_mobil
      })),
      waiting: waiting.map(item => ({
        id: item.id_antrian,
        nama_pelanggan: item.pembayaran?.pelanggan?.nama || 'Guest',
        email_pelanggan: item.pembayaran?.pelanggan?.email || null,
        jenis_layanan: 'Cuci Standar',
        status: item.status,
        created_at: item.tgl_waktu,
        updated_at: item.tgl_waktu,
        plat_nomor: item.plat_nomor,
        merek_mobil: item.merek_mobil
      })),
      completed: completed.map(item => ({
        id: item.id_antrian,
        nama_pelanggan: item.pembayaran?.pelanggan?.nama || 'Guest',
        email_pelanggan: item.pembayaran?.pelanggan?.email || null,
        jenis_layanan: 'Cuci Standar',
        status: item.status,
        created_at: item.tgl_waktu,
        updated_at: item.tgl_waktu,
        plat_nomor: item.plat_nomor,
        merek_mobil: item.merek_mobil
      })),
      runningTexts: runningTexts.map(item => ({
        id: item.id_pesan,
        pesan: item.pesan
      }))
    };
  } catch (error) {
    console.error('Error getting queue data:', error);
    return { current: [], waiting: [], completed: [], runningTexts: [] };
  }
}

module.exports = router;
