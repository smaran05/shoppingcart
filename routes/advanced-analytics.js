const express = require('express');
const router = express.Router();
const Clickstream = require('../models/Clickstream');
const Session = require('../models/Session');
const User = require('../models/User');

// Helper to parse date range
const getDateRange = (req) => {
  const endDate = new Date();
  const startDate = new Date();
  
  const range = req.query.range || '7d';
  
  switch(range) {
    case '1h': startDate.setHours(endDate.getHours() - 1); break;
    case '24h': startDate.setDate(endDate.getDate() - 1); break;
    case '7d': startDate.setDate(endDate.getDate() - 7); break;
    case '30d': startDate.setDate(endDate.getDate() - 30); break;
    case '90d': startDate.setDate(endDate.getDate() - 90); break;
    default: startDate.setDate(endDate.getDate() - 7);
  }
  
  return { startDate, endDate };
};

// ===============================
// 🔹 ADVANCED REAL-TIME DASHBOARD
// ===============================
router.get('/dashboard', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    
    // Get all metrics in parallel
    const [
      sessionMetrics,
      navigationPatterns,
      deviceBreakdown,
      trafficSources,
      funnelData,
      engagementTrend
    ] = await Promise.all([
      Session.getEngagementMetrics(startDate, endDate),
      Session.getNavigationPatterns(startDate, endDate),
      Session.getDeviceBreakdown(startDate, endDate),
      Session.getTrafficSources(startDate, endDate),
      getAdvancedFunnel(startDate, endDate),
      getEngagementTrend(startDate, endDate)
    ]);
    
    // Recent sessions with full journey
    const recentSessions = await Session.find({
      startTime: { $gte: new Date(Date.now() - 60 * 60 * 1000) } // Last hour
    })
    .sort({ startTime: -1 })
    .limit(10)
    .select('sessionId journey duration isConverted deviceType startTime');
    
    res.json({
      summary: sessionMetrics,
      navigation: {
        topPaths: navigationPatterns.slice(0, 10),
        totalPaths: navigationPatterns.length
      },
      devices: deviceBreakdown,
      traffic: trafficSources,
      funnel: funnelData,
      trends: engagementTrend,
      recentSessions: recentSessions.map(s => ({
        id: s.sessionId.substring(0, 8) + '...',
        journey: s.journey.map(j => j.page),
        duration: s.duration,
        converted: s.isConverted,
        device: s.deviceType,
        startTime: s.startTime
      }))
    });
    
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

// ===============================
// 🔹 NAVIGATION PATTERNS
// ===============================
router.get('/navigation', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    const patterns = await Session.getNavigationPatterns(startDate, endDate);
    
    // Calculate entry and exit pages
    const entryPages = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate }, 'journey.0': { $exists: true } } },
      { $group: { _id: { $arrayElemAt: ['$journey.page', 0] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    
    const exitPages = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate }, 'journey': { $exists: true, $ne: [] } } },
      { $group: { _id: { $arrayElemAt: ['$journey.page', -1] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    
    res.json({
      patterns,
      entryPages,
      exitPages
    });
    
  } catch (error) {
    console.error('Navigation error:', error);
    res.status(500).json({ error: 'Failed to load navigation data' });
  }
});

// ===============================
// 🔹 ENGAGEMENT METRICS
// ===============================
router.get('/engagement', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    const metrics = await Session.getEngagementMetrics(startDate, endDate);
    
    // Additional engagement metrics
    const additionalMetrics = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: null,
          avgScrollDepth: { $avg: { $max: '$journey.scrollDepth' } },
          totalClicks: { $sum: '$clicks' },
          totalScrolls: { $sum: '$scrollEvents' },
          sessionsWithSearch: {
            $sum: {
              $cond: [{
                $anyElementTrue: {
                  $map: {
                    input: '$journey',
                    as: 'j',
                    in: { $eq: ['$$j.action', 'Search'] }
                  }
                }
              }, 1, 0]
            }
          }
        }
      }
    ]);
    
    const extra = additionalMetrics[0] || {};
    
    // Session duration distribution
    const durationDistribution = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate } } },
      {
        $bucket: {
          groupBy: '$duration',
          boundaries: [0, 30, 60, 180, 300, 600, 1800],
          default: '1800+',
          output: { count: { $sum: 1 } }
        }
      }
    ]);
    
    res.json({
      ...metrics,
      avgScrollDepth: Math.round(extra.avgScrollDepth || 0),
      totalClicks: extra.totalClicks || 0,
      totalScrolls: extra.totalScrolls || 0,
      searchUsageRate: metrics.totalSessions > 0 
        ? Math.round((extra.sessionsWithSearch / metrics.totalSessions) * 100) 
        : 0,
      durationDistribution
    });
    
  } catch (error) {
    console.error('Engagement error:', error);
    res.status(500).json({ error: 'Failed to load engagement data' });
  }
});

