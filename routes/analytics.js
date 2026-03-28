const express = require('express');
const router = express.Router();

// Models (keep if you are using MongoDB)
const Clickstream = require('../models/Clickstream');

// ===============================
// 🔹 REAL-TIME ANALYTICS
// ===============================
router.get('/realtime', async (req, res) => {
  try {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Page visits
    const pageVisits = await Clickstream.countDocuments({
      timestamp: { $gte: fiveMinutesAgo }
    });

    // Active users (unique sessionId)
    const activeUsers = await Clickstream.distinct('sessionId', {
      timestamp: { $gte: fiveMinutesAgo }
    });

    // Recent activities
    const recentActivitiesData = await Clickstream.find({})
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    // Top pages
    const topPagesData = await Clickstream.aggregate([
      { $match: { timestamp: { $gte: fiveMinutesAgo } } },
      { $group: { _id: '$page', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Funnel data
    const funnelCounts = await Clickstream.aggregate([
      { $match: { page: { $in: ['/', '/products', '/cart', '/checkout', '/purchase'] } } },
      { $group: { _id: '$page', count: { $sum: 1 } } }
    ]);

    // Default funnel
    const funnelMap = {
      '/': 0,
      '/products': 0,
      '/cart': 0,
      '/checkout': 0,
      '/purchase': 0
    };

    funnelCounts.forEach(item => {
      funnelMap[item._id] = item.count;
    });

    // Send response
    res.json({
      activeUsers: activeUsers.length || 0,
      pageViews: pageVisits || 0,
      pageVisits: pageVisits || 0,

      recentActivities: recentActivitiesData.map(act => ({
        action: act.action || '',
        page: act.page || '',
        timestamp: act.timestamp || '',
        sessionId: act.sessionId || ''
      })),

      topPages: topPagesData || [],

      funnel: [
        { users: funnelMap['/'], step: 'Home' },
        { users: funnelMap['/products'], step: 'Product View' },
        { users: funnelMap['/cart'], step: 'Add to Cart' },
        { users: funnelMap['/checkout'], step: 'Checkout' },
        { users: funnelMap['/purchase'], step: 'Purchase' }
      ]
    });

  } catch (error) {
    console.error('❌ Error fetching real-time analytics:', error);

    // Send safe fallback response
    res.status(500).json({
      activeUsers: 0,
      pageViews: 0,
      topPages: [],
      funnel: [],
      error: 'Failed to fetch analytics'
    });
  }
});


// ===============================
// 🔹 NAVIGATION (Dummy)
// ===============================
router.get('/navigation', (req, res) => {
  res.json({ paths: [] });
});


// ===============================
// 🔹 ENGAGEMENT (Dummy)
// ===============================
router.get('/engagement', (req, res) => {
  res.json({ metrics: {} });
});


// ===============================
// 🔹 FUNNEL
// ===============================
router.get('/funnel', async (req, res) => {
  try {
    const funnelCounts = await Clickstream.aggregate([
      { $match: { page: { $in: ['/', '/products', '/cart', '/checkout', '/purchase'] } } },
      { $group: { _id: '$page', count: { $sum: 1 } } }
    ]);

    const funnelMap = {
      '/': 0,
      '/products': 0,
      '/cart': 0,
      '/checkout': 0,
      '/purchase': 0
    };

    funnelCounts.forEach(item => {
      funnelMap[item._id] = item.count;
    });

    res.json({
      funnel: [
        { users: funnelMap['/'], step: 'Home' },
        { users: funnelMap['/products'], step: 'Product View' },
        { users: funnelMap['/cart'], step: 'Add to Cart' },
        { users: funnelMap['/checkout'], step: 'Checkout' },
        { users: funnelMap['/purchase'], step: 'Purchase' }
      ]
    });

  } catch (error) {
    console.error('❌ Error fetching funnel:', error);
    res.status(500).json({ funnel: [] });
  }
});


// ===============================
// 🔹 TRACK EVENT
// ===============================
router.post('/track', async (req, res) => {
  try {
    const { sessionId, page, action } = req.body;

    if (!page || !action) {
      return res.status(400).json({
        error: 'Page and action are required'
      });
    }

    // OPTIONAL: Save to DB (uncomment if needed)
    /*
    await Clickstream.create({
      sessionId,
      page,
      action,
      timestamp: new Date()
    });
    */

    res.json({ success: true });

  } catch (error) {
    console.error('❌ Error tracking:', error);
    res.status(500).json({ error: 'Failed to track event' });
  }
});


// ===============================
module.exports = router;