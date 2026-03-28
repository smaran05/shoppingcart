const Clickstream = require('../models/Clickstream');

const clickstreamTracker = (options = {}) => {
  return async (req, res, next) => {
    // Don't track analytics endpoints to avoid infinite loops
    if (req.path.startsWith('/api/analytics')) {
      return next();
    }
    
    // Store original end function
    const originalEnd = res.end;
    
    // Override end function to track after response
    res.end = function(chunk, encoding) {
      // Track page view after response is sent
      setImmediate(async () => {
        try {
          // Check if MongoDB is connected
          const mongoose = require('mongoose');
          if (mongoose.connection.readyState === 1 && req.sessionId && req.method === 'GET') {
            await Clickstream.create({
              sessionId: req.sessionId,
              page: req.path,
              action: 'Page View',
              duration: Date.now() - req.startTime,
              userAgent: req.get('User-Agent'),
              referrer: req.get('Referer'),
              metadata: {
                method: req.method,
                statusCode: res.statusCode,
                query: req.query
              }
            });
          }
        } catch (error) {
          console.error('Clickstream tracking error:', error);
        }
      });
      
      // Call original end
      originalEnd.call(this, chunk, encoding);
    };
    
    // Add start time for duration tracking
    req.startTime = Date.now();
    
    next();
  };
};

module.exports = clickstreamTracker;
