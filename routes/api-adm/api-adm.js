// ===== IMPOR MODUL YANG DIPERLUKAN =====
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');

// ===== INISIALISASI PRISMA CLIENT =====
const prisma = new PrismaClient();

// ==================== ENDPOINT TEST ====================
// Endpoint untuk mengecek apakah API admin berfungsi dengan baik
router.get('/test', (req, res) => {
  res.json({ message: 'API Admin is working!', timestamp: new Date().toISOString() });
});

// ==================== STATISTIK DASHBOARD ====================
// Endpoint untuk mendapatkan statistik dashboard admin
router.get('/dashboard-stats', async (req, res) => {
  try {
    // Mendapatkan waktu saat ini dan batas waktu hari ini
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    // Menghitung total pelanggan unik
    const totalPelanggan = await prisma.pelanggan.count();

    // Menghitung jumlah pelanggan yang bertransaksi hari ini
    const pelangganHariIni = await prisma.pembayaran.count({
      where: {
        transaction_time: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });

    // Menghitung jumlah pesanan yang dibatalkan hari ini
    const cancelHariIni = await prisma.pembayaran.count({
      where: {
        transaction_time: {
          gte: startOfDay,
          lte: endOfDay
        },
        transaction_status: 'cancel'
      }
    });

    // Menghitung total pendapatan hari ini
    const revenueHariIni = await prisma.pembayaran.aggregate({
      where: {
        transaction_time: {
          gte: startOfDay,
          lte: endOfDay
        },
        transaction_status: 'settlement'
      },
      _sum: {
        gross_amount: true
      }
    });

    // Total orders today
    const pesananHariIni = await prisma.pesanan_kafe.aggregate({
      where: {
        pembayaran: {
          transaction_time: {
            gte: startOfDay,
            lte: endOfDay
          }
        }
      },
      _sum: {
        jumlah: true
      }
    });

    res.json({
      totalPelanggan,
      pelangganHariIni,
      cancelHariIni,
      revenueHariIni: revenueHariIni._sum.gross_amount || 0,
      pesananHariIni: pesananHariIni._sum.jumlah || 0
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Gagal mengambil statistik dashboard' });
  }
});

// ==================== HARGA CUCI MANAGEMENT ====================
// GET harga cuci
router.get('/harga-cuci', async (req, res) => {
  try {
    const hargaCuci = await prisma.harga_cuci.findMany({
      orderBy: { id_harga: 'asc' }
    });
    res.json(hargaCuci);
  } catch (error) {
    console.error('Gagal mengambil data harga cuci:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data harga cuci' });
  }
});

// ==================== HARGA CUCI PUBLIC ====================
// Endpoint untuk mendapatkan harga cuci tanpa autentikasi (untuk halaman public)
router.get('/harga-cuci-public', async (req, res) => {
  try {
    // Mengambil semua data harga cuci dengan urutan ID
    const hargaCuci = await prisma.harga_cuci.findMany({
      orderBy: { id_harga: 'asc' },
      select: {
        id_harga: true,
        nama_layanan: true,
        harga: true
      }
    });
    res.json(hargaCuci);
  } catch (error) {
    console.error('Gagal mengambil data harga cuci public:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data harga cuci' });
  }
});

// ==================== MANAGE HARGA CUCI ====================
// POST harga cuci baru
router.post('/harga-cuci', async (req, res) => {
  const { nama_layanan, harga } = req.body;
  
  if (!nama_layanan || !harga) {
    return res.status(400).json({ error: 'Nama layanan dan harga harus diisi' });
  }

  try {
    const newHarga = await prisma.harga_cuci.create({
      data: {
        nama_layanan,
        harga: parseInt(harga)
      }
    });
    res.status(201).json(newHarga);
  } catch (error) {
    console.error('Gagal menambah harga cuci:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat menambah harga cuci' });
  }
});

// PUT update harga cuci
router.put('/harga-cuci/:id', async (req, res) => {
  const { id } = req.params;
  const { nama_layanan, harga } = req.body;

  if (!nama_layanan || !harga) {
    return res.status(400).json({ error: 'Nama layanan dan harga harus diisi' });
  }

  try {
    const updatedHarga = await prisma.harga_cuci.update({
      where: { id_harga: parseInt(id) },
      data: {
        nama_layanan,
        harga: parseInt(harga)
      }
    });
    res.json(updatedHarga);
  } catch (error) {
    console.error('Gagal update harga cuci:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat update harga cuci' });
  }
});

