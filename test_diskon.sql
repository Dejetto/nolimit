-- ============================================
-- SCRIPT TESTING SISTEM DISKON
-- ============================================

-- 1. CEK KETENTUAN DISKON DI DATABASE
SELECT * FROM ketentuan_diskon WHERE status = 'aktif';
-- Expected: 3 rows (Bronze, Silver, Gold) atau lebih

-- 2. CEK VOUCHER DISKON PELANGGAN
SELECT 
    d.id_diskon,
    d.id_pelanggan,
    p.nama as nama_pelanggan,
    p.email,
    d.persen,
    d.status,
    d.created_at
FROM diskon d
JOIN pelanggan p ON d.id_pelanggan = p.id_pelanggan
ORDER BY d.created_at DESC;

-- 3. CEK VOUCHER AKTIF PER PELANGGAN
SELECT 
    p.id_pelanggan,
    p.nama,
    p.email,
    d.id_diskon,
    d.persen,
    d.status,
    d.created_at
FROM pelanggan p
LEFT JOIN diskon d ON p.id_pelanggan = d.id_pelanggan AND d.status = 'aktif'
ORDER BY p.id_pelanggan;

-- 4. CEK TOTAL TRANSAKSI 30 HARI TERAKHIR PER PELANGGAN
SELECT 
    p.id_pelanggan,
    p.nama,
    p.email,
    COUNT(pb.id_pembayaran) as jumlah_transaksi,
    SUM(pb.gross_amount) as total_rupiah,
    CASE 
        WHEN SUM(pb.gross_amount) >= 500000 THEN 'Qualified for Gold (20%)'
        WHEN SUM(pb.gross_amount) >= 300000 THEN 'Qualified for Silver (10%)'
        WHEN SUM(pb.gross_amount) >= 100000 THEN 'Qualified for Bronze (5%)'
        ELSE 'Not Qualified'
    END as discount_tier
FROM pelanggan p
LEFT JOIN pembayaran pb ON p.id_pelanggan = pb.id_pelanggan
    AND pb.transaction_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    AND pb.transaction_status IN ('settlement', 'capture', 'success')
GROUP BY p.id_pelanggan, p.nama, p.email
ORDER BY total_rupiah DESC;

-- 5. CEK PEMBAYARAN DENGAN DISKON YANG DIGUNAKAN
SELECT 
    pb.id_pembayaran,
    pb.id_pelanggan,
    pl.nama as nama_pelanggan,
    pb.gross_amount,
    pb.id_diskon,
    d.persen as persen_diskon,
    pb.transaction_status,
    pb.transaction_time
FROM pembayaran pb
JOIN pelanggan pl ON pb.id_pelanggan = pl.id_pelanggan
LEFT JOIN diskon d ON pb.id_diskon = d.id_diskon
WHERE pb.id_diskon IS NOT NULL
ORDER BY pb.transaction_time DESC
LIMIT 20;

-- 6. CEK HISTORY VOUCHER PELANGGAN (AKTIF DAN NONAKTIF)
SELECT 
    p.id_pelanggan,
    p.nama,
    d.id_diskon,
    d.persen,
    d.status,
    d.created_at,
    CASE 
        WHEN d.status = 'aktif' THEN 'Available'
        WHEN d.status = 'nonaktif' THEN 'Used'
        ELSE d.status
    END as voucher_status
FROM pelanggan p
LEFT JOIN diskon d ON p.id_pelanggan = d.id_pelanggan
WHERE p.id_pelanggan = 1 -- Ganti dengan ID pelanggan yang ingin dicek
ORDER BY d.created_at DESC;

-- 7. STATISTIK PENGGUNAAN DISKON
SELECT 
    d.persen,
    COUNT(*) as total_voucher,
    SUM(CASE WHEN d.status = 'aktif' THEN 1 ELSE 0 END) as aktif,
    SUM(CASE WHEN d.status = 'nonaktif' THEN 1 ELSE 0 END) as used
FROM diskon d
GROUP BY d.persen
ORDER BY d.persen;

-- 8. CEK TRANSAKSI TERBARU DENGAN DETAIL LENGKAP
SELECT 
    pb.id_pembayaran,
    pb.id_pelanggan,
    pl.nama as pelanggan,
    pb.gross_amount,
    pb.metode_pembayaran,
    pb.transaction_status,
    pb.transaction_time,
    d.persen as diskon_persen,
    CASE 
        WHEN pb.id_diskon IS NOT NULL THEN CONCAT('Menggunakan diskon ', d.persen, '%')
        ELSE 'Tanpa diskon'
    END as keterangan_diskon
FROM pembayaran pb
JOIN pelanggan pl ON pb.id_pelanggan = pl.id_pelanggan
LEFT JOIN diskon d ON pb.id_diskon = d.id_diskon
ORDER BY pb.transaction_time DESC
LIMIT 10;

-- ============================================
-- QUERY UNTUK DEBUGGING
-- ============================================

-- DEBUG: Cari pelanggan yang seharusnya dapat voucher tapi belum
SELECT 
    p.id_pelanggan,
    p.nama,
    SUM(pb.gross_amount) as total_30_hari,
    CASE 
        WHEN SUM(pb.gross_amount) >= 500000 THEN 20
        WHEN SUM(pb.gross_amount) >= 300000 THEN 10
        WHEN SUM(pb.gross_amount) >= 100000 THEN 5
        ELSE 0
    END as should_have_persen,
    (SELECT d2.persen FROM diskon d2 
     WHERE d2.id_pelanggan = p.id_pelanggan 
     AND d2.status = 'aktif' 
     ORDER BY d2.created_at DESC LIMIT 1) as current_persen,
    (SELECT COUNT(*) FROM diskon d3 
     WHERE d3.id_pelanggan = p.id_pelanggan 
     AND d3.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) as voucher_count_30_days
FROM pelanggan p
LEFT JOIN pembayaran pb ON p.id_pelanggan = pb.id_pelanggan
    AND pb.transaction_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    AND pb.transaction_status IN ('settlement', 'capture', 'success')
GROUP BY p.id_pelanggan, p.nama
HAVING total_30_hari >= 100000;

-- DEBUG: Cek duplikasi voucher yang tidak seharusnya
SELECT 
    id_pelanggan,
    persen,
    COUNT(*) as jumlah,
    GROUP_CONCAT(id_diskon) as diskon_ids,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM diskon
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY id_pelanggan, persen
HAVING COUNT(*) > 1;

