const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const Clickstream = require('../models/Clickstream');

// Create new order
router.post('/', async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod = 'Credit Card' } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'No items in order' });
    }
    
    let user = await User.findOne({ sessionId: req.sessionId });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Validate stock and calculate total
    let totalAmount = 0;
    const orderItems = [];
    
    for (const item of items) {
      const product = await Product.findById(item.product);
      
      if (!product) {
        return res.status(404).json({ error: `Product ${item.product} not found` });
      }
      
      if (product.stock < item.quantity) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
      }
      
      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;
      
      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price,
        name: product.name
      });
      
      // Update stock
      product.stock -= item.quantity;
      await product.save();
    }
    
    // Create order
    const order = new Order({
      sessionId: req.sessionId,
      userId: user._id,
      items: orderItems,
      totalAmount,
      paymentMethod,
      shippingAddress,
      orderDate: new Date(),
      deliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
    });
    
    await order.save();
    
    // Update user
    user.orders.push(order._id);
    user.totalSpent += totalAmount;
    user.cart = []; // Clear cart after successful order
    await user.save();
    
    // Track purchase
    await Clickstream.create({
      sessionId: req.sessionId,
      page: '/checkout',
      action: 'Purchase Complete',
      metadata: {
        orderId: order._id,
        totalAmount,
        itemCount: items.length,
        paymentMethod
      }
    });
    
    res.status(201).json({
      message: 'Order created successfully',
      order: {
        id: order._id,
        totalAmount,
        items: orderItems,
        orderDate: order.orderDate,
        deliveryDate: order.deliveryDate
      }
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get user's orders
router.get('/', async (req, res) => {
  try {
    const user = await User.findOne({ sessionId: req.sessionId })
      .populate({
        path: 'orders',
        populate: {
          path: 'items.product',
          model: 'Product'
        }
      });
    
    if (!user) {
      return res.json({ orders: [] });
    }
    
    res.json({ orders: user.orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product')
      .populate('userId');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Verify order belongs to user
    if (order.sessionId !== req.sessionId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

module.exports = router;