// DELETE harga cuci
router.delete('/harga-cuci/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    await prisma.harga_cuci.delete({
      where: { id_harga: parseInt(id) }
    });
    res.json({ message: 'Harga cuci berhasil dihapus' });
  } catch (error) {
    console.error('Gagal hapus harga cuci:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat hapus harga cuci' });
  }
});

// ==================== PESAN LAYAR MANAGEMENT ====================
// GET pesan layar
router.get('/pesan-layar', async (req, res) => {
  try {
    const pesanLayar = await prisma.pesan_layar.findFirst();
    res.json(pesanLayar || { pesan: 'Selamat Datang Di Piko Carwash & Caffe' });
  } catch (error) {
    console.error('Gagal mengambil pesan layar:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil pesan layar' });
  }
});

// PUT update pesan layar
router.put('/pesan-layar', async (req, res) => {
  const { pesan } = req.body;

  if (!pesan) {
    return res.status(400).json({ error: 'Pesan harus diisi' });
  }

  try {
    let pesanLayar = await prisma.pesan_layar.findFirst();
    
    if (pesanLayar) {
      // Update existing
      pesanLayar = await prisma.pesan_layar.update({
        where: { id_pesan: pesanLayar.id_pesan },
        data: { pesan }
      });
    } else {
      // Create new
      pesanLayar = await prisma.pesan_layar.create({
        data: { pesan }
      });
    }
    
    res.json(pesanLayar);
  } catch (error) {
    console.error('Gagal update pesan layar:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat update pesan layar' });
  }
});

