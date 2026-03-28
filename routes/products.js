const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Clickstream = require('../models/Clickstream');

// Get all products
router.get('/', async (req, res) => {
  try {
    const { category, search, sort = 'createdAt', order = 'desc', page = 1, limit = 12 } = req.query;
    
    let query = {};
    
    if (category && category !== 'all') {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const sortOrder = order === 'desc' ? -1 : 1;
    const sortOptions = { [sort]: sortOrder };
    
    const products = await Product.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();
    
    const total = await Product.countDocuments(query);
    
    // Track page view
    if (req.sessionId) {
      await Clickstream.create({
        sessionId: req.sessionId,
        page: '/products',
        action: 'Page View',
        metadata: { 
          filters: { category, search, sort, order },
          resultCount: products.length 
        }
      });
    }
    
    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Increment view count
    product.views += 1;
    await product.save();
    
    // Track product click
    if (req.sessionId) {
      await Clickstream.create({
        sessionId: req.sessionId,
        page: `/products/${req.params.id}`,
        action: 'Product Click',
        metadata: { 
          productId: product._id,
          productName: product.name,
          price: product.price
        }
      });
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// Get categories
router.get('/categories/list', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

module.exports = router;
