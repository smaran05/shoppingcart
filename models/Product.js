const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: String,
    required: true,
    enum: ['Electronics', 'Clothing', 'Books', 'Home', 'Sports']
  },
  image: {
    type: String,
    default: 'https://via.placeholder.com/300x200'
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 10
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4
  },
  views: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Product', productSchema);