// ==================== PESANAN KAFE MANAGEMENT ====================
// GET pesanan kafe dengan detail
router.get('/pesanan-kafe', async (req, res) => {
  try {
    // Mengambil data pesanan kafe dengan relasi menu dan pembayaran
    const pesananKafe = await prisma.pesanan_kafe.findMany({
      include: {
        menu_kafe: {
          select: {
            nama_menu: true,
            harga_menu: true
          }
        },
        pembayaran: {
          include: {
            pelanggan: {
              select: {
                nama: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: {
        pembayaran: {
          transaction_time: 'desc'
        }
      }
    });

    // Memformat data pesanan untuk response
    const formattedPesanan = pesananKafe.map(pesanan => ({
      id_pesanan: pesanan.id_pesanan,
      nama_pelanggan: pesanan.pembayaran.pelanggan.nama,
      email_pelanggan: pesanan.pembayaran.pelanggan.email,
      nama_menu: pesanan.menu_kafe.nama_menu,
      harga_menu: pesanan.menu_kafe.harga_menu,
      jumlah: pesanan.jumlah,
      status_pembayaran: pesanan.pembayaran.transaction_status,
      tanggal: pesanan.pembayaran.transaction_time,
      total_harga: parseInt(pesanan.menu_kafe.harga_menu) * pesanan.jumlah
    }));

    res.json(formattedPesanan);
  } catch (error) {
    console.error('Gagal mengambil data pesanan kafe:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data pesanan kafe' });
  }
});

// ==================== MANAJEMEN PASSWORD ====================
// Endpoint untuk mengupdate password admin
router.put('/password-admin', async (req, res) => {
  const { email, password_lama, password_baru } = req.body;

  if (!email || !password_lama || !password_baru) {
    return res.status(400).json({ error: 'Email, password lama, dan password baru harus diisi' });
  }

  try {
    const admin = await prisma.admin.findUnique({ where: { email } });
    
    if (!admin) {
      return res.status(404).json({ error: 'Admin tidak ditemukan' });
    }

    const isMatch = await bcrypt.compare(password_lama, admin.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password lama salah' });
    }

    const hashedPassword = await bcrypt.hash(password_baru, 10);
    
    await prisma.admin.update({
      where: { id_admin: admin.id_admin },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Password admin berhasil diubah' });
  } catch (error) {
    console.error('Gagal update password admin:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat update password admin' });
  }
});

// PUT update password kasir
router.put('/password-kasir', async (req, res) => {
  const { email, password_lama, password_baru } = req.body;

  if (!email || !password_lama || !password_baru) {
    return res.status(400).json({ error: 'Email, password lama, dan password baru harus diisi' });
  }

  try {
    const kasir = await prisma.kasir.findUnique({ where: { email } });
    
    if (!kasir) {
      return res.status(404).json({ error: 'Kasir tidak ditemukan' });
    }

    const isMatch = await bcrypt.compare(password_lama, kasir.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password lama salah' });
    }

    const hashedPassword = await bcrypt.hash(password_baru, 10);
    
    await prisma.kasir.update({
      where: { id_kasir: kasir.id_kasir },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Password kasir berhasil diubah' });
  } catch (error) {
    console.error('Gagal update password kasir:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat update password kasir' });
  }
});

// POST reset password pelanggan (untuk kasir)
router.post('/reset-password-pelanggan', async (req, res) => {
  const { id_pelanggan } = req.body;

  if (!id_pelanggan) {
    return res.status(400).json({ error: 'ID pelanggan harus diisi' });
  }

  try {
    // Cek apakah pelanggan ada
    const pelanggan = await prisma.pelanggan.findUnique({
      where: { id_pelanggan: parseInt(id_pelanggan) }
    });

    if (!pelanggan) {
      return res.status(404).json({ error: 'Pelanggan tidak ditemukan' });
    }

    // Reset password ke default "123"
    const defaultPassword = "123";
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
    
    await prisma.pelanggan.update({
      where: { id_pelanggan: parseInt(id_pelanggan) },
      data: { password: hashedPassword }
    });

    res.json({ 
      message: 'Password pelanggan berhasil direset ke default "123"',
      id_pelanggan: parseInt(id_pelanggan),
      nama_pelanggan: pelanggan.nama,
      email_pelanggan: pelanggan.email
    });
  } catch (error) {
    console.error('Gagal reset password pelanggan:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat reset password pelanggan' });
  }
});

// GET daftar pelanggan untuk reset password
router.get('/daftar-pelanggan-reset', async (req, res) => {
  try {
    const pelanggan = await prisma.pelanggan.findMany({
      where: {
        email: {
          not: {
            contains: 'guest'
          }
        }
      },
      select: {
        id_pelanggan: true,
        nama: true,
        email: true
      },
      orderBy: { nama: 'asc' }
    });
    
    res.json(pelanggan);
  } catch (error) {
    console.error('Gagal mengambil daftar pelanggan:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil daftar pelanggan' });
  }
});

// ==================== PELANGGAN MANAGEMENT ====================
// ==================== ENHANCED PELANGGAN MANAGEMENT ====================
// GET pelanggan dengan statistik
router.get('/pelanggan-stats', async (req, res) => {
  try {
    const pelangganStats = await prisma.pelanggan.findMany({
      where: {
        email: {
          not: {
            contains: 'guest'
          }
        }
      },
      include: {
        pembayaran: {
          include: {
            pesanan_kafe: {
              include: {
                menu_kafe: true
              }
            },
            antrian_cuci: true
          }
        }
      }
    });

    const formattedStats = pelangganStats.map(pelanggan => {
      const totalPesanan = pelanggan.pembayaran.reduce((sum, pembayaran) => {
        return sum + pembayaran.pesanan_kafe.reduce((menuSum, pesanan) => {
          return menuSum + pesanan.jumlah;
        }, 0);
      }, 0);

      const totalCuci = pelanggan.pembayaran.reduce((sum, pembayaran) => {
        return sum + pembayaran.antrian_cuci.length;
      }, 0);

      return {
        id_pelanggan: pelanggan.id_pelanggan,
        nama_pelanggan: pelanggan.nama,
        email_pelanggan: pelanggan.email,
        no_telepon: '-', // Field no_telepon tidak ada di schema
        total_pesanan_makanan: totalPesanan,
        total_cuci_mobil: totalCuci
      };
    });

    res.json(formattedStats);
  } catch (error) {
    console.error('Gagal mengambil statistik pelanggan:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil statistik pelanggan: ' + error.message });
  }
});

// ==================== EXISTING FUNCTIONS ====================

// Registrasi Pelanggan
router.post('/registrasi-pelanggan', async (req, res) => {
  const { email, password, nama } = req.body;
  if (!email || !password || !nama) {
    return res.status(400).json({ error: 'Semua field (email, password, nama) harus diisi' });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const pelanggan = await prisma.pelanggan.create({
      data: { email, password: hashedPassword, nama }
    });
    res.json(pelanggan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login Admin
router.post('/login-admin', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password harus diisi' });
  }

  try {
    const admin = await prisma.admin.findUnique({ where: { email } });

    if (!admin) {
      return res.status(401).json({ error: 'Email tidak ditemukan' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password salah' });
    }

    // Simpan status login di session
    req.session.admin = {
      id_admin: admin.id_admin,
      email: admin.email,
      nama: admin.nama,
      role: 'admin'
    };

    res.json({
      message: 'Login berhasil',
      data: req.session.admin
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET semua data antrian cuci
router.get('/antrian-cuci', async (req, res) => {
  try {
    const data = await prisma.antrian_cuci.findMany({
    select: {
      id_antrian: false,
      no_antrian: true,
      plat_nomor: true,
      merek_mobil: true,
      status: true,
      tgl_waktu: true,
    },
    orderBy: {
      tgl_waktu: 'desc'
    }
  });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data antrian' });
  }
});

// Konfigurasi multer untuk menyimpan file dengan ekstensi asli
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // pastikan folder ini ada
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

// API endpoint untuk menambah menu
router.post('/menu-kafe', upload.single('foto_menu'), async (req, res) => {
  const { nama_menu, harga_menu } = req.body;
  const fotoMenu = req.file;

  if (!nama_menu || !harga_menu || !fotoMenu) {
    return res.status(400).json({ error: 'Nama menu, harga menu, dan foto menu harus diisi' });
  }

  try {
    // Menyimpan data menu ke database
    const newMenu = await prisma.menu_kafe.create({
      data: {
        nama_menu: nama_menu,
        harga_menu: harga_menu,
        foto_menu: fotoMenu.filename, // Simpan nama file gambar di database
      },
    });

    res.status(201).json(newMenu);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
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

// GET menu-kafe by ID
router.get('/menu-kafe/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const menu = await prisma.menu_kafe.findUnique({
      where: { id_menu: Number(id) },
      select: {
        id_menu: true,
        nama_menu: true,
        harga_menu: true,
        foto_menu: true
      }
    });
    
    if (!menu) {
      return res.status(404).json({ error: 'Menu tidak ditemukan' });
    }
    
    res.json(menu);
  } catch (err) {
    console.error('Gagal mengambil data menu:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data menu.' });
  }
});

// PUT update menu-kafe
router.put('/menu-kafe/:id', upload.single('foto_menu'), async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_menu, harga_menu } = req.body;
    const fotoMenu = req.file;

    if (!nama_menu || !harga_menu) {
      return res.status(400).json({ error: 'Nama menu dan harga menu harus diisi' });
    }

    const updateData = {
      nama_menu: nama_menu,
      harga_menu: Number(harga_menu)
    };

    // Jika ada foto baru, update foto juga
    if (fotoMenu) {
      updateData.foto_menu = fotoMenu.filename;
    }

    const updatedMenu = await prisma.menu_kafe.update({
      where: { id_menu: Number(id) },
      data: updateData
    });

    res.json(updatedMenu);
  } catch (err) {
    console.error('Gagal mengupdate menu:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengupdate menu' });
  }
});

// DELETE /menu-kafe/:id
router.delete('/menu-kafe/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.menu_kafe.delete({
      where: { id_menu: Number(id) }
    });
    res.status(200).json({ message: 'Menu berhasil dihapus' });
  } catch (err) {
    console.error('Gagal menghapus menu:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat menghapus menu' });
  }
});

// Get all Pelanggan
router.get('/pelanggan', async (req, res) => {
  const pelanggan = await prisma.pelanggan.findMany();
  res.json(pelanggan);
});

// ==================== LAPORAN ENDPOINTS ====================

// GET statistik laporan
router.get('/statistik-laporan', async (req, res) => {
  try {
    // Ambil data sederhana tanpa relasi kompleks
    const totalCuci = await prisma.antrian_cuci.count();
    const totalPesanan = await prisma.pesanan_kafe.aggregate({
      _sum: { jumlah: true }
    });
    const totalPelanggan = await prisma.pelanggan.count();
    
    // Hitung pendapatan sederhana
    const totalPendapatan = (totalCuci * 50000) + ((totalPesanan._sum.jumlah || 0) * 25000);

    // Ambil informasi periode data
    const earliestPembayaran = await prisma.pembayaran.findFirst({
      orderBy: { transaction_time: 'asc' }
    });
    
    const latestPembayaran = await prisma.pembayaran.findFirst({
      orderBy: { transaction_time: 'desc' }
    });

    res.json({
      totalPendapatan,
      totalCuci,
      totalPesanan: totalPesanan._sum.jumlah || 0,
      totalPelanggan,
      dataRange: {
        earliest: earliestPembayaran?.transaction_time,
        latest: latestPembayaran?.transaction_time
      }
    });

  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil statistik' });
  }
});

// GET laporan cuci kendaraan
router.get('/laporan-cuci', async (req, res) => {
  try {
    const { jenis, periode, tanggalMulai, tanggalAkhir } = req.query;
    
    // Set date range berdasarkan periode
    let startDate, endDate;
    const today = new Date();
    
    if (periode === 'custom' && tanggalMulai && tanggalAkhir) {
      startDate = new Date(tanggalMulai);
      endDate = new Date(tanggalAkhir);
      // Set time to start and end of day for custom range
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else {
      switch(periode) {
        case 'hari':
          startDate = new Date(today.setHours(0, 0, 0, 0));
          endDate = new Date(today.setHours(23, 59, 59, 999));
          break;
        case 'minggu':
          startDate = new Date(today.setDate(today.getDate() - today.getDay()));
          endDate = new Date(today.setDate(today.getDate() - today.getDay() + 6));
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'bulan':
          startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
          break;
        case 'tahun':
          startDate = new Date(today.getFullYear(), 0, 1);
          endDate = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);
          break;
        default:
          startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
      }
    }

    // Ambil data harga cuci dari database
    const hargaCuciData = await prisma.harga_cuci.findMany({
      orderBy: { id_harga: 'asc' }
    });

    // Ambil data antrian cuci dengan relasi lengkap
    const antrianCuci = await prisma.antrian_cuci.findMany({
      where: {
        tgl_waktu: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        pembayaran: {
          include: {
            pelanggan: true,
            pesanan_kafe: {
              include: {
                menu_kafe: true
              }
            }
          }
        }
      }
    });

    // Format data untuk response
    const laporanCuci = antrianCuci.map(ac => {
      // Hitung total harga menu kafe (jika ada)
      let totalHargaMenu = 0;
      if (ac.pembayaran.pesanan_kafe && ac.pembayaran.pesanan_kafe.length > 0) {
        totalHargaMenu = ac.pembayaran.pesanan_kafe.reduce((sum, pesanan) => {
          return sum + (parseInt(pesanan.menu_kafe.harga_menu) * pesanan.jumlah);
        }, 0);
      }
      
      // Hitung harga cuci dari gross_amount - total menu
      const hargaCuci = ac.pembayaran.gross_amount - totalHargaMenu;
      
      // Cari nama layanan berdasarkan harga (matching dengan database)
      let namaLayanan = 'Cuci Kendaraan'; // default
      const layananMatch = hargaCuciData.find(item => item.harga === hargaCuci);
      if (layananMatch) {
        namaLayanan = layananMatch.nama_layanan;
      }
      
      return {
        tanggal: ac.tgl_waktu.toLocaleDateString('id-ID'),
        nama_pelanggan: ac.pembayaran.pelanggan.nama,
        nama_layanan: namaLayanan,
        harga: hargaCuci,
        status: ac.status || 'Selesai',
        nama_kasir: 'Admin'
      };
    });

    res.json(laporanCuci);

  } catch (error) {
    console.error('Error fetching car wash report:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil laporan cuci' });
  }
});

