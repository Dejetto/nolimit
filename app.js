const express = require('express');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const session = require('express-session');
const cors = require('cors');

app.use(cors({
  origin: (origin, callback) => callback(null, true),
  credentials: true
}));

// Tambahkan ini di awal file
app.use(session({
  secret: 'rahasia-super-aman', // bebas, tapi jangan kosong
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false // true kalau kamu pakai HTTPS
  }
}));

// Biar Express bisa akses folder assets
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));



// Public queue display route
app.get('/antrian', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/antrian-cuci-publik.html'));
});

// Router
const dashboardApi = require('./routes/api/api');
const dashboardPage = require('./routes/pages/pages');
const dashboardApiAdm = require('./routes/api-adm/api-adm');
const dashboardPageAdm = require('./routes/pages-adm/pages-adm');
const kasirRouter = require('./routes/api-kasir/api-kasir');
const kasirPageRouter = require('./routes/pages-kasir/pages-kasir');
const queueApi = require('./routes/api/queue-api');

app.use('/api', dashboardApi);         // akses POST /api/dashboard-info
app.use('/', dashboardPage);           // akses GET /dashboard

app.use('/api-kasir', kasirRouter);    // akses POST /api-kasir/login
app.use('/kasir', kasirPageRouter);    // akses GET /kasir/dashboard

app.use('/api-adm', dashboardApiAdm);
app.use('/admin', dashboardPageAdm);

app.use('/api-queue', queueApi);       // akses GET /api-queue/queue-data 

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Send current queue data when client connects
    getCurrentQueue().then(data => {
        socket.emit('queue-update', data);
    });
    
    // Handle manual refresh request
    socket.on('request-queue-update', async () => {
        console.log('Manual refresh requested by client:', socket.id);
        const queueData = await getCurrentQueue();
        socket.emit('queue-update', queueData);
    });
    
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// Function to get current queue data
async function getCurrentQueue() {
    try {
        const response = await fetch('http://localhost:3000/api-queue/queue-data');
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching queue data:', error);
        return {
            current: [],
            waiting: [],
            completed: []
        };
    }
}

// Function to broadcast queue updates to all clients
async function broadcastQueueUpdate() {
    try {
        const queueData = await getCurrentQueue();
        io.emit('queue-update', queueData);
        console.log('Queue update broadcasted to all clients');
    } catch (error) {
        console.error('Error broadcasting queue update:', error);
    }
}

// Make io available globally
app.set('io', io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log(`Server berjalan di http://0.0.0.0:${PORT}`));
