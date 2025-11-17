const express = require('express');
const router = express.Router();
const path = require('path');

// Route untuk halaman login kasir
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/login.html'));
});

// Middleware validasi login dan role kasir
function checkLogin(req, res, next) {
  const user = req.session.kasir;

  if (!user) {
    res.redirect('/kasir');
  }

  if (user.role !== 'kasir') {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  next();
}

// Route untuk halaman transaksi kasir
router.get('/transaksi', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/transaksi.html'));
});

// Route untuk halaman manage antrian kasir
router.get('/antrian', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/antrian.html'));
});

// Route untuk halaman pending payments kasir
router.get('/pending-payments', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/pending-payments.html'));
});

// Route untuk halaman pesan makanan kasir
router.get('/pesan-makanan', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/pesan-makanan.html'));
});

// Route untuk halaman pesanan lunas kasir
router.get('/pesanan-lunas', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/kasir/pesanan-lunas.html'));
});

// Route untuk halaman reset password pelanggan
router.get('/reset-password', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../../views/reset-password-kasir.html'));
});

module.exports = router; 