// GET laporan pesanan makanan
router.get('/laporan-makanan', async (req, res) => {
  try {
    const { jenis, periode, status, tanggalMulai, tanggalAkhir } = req.query;
    
    // Set date range berdasarkan periode
    let startDate, endDate;
    const today = new Date();
    
    if (periode === 'custom' && tanggalMulai && tanggalAkhir) {
      startDate = new Date(tanggalMulai);
      endDate = new Date(tanggalAkhir);
      // Set time to start and end of day for custom range
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else {
      switch(periode) {
        case 'hari':
          startDate = new Date(today.setHours(0, 0, 0, 0));
          endDate = new Date(today.setHours(23, 59, 59, 999));
          break;
        case 'minggu':
          startDate = new Date(today.setDate(today.getDate() - today.getDay()));
          endDate = new Date(today.setDate(today.getDate() - today.getDay() + 6));
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'bulan':
          startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
          break;
        case 'tahun':
          startDate = new Date(today.getFullYear(), 0, 1);
          endDate = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);
          break;
        default:
          startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
      }
    }

    // Ambil data pesanan makanan - coba dengan query manual
    let pesananKafe = [];
    try {
      console.log('🧪 Test: Query pesanan makanan dengan raw SQL...');
      
      // Coba dengan raw SQL dulu
      const rawResult = await prisma.$queryRaw`
        SELECT 
          pk.id_pesanan,
          pk.id_pembayaran,
          pk.id_menu,
          pk.jumlah,
          m.nama_menu,
          m.harga_menu,
          p.transaction_time,
          p.transaction_status,
          pl.nama as nama_pelanggan
        FROM pesanan_kafe pk
        LEFT JOIN menu_kafe m ON pk.id_menu = m.id_menu
        LEFT JOIN pembayaran p ON pk.id_pembayaran = p.id_pembayaran
        LEFT JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
        ORDER BY p.transaction_time DESC
      `;
      
      console.log('🧪 Test: Raw SQL result count:', rawResult.length);
      
      if (rawResult.length > 0) {
        console.log('🧪 Test: Sample raw result:', rawResult[0]);
      }
      
      // Convert raw result ke format yang diharapkan
      pesananKafe = rawResult.map(row => ({
        id_pesanan: row.id_pesanan,
        id_pembayaran: row.id_pembayaran,
        id_menu: row.id_menu,
        jumlah: row.jumlah,
        menu_kafe: {
          nama_menu: row.nama_menu,
          harga_menu: row.harga_menu
        },
        pembayaran: {
          transaction_time: row.transaction_time,
          transaction_status: row.transaction_status,
          pelanggan: {
            nama: row.nama_pelanggan
          }
        }
      }));
      
      console.log('🧪 Test: Converted data count:', pesananKafe.length);
      
    } catch (dbError) {
      console.error('❌ Test: Database error:', dbError);
      pesananKafe = [];
    }

    // Filter berdasarkan tanggal jika ada
    let filteredPesananKafe = pesananKafe;
    
    if (startDate && endDate) {
      filteredPesananKafe = pesananKafe.filter(pk => {
        try {
          if (!pk.pembayaran?.transaction_time) return false;
          const transactionDate = new Date(pk.pembayaran.transaction_time);
          return transactionDate >= startDate && transactionDate <= endDate;
        } catch (dateError) {
          console.error('❌ Error parsing tanggal:', dateError);
          return false;
        }
      });
      
      console.log('🧪 Test: Data setelah filter tanggal:', filteredPesananKafe.length);
    }

    // Format data untuk response
    const laporanMakanan = filteredPesananKafe.map(pk => {
      try {
        return {
          tanggal: pk.pembayaran?.transaction_time ? new Date(pk.pembayaran.transaction_time).toLocaleDateString('id-ID') : 'N/A',
          nama_pelanggan: pk.pembayaran?.pelanggan?.nama || 'N/A',
          nama_menu: pk.menu_kafe?.nama_menu || 'N/A',
          jumlah: pk.jumlah || 0,
          harga_satuan: parseInt(pk.menu_kafe?.harga_menu) || 0,
          total_harga: (pk.jumlah || 0) * (parseInt(pk.menu_kafe?.harga_menu) || 0),
          status: pk.pembayaran?.transaction_status || 'N/A'
        };
      } catch (mapError) {
        console.error('Data mapping error:', mapError);
        return null;
      }
    }).filter(item => item !== null);

    // Filter berdasarkan status jika ada
    let filteredData = laporanMakanan;
    if (status && status !== 'semua') {
      filteredData = laporanMakanan.filter(item => 
        item.status.toLowerCase() === status.toLowerCase()
      );
    }

    // Sort berdasarkan tanggal terbaru
    filteredData.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

    // Jika tidak ada data real, kembalikan pesan yang informatif
    if (filteredData.length === 0) {
      console.log('Tidak ada data pesanan makanan yang ditemukan untuk periode yang dipilih');
      console.log('Periode:', periode, 'Start:', startDate, 'End:', endDate);
      
      // Kembalikan array kosong
      filteredData = [];
    }

    res.json(filteredData);

  } catch (error) {
    console.error('Error fetching food order report:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil laporan makanan' });
  }
});



