require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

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

// In-memory storage for analytics data
let analyticsData = {
  activeUsers: new Set(),
  pageViews: 0,
  recentActivities: [],
  topPages: {},
  funnel: {
    '/': 0,
    '/products': 0,
    '/cart': 0,
    '/checkout': 0,
    '/purchase': 0
  }
};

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
    
    // Track active user
    analyticsData.activeUsers.add(sessionId);
    broadcastAnalyticsUpdate();
  });
  
  socket.on('track-event', (data) => {
    console.log('Event tracked:', data.action, 'on', data.page);
    
    // Update analytics data
    analyticsData.pageViews++;
    
    // Add to recent activities
    analyticsData.recentActivities.unshift({
      action: data.action,
      page: data.page,
      timestamp: new Date(),
      sessionId: data.sessionId || 'unknown'
    });
    
    // Keep only last 20 activities
    if (analyticsData.recentActivities.length > 20) {
      analyticsData.recentActivities = analyticsData.recentActivities.slice(0, 20);
    }
    
    // Update top pages
    const pageKey = data.page || '/';
    analyticsData.topPages[pageKey] = (analyticsData.topPages[pageKey] || 0) + 1;
    
    // Update funnel
    if (analyticsData.funnel[pageKey] !== undefined) {
      analyticsData.funnel[pageKey]++;
    }
    
    // Broadcast to analytics dashboard
    broadcastAnalyticsUpdate();
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

function broadcastAnalyticsUpdate() {
  io.emit('analytics-update', {
    type: 'real-time-event',
    data: {
      activeUsers: analyticsData.activeUsers.size,
      pageViews: analyticsData.pageViews,
      recentActivities: analyticsData.recentActivities.slice(0, 10),
      topPages: Object.entries(analyticsData.topPages)
        .map(([page, count]) => ({ _id: page, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      funnel: [
        { users: analyticsData.funnel['/'], step: 'Home' },
        { users: analyticsData.funnel['/products'], step: 'Product View' },
        { users: analyticsData.funnel['/cart'], step: 'Add to Cart' },
        { users: analyticsData.funnel['/checkout'], step: 'Checkout' },
        { users: analyticsData.funnel['/purchase'], step: 'Purchase' }
      ]
    }
  });
}

// Real-time analytics route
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
      { users: analyticsData.funnel['/'], step: 'Home' },
      { users: analyticsData.funnel['/products'], step: 'Product View' },
      { users: analyticsData.funnel['/cart'], step: 'Add to Cart' },
      { users: analyticsData.funnel['/checkout'], step: 'Checkout' },
      { users: analyticsData.funnel['/purchase'], step: 'Purchase' }
    ]
  });
});

// Track route
app.post('/api/analytics/track', (req, res) => {
  const { sessionId, page, action } = req.body;
  
  console.log('Track event:', action, 'on', page);
  
  // Update analytics data
  analyticsData.pageViews++;
  
  // Add to recent activities
  analyticsData.recentActivities.unshift({
    action: action,
    page: page,
    timestamp: new Date(),
    sessionId: sessionId || 'unknown'
  });
  
  // Keep only last 20 activities
  if (analyticsData.recentActivities.length > 20) {
    analyticsData.recentActivities = analyticsData.recentActivities.slice(0, 20);
  }
  
  // Update top pages
  const pageKey = page || '/';
  analyticsData.topPages[pageKey] = (analyticsData.topPages[pageKey] || 0) + 1;
  
  // Update funnel
  if (analyticsData.funnel[pageKey] !== undefined) {
    analyticsData.funnel[pageKey]++;
  }
  
  // Broadcast update
  broadcastAnalyticsUpdate();
  
  res.json({ success: true });
});

// Mock other routes
app.get('/api/analytics/funnel', (req, res) => {
  res.json({
    funnel: [
      { users: analyticsData.funnel['/'], step: 'Home' },
      { users: analyticsData.funnel['/products'], step: 'Product View' },
      { users: analyticsData.funnel['/cart'], step: 'Add to Cart' },
      { users: analyticsData.funnel['/checkout'], step: 'Checkout' },
      { users: analyticsData.funnel['/purchase'], step: 'Purchase' }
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

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Shopping Cart: http://localhost:${PORT}`);
  console.log(`📈 Analytics Dashboard: http://localhost:${PORT}/analytics`);
});
