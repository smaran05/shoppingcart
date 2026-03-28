const mongoose = require('mongoose');

const clickstreamSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  page: {
    type: String,
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'Page View',
      'Product Click',
      'Add to Cart',
      'Remove from Cart',
      'Checkout Start',
      'Purchase Complete',
      'Button Click',
      'Form Submit',
      'Search',
      'Filter',
      'Sort',
      'Page Exit',
      'Time Spent',
      'Scroll',
      'Rage Click'
    ]
  },
  elementId: {
    type: String
  },
  elementText: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  duration: {
    type: Number,
    default: 0
  },
  coordinates: {
    x: Number,
    y: Number
  },
  scrollDepth: {
    type: Number,
    default: 0
  },
  viewportSize: {
    width: Number,
    height: Number
  },
  userAgent: {
    type: String
  },
  referrer: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

clickstreamSchema.index({ sessionId: 1, timestamp: -1 });
clickstreamSchema.index({ page: 1, action: 1 });
clickstreamSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Clickstream', clickstreamSchema);