// GET endpoint debug data mentah
router.get('/debug-data', async (req, res) => {
  try {
    console.log('🔍 Debug: Checking raw data...');
    
    // Test 1: Data mentah tanpa include
    const rawPesanan = await prisma.pesanan_kafe.findMany();
    const rawAntrian = await prisma.antrian_cuci.findMany();
    const rawPembayaran = await prisma.pembayaran.findMany();
    
    console.log('🔍 Debug: Raw data counts:', {
      pesanan: rawPesanan.length,
      antrian: rawAntrian.length,
      pembayaran: rawPembayaran.length
    });
    
    // Test 2: Cek sample data
    const sampleData = {
      pesanan: rawPesanan.length > 0 ? rawPesanan[0] : null,
      antrian: rawAntrian.length > 0 ? rawAntrian[0] : null,
      pembayaran: rawPembayaran.length > 0 ? rawPembayaran[0] : null
    };
    
    console.log('🔍 Debug: Sample data:', sampleData);
    
    // Test 3: Cek tanggal terbaru
    const latestPembayaran = await prisma.pembayaran.findFirst({
      orderBy: { transaction_time: 'desc' }
    });
    
    const latestAntrian = await prisma.antrian_cuci.findFirst({
      orderBy: { tgl_waktu: 'desc' }
    });
    
    console.log('🔍 Debug: Latest dates:', {
      pembayaran: latestPembayaran?.transaction_time,
      antrian: latestAntrian?.tgl_waktu
    });
    
    res.json({
      counts: {
        pesanan: rawPesanan.length,
        antrian: rawAntrian.length,
        pembayaran: rawPembayaran.length
      },
      sampleData,
      latestDates: {
        pembayaran: latestPembayaran?.transaction_time,
        antrian: latestAntrian?.tgl_waktu
      }
    });

  } catch (error) {
    console.error('❌ Debug error:', error);
    res.status(500).json({ error: 'Debug error', details: error.message });
  }
});

