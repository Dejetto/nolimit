// ===== IMPOR MODUL YANG DIPERLUKAN =====
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

// ===== INISIALISASI PRISMA CLIENT =====
const prisma = new PrismaClient();

// ==================== DATA ANTRIAN ====================
// Endpoint untuk mendapatkan data antrian cuci kendaraan
router.get('/queue-data', async (req, res) => {
    try {
        // Mendapatkan pesanan yang sedang diproses (status: 'diproses') - hari ini saja
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        
        console.log('Filtering for today starting from:', todayStart.toISOString());
        
        // Mengambil data antrian yang sedang diproses
        const current = await prisma.antrian_cuci.findMany({
            where: {
                status: 'diproses',
                tgl_waktu: {
                    gte: todayStart
                }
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
            },
            orderBy: {
                tgl_waktu: 'asc'
            }
        });

        // Mengambil pesanan yang menunggu (status: 'antrian') - hari ini saja
        const waiting = await prisma.antrian_cuci.findMany({
            where: {
                status: 'antrian',
                tgl_waktu: {
                    gte: todayStart
                }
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
            },
            orderBy: {
                tgl_waktu: 'asc'
            }
        });

        // Get completed orders (status: 'selesai') - today only, last 10
        const completed = await prisma.antrian_cuci.findMany({
            where: {
                status: 'selesai',
                tgl_waktu: {
                    gte: todayStart
                }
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
            },
            orderBy: {
                tgl_waktu: 'desc'
            },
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
        
        // Log results for debugging
        console.log(`Found ${current.length} current orders for today`);
        console.log(`Found ${waiting.length} waiting orders for today`);
        console.log(`Found ${completed.length} completed orders for today`);

        // Format data for frontend
        const formattedData = {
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

        res.json(formattedData);
    } catch (error) {
        console.error('Error fetching queue data:', error);
        res.status(500).json({ 
            error: 'Gagal mengambil data antrian',
            details: error.message 
        });
    }
});

// Debug endpoint to check dates
router.get('/debug-dates', async (req, res) => {
    try {
        const now = new Date();
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        
        // Get some sample data to check dates
        const sampleData = await prisma.antrian_cuci.findMany({
            take: 5,
            orderBy: {
                tgl_waktu: 'desc'
            }
        });
        
        res.json({
            current_time: now.toISOString(),
            today_start: todayStart.toISOString(),
            sample_data_dates: sampleData.map(item => ({
                id: item.id_antrian,
                date: item.tgl_waktu.toISOString(),
                status: item.status
            }))
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all queue data (for debugging - no date filter)
router.get('/queue-data-all', async (req, res) => {
    try {
        // Get all orders without date filter
        const allData = await prisma.antrian_cuci.findMany({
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
            },
            orderBy: {
                tgl_waktu: 'desc'
            },
            take: 20
        });

        const formattedData = allData.map(item => ({
            id: item.id_antrian,
            nama_pelanggan: item.pembayaran?.pelanggan?.nama || 'Guest',
            email_pelanggan: item.pembayaran?.pelanggan?.email || null,
            jenis_layanan: 'Cuci Standar',
            status: item.status,
            created_at: item.tgl_waktu,
            updated_at: item.tgl_waktu,
            plat_nomor: item.plat_nomor,
            merek_mobil: item.merek_mobil
        }));

        res.json({
            message: 'All queue data (no date filter)',
            total: formattedData.length,
            data: formattedData
        });
    } catch (error) {
        console.error('Error fetching all queue data:', error);
        res.status(500).json({ 
            error: 'Gagal mengambil semua data antrian',
            details: error.message 
        });
    }
});

// Get queue statistics
router.get('/queue-stats', async (req, res) => {
    try {
        const stats = await prisma.$transaction([
            // Count current processing
            prisma.pesanan_cuci.count({
                where: { status: 'sedang_dicuci' }
            }),
            // Count waiting
            prisma.pesanan_cuci.count({
                where: { status: 'menunggu' }
            }),
            // Count completed today
            prisma.pesanan_cuci.count({
                where: {
                    status: 'selesai',
                    updated_at: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0))
                    }
                }
            }),
            // Count total today
            prisma.pesanan_cuci.count({
                where: {
                    created_at: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0))
                    }
                }
            })
        ]);

        res.json({
            current: stats[0],
            waiting: stats[1],
            completed_today: stats[2],
            total_today: stats[3]
        });
    } catch (error) {
        console.error('Error fetching queue stats:', error);
        res.status(500).json({ 
            error: 'Gagal mengambil statistik antrian',
            details: error.message 
        });
    }
});

module.exports = router;
