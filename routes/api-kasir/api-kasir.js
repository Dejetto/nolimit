// ===== IMPOR MODUL YANG DIPERLUKAN =====
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const midtransClient = require('midtrans-client');

// ===== INISIALISASI PRISMA CLIENT DAN KONFIGURASI =====
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'; // Gunakan environment variable

// ==================== AUTENTIKASI KASIR ====================
// Endpoint untuk login kasir
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  console.log('=== LOGIN ENDPOINT CALLED ===');
  console.log('Login attempt for email:', email);
  console.log('Session before login:', req.session);
  console.log('Session ID before login:', req.sessionID);
  
  // Validasi input email dan password
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password wajib diisi' });
  }
  
  try {
    // Mencari kasir berdasarkan email
    const kasir = await prisma.kasir.findUnique({ where: { email } });
    if (!kasir) {
      console.log('❌ Kasir not found for email:', email);
      return res.status(401).json({ error: 'Email atau password salah' });
    }
    
    // Verifikasi password dengan bcrypt
    const valid = await bcrypt.compare(password, kasir.password);
    if (!valid) {
      console.log('❌ Invalid password for email:', email);
      return res.status(401).json({ error: 'Email atau password salah' });
    }
    
    console.log('✅ Login successful for kasir:', kasir.email);
    
    // Menyimpan data kasir di session
    req.session.kasir = {
      id_kasir: kasir.id_kasir,
      email: kasir.email,
      nama: kasir.nama,
      role: 'kasir'
    };
    
    console.log('Session after setting kasir data:', req.session);
    console.log('Session ID after login:', req.sessionID);
    
    // Force session save
    req.session.save((err) => {
      if (err) {
        console.error('❌ Session save error:', err);
        return res.status(500).json({ error: 'Gagal menyimpan session' });
      }
      
      console.log('✅ Session saved successfully');
      console.log('Final session data:', req.session);
      
      res.json({
        message: 'Login berhasil',
        data: req.session.kasir,
        sessionID: req.sessionID
      });
    });
    
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Gagal login' });
  }
});

// GET /api-kasir/members - Get member data for select option (excludes guest emails)
router.get('/members', async (req, res) => {
    try {
        const { search } = req.query;
        
        // Base filter: exclude all guest emails
        let whereClause = {
            NOT: {
                email: {
                    contains: 'guest'
                }
            }
        };
        
        // If search term provided, combine with guest exclusion
        if (search && search.trim() !== '') {
            whereClause = {
                AND: [
                    {
                        // Exclude guest emails
                        NOT: {
                            email: {
                                contains: 'guest'
                            }
                        }
                    },
                    {
                        // Search by email
                        email: {
                            contains: search
                        }
                    }
                ]
            };
        }
        
        console.log('Search query:', search);
        console.log('Where clause:', JSON.stringify(whereClause, null, 2));
        
        // Use raw query for case-insensitive search
        let members;
        if (search && search.trim() !== '') {
            // Search with case-insensitive filter
            members = await prisma.$queryRaw`
                SELECT id_pelanggan, email, nama 
                FROM pelanggan 
                WHERE LOWER(email) NOT LIKE LOWER('%guest%')
                AND LOWER(email) LIKE LOWER(${`%${search}%`})
                ORDER BY nama ASC 
                LIMIT 20
            `;
        } else {
            // No search, just exclude guest emails
            members = await prisma.$queryRaw`
                SELECT id_pelanggan, email, nama 
                FROM pelanggan 
                WHERE LOWER(email) NOT LIKE LOWER('%guest%')
                ORDER BY nama ASC 
                LIMIT 20
            `;
        }
        
        console.log('Found members:', members.length);
        console.log('Members:', members.map(m => ({ email: m.email, nama: m.nama })));
        
        res.json(members);
    } catch (error) {
        console.error('Error fetching members:', error);
        res.status(500).json({ error: 'Gagal mengambil data member' });
    }
});

// POST /api-kasir/logout
router.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ message: "Gagal logout" });
        }
        res.clearCookie('connect.sid'); // Hapus cookie session
        res.json({ message: "Logout berhasil" });
    });
});

// POST /api/kasir/register
router.post('/register', async (req, res) => {
  const { email, password, nama } = req.body;
  
  // Validasi input
  if (!email || !password || !nama) {
    return res.status(400).json({ error: 'Email, password, dan nama wajib diisi' });
  }
  
  // Validasi email format (opsional)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Format email tidak valid' });
  }
  
  // Validasi password minimal 6 karakter
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter' });
  }
  
  try {
    // Cek apakah email sudah terdaftar
    const existingKasir = await prisma.kasir.findUnique({ where: { email } });
    if (existingKasir) {
      return res.status(409).json({ error: 'Email sudah terdaftar' });
    }
    
    // Hash password dengan bcrypt (salt rounds = 10)
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Simpan kasir baru ke database
    const newKasir = await prisma.kasir.create({
      data: {
        email,
        password: hashedPassword, // Password yang sudah di-hash
        nama
      }
    });
    
    // Generate JWT token untuk auto-login setelah register
    const token = jwt.sign(
      { id_kasir: newKasir.id_kasir, email: newKasir.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    // Response sukses (tanpa mengirim password)
    res.status(201).json({
      id_kasir: newKasir.id_kasir,
      email: newKasir.email,
      nama: newKasir.nama,
      token: token,
      message: 'Kasir berhasil didaftarkan'
    });
    
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Gagal mendaftarkan kasir' });
  }
});

// Middleware untuk verifikasi JWT token
const checkLogin = (req, res, next) => {
  console.log('=== CHECKLOGIN MIDDLEWARE CALLED ===');
  console.log('Request URL:', req.url);
  console.log('Request method:', req.method);
  console.log('Session data:', req.session);
  console.log('Kasir session:', req.session.kasir);
  console.log('Session ID:', req.sessionID);
  
  if (req.session && req.session.kasir) {
    console.log('✅ User authenticated:', req.session.kasir.email);
    next(); // Lanjutkan jika kasir sudah login
  } else {
    console.log('❌ User not authenticated');
    console.log('Session exists:', !!req.session);
    console.log('Kasir exists:', !!(req.session && req.session.kasir));
    
    res.status(401).json({ 
      error: "Tidak terotentikasi", 
      message: "Silakan login terlebih dahulu",
      sessionExists: !!req.session,
      kasirExists: !!(req.session && req.session.kasir),
      sessionID: req.sessionID
    });
  }
};