// ===============================
// 🔹 USER SEGMENTATION
// ===============================
router.get('/segments', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    
    // New vs Returning (based on having multiple sessions)
    const newVsReturning = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate } } },
      {
        $lookup: {
          from: 'sessions',
          let: { sid: '$sessionId' },
          pipeline: [
            { $match: { $expr: { $eq: ['$sessionId', '$$sid'] } } },
            { $sort: { startTime: 1 } },
            { $limit: 1 }
          ],
          as: 'firstSession'
        }
      },
      {
        $addFields: {
          isNew: {
            $eq: ['$startTime', { $arrayElemAt: ['$firstSession.startTime', 0] }]
          }
        }
      },
      {
        $group: {
          _id: '$isNew',
          count: { $sum: 1 },
          avgDuration: { $avg: '$duration' },
          conversionRate: {
            $avg: { $cond: ['$isConverted', 1, 0] }
          }
        }
      }
    ]);
    
    // Device segments
    const deviceSegments = await Session.getDeviceBreakdown(startDate, endDate);
    
    // Conversion segments
    const conversionSegments = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: {
            converted: '$isConverted',
            bounced: '$isBounced'
          },
          count: { $sum: 1 },
          avgDuration: { $avg: '$duration' },
          avgPageViews: { $avg: '$pageViews' }
        }
      }
    ]);
    
    res.json({
      newVsReturning: {
        new: newVsReturning.find(s => s._id === true)?.count || 0,
        returning: newVsReturning.find(s => s._id === false)?.count || 0,
        details: newVsReturning
      },
      devices: deviceSegments,
      conversionBehavior: conversionSegments
    });
    
  } catch (error) {
    console.error('Segmentation error:', error);
    res.status(500).json({ error: 'Failed to load segmentation data' });
  }
});

// ===============================
// 🔹 ADVANCED FUNNEL
// ===============================
router.get('/funnel', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    const funnel = await getAdvancedFunnel(startDate, endDate);
    res.json(funnel);
  } catch (error) {
    console.error('Funnel error:', error);
    res.status(500).json({ error: 'Failed to load funnel data' });
  }
});

async function getAdvancedFunnel(startDate, endDate) {
  const steps = [
    { name: 'Home', page: '/' },
    { name: 'Products', page: '/products' },
    { name: 'Product Detail', action: 'Product Click' },
    { name: 'Add to Cart', action: 'Add to Cart' },
    { name: 'Cart', page: '/cart' },
    { name: 'Checkout', page: '/checkout' },
    { name: 'Purchase', action: 'Purchase Complete' }
  ];
  
  const funnelData = [];
  let previousCount = null;
  
  for (const step of steps) {
    let count;
    
    if (step.page) {
      count = await Session.countDocuments({
        'journey.page': step.page,
        startTime: { $gte: startDate, $lte: endDate }
      });
    } else if (step.action) {
      count = await Clickstream.countDocuments({
        action: step.action,
        timestamp: { $gte: startDate, $lte: endDate }
      });
    }
    
    const dropOff = previousCount ? previousCount - count : 0;
    const dropOffRate = previousCount ? Math.round((dropOff / previousCount) * 100) : 0;
    
    funnelData.push({
      step: step.name,
      users: count,
      dropOff,
      dropOffRate,
      conversionRate: previousCount ? Math.round((count / previousCount) * 100) : 100
    });
    
    previousCount = count;
  }
  
  return {
    steps: funnelData,
    overallConversion: funnelData.length > 0 
      ? Math.round((funnelData[funnelData.length - 1].users / funnelData[0].users) * 100) 
      : 0
  };
}

