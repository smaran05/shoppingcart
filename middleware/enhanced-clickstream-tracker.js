const Clickstream = require('../models/Clickstream');
const Session = require('../models/Session');
const { parseUserAgent, parseReferrer } = require('../utils/analytics-helpers');

const clickstreamTracker = (options = {}) => {
  return async (req, res, next) => {
    // Don't track analytics endpoints to avoid infinite loops
    if (req.path.startsWith('/api/analytics')) {
      return next();
    }
    
    // Store original end function
    const originalEnd = res.end;
    const startTime = Date.now();
    
    // Track session data
    const trackSession = async () => {
      try {
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1 || !req.sessionId) {
          return;
        }
        
        const duration = Math.round((Date.now() - startTime) / 1000);
        const userAgent = req.get('User-Agent') || '';
        const deviceInfo = parseUserAgent(userAgent);
        
        // Find or create session
        let session = await Session.findOne({ 
          sessionId: req.sessionId,
          isActive: true
        });
        
        if (!session) {
          // Create new session
          session = new Session({
            sessionId: req.sessionId,
            userId: req.user?._id,
            startTime: new Date(startTime),
            userAgent: userAgent,
            deviceType: deviceInfo.deviceType,
            browser: deviceInfo.browser,
            os: deviceInfo.os,
            screenSize: deviceInfo.screenSize,
            referrer: parseReferrer(req.get('Referer')),
            ipAddress: req.ip,
            lastActivity: new Date()
          });
        } else {
          // Update existing session
          session.lastActivity = new Date();
        }
        
        // Add to journey
        const journeyEntry = {
          page: req.path,
          action: 'Page View',
          timestamp: new Date(),
          duration: duration,
          scrollDepth: 0
        };
        
        // Only add if page changed
        const lastJourney = session.journey[session.journey.length - 1];
        if (!lastJourney || lastJourney.page !== req.path) {
          session.journey.push(journeyEntry);
          session.pageViews = session.journey.length;
        }
        
        // Update unique pages
        session.uniquePages = [...new Set(session.journey.map(j => j.page))];
        
        await session.save();
        
      } catch (error) {
        console.error('Session tracking error:', error);
      }
    };
    
    // Track clickstream event
    const trackClickstream = async () => {
      try {
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1 || !req.sessionId || req.method !== 'GET') {
          return;
        }
        
        await Clickstream.create({
          sessionId: req.sessionId,
          userId: req.user?._id,
          page: req.path,
          action: 'Page View',
          duration: Date.now() - startTime,
          userAgent: req.get('User-Agent'),
          referrer: req.get('Referer'),
          metadata: {
            method: req.method,
            statusCode: res.statusCode,
            query: req.query
          }
        });
        
      } catch (error) {
        console.error('Clickstream tracking error:', error);
      }
    };
    
    // Override end function to track after response
    res.end = function(chunk, encoding) {
      // Track after response is sent
      setImmediate(async () => {
        await Promise.all([trackSession(), trackClickstream()]);
      });
      
      // Call original end
      originalEnd.call(this, chunk, encoding);
    };
    
    next();
  };
};

module.exports = clickstreamTracker;