router.post("/dashboard-info", async (req, res) => {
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
      return res.json({ ...user, total_pesanan: 0, total_cuci: 0 });
    }

    const pesananKafe = await prisma.pesanan_kafe.aggregate({
      _sum: { jumlah: true },
      where: { id_pembayaran: { in: ids } }
    });

    const jumlahCuci = await prisma.antrian_cuci.count({
      where: {
        id_pembayaran: { in: ids },
        tgl_waktu: { gte: startOfMonth, lte: endOfMonth }
      }
    });

    res.json({
      ...user,
      total_pesanan: pesananKafe._sum.jumlah || 0,
      total_cuci: jumlahCuci
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Terjadi kesalahan server." });
  }
});

// Get Pelanggan by ID
router.get('/pelanggan/:id', async (req, res) => {
  const { id } = req.params;
  const pelanggan = await prisma.pelanggan.findUnique({
    where: { id_pelanggan: Number(id) }
  });
  if (pelanggan) {
    res.json(pelanggan);
  } else {
    res.status(404).json({ message: 'Pelanggan not found' });
  }
});
  
// Update Pelanggan
router.put('/pelanggan/:id', async (req, res) => {
  const { id } = req.params;
  const { email, password, nama } = req.body;
  try {
    const pelanggan = await prisma.pelanggan.update({
      where: { id_pelanggan: Number(id) },
      data: { email, password, nama }
    });
    res.json(pelanggan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
  
// Delete Pelanggan
router.delete('/pelanggan/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.pelanggan.delete({
      where: { id_pelanggan: Number(id) }
    });
    res.json({ message: 'Pelanggan deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ==================== KASIR MANAGEMENT ====================
// Test endpoint untuk debugging
router.get('/test', (req, res) => {
  res.json({ message: 'API Admin is working!', timestamp: new Date().toISOString() });
});

// GET all kasir
router.get('/kasir', async (req, res) => {
  try {
    console.log('=== KASIR API CALLED ===');
    console.log('Request URL:', req.url);
    console.log('Request method:', req.method);
    console.log('Request headers:', req.headers);
    
    const kasir = await prisma.kasir.findMany({
      select: {
        id_kasir: true,
        nama: true,
        email: true,
      },
      orderBy: { id_kasir: 'asc' }
    });
    
    console.log('Kasir data found:', kasir ? kasir.length : 'undefined', 'records');
    console.log('Kasir data:', JSON.stringify(kasir, null, 2));
    
    // Pastikan response selalu array
    const response = Array.isArray(kasir) ? kasir : [];
    res.json(response);
    console.log('Response sent successfully');
  } catch (error) {
    console.error('=== KASIR API ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data kasir: ' + error.message });
  }
});

// GET kasir by ID
router.get('/kasir/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const kasir = await prisma.kasir.findUnique({
      where: { id_kasir: Number(id) },
      select: {
        id_kasir: true,
        nama: true,
        email: true,
      }
    });
    
    if (!kasir) {
      return res.status(404).json({ error: 'Kasir tidak ditemukan' });
    }
    
    res.json(kasir);
  } catch (error) {
    console.error('Gagal mengambil data kasir:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data kasir' });
  }
});

