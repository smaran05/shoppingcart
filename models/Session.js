const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Session timing
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  
  // User journey - sequence of pages visited
  journey: [{
    page: String,
    action: String,
    timestamp: Date,
    duration: Number, // time spent on this page
    scrollDepth: Number,
    coordinates: {
      x: Number,
      y: Number
    }
  }],
  
  // Engagement metrics
  pageViews: {
    type: Number,
    default: 0
  },
  uniquePages: [String],
  clicks: {
    type: Number,
    default: 0
  },
  scrollEvents: {
    type: Number,
    default: 0
  },
  
  // Session quality
  isBounced: {
    type: Boolean,
    default: false
  },
  isConverted: {
    type: Boolean,
    default: false
  },
  conversionValue: {
    type: Number,
    default: 0
  },
  
  // Device & browser info
  userAgent: String,
  deviceType: {
    type: String,
    enum: ['Desktop', 'Mobile', 'Tablet'],
    default: 'Desktop'
  },
  browser: String,
  os: String,
  screenSize: {
    width: Number,
    height: Number
  },
  
  // Traffic source
  referrer: String,
  utmSource: String,
  utmMedium: String,
  utmCampaign: String,
  
  // Location (if available)
  ipAddress: String,
  country: String,
  city: String,
  
  // Session status
  isActive: {
    type: Boolean,
    default: true
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
sessionSchema.index({ sessionId: 1, startTime: -1 });
sessionSchema.index({ startTime: -1 });
sessionSchema.index({ deviceType: 1 });
sessionSchema.index({ referrer: 1 });
sessionSchema.index({ isConverted: 1 });
sessionSchema.index({ isBounced: 1 });

// Calculate session metrics
sessionSchema.methods.calculateMetrics = function() {
  // Duration
  if (this.endTime) {
    this.duration = Math.round((this.endTime - this.startTime) / 1000);
  }
  
  // Unique pages count
  this.uniquePages = [...new Set(this.journey.map(j => j.page))];
  
  // Bounce detection (only 1 page view and short duration)
  if (this.pageViews === 1 && this.duration < 10) {
    this.isBounced = true;
  }
  
  return this;
};

// Static methods for analytics
sessionSchema.statics.getNavigationPatterns = async function(startDate, endDate) {
  const sessions = await this.find({
    startTime: { $gte: startDate, $lte: endDate },
    journey: { $exists: true, $ne: [] }
  }).select('journey');
  
  // Extract common paths (sequences of 3+ pages)
  const pathCounts = {};
  
  sessions.forEach(session => {
    const pages = session.journey.map(j => j.page);
    
    // Generate all possible paths of length 2-5
    for (let len = 2; len <= Math.min(5, pages.length); len++) {
      for (let i = 0; i <= pages.length - len; i++) {
        const path = pages.slice(i, i + len).join(' → ');
        pathCounts[path] = (pathCounts[path] || 0) + 1;
      }
    }
  });
  
  // Sort by frequency and return top 20
  return Object.entries(pathCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([path, count]) => ({ path, count }));
};

sessionSchema.statics.getEngagementMetrics = async function(startDate, endDate) {
  const metrics = await this.aggregate([
    {
      $match: {
        startTime: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        avgDuration: { $avg: '$duration' },
        avgPageViews: { $avg: '$pageViews' },
        bouncedSessions: {
          $sum: { $cond: ['$isBounced', 1, 0] }
        },
        convertedSessions: {
          $sum: { $cond: ['$isConverted', 1, 0] }
        },
        totalConversionValue: { $sum: '$conversionValue' }
      }
    }
  ]);
  
  if (metrics.length === 0) {
    return {
      totalSessions: 0,
      avgDuration: 0,
      avgPageViews: 0,
      bounceRate: 0,
      conversionRate: 0,
      totalConversionValue: 0
    };
  }
  
  const data = metrics[0];
  return {
    totalSessions: data.totalSessions,
    avgDuration: Math.round(data.avgDuration || 0),
    avgPageViews: Math.round(data.avgPageViews || 0, 2),
    bounceRate: data.totalSessions > 0 
      ? Math.round((data.bouncedSessions / data.totalSessions) * 100) 
      : 0,
    conversionRate: data.totalSessions > 0 
      ? Math.round((data.convertedSessions / data.totalSessions) * 100) 
      : 0,
    totalConversionValue: data.totalConversionValue || 0
  };
};

sessionSchema.statics.getDeviceBreakdown = async function(startDate, endDate) {
  return await this.aggregate([
    {
      $match: {
        startTime: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$deviceType',
        count: { $sum: 1 },
        avgDuration: { $avg: '$duration' },
        bounced: { $sum: { $cond: ['$isBounced', 1, 0] } },
        converted: { $sum: { $cond: ['$isConverted', 1, 0] } }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

sessionSchema.statics.getTrafficSources = async function(startDate, endDate) {
  return await this.aggregate([
    {
      $match: {
        startTime: { $gte: startDate, $lte: endDate },
        referrer: { $exists: true, $ne: null }
      }
    },
    {
      $group: {
        _id: '$referrer',
        count: { $sum: 1 },
        avgDuration: { $avg: '$duration' },
        converted: { $sum: { $cond: ['$isConverted', 1, 0] } }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]);
};

module.exports = mongoose.model('Session', sessionSchema);
