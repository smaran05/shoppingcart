const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Analytics data storage
let analyticsData = {
  activeUsers: new Set(),
  pageViews: 0,
  recentActivities: [],
  topPages: {}
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('join-session', (sessionId) => {
    socket.join(`session-${sessionId}`);
    analyticsData.activeUsers.add(sessionId);
    console.log(`Socket ${socket.id} joined session ${sessionId}`);
    broadcastUpdate();
  });
  
  socket.on('track-event', (data) => {
    console.log('Event:', data.action, 'on', data.page);
    
    analyticsData.pageViews++;
    
    analyticsData.recentActivities.unshift({
      action: data.action,
      page: data.page,
      timestamp: new Date(),
      sessionId: data.sessionId || 'unknown'
    });
    
    if (analyticsData.recentActivities.length > 20) {
      analyticsData.recentActivities = analyticsData.recentActivities.slice(0, 20);
    }
    
    const pageKey = data.page || '/';
    analyticsData.topPages[pageKey] = (analyticsData.topPages[pageKey] || 0) + 1;
    
    broadcastUpdate();
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

function broadcastUpdate() {
  const updateData = {
    activeUsers: analyticsData.activeUsers.size,
    pageViews: analyticsData.pageViews,
    recentActivities: analyticsData.recentActivities.slice(0, 10),
    topPages: Object.entries(analyticsData.topPages)
      .map(([page, count]) => ({ _id: page, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    funnel: [
      { users: analyticsData.topPages['/'] || 0, step: 'Home' },
      { users: analyticsData.topPages['/products'] || 0, step: 'Product View' },
      { users: analyticsData.topPages['/cart'] || 0, step: 'Add to Cart' },
      { users: 0, step: 'Checkout' },
      { users: 0, step: 'Purchase' }
    ]
  };
  
  io.emit('analytics-update', {
    type: 'real-time-event',
    data: updateData
  });
}

// API Routes
app.get('/api/analytics/realtime', (req, res) => {
  res.json({
    activeUsers: analyticsData.activeUsers.size,
    pageViews: analyticsData.pageViews,
    recentActivities: analyticsData.recentActivities.slice(0, 10),
    topPages: Object.entries(analyticsData.topPages)
      .map(([page, count]) => ({ _id: page, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    funnel: [
      { users: analyticsData.topPages['/'] || 0, step: 'Home' },
      { users: analyticsData.topPages['/products'] || 0, step: 'Product View' },
      { users: analyticsData.topPages['/cart'] || 0, step: 'Add to Cart' },
      { users: 0, step: 'Checkout' },
      { users: 0, step: 'Purchase' }
    ]
  });
});

app.post('/api/analytics/track', (req, res) => {
  const { sessionId, page, action } = req.body;
  console.log('Track event:', action, 'on', page);
  
  analyticsData.pageViews++;
  
  analyticsData.recentActivities.unshift({
    action: action,
    page: page,
    timestamp: new Date(),
    sessionId: sessionId || 'unknown'
  });
  
  if (analyticsData.recentActivities.length > 20) {
    analyticsData.recentActivities = analyticsData.recentActivities.slice(0, 20);
  }
  
  const pageKey = page || '/';
  analyticsData.topPages[pageKey] = (analyticsData.topPages[pageKey] || 0) + 1;
  
  broadcastUpdate();
  
  res.json({ success: true });
});

app.get('/api/analytics/funnel', (req, res) => {
  res.json({
    funnel: [
      { users: analyticsData.topPages['/'] || 0, step: 'Home' },
      { users: analyticsData.topPages['/products'] || 0, step: 'Product View' },
      { users: analyticsData.topPages['/cart'] || 0, step: 'Add to Cart' },
      { users: 0, step: 'Checkout' },
      { users: 0, step: 'Purchase' }
    ]
  });
});

app.get('/api/analytics/navigation', (req, res) => {
  res.json({ navigationFlow: [], commonPaths: [] });
});

app.get('/api/analytics/engagement', (req, res) => {
  res.json({
    avgSessionDuration: 180,
    mostActiveUsers: [],
    pageEngagement: true
  });
});

// Mock cart and products routes
app.get('/api/cart', (req, res) => {
  res.json({ cart: [], total: 0 });
});

app.get('/api/products', (req, res) => {
  res.json({
    products: [
      { id: 1, name: 'Laptop', price: 999, category: 'Electronics', image: 'https://via.placeholder.com/300x200' },
      { id: 2, name: 'Phone', price: 699, category: 'Electronics', image: 'https://via.placeholder.com/300x200' },
      { id: 3, name: 'Headphones', price: 199, category: 'Electronics', image: 'https://via.placeholder.com/300x200' }
    ],
    total: 3
  });
});

// Serve pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/products', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'products.html'));
});

app.get('/cart', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cart.html'));
});

app.get('/analytics', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'analytics.html'));
});

const PORT = 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Shopping Cart: http://localhost:${PORT}`);
  console.log(`📈 Analytics Dashboard: http://localhost:${PORT}/analytics`);
});