// GET /api/kasir/profile (protected route)
router.get('/profile', checkLogin, async (req, res) => {
  try {
    console.log('=== PROFILE ENDPOINT CALLED ===');
    console.log('Session data:', req.session);
    console.log('Session kasir:', req.session.kasir);
    console.log('Session ID:', req.sessionID);
    
    if (!req.session.kasir || !req.session.kasir.id_kasir) {
      console.log('❌ No kasir session found');
      return res.status(401).json({ 
        error: 'Session kasir tidak ditemukan',
        sessionExists: !!req.session,
        kasirExists: !!(req.session && req.session.kasir),
        sessionID: req.sessionID
      });
    }
    
    const kasir = await prisma.kasir.findUnique({
      where: { id_kasir: req.session.kasir.id_kasir }
    });
    
    if (!kasir) {
      console.log('❌ Kasir not found in database');
      return res.status(404).json({ error: 'Data kasir tidak ditemukan' });
    }
    
    console.log('✅ Kasir found:', kasir.email);
    
    res.json({
      id_kasir: kasir.id_kasir,
      email: kasir.email,
      nama: kasir.nama
    });
  } catch (err) {
    console.error('Profile endpoint error:', err);
    res.status(500).json({ error: 'Gagal mengambil data kasir' });
  }
});

// ==================== PAYMENT ENDPOINTS ====================
// Test endpoint untuk debug customer ID issue
router.post('/test-customer-creation', checkLogin, async (req, res) => {
  try {
    const { customer_type, customer_name, customer_email, customer_phone } = req.body;
    
    console.log('=== TESTING CUSTOMER CREATION ===');
    console.log('Request body:', req.body);
    
    let id_pelanggan = null;
    let customerName = customer_name;
    
    console.log('Processing customer type:', customer_type);
    
    // Handle customer (registered or guest)
    if (customer_type === 'member' && customer_email) {
      console.log('Processing member customer with email:', customer_email);
      // Registered customer
      try {
        const pelanggan = await prisma.pelanggan.findFirst({ where: { email: customer_email } });
        if (!pelanggan) {
          return res.status(404).json({ error: 'Pelanggan tidak ditemukan' });
        }
        id_pelanggan = pelanggan.id_pelanggan;
        customerName = pelanggan.nama;
        console.log('Member found:', { id_pelanggan, customerName });
      } catch (dbError) {
        console.error('Error finding member:', dbError);
        return res.status(500).json({ error: 'Gagal mencari data member' });
      }
    } else {
      console.log('Processing guest customer');
      // Guest customer - create temporary customer record
      try {
        const guestPelanggan = await prisma.pelanggan.create({
          data: {
            email: `guest_${Date.now()}@temp.com`,
            password: 'guest_password', // temporary password
            nama: customerName
          }
        });
        id_pelanggan = guestPelanggan.id_pelanggan;
        console.log('Guest customer created:', { id_pelanggan, customerName });
      } catch (dbError) {
        console.error('Error creating guest customer:', dbError);
        return res.status(500).json({ error: 'Gagal membuat data pelanggan guest' });
      }
    }
    
    console.log('Customer processing completed. ID:', id_pelanggan);
    
    // Test pembayaran creation
    let pembayaran;
    try {
      pembayaran = await prisma.pembayaran.create({
        data: {
          id_pelanggan,
          metode_pembayaran: 'cash',
          gross_amount: 50000,
          payment_type: 'manual',
          transaction_status: 'settlement',
          transaction_time: new Date()
        }
      });
      console.log('Test payment created successfully:', pembayaran);
    } catch (dbError) {
      console.error('Error creating test payment:', dbError);
      return res.status(500).json({ error: 'Gagal membuat test pembayaran' });
    }
    
    // Cleanup test data
    try {
      await prisma.pembayaran.delete({ where: { id_pembayaran: pembayaran.id_pembayaran } });
      console.log('Test data cleaned up successfully');
    } catch (cleanupError) {
      console.error('Error cleaning up test data:', cleanupError);
    }
    
    res.json({
      success: true,
      customer_type,
      customer_name,
      customer_email,
      id_pelanggan,
      customerName,
      test_payment: pembayaran,
      message: `Customer ${customer_type} created successfully with ID: ${id_pelanggan}`
    });
    
  } catch (error) {
    console.error('Error testing customer creation:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat testing customer creation: ' + error.message });
  }
});

