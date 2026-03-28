const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes for better performance
    const db = mongoose.connection;
    db.on('error', console.error.bind(console, 'MongoDB connection error:'));
    
    // Initialize collections with sample data if empty
    await initializeSampleData();
    
  } catch (error) {
    console.error('Database connection error:', error.message);
    console.log('⚠️  Server continuing without database connection...');
    // Don't exit process, allow server to run without DB
  }
};

const initializeSampleData = async () => {
  const Product = require('../models/Product');
  
  try {
    // Skip if not connected to MongoDB
    if (mongoose.connection.readyState !== 1) {
      console.log('⚠️  Skipping sample data initialization (no database connection)');
      return;
    }
    
    const productCount = await Product.countDocuments();
    
    if (productCount === 0) {
      console.log('Initializing sample products...');
      
      const sampleProducts = [
        {
          name: 'Laptop Pro 15"',
          description: 'High-performance laptop with 16GB RAM and 512GB SSD',
          price: 1299.99,
          category: 'Electronics',
          image: 'https://via.placeholder.com/300x200?text=Laptop',
          stock: 15,
          rating: 4.5
        },
        {
          name: 'Wireless Headphones',
          description: 'Premium noise-cancelling wireless headphones',
          price: 199.99,
          category: 'Electronics',
          image: 'https://via.placeholder.com/300x200?text=Headphones',
          stock: 25,
          rating: 4.3
        },
        {
          name: 'Smart Watch',
          description: 'Fitness tracking smartwatch with heart rate monitor',
          price: 299.99,
          category: 'Electronics',
          image: 'https://via.placeholder.com/300x200?text=Smart+Watch',
          stock: 20,
          rating: 4.2
        },
        {
          name: 'Running Shoes',
          description: 'Professional running shoes with advanced cushioning',
          price: 89.99,
          category: 'Sports',
          image: 'https://via.placeholder.com/300x200?text=Shoes',
          stock: 30,
          rating: 4.4
        },
        {
          name: 'Yoga Mat',
          description: 'Non-slip exercise yoga mat with carrying strap',
          price: 29.99,
          category: 'Sports',
          image: 'https://via.placeholder.com/300x200?text=Yoga+Mat',
          stock: 50,
          rating: 4.1
        },
        {
          name: 'Coffee Maker',
          description: 'Automatic drip coffee maker with programmable timer',
          price: 79.99,
          category: 'Home',
          image: 'https://via.placeholder.com/300x200?text=Coffee+Maker',
          stock: 18,
          rating: 4.6
        },
        {
          name: 'Desk Lamp',
          description: 'LED desk lamp with adjustable brightness',
          price: 39.99,
          category: 'Home',
          image: 'https://via.placeholder.com/300x200?text=Desk+Lamp',
          stock: 35,
          rating: 4.0
        },
        {
          name: 'JavaScript Guide',
          description: 'Complete guide to modern JavaScript programming',
          price: 34.99,
          category: 'Books',
          image: 'https://via.placeholder.com/300x200?text=JS+Book',
          stock: 40,
          rating: 4.7
        }
      ];
      
      await Product.insertMany(sampleProducts);
      console.log('Sample products initialized successfully');
    }
  } catch (error) {
    console.error('Error initializing sample data:', error);
  }
};

module.exports = connectDB;
