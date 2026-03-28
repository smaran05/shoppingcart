require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  socket.on('join-session', (sessionId) => {
    socket.join(`session-${sessionId}`);
    console.log(`Socket ${socket.id} joined session ${sessionId}`);
  });
  
  socket.on('track-event', (data) => {
    console.log('Event tracked:', data.action, 'on', data.page);
    
    // Broadcast to analytics dashboard
    io.emit('analytics-update', {
      type: 'real-time-event',
      data: {
        action: data.action,
        page: data.page,
        timestamp: new Date()
      }
    });
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Mock analytics route
app.get('/api/analytics/realtime', (req, res) => {
  res.json({
    activeUsers: Math.floor(Math.random() * 10) + 1,
    pageVisits: Math.floor(Math.random() * 50) + 10,
    recentActivities: [
      { action: 'Page View', page: '/', timestamp: new Date(), sessionId: 'session123' },
      { action: 'Product Click', page: '/products', timestamp: new Date(), sessionId: 'session124' }
    ],
    topPages: [
      { _id: '/', count: 25 },
      { _id: '/products', count: 18 }
    ],
    funnel: [
      { users: 100, step: 'Home' },
      { users: 45, step: 'Product View' },
      { users: 12, step: 'Add to Cart' },
      { users: 3, step: 'Checkout' },
      { users: 1, step: 'Purchase' }
    ]
  });
});

// Mock track route
app.post('/api/analytics/track', (req, res) => {
  console.log('Track event:', req.body.action);
  res.json({ success: true });
});

// Mock funnel route
app.get('/api/analytics/funnel', (req, res) => {
  res.json({
    funnel: [
      { users: 100, step: 'Home' },
      { users: 45, step: 'Product View' },
      { users: 12, step: 'Add to Cart' },
      { users: 3, step: 'Checkout' },
      { users: 1, step: 'Purchase' }
    ]
  });
});

// Mock navigation route
app.get('/api/analytics/navigation', (req, res) => {
  res.json({
    navigationFlow: [],
    commonPaths: []
  });
});

// Mock engagement route
app.get('/api/analytics/engagement', (req, res) => {
  res.json({
    avgSessionDuration: 180,
    mostActiveUsers: [],
    pageEngagement: true
  });
});

// Serve main application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve products page
app.get('/products', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'products.html'));
});

// Serve cart page
app.get('/cart', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cart.html'));
});

// Serve analytics dashboard
app.get('/analytics', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'analytics.html'));
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Shopping Cart: http://localhost:${PORT}`);
  console.log(`📈 Analytics Dashboard: http://localhost:${PORT}/analytics`);
});
