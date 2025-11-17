const express = require('express');
const router = express.Router();
const path = require('path');

// Middleware validasi login dan role admin
function checkLogin(req, res, next) {
  const user = req.session.admin;

  if (!user) {
    return res.status(401).json({ error: 'Anda harus login terlebih dahulu' });
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  next();
}

// Route untuk halaman login
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/login.html'));
});

// Route untuk halaman dashboard (perlu login)
router.get('/dashboard', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/dash.html'));
});

// Route untuk halaman manage pesan layar (perlu login)
router.get('/manage-pesan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/manage-pesan.html'));
});

// Route untuk halaman antrian cuci (perlu login)
router.get('/antrian-cuci', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/antrian-cuci.html'));
});

// Route untuk halaman update status antrian (perlu login)
router.get('/update-antrian', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/update-antrian.html'));
});

// Route untuk halaman pesanan kafe (perlu login)
router.get('/pesanan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/pesanan.html'));
});

// Route untuk halaman manage harga cuci (perlu login)
router.get('/manage-harga-cuci', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/manage-harga-cuci.html'));
});

// Route untuk halaman manage menu kafe (perlu login)
router.get('/manage-menu', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/manage-menu.html'));
});

// Route untuk halaman manage pelanggan (perlu login)
router.get('/manage-pelanggan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/manage-pelanggan.html'));
});

// Route untuk halaman manage kasir (perlu login)
router.get('/manage-kasir', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/manage-kasir.html'));
});

// Route untuk halaman laporan (perlu login)
router.get('/laporan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/laporan.html'));
});



// Route untuk halaman ganti password admin (perlu login)
router.get('/ganti-password-admin', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/adm/ganti-password-admin.html'));
});

// Route untuk logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/admin');
  });
});

// Route untuk halaman registrasi (tidak perlu login)
router.get('/registrasi', (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/user-registrasi.html'));
});

// Route untuk halaman pesan makanan (perlu login)
router.get('/pesan-makanan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/user-pesan.html'));
});

module.exports = router;