// POST /api-kasir/bayar-gabungan (untuk aplikasi mobile, kasir manual/cash)
router.post('/bayar-gabungan', checkLogin, async (req, res) => {
  console.log('=== BAYAR-GABUNGAN ENDPOINT CALLED ===');
  console.log('Session kasir:', req.session.kasir);
  console.log('Request headers:', req.headers);
  
  const { customer_type, customer_name, customer_email, customer_phone, vehicle_number, vehicle_brand, menu_items, metode_pembayaran, payment_timing } = req.body;
  
  console.log('Received request body:', req.body);
  
  // Validasi input yang lebih detail
  if (!customer_name || customer_name.trim() === '') {
    return res.status(400).json({ error: 'Nama pelanggan wajib diisi' });
  }
  
  if (!customer_phone || customer_phone.trim() === '') {
    return res.status(400).json({ error: 'Nomor telepon wajib diisi' });
  }
  
  if (!vehicle_number || vehicle_number.trim() === '') {
    return res.status(400).json({ error: 'Plat nomor kendaraan wajib diisi' });
  }
  
  if (!vehicle_brand || vehicle_brand.trim() === '') {
    return res.status(400).json({ error: 'Merek kendaraan wajib diisi' });
  }
  
  if (!customer_type || !['member', 'guest'].includes(customer_type)) {
    return res.status(400).json({ error: 'Tipe pelanggan tidak valid' });
  }
  
  if (customer_type === 'member' && (!customer_email || customer_email.trim() === '')) {
    return res.status(400).json({ error: 'Email member wajib diisi untuk tipe member' });
  }
  
  if (!metode_pembayaran || !['cash', 'midtrans'].includes(metode_pembayaran)) {
    return res.status(400).json({ error: 'Metode pembayaran tidak valid' });
  }
  
  if (!payment_timing || !['immediate', 'later'].includes(payment_timing)) {
    return res.status(400).json({ error: 'Waktu pembayaran tidak valid' });
  }
  
  // Validate that "Bayar Nanti" is only allowed for car wash service without menu items
  if (payment_timing === 'later' && menu_items && menu_items.length > 0) {
    return res.status(400).json({ 
      error: '"Bayar Nanti" hanya tersedia untuk layanan cuci kendaraan saja. Jika ada pesanan makanan, wajib bayar langsung.' 
    });
  }
  
  // Validasi menu_items jika ada
  if (menu_items && Array.isArray(menu_items)) {
    for (const item of menu_items) {
      if (!item.id_menu || !item.jumlah || item.jumlah <= 0) {
        return res.status(400).json({ error: 'Data menu tidak valid' });
      }
    }
  }
  
  try {
    let id_pelanggan = null;
    let customerName = customer_name;
    
    console.log('Processing customer type:', customer_type);
    
    // Handle customer (registered or guest)
    if (customer_type === 'member' && customer_email) {
      console.log('Processing member customer with email:', customer_email);
      // Registered customer
      try {
        const pelanggan = await prisma.pelanggan.findFirst({ where: { email: customer_email } });
        if (!pelanggan) {
          return res.status(404).json({ error: 'Pelanggan tidak ditemukan' });
        }
        id_pelanggan = pelanggan.id_pelanggan;
        customerName = pelanggan.nama;
        console.log('Member found:', { id_pelanggan, customerName });
      } catch (dbError) {
        console.error('Error finding member:', dbError);
        return res.status(500).json({ error: 'Gagal mencari data member' });
      }
    } else {
      console.log('Processing guest customer');
      // Guest customer - create temporary customer record
      try {
        const guestPelanggan = await prisma.pelanggan.create({
          data: {
            email: `guest_${Date.now()}@temp.com`,
            password: 'guest_password', // temporary password
            nama: customerName
          }
        });
        id_pelanggan = guestPelanggan.id_pelanggan;
        console.log('Guest customer created:', { id_pelanggan, customerName });
      } catch (dbError) {
        console.error('Error creating guest customer:', dbError);
        return res.status(500).json({ error: 'Gagal membuat data pelanggan guest' });
      }
    }
    
    console.log('Customer processing completed. ID:', id_pelanggan);
    console.log('=== CUSTOMER CREATION DEBUG ===');
    console.log('Final id_pelanggan value:', id_pelanggan);
    console.log('Final id_pelanggan type:', typeof id_pelanggan);
    console.log('Final customerName:', customerName);
    
    // Validate customer ID
    if (!id_pelanggan) {
      console.error('❌ CRITICAL ERROR: id_pelanggan is null/undefined after customer creation!');
      return res.status(500).json({ error: 'Gagal membuat customer ID yang valid' });
    }
    
    let total = 0;
    let pesananResult = null;
    let antrianCuciResult = null;
    let pembayaran;
    
    // Use payment_type field to store payment timing information
    let paymentType;
    if (metode_pembayaran === 'midtrans') {
      paymentType = 'midtrans';
    } else if (payment_timing === 'immediate') {
      paymentType = 'cash_immediate';
    } else {
      paymentType = 'cash_later';
    }
    
    let metodePembayaran = metode_pembayaran === 'midtrans' ? 'midtrans' : 'cash';
    
    // Determine transaction status based on payment timing
    let transactionStatus;
    if (payment_timing === 'immediate') {
      // Immediate payment: status is settlement (lunas)
      transactionStatus = 'settlement';
    } else {
      // Later payment: status is pending (belum dibayar)
      transactionStatus = 'pending';
    }
    
    // Override for midtrans (always pending until payment confirmation)
    if (metode_pembayaran === 'midtrans') {
      transactionStatus = 'pending';
    }

    console.log('Payment method:', metode_pembayaran);
    console.log('Payment type:', paymentType);
    console.log('Transaction status:', transactionStatus);

    // 1. Buat pembayaran
    console.log('Creating payment record...');
    try {
      console.log('=== PAYMENT CREATION DEBUG ===');
      console.log('Using id_pelanggan for payment:', id_pelanggan);
      console.log('Payment data:', {
        id_pelanggan,
        metode_pembayaran: metodePembayaran,
        payment_type: paymentType,
        transaction_status: transactionStatus
      });
      
      pembayaran = await prisma.pembayaran.create({
        data: {
          id_pelanggan,
          metode_pembayaran: metodePembayaran,
          gross_amount: 0, // akan diupdate
          payment_type: paymentType,
          transaction_status: transactionStatus,
          transaction_time: new Date()
        }
      });
      console.log('Payment created successfully:', pembayaran.id_pembayaran);
      console.log('Payment record:', pembayaran);
    } catch (dbError) {
      console.error('Error creating payment:', dbError);
      return res.status(500).json({ error: 'Gagal membuat pembayaran' });
    }

    // 2. Proses pesanan makanan/minuman jika ada
    if (menu_items && menu_items.length > 0) {
      console.log('Processing menu items:', menu_items);
      try {
        for (const item of menu_items) {
          const menu = await prisma.menu_kafe.findUnique({ where: { id_menu: item.id_menu } });
          if (menu) {
            const subtotal = parseInt(menu.harga_menu) * item.jumlah;
            total += subtotal;
            console.log('Menu item processed:', { menu: menu.nama_menu, quantity: item.jumlah, subtotal });
          }
        }
        pesananResult = await prisma.pesanan_kafe.createMany({
          data: menu_items.map(item => ({
            id_menu: item.id_menu,
            jumlah: item.jumlah,
            id_pembayaran: pembayaran.id_pembayaran
          }))
        });
        console.log('Menu orders created successfully');
      } catch (dbError) {
        console.error('Error processing menu orders:', dbError);
        return res.status(500).json({ error: 'Gagal memproses pesanan menu' });
      }
    } else {
      console.log('No menu items to process');
    }
    
    // 3. Proses antrian cuci (selalu ada untuk transaksi kasir)
    console.log('Processing car wash queue...');
    // Ambil semua harga cuci dari database
    const hargaCuciData = await prisma.harga_cuci.findMany({
      orderBy: { id_harga: 'asc' }
    });
    
    // Cari harga berdasarkan jenis layanan yang dipilih (default ke Cuci Kendaraan)
    const layananTerpilih = req.body.jenis_layanan || 'Cuci Kendaraan';
    const hargaData = hargaCuciData.find(item => item.nama_layanan === layananTerpilih);
    const hargaCuci = hargaData ? hargaData.harga : 30000; // fallback default
    
    total += hargaCuci;
    console.log('Car wash price added:', hargaCuci);
    console.log('Selected service:', layananTerpilih);
    console.log('Total so far:', total);
    
    // Generate nomor antrian
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    console.log('Counting today queue...');
    let todayQueueCount;
    try {
      todayQueueCount = await prisma.antrian_cuci.count({
        where: {
          tgl_waktu: {
            gte: today,
            lt: tomorrow
          }
        }
      });
      console.log('Today queue count:', todayQueueCount);
    } catch (dbError) {
      console.error('Error counting today queue:', dbError);
      return res.status(500).json({ error: 'Gagal menghitung antrian hari ini' });
    }
    
    const noAntrian = todayQueueCount + 1;
    console.log('Generated queue number:', noAntrian);
    
    console.log('Creating car wash queue...');
    try {
      antrianCuciResult = await prisma.antrian_cuci.create({
        data: {
          plat_nomor: vehicle_number,
          merek_mobil: vehicle_brand,
          no_antrian: noAntrian,
          status: 'antrian',
          tgl_waktu: new Date(),
          id_pembayaran: pembayaran.id_pembayaran
        }
      });
      console.log('Car wash queue created successfully:', antrianCuciResult.id_antrian);
    } catch (dbError) {
      console.error('Error creating queue:', dbError);
      return res.status(500).json({ error: 'Gagal membuat antrian cuci' });
    }
    
    // 4. Update gross_amount pembayaran
    console.log('Updating payment amount to:', total);
    try {
      await prisma.pembayaran.update({
        where: { id_pembayaran: pembayaran.id_pembayaran },
        data: { gross_amount: total }
      });
      console.log('Payment amount updated successfully');
    } catch (dbError) {
      console.error('Error updating payment amount:', dbError);
      return res.status(500).json({ error: 'Gagal mengupdate jumlah pembayaran' });
    }

    // 5. Jika midtrans, buat transaksi ke Midtrans
    if (metode_pembayaran === 'midtrans') {
      console.log('Processing Midtrans payment...');
      const midtransSnap = new midtransClient.Snap({
        isProduction: false,
        serverKey: "SB-Mid-server-1Bc84-WZEI_Tvq8jH3dC9B1X",
      });
      
      // Siapkan item_details
      let itemDetails = [];
      
      // Add car wash service
      itemDetails.push({
        id: 'cuci-' + vehicle_number,
        price: hargaCuci,
        quantity: 1,
        name: `${layananTerpilih} ${vehicle_number} (${vehicle_brand})`
      });
      
      // Add menu items
      if (menu_items && menu_items.length > 0) {
        for (const item of menu_items) {
          const menu = await prisma.menu_kafe.findUnique({ where: { id_menu: item.id_menu } });
          if (menu) {
            itemDetails.push({
              id: 'menu-' + menu.id_menu,
              price: parseInt(menu.harga_menu),
              quantity: item.jumlah,
              name: menu.nama_menu
            });
          }
        }
      }
      
      const parameter = {
        transaction_details: {
          order_id: `ORDERS-${pembayaran.id_pembayaran}`,
          gross_amount: total
        },
        item_details: itemDetails,
        customer_details: {
          first_name: customerName,
          email: customer_email || 'guest@temp.com',
          phone: customer_phone
        },
        callbacks: {
          finish: `${req.protocol}://${req.get('host')}/api/payment/callback`,
          error: `${req.protocol}://${req.get('host')}/api/payment/callback`,
          pending: `${req.protocol}://${req.get('host')}/api/payment/callback`
        }
      };
      
      try {
        const midtransRes = await midtransSnap.createTransaction(parameter);
        console.log('Midtrans transaction created successfully');
        return res.status(201).json({
          message: 'Silakan lanjutkan pembayaran via Midtrans',
          pembayaran_id: pembayaran.id_pembayaran,
          total,
          status: 'pending',
          snap_token: midtransRes.token,
          redirect_url: midtransRes.redirect_url,
          pesanan: pesananResult,
          antrian_cuci: antrianCuciResult
        });
      } catch (midtransError) {
        console.error('Midtrans error:', midtransError);
        return res.status(500).json({
          error: 'Gagal membuat transaksi Midtrans',
          details: midtransError.message
        });
      }
    }

    // Jika cash/manual
    console.log('Processing cash payment. Transaction completed successfully.');
    
    let message = 'Pembayaran kasir berhasil';
    if (payment_timing === 'later') {
      message = 'Transaksi berhasil dibuat. Pembayaran akan dilakukan setelah selesai.';
    }
    
    // Broadcast update to all connected clients via Socket.IO for realtime updates
    const io = req.app.get('io');
    if (io) {
      try {
        // Get updated queue data
        const queueData = await getQueueData();
        io.emit('queue-update', queueData);
        console.log('Socket.IO: Queue update broadcasted after new transaction');
      } catch (socketError) {
        console.error('Error broadcasting queue update:', socketError);
        // Don't fail the transaction if socket broadcast fails
      }
    }
    
    res.status(201).json({
      message: message,
      pembayaran_id: pembayaran.id_pembayaran,
      customer_id: id_pelanggan, // Tambahkan customer ID ke response
      customer_name: customerName, // Tambahkan customer name ke response
      total,
      status: transactionStatus,
      pesanan: pesananResult,
      antrian_cuci: antrianCuciResult
    });
  } catch (err) {
    console.error('Error in bayar-gabungan:', err);
    console.error('Error stack:', err.stack);
    console.error('Request body:', req.body);
    
    // Log specific error details
    if (err.code) {
      console.error('Database error code:', err.code);
    }
    if (err.meta) {
      console.error('Database error meta:', err.meta);
    }
    
    res.status(500).json({ 
      error: 'Gagal membuat pembayaran kasir',
      details: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

// GET /api-kasir/antrian-hari-ini - Get today's queue data
router.get('/antrian-hari-ini', checkLogin, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const antrianHariIni = await prisma.antrian_cuci.findMany({
      where: {
        tgl_waktu: {
          gte: today,
          lt: tomorrow
        }
      },
      include: {
        pembayaran: {
          include: {
            pelanggan: true
          }
        }
      },
      orderBy: {
        no_antrian: 'asc'
      }
    });
    
    // Group by status
    const result = {
      antrian: [],
      diproses: [],
      selesai: [],
      diambil: []
    };
    
    antrianHariIni.forEach(antrian => {
      // Determine payment timing from payment_type field
      let paymentTiming = 'immediate'; // default
      if (antrian.pembayaran.payment_type === 'cash_later') {
        paymentTiming = 'later';
      } else if (antrian.pembayaran.payment_type === 'cash_immediate') {
        paymentTiming = 'immediate';
      }
      
      const queueData = {
        id_antrian: antrian.id_antrian,
        no_antrian: antrian.no_antrian,
        plat_nomor: antrian.plat_nomor,
        merek_mobil: antrian.merek_mobil,
        status: antrian.status,
        tgl_waktu: antrian.tgl_waktu,
        nama_pelanggan: antrian.pembayaran.pelanggan.nama,
        payment_status: antrian.pembayaran.transaction_status,
        payment_timing: paymentTiming,
        id_pembayaran: antrian.pembayaran.id_pembayaran,
        gross_amount: antrian.pembayaran.gross_amount
      };
      
      switch (antrian.status) {
        case 'antrian':
          result.antrian.push(queueData);
          break;
        case 'diproses':
          result.diproses.push(queueData);
          break;
        case 'selesai':
          result.selesai.push(queueData);
          break;
        case 'diambil':
          result.diambil.push(queueData);
          break;
      }
    });
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching today\'s queue:', error);
    res.status(500).json({ error: 'Gagal mengambil data antrian hari ini' });
  }
});

// POST /api-kasir/update-status-antrian - Update queue status
router.post('/update-status-antrian', checkLogin, async (req, res) => {
  const { id_antrian, status } = req.body;
  
  if (!id_antrian || !status) {
    return res.status(400).json({ error: 'ID antrian dan status wajib diisi' });
  }
  
  if (!['antrian', 'diproses', 'selesai', 'diambil'].includes(status)) {
    return res.status(400).json({ error: 'Status tidak valid' });
  }
  
  try {
    const updatedAntrian = await prisma.antrian_cuci.update({
      where: { id_antrian: parseInt(id_antrian) },
      data: { status },
      include: {
        pembayaran: {
          include: {
            pelanggan: true
          }
        }
      }
    });
    
    // Broadcast update to all connected clients via Socket.IO for realtime updates
    const io = req.app.get('io');
    if (io) {
      try {
        const queueData = await getQueueData();
        io.emit('queue-update', queueData);
        console.log('Socket.IO: Queue update broadcasted after status change');
      } catch (socketError) {
        console.error('Error broadcasting queue update:', socketError);
      }
    }
    
    res.json({
      message: 'Status antrian berhasil diubah',
      data: {
        id_antrian: updatedAntrian.id_antrian,
        no_antrian: updatedAntrian.no_antrian,
        status: updatedAntrian.status,
        nama_pelanggan: updatedAntrian.pembayaran.pelanggan.nama,
        plat_nomor: updatedAntrian.plat_nomor
      }
    });
  } catch (error) {
    console.error('Error updating queue status:', error);
    res.status(500).json({ error: 'Gagal mengubah status antrian' });
  }
});

// POST /api-kasir/confirm-payment - Confirm payment for pending payments
router.post('/confirm-payment', checkLogin, async (req, res) => {
  const { id_pembayaran, id_antrian } = req.body;
  
  if (!id_pembayaran) {
    return res.status(400).json({ error: 'ID pembayaran wajib diisi' });
  }
  
  try {
    console.log(`\n========== CONFIRM PAYMENT START ==========`);
    console.log(`Payment ID: ${id_pembayaran}, Antrian ID: ${id_antrian || 'none (cafe only)'}`);
    
    // Update payment status to settlement with pelanggan data
    const updatedPembayaran = await prisma.pembayaran.update({
      where: { id_pembayaran: parseInt(id_pembayaran) },
      data: { 
        transaction_status: 'settlement',
        metode_pembayaran: 'cash',
        payment_type: 'cash' // Update to cash since payment is now confirmed
      },
      include: {
        pelanggan: true,
        antrian_cuci: true
      }
    });
    
    console.log('✓ Payment status updated to settlement');
    
    // Broadcast update to all connected clients via Socket.IO for realtime updates
    const io = req.app.get('io');
    if (io) {
      try {
        const queueData = await getQueueData();
        io.emit('queue-update', queueData);
        console.log('Socket.IO: Queue update broadcasted after payment confirmation');
      } catch (socketError) {
        console.error('Error broadcasting queue update:', socketError);
      }
    }
    
    console.log(`========== CONFIRM PAYMENT END (Success) ==========\n`);
    
    res.json({
      message: 'Pembayaran berhasil dikonfirmasi',
      pembayaran: updatedPembayaran
    });
  } catch (error) {
    console.error('❌ Error confirming payment:', error);
    console.error('❌ Error stack:', error.stack);
    console.log(`========== CONFIRM PAYMENT END (Error) ==========\n`);
    res.status(500).json({ error: 'Gagal mengkonfirmasi pembayaran' });
  }
});

// POST /api-kasir/cancel-antrian - Cancel queue
router.post('/cancel-antrian', checkLogin, async (req, res) => {
  const { id_antrian } = req.body;
  
  if (!id_antrian) {
    return res.status(400).json({ error: 'ID antrian wajib diisi' });
  }
  
  try {
    // Check if queue exists and is in 'antrian' status
    const antrian = await prisma.antrian_cuci.findUnique({
      where: { id_antrian: parseInt(id_antrian) }
    });
    
    if (!antrian) {
      return res.status(404).json({ error: 'Antrian tidak ditemukan' });
    }
    
    if (antrian.status !== 'antrian') {
      return res.status(400).json({ error: 'Hanya antrian dengan status "antrian" yang dapat dibatalkan' });
    }
    
    // Delete the queue
    await prisma.antrian_cuci.delete({
      where: { id_antrian: parseInt(id_antrian) }
    });
    
    res.json({ message: 'Antrian berhasil dibatalkan' });
  } catch (error) {
    console.error('Error canceling queue:', error);
    res.status(500).json({ error: 'Gagal membatalkan antrian' });
  }
});

// POST /api-kasir/update-payment-status - Update payment status from pending to settlement
router.post('/update-payment-status', checkLogin, async (req, res) => {
  const { pembayaran_id } = req.body;
  
  console.log('=== UPDATE PAYMENT STATUS ENDPOINT CALLED ===');
  console.log('Payment ID:', pembayaran_id);
  
  if (!pembayaran_id) {
    return res.status(400).json({ error: 'ID pembayaran wajib diisi' });
  }
  
  try {
    // Check if payment exists and is in pending status
    const pembayaran = await prisma.pembayaran.findUnique({
      where: { id_pembayaran: parseInt(pembayaran_id) },
      include: {
        antrian_cuci: true,
        pesanan_kafe: {
          include: {
            menu_kafe: true
          }
        }
      }
    });
    
    if (!pembayaran) {
      return res.status(404).json({ error: 'Pembayaran tidak ditemukan' });
    }
    
    if (pembayaran.transaction_status !== 'pending') {
      return res.status(400).json({ 
        error: 'Pembayaran tidak dapat diubah',
        current_status: pembayaran.transaction_status,
        message: 'Hanya pembayaran dengan status pending yang dapat diubah'
      });
    }
    
    // Update payment status to settlement
    const updatedPembayaran = await prisma.pembayaran.update({
      where: { id_pembayaran: parseInt(pembayaran_id) },
      data: { 
        transaction_status: 'settlement',
        metode_pembayaran: 'cash'
      }
    });
    
    // Update antrian status if exists
    if (pembayaran.antrian_cuci && pembayaran.antrian_cuci.length > 0) {
      for (const antrian of pembayaran.antrian_cuci) {
        await prisma.antrian_cuci.update({
          where: { id_antrian: antrian.id_antrian },
          data: { status: 'antrian' } // Set status to antrian (ready for processing)
        });
      }
    }
    
    console.log('Payment status updated successfully:', updatedPembayaran.id_pembayaran);
    
    res.json({
      message: 'Status pembayaran berhasil diubah',
      pembayaran_id: updatedPembayaran.id_pembayaran,
      status: updatedPembayaran.transaction_status,
      total: updatedPembayaran.gross_amount,
      antrian_updated: pembayaran.antrian_cuci ? pembayaran.antrian_cuci.length : 0,
      pesanan_count: pembayaran.pesanan_kafe ? pembayaran.pesanan_kafe.length : 0
    });
    
  } catch (error) {
    console.error('Error updating payment status:', error);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({ 
      error: 'Gagal mengubah status pembayaran',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// GET /api-kasir/pending-payments - Get all pending payments
router.get('/pending-payments', async (req, res) => {
  try {
    const pendingPayments = await prisma.pembayaran.findMany({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash',
        payment_type: {
          not: 'midtrans', 
        },
      },
      include: {
        pelanggan: {
          select: {
            id_pelanggan: true,
            nama: true,
            email: true
          }
        },
        antrian_cuci: {
          select: {
            id_antrian: true,
            plat_nomor: true,
            merek_mobil: true,
            no_antrian: true,
            status: true
          }
        },
        pesanan_kafe: {
          select: {
            id_pesanan: true,
            jumlah: true,
            menu_kafe: {
              select: {
                id_menu: true,
                nama_menu: true,
                harga_menu: true
              }
            }
          }
        }
      },
      orderBy: {
        transaction_time: 'desc'
      }
    });

    res.json({
      pending_payments: pendingPayments,
      total_count: pendingPayments.length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Gagal mengambil data pembayaran pending',
      details: error.message
    });
  }
});

// GET /api-kasir/pesanan-lunas - Get all completed/paid food orders
router.get('/pesanan-lunas', checkLogin, async (req, res) => {
  try {
    // Ambil pesanan yang sudah lunas dengan pesanan makanan
    const completedOrders = await prisma.pembayaran.findMany({
      where: {
        transaction_status: {
          in: ['settlement', 'capture', 'success']
        },
        pesanan_kafe: {
          some: {} // Hanya yang ada pesanan makanan
        }
      },
      include: {
        pelanggan: {
          select: {
            id_pelanggan: true,
            nama: true,
            email: true
          }
        },
        pesanan_kafe: {
          select: {
            id_pesanan: true,
            jumlah: true,
            menu_kafe: {
              select: {
                id_menu: true,
                nama_menu: true,
                harga_menu: true
              }
            }
          }
        },
        antrian_cuci: {
          select: {
            id_antrian: true,
            plat_nomor: true,
            merek_mobil: true,
            no_antrian: true,
            status: true
          }
        }
      },
      orderBy: {
        transaction_time: 'desc'
      },
      take: 100 // Limit to 100 most recent orders
    });

    // Format data untuk frontend
    const formattedOrders = completedOrders.map(order => {
      // Hitung subtotal menu
      const menuSubtotal = order.pesanan_kafe.reduce((sum, pesanan) => {
        const harga = parseInt(pesanan.menu_kafe.harga_menu);
        return sum + (harga * pesanan.jumlah);
      }, 0);
      
      return {
        id_pembayaran: order.id_pembayaran,
        transaction_time: order.transaction_time,
        transaction_status: order.transaction_status,
        metode_pembayaran: order.metode_pembayaran,
        payment_type: order.payment_type,
        gross_amount: order.gross_amount,
        pelanggan: order.pelanggan,
        pesanan_items: order.pesanan_kafe.map(p => ({
          nama: p.menu_kafe.nama_menu,
          harga: parseInt(p.menu_kafe.harga_menu),
          jumlah: p.jumlah,
          subtotal: parseInt(p.menu_kafe.harga_menu) * p.jumlah
        })),
        antrian_cuci: order.antrian_cuci,
        menu_subtotal: menuSubtotal
      };
    });

    res.json({
      completed_orders: formattedOrders,
      total_count: formattedOrders.length
    });
  } catch (error) {
    console.error('Error fetching completed orders:', error);
    res.status(500).json({
      error: 'Gagal mengambil data pesanan lunas',
      details: error.message
    });
  }
});

// GET /api-kasir/pending-payments-test - Test endpoint for pending payments
router.get('/pending-payments-test', checkLogin, async (req, res) => {
  console.log('=== TESTING PENDING PAYMENTS ENDPOINT ===');
  console.log('Session kasir:', req.session.kasir);
  
  console.log('Returning test response...');
  
  res.json({
    pending_payments: [],
    total_count: 0,
    message: 'Test response from new endpoint'
  });
});

// GET /api-kasir/debug-payments - Debug endpoint untuk mengecek data pembayaran
router.get('/debug-payments', checkLogin, async (req, res) => {
  try {
    console.log('=== DEBUG PAYMENTS ENDPOINT ===');
    
    // Get all payments
    const allPayments = await prisma.pembayaran.findMany({
      select: {
        id_pembayaran: true,
        metode_pembayaran: true,
        transaction_status: true,
        gross_amount: true,
        transaction_time: true
      },
      orderBy: {
        transaction_time: 'desc'
      }
    });
    
    // Get pending cash payments
    const pendingCashPayments = await prisma.pembayaran.findMany({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash'
      },
      select: {
        id_pembayaran: true,
        metode_pembayaran: true,
        transaction_status: true,
        gross_amount: true,
        transaction_time: true
      }
    });
    
    // Get payment counts by status
    const paymentCounts = await prisma.pembayaran.groupBy({
      by: ['transaction_status', 'metode_pembayaran'],
      _count: {
        id_pembayaran: true
      }
    });
    
    console.log('All payments count:', allPayments.length);
    console.log('Pending cash payments count:', pendingCashPayments.length);
    console.log('Payment counts by status:', paymentCounts);
    
    res.json({
      all_payments_count: allPayments.length,
      pending_cash_count: pendingCashPayments.length,
      all_payments: allPayments.slice(0, 10), // Show first 10
      pending_cash_payments: pendingCashPayments,
      payment_counts: paymentCounts
    });
    
  } catch (error) {
    console.error('Error in debug payments:', error);
    res.status(500).json({ 
      error: 'Gagal mengambil data debug',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// GET /api-kasir/test-db - Test database connection
router.get('/test-db', checkLogin, async (req, res) => {
  try {
    console.log('=== TESTING DATABASE CONNECTION ===');
    
    // Test 1: Simple count query
    console.log('Testing simple count query...');
    const totalPayments = await prisma.pembayaran.count();
    console.log('Total payments:', totalPayments);
    
    // Test 2: Simple findMany without relations
    console.log('Testing simple findMany without relations...');
    const simplePayments = await prisma.pembayaran.findMany({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash'
      },
      select: {
        id_pembayaran: true,
        transaction_status: true,
        metode_pembayaran: true
      }
    });
    console.log('Simple payments found:', simplePayments.length);
    
    // Test 3: Test pelanggan relation
    console.log('Testing pelanggan relation...');
    const paymentWithPelanggan = await prisma.pembayaran.findFirst({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash'
      },
      include: {
        pelanggan: {
          select: {
            id_pelanggan: true,
            nama: true,
            email: true
          }
        }
      }
    });
    console.log('Payment with pelanggan:', paymentWithPelanggan ? 'Found' : 'Not found');
    
    // Test 4: Test antrian_cuci relation
    console.log('Testing antrian_cuci relation...');
    const paymentWithAntrian = await prisma.pembayaran.findFirst({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash'
      },
      include: {
        antrian_cuci: {
          select: {
            id_antrian: true,
            plat_nomor: true,
            merek_mobil: true
          }
        }
      }
    });
    console.log('Payment with antrian:', paymentWithAntrian ? 'Found' : 'Not found');
    
    // Test 5: Test pesanan_kafe relation
    console.log('Testing pesanan_kafe relation...');
    const paymentWithPesanan = await prisma.pembayaran.findFirst({
      where: {
        transaction_status: 'pending',
        metode_pembayaran: 'cash'
      },
      include: {
        pesanan_kafe: {
          include: {
            menu_kafe: {
              select: {
                id_menu: true,
                nama_menu: true,
                harga_menu: true
              }
            }
          }
        }
      }
    });
    console.log('Payment with pesanan:', paymentWithPesanan ? 'Found' : 'Not found');
    
    res.json({
      message: 'Database connection test completed',
      total_payments: totalPayments,
      simple_payments_count: simplePayments.length,
      has_pelanggan_relation: !!paymentWithPelanggan,
      has_antrian_relation: !!paymentWithAntrian,
      has_pesanan_relation: !!paymentWithPesanan
    });
    
  } catch (error) {
    console.error('=== DATABASE TEST ERROR ===');
    console.error('Error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error code:', error.code);
    console.error('Error meta:', error.meta);
    
    res.status(500).json({ 
      error: 'Database test failed',
      details: error.message,
      code: error.code
    });
  }
});

// ==================== PESAN MAKANAN KASIR ====================

// POST /api-kasir/bayar-makanan-cash - Cash payment for food orders only
router.post('/bayar-makanan-cash', async (req, res) => {
  try {
    const { customerName, customerPhone, menuItems, paymentMethod } = req.body;
    
    console.log('=== BAYAR MAKANAN CASH ENDPOINT CALLED ===');
    console.log('Request body:', req.body);
    
    // Validasi input
    if (!customerName || !customerPhone || !menuItems || !paymentMethod) {
      return res.status(400).json({ 
        error: 'Semua field wajib diisi (nama, telepon, menu, metode pembayaran)' 
      });
    }
    
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      return res.status(400).json({ 
        error: 'Menu makanan wajib dipilih' 
      });
    }
    
    if (paymentMethod !== 'cash') {
      return res.status(400).json({ 
        error: 'Metode pembayaran harus cash untuk endpoint ini' 
      });
    }
    
    // Buat atau cari pelanggan guest
    let pelanggan;
    const guestEmail = `guest_${Date.now()}@piko.com`;
    
    try {
      pelanggan = await prisma.pelanggan.create({
        data: {
          email: guestEmail,
          password: 'guest_password', // Default password untuk guest
          nama: customerName
        }
      });
      console.log('✅ Guest pelanggan created:', pelanggan.id_pelanggan);
    } catch (error) {
      console.error('❌ Error creating guest pelanggan:', error);
      return res.status(500).json({ error: 'Gagal membuat data pelanggan' });
    }
    
    // Hitung total harga
    let total = 0;
    const pesananDetails = [];
    
    for (const item of menuItems) {
      const menu = await prisma.menu_kafe.findUnique({
        where: { id_menu: item.id }
      });
      
      if (!menu) {
        return res.status(400).json({ error: `Menu dengan ID ${item.id} tidak ditemukan` });
      }
      
      const itemTotal = menu.harga_menu * item.quantity;
      total += itemTotal;
      
      pesananDetails.push({
        id_menu: item.id,
        nama_menu: menu.nama_menu,
        harga: menu.harga_menu,
        quantity: item.quantity,
        subtotal: itemTotal
      });
    }
    
    console.log('📊 Total calculated:', total);
    console.log('📋 Order details:', pesananDetails);
    
    // Buat pembayaran
    const pembayaran = await prisma.pembayaran.create({
      data: {
        id_pelanggan: pelanggan.id_pelanggan,
        metode_pembayaran: 'cash',
        gross_amount: total,
        payment_type: 'food_only',
        transaction_status: 'settlement', // Langsung lunas untuk cash
        transaction_time: new Date()
      }
    });
    
    console.log('✅ Pembayaran created:', pembayaran.id_pembayaran);
    
    // Buat pesanan kafe
    const pesananKafe = await prisma.pesanan_kafe.createMany({
      data: menuItems.map(item => ({
        id_menu: item.id,
        id_pembayaran: pembayaran.id_pembayaran,
        jumlah: item.quantity
      }))
    });
    
    console.log('✅ Pesanan kafe created:', pesananKafe.count, 'items');
    
    res.status(201).json({
      message: 'Pesanan makanan berhasil dibuat',
      pembayaran_id: pembayaran.id_pembayaran,
      total: total,
      status: 'settlement',
      payment_instructions: 'Pembayaran tunai berhasil diproses. Status: Lunas',
      order_details: pesananDetails
    });
    
  } catch (error) {
    console.error('=== BAYAR MAKANAN CASH ERROR ===');
    console.error('Error:', error);
    res.status(500).json({ error: 'Gagal memproses pesanan makanan' });
  }
});

// POST /api-kasir/bayar-makanan-midtrans - Midtrans payment for food orders only
router.post('/bayar-makanan-midtrans', async (req, res) => {
  try {
    const { customerName, customerPhone, menuItems, paymentMethod } = req.body;
    
    console.log('=== BAYAR MAKANAN MIDTRANS ENDPOINT CALLED ===');
    console.log('Request body:', req.body);
    
    // Validasi input
    if (!customerName || !customerPhone || !menuItems || !paymentMethod) {
      return res.status(400).json({ 
        error: 'Semua field wajib diisi (nama, telepon, menu, metode pembayaran)' 
      });
    }
    
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      return res.status(400).json({ 
        error: 'Menu makanan wajib dipilih' 
      });
    }
    
    if (paymentMethod !== 'midtrans') {
      return res.status(400).json({ 
        error: 'Metode pembayaran harus midtrans untuk endpoint ini' 
      });
    }
    
    // Buat atau cari pelanggan guest
    let pelanggan;
    const guestEmail = `guest_${Date.now()}@piko.com`;
    
    try {
      pelanggan = await prisma.pelanggan.create({
        data: {
          email: guestEmail,
          password: 'guest_password', // Default password untuk guest
          nama: customerName
        }
      });
      console.log('✅ Guest pelanggan created:', pelanggan.id_pelanggan);
    } catch (error) {
      console.error('❌ Error creating guest pelanggan:', error);
      return res.status(500).json({ error: 'Gagal membuat data pelanggan' });
    }
    
    // Hitung total harga
    let total = 0;
    const itemDetails = [];
    
    for (const item of menuItems) {
      const menu = await prisma.menu_kafe.findUnique({
        where: { id_menu: item.id }
      });
      
      if (!menu) {
        return res.status(400).json({ error: `Menu dengan ID ${item.id} tidak ditemukan` });
      }
      
      const itemTotal = menu.harga_menu * item.quantity;
      total += itemTotal;
      
      itemDetails.push({
        id: 'menu-' + item.id,
        price: menu.harga_menu,
        quantity: item.quantity,
        name: `${menu.nama_menu} (${item.quantity}x)`
      });
    }
    
    console.log('📊 Total calculated:', total);
    console.log('📋 Item details:', itemDetails);
    
    // Buat pembayaran dengan status pending
    const pembayaran = await prisma.pembayaran.create({
      data: {
        id_pelanggan: pelanggan.id_pelanggan,
        metode_pembayaran: 'midtrans',
        gross_amount: total,
        payment_type: 'food_only',
        transaction_status: 'pending', // Pending sampai pembayaran selesai
        transaction_time: new Date()
      }
    });
    
    console.log('✅ Pembayaran created:', pembayaran.id_pembayaran);
    
    // Buat pesanan kafe
    const pesananKafe = await prisma.pesanan_kafe.createMany({
      data: menuItems.map(item => ({
        id_menu: item.id,
        id_pembayaran: pembayaran.id_pembayaran,
        jumlah: item.quantity
      }))
    });
    
    console.log('✅ Pesanan kafe created:', pesananKafe.count, 'items');
    
    // Buat transaksi ke Midtrans
    let snap = new midtransClient.Snap({
      isProduction: false,
      serverKey: "SB-Mid-server-1Bc84-WZEI_Tvq8jH3dC9B1X"
    });
    
    let parameter = {
      transaction_details: {
        order_id: `FOOD-${pembayaran.id_pembayaran}`,
        gross_amount: total
      },
      item_details: itemDetails,
      customer_details: {
        first_name: customerName,
        email: guestEmail,
        phone: customerPhone
      }
    };
    
    const midtransRes = await snap.createTransaction(parameter);
    
    console.log('✅ Midtrans transaction created');
    
    res.status(201).json({
      message: 'Silakan lanjutkan pembayaran via Midtrans',
      token: midtransRes.token,
      redirect_url: midtransRes.redirect_url,
      pembayaran_id: pembayaran.id_pembayaran,
      total: total,
      status: 'pending'
    });
    
  } catch (error) {
    console.error('=== BAYAR MAKANAN MIDTRANS ERROR ===');
    console.error('Error:', error);
    res.status(500).json({ error: 'Gagal memproses pesanan makanan' });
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
