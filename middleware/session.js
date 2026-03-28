const crypto = require('crypto');
const User = require('../models/User');

const sessionMiddleware = async (req, res, next) => {
  // Get or create session ID from cookie/header
  let sessionId = req.headers['x-session-id'] || 
                  req.cookies?.sessionId || 
                  crypto.randomUUID();
  
  // Set session ID in request object
  req.sessionId = sessionId;
  
  try {
    // Check if MongoDB is connected
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      // Database not connected, skip user operations
      res.setHeader('X-Session-ID', sessionId);
      next();
      return;
    }
    
    // Get or create user
    let user = await User.findOne({ sessionId });
    
    if (!user) {
      user = new User({ sessionId });
      await user.save();
    } else {
      // Update last activity
      user.lastActivity = new Date();
      await user.save();
    }
    
    req.user = user;
    
    // Set session ID in response header for client to use
    res.setHeader('X-Session-ID', sessionId);
    
    next();
  } catch (error) {
    console.error('Session middleware error:', error);
    next();
  }
};

module.exports = sessionMiddleware;
