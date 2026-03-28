require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');

const connectDB = require('./config/database');
const sessionMiddleware = require('./middleware/session');
const clickstreamTracker = require('./middleware/enhanced-clickstream-tracker');

// Import routes
const productsRouter = require('./routes/products');
const cartRouter = require('./routes/cart');
const ordersRouter = require('./routes/orders');
const analyticsRouter = require('./routes/analytics');
const advancedAnalyticsRouter = require('./routes/advanced-analytics');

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

// In-memory analytics state for live dashboard updates
const analyticsState = {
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

const broadcastAnalyticsUpdate = () => {
  io.emit('analytics-update', {
    type: 'real-time-event',
    data: {
      activeUsers: analyticsState.activeUsers.size,
      pageViews: analyticsState.pageViews,
      pageVisits: analyticsState.pageViews,
      recentActivities: analyticsState.recentActivities.slice(0, 10),
      topPages: Object.entries(analyticsState.topPages)
        .map(([page, count]) => ({ _id: page, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      funnel: [
        { users: analyticsState.funnel['/'], step: 'Home' },
        { users: analyticsState.funnel['/products'], step: 'Product View' },
        { users: analyticsState.funnel['/cart'], step: 'Add to Cart' },
        { users: analyticsState.funnel['/checkout'], step: 'Checkout' },
        { users: analyticsState.funnel['/purchase'], step: 'Purchase' }
      ]
    }
  });
};

// Connect to database
connectDB();

// Middleware
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Custom middleware
app.use(sessionMiddleware);
app.use(clickstreamTracker());

// API Routes
app.use('/api/products', productsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/analytics/advanced', advancedAnalyticsRouter);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  // Join session room for personalized updates
  socket.on('join-session', (sessionId) => {
    socket.join(`session-${sessionId}`);
    console.log(`Socket ${socket.id} joined session ${sessionId}`);

    if (sessionId) {
      analyticsState.activeUsers.add(sessionId);
      broadcastAnalyticsUpdate();
    }
  });
  
  // Handle real-time analytics updates
  socket.on('track-event', async (data) => {
    try {
      // Persist to MongoDB if available
      if (mongoose.connection.readyState === 1) {
        const Clickstream = require('./models/Clickstream');
        await Clickstream.create({
          sessionId: data.sessionId,
          page: data.page,
          action: data.action,
          coordinates: data.coordinates,
          scrollDepth: data.scrollDepth,
          metadata: data.metadata,
          userAgent: data.metadata?.userAgent,
          referrer: data.metadata?.referrer
        });
      }

      // Update in-memory analytics state
      if (data.sessionId) {
        analyticsState.activeUsers.add(data.sessionId);
      }

      if (data.action === 'Page View') {
        analyticsState.pageViews += 1;
      }

      const pageKey = data.page || '/';
      analyticsState.topPages[pageKey] = (analyticsState.topPages[pageKey] || 0) + 1;

      if (analyticsState.funnel[pageKey] !== undefined) {
        analyticsState.funnel[pageKey] += 1;
      }

      analyticsState.recentActivities.unshift({
        action: data.action,
        page: pageKey,
        timestamp: new Date(),
        sessionId: data.sessionId || 'unknown'
      });

      if (analyticsState.recentActivities.length > 20) {
        analyticsState.recentActivities = analyticsState.recentActivities.slice(0, 20);
      }

      // Broadcast to analytics dashboard
      broadcastAnalyticsUpdate();
    } catch (error) {
      console.error('Socket tracking error:', error);
    }
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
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

// Serve advanced analytics dashboard
app.get('/advanced-analytics', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'advanced-analytics.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Shopping Cart: http://localhost:${PORT}`);
  console.log(`📈 Analytics Dashboard: http://localhost:${PORT}/analytics`);
});

// Export io for use in other modules
module.exports = { app, io };
