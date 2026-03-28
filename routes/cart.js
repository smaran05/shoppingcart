const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const Clickstream = require('../models/Clickstream');

// Get user's cart
router.get('/', async (req, res) => {
  try {
    const user = await User.findOne({ sessionId: req.sessionId })
      .populate('cart.product');
    
    if (!user) {
      return res.json({ cart: [], total: 0 });
    }
    
    const total = user.cart.reduce((sum, item) => {
      return sum + (item.product.price * item.quantity);
    }, 0);
    
    res.json({ cart: user.cart, total });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// Add item to cart
router.post('/add', async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    
    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }
    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    
    let user = await User.findOne({ sessionId: req.sessionId });
    
    if (!user) {
      user = new User({ sessionId: req.sessionId });
    }
    
    const existingItemIndex = user.cart.findIndex(
      item => item.product.toString() === productId
    );
    
    if (existingItemIndex > -1) {
      user.cart[existingItemIndex].quantity += quantity;
    } else {
      user.cart.push({ product: productId, quantity });
    }
    
    await user.save();
    
    // Track add to cart action
    await Clickstream.create({
      sessionId: req.sessionId,
      page: '/products',
      action: 'Add to Cart',
      metadata: {
        productId: product._id,
        productName: product.name,
        price: product.price,
        quantity
      }
    });
    
    res.json({ message: 'Item added to cart successfully' });
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// Update cart item quantity
router.put('/update', async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    
    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({ error: 'Valid product ID and quantity are required' });
    }
    
    const user = await User.findOne({ sessionId: req.sessionId });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const cartItem = user.cart.find(
      item => item.product.toString() === productId
    );
    
    if (!cartItem) {
      return res.status(404).json({ error: 'Item not found in cart' });
    }
    
    const product = await Product.findById(productId);
    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    
    cartItem.quantity = quantity;
    await user.save();
    
    res.json({ message: 'Cart updated successfully' });
  } catch (error) {
    console.error('Error updating cart:', error);
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// Remove item from cart
router.delete('/remove/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    
    const user = await User.findOne({ sessionId: req.sessionId });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    user.cart = user.cart.filter(
      item => item.product.toString() !== productId
    );
    
    await user.save();
    
    // Track remove from cart action
    await Clickstream.create({
      sessionId: req.sessionId,
      page: '/cart',
      action: 'Remove from Cart',
      metadata: { productId }
    });
    
    res.json({ message: 'Item removed from cart successfully' });
  } catch (error) {
    console.error('Error removing from cart:', error);
    res.status(500).json({ error: 'Failed to remove item from cart' });
  }
});

// Clear cart
router.delete('/clear', async (req, res) => {
  try {
    const user = await User.findOne({ sessionId: req.sessionId });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    user.cart = [];
    await user.save();
    
    res.json({ message: 'Cart cleared successfully' });
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

module.exports = router;