// POST create new kasir
router.post('/kasir', async (req, res) => {
  try {
    const { nama, email, password } = req.body;
    
    // Validasi input
    if (!nama || !email || !password) {
      return res.status(400).json({ error: 'Nama, email, dan password wajib diisi' });
    }
    
    // Cek apakah email sudah ada
    const existingKasir = await prisma.kasir.findUnique({
      where: { email: email }
    });
    
    if (existingKasir) {
      return res.status(400).json({ error: 'Email sudah terdaftar' });
    }
    
    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Buat kasir baru
    const newKasir = await prisma.kasir.create({
      data: {
        nama: nama,
        email: email,
        password: hashedPassword,
      },
      select: {
        id_kasir: true,
        nama: true,
        email: true,
      }
    });
    
    res.status(201).json(newKasir);
  } catch (error) {
    console.error('Gagal membuat kasir:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat membuat kasir' });
  }
});

// PUT update kasir
router.put('/kasir/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, email, password } = req.body;
    
    // Validasi input
    if (!nama || !email) {
      return res.status(400).json({ error: 'Nama dan email wajib diisi' });
    }
    
    // Cek apakah kasir ada
    const existingKasir = await prisma.kasir.findUnique({
      where: { id_kasir: Number(id) }
    });
    
    if (!existingKasir) {
      return res.status(404).json({ error: 'Kasir tidak ditemukan' });
    }
    
    // Cek apakah email sudah ada (kecuali kasir yang sedang diupdate)
    const emailExists = await prisma.kasir.findFirst({
      where: {
        email: email,
        id_kasir: { not: Number(id) }
      }
    });
    
    if (emailExists) {
      return res.status(400).json({ error: 'Email sudah terdaftar' });
    }
    
    // Prepare update data
    const updateData = {
      nama: nama,
      email: email
    };
    
    // Update password jika diisi
    if (password) {
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(password, saltRounds);
    }
    
    // Update kasir
    const updatedKasir = await prisma.kasir.update({
      where: { id_kasir: Number(id) },
      data: updateData,
      select: {
        id_kasir: true,
        nama: true,
        email: true,
      }
    });
    
    res.json(updatedKasir);
  } catch (error) {
    console.error('Gagal mengupdate kasir:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengupdate kasir' });
  }
});