// ===============================
// 🔹 ENGAGEMENT TREND
// ===============================
async function getEngagementTrend(startDate, endDate) {
  const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
  const groupBy = daysDiff > 30 ? 'week' : 'day';
  
  const format = groupBy === 'day' 
    ? { $dateToString: { format: '%Y-%m-%d', date: '$startTime' } }
    : { $dateToString: { format: '%Y-W%U', date: '$startTime' } };
  
  return await Session.aggregate([
    { $match: { startTime: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: format,
        sessions: { $sum: 1 },
        avgDuration: { $avg: '$duration' },
        bounceRate: { $avg: { $cond: ['$isBounced', 1, 0] } },
        conversionRate: { $avg: { $cond: ['$isConverted', 1, 0] } }
      }
    },
    { $sort: { _id: 1 } }
  ]);
}

// ===============================
// 🔹 HEATMAP DATA
// ===============================
router.get('/heatmap', async (req, res) => {
  try {
    const { page } = req.query;
    const { startDate, endDate } = getDateRange(req);
    
    const clicks = await Clickstream.find({
      page: page || '/',
      action: { $in: ['Button Click', 'Product Click'] },
      timestamp: { $gte: startDate, $lte: endDate },
      'coordinates.x': { $exists: true },
      'coordinates.y': { $exists: true }
    }).select('coordinates action elementId -_id');
    
    // Aggregate into grid
    const gridSize = 50;
    const heatmapGrid = {};
    
    clicks.forEach(click => {
      const gridX = Math.floor(click.coordinates.x / gridSize) * gridSize;
      const gridY = Math.floor(click.coordinates.y / gridSize) * gridSize;
      const key = `${gridX},${gridY}`;
      
      if (!heatmapGrid[key]) {
        heatmapGrid[key] = { x: gridX, y: gridY, count: 0, elements: [] };
      }
      
      heatmapGrid[key].count++;
      if (click.elementId) {
        heatmapGrid[key].elements.push(click.elementId);
      }
    });
    
    res.json({
      page,
      totalClicks: clicks.length,
      heatmapData: Object.values(heatmapGrid),
      clickDensity: clicks.length > 0 ? Object.keys(heatmapGrid).length / clicks.length : 0
    });
    
  } catch (error) {
    console.error('Heatmap error:', error);
    res.status(500).json({ error: 'Failed to load heatmap data' });
  }
});

// ===============================
// 🔹 COHORT ANALYSIS
// ===============================
router.get('/cohorts', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    
    // Get first visit date for each session
    const cohorts = await Session.aggregate([
      { $match: { startTime: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$startTime' }
          },
          users: { $addToSet: '$sessionId' },
          returning: {
            $sum: {
              $cond: [{
                $gt: [{ $size: { $ifNull: ['$journey', []] } }, 1]
              }, 1, 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      cohorts: cohorts.map(c => ({
        date: c._id,
        newUsers: c.users.length,
        returningUsers: c.returning
      }))
    });
    
  } catch (error) {
    console.error('Cohort error:', error);
    res.status(500).json({ error: 'Failed to load cohort data' });
  }
});

// ===============================
// 🔹 EXPORT DATA
// ===============================
router.get('/export', async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req);
    const format = req.query.format || 'json';
    
    const sessions = await Session.find({
      startTime: { $gte: startDate, $lte: endDate }
    }).select('-__v').lean();
    
    if (format === 'csv') {
      // Simple CSV conversion
      const headers = Object.keys(sessions[0] || {}).join(',');
      const rows = sessions.map(s => Object.values(s).join(','));
      const csv = [headers, ...rows].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics.csv');
      res.send(csv);
    } else {
      res.json({
        exportedAt: new Date(),
        recordCount: sessions.length,
        dateRange: { startDate, endDate },
        data: sessions
      });
    }
    
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

module.exports = router;