// DELETE kasir
router.delete('/kasir/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Cek apakah kasir ada
    const existingKasir = await prisma.kasir.findUnique({
      where: { id_kasir: Number(id) }
    });
    
    if (!existingKasir) {
      return res.status(404).json({ error: 'Kasir tidak ditemukan' });
    }
    
    // Hapus kasir
    await prisma.kasir.delete({
      where: { id_kasir: Number(id) }
    });
    
    res.json({ message: 'Kasir berhasil dihapus' });
  } catch (error) {
    console.error('Gagal menghapus kasir:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat menghapus kasir' });
  }
});

// ==================== QUEUE STATUS UPDATE ====================
// Update order status
router.post('/update-order-status', async (req, res) => {
  try {
    const { orderId, status } = req.body;
    
    // Validasi input
    if (!orderId || !status) {
      return res.status(400).json({ 
        success: false,
        error: 'Order ID dan status wajib diisi' 
      });
    }
    
    // Validasi status yang diizinkan
    const allowedStatuses = ['antrian', 'diproses', 'selesai', 'diambil', 'dibatalkan'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false,
        error: 'Status tidak valid' 
      });
    }
    
    // Cek apakah order ada
    const existingOrder = await prisma.antrian_cuci.findUnique({
      where: { id_antrian: Number(orderId) }
    });
    
    if (!existingOrder) {
      return res.status(404).json({ 
        success: false,
        error: 'Order tidak ditemukan' 
      });
    }
    
    // Update status order
    const updatedOrder = await prisma.antrian_cuci.update({
      where: { id_antrian: Number(orderId) },
      data: { 
        status: status
      },
      include: {
        pembayaran: {
          include: {
            pelanggan: {
              select: {
                nama: true,
                email: true
              }
            }
          }
        }
      }
    });
    
    // Broadcast update to all connected clients via Socket.IO
    const io = req.app.get('io');
    if (io) {
      // Get updated queue data
      const queueData = await getQueueData();
      io.emit('queue-update', queueData);
    }
    
    res.json({ 
      success: true,
      message: 'Status order berhasil diupdate',
      data: updatedOrder
    });
    
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ 
      success: false,
      error: 'Terjadi kesalahan saat update status order' 
    });
  }
});

// Helper function to get queue data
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
      where: {
        // You can add status field if needed
      },
      orderBy: {
        id_pesan: 'asc'
      }
    });

    return {
      current: current.map(item => ({
        id: item.id_antrian,
        nama_pelanggan: item.pembayaran?.pelanggan?.nama || 'Guest',
        email_pelanggan: item.pembayaran?.pelanggan?.email || null,
        jenis_layanan: 'Cuci Standar', // Default service type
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
        jenis_layanan: 'Cuci Standar', // Default service type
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
        jenis_layanan: 'Cuci Standar', // Default service type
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
    return { current: [], waiting: [], completed: [] };
  }
}

module.exports = router;
