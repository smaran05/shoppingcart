# Online Shopping Cart with Clickstream Analytics System

## 🎯 Project Overview

A comprehensive e-commerce platform with real-time clickstream analytics for user behavior analysis. This professional-grade system captures, processes, and analyzes user navigation patterns to improve user experience and business performance.

## 📋 Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Installation & Setup](#installation--setup)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Analytics Features](#analytics-features)
- [Database Schema](#database-schema)
- [Contributing](#contributing)

## ✨ Features

### 🛒 Shopping Cart System
- **Product Catalog**: Browse products by category with search and filtering
- **Shopping Cart**: Add, remove, and update cart items with quantity management
- **Checkout Process**: Complete order placement with shipping and payment details
- **Order Management**: Track order history and status

### 📊 Real-Time Analytics
- **Clickstream Tracking**: Capture all user interactions and navigation patterns
- **Real-Time Dashboard**: Live metrics and activity monitoring
- **User Behavior Analysis**: Session tracking and engagement metrics
- **Conversion Funnel**: Analyze drop-off points in purchase journey

### 🎯 Advanced Analytics Features
- **Heatmap Tracking**: Visualize where users click most
- **Scroll Depth Analysis**: Measure how far users scroll on pages
- **Rage Click Detection**: Identify frustrated user interactions
- **Session Tracking**: Monitor individual user journeys
- **AI-Based Insights**: Detect low-performing pages and suggest improvements

### 📈 Dashboard & Visualizations
- **Live User Count**: Real-time active user monitoring
- **Page Visit Statistics**: Track most visited pages
- **Click Activity Stream**: Real-time activity feed
- **Interactive Charts**: Bar, line, and funnel charts using Chart.js
- **Navigation Flow**: User journey visualization

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **Socket.io** - Real-time communication

### Frontend
- **HTML5/CSS3** - Structure and styling
- **Bootstrap 5** - CSS framework
- **JavaScript (ES6+)** - Client-side logic
- **Chart.js** - Data visualization

### Analytics & Tracking
- **Custom Clickstream Engine** - User interaction tracking
- **Real-time WebSocket Updates** - Live data streaming
- **Session Management** - User session tracking
- **Event-driven Architecture** - Asynchronous event processing

## 🏗️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   Database      │
│   (HTML/CSS/JS) │◄──►│   (Express.js)  │◄──►│   (MongoDB)     │
│                 │    │                 │    │                 │
│ • Shopping UI   │    │ • REST Endpoints│    │ • Products      │
│ • Analytics     │    │ • WebSocket     │    │ • Users         │
│ • Real-time     │    │ • Middleware    │    │ • Clickstream   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   Analytics     │
                    │   Engine        │
                    │                 │
                    │ • Data Processing│
                    │ • Real-time      │
                    │ • Insights       │
                    └─────────────────┘
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn package manager

### Step-by-Step Installation

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd shopping-cart-analytics
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/shopping-analytics
   NODE_ENV=development
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system:
   ```bash
   # On macOS with Homebrew
   brew services start mongodb/brew/mongodb-community

   # On Ubuntu/Debian
   sudo systemctl start mongod

   # On Windows
   net start MongoDB
   ```

5. **Start the Application**
   ```bash
   # Development mode with auto-restart
   npm run dev

   # Production mode
   npm start
   ```

6. **Access the Application**
   - **Shopping Platform**: http://localhost:3000
   - **Analytics Dashboard**: http://localhost:3000/analytics

## 📖 Usage

### For Shoppers
1. **Browse Products**: Navigate through the product catalog
2. **Add to Cart**: Click "Add to Cart" on any product
3. **Manage Cart**: Update quantities or remove items
4. **Checkout**: Complete purchase with shipping details

### For Analysts
1. **Access Dashboard**: Visit `/analytics` endpoint
2. **Monitor Real-time**: View live user activity and metrics
3. **Analyze Patterns**: Study user navigation and behavior
4. **Track Conversions**: Monitor funnel performance

### Sample User Journey
```
Home Page → Product Catalog → Product Details → Add to Cart → Checkout → Purchase
     ↓           ↓              ↓           ↓           ↓         ↓
  Tracked     Filtered       Viewed    Quantity     Details   Completed
```

## 📚 API Documentation

### Products API

#### Get All Products
```http
GET /api/products?page=1&limit=12&category=Electronics&search=laptop
```

#### Get Single Product
```http
GET /api/products/:id
```

#### Get Categories
```http
GET /api/products/categories/list
```

### Cart API

#### Get Cart
```http
GET /api/cart
```

#### Add to Cart
```http
POST /api/cart/add
Content-Type: application/json

{
  "productId": "product_id_here",
  "quantity": 1
}
```

#### Update Cart Item
```http
PUT /api/cart/update
Content-Type: application/json

{
  "productId": "product_id_here",
  "quantity": 2
}
```

#### Remove from Cart
```http
DELETE /api/cart/remove/:productId
```

### Orders API

#### Create Order
```http
POST /api/orders
Content-Type: application/json

{
  "items": [
    {
      "product": "product_id",
      "quantity": 2
    }
  ],
  "shippingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001"
  },
  "paymentMethod": "Credit Card"
}
```

### Analytics API

#### Get Real-time Metrics
```http
GET /api/analytics/realtime
```

#### Get Navigation Patterns
```http
GET /api/analytics/navigation?days=7
```

#### Get User Engagement
```http
GET /api/analytics/engagement?days=7
```

#### Get Conversion Funnel
```http
GET /api/analytics/funnel?days=30
```

#### Track Custom Event
```http
POST /api/analytics/track
Content-Type: application/json

{
  "sessionId": "session_id",
  "page": "/products",
  "action": "Button Click",
  "metadata": {
    "elementId": "add-to-cart-btn",
    "coordinates": { "x": 100, "y": 200 }
  }
}
```

## 📊 Analytics Features

### Clickstream Data Structure
```javascript
{
  sessionId: "user_session_123",
  page: "/products",
  action: "Add to Cart",
  timestamp: "2024-01-15T10:30:00Z",
  duration: 45,
  coordinates: { x: 250, y: 150 },
  scrollDepth: 75,
  viewportSize: { width: 1920, height: 1080 },
  metadata: {
    productId: "prod_123",
    productName: "Laptop Pro",
    price: 1299.99
  }
}
```

### Real-time Metrics
- **Active Users**: Currently active sessions
- **Page Views**: Total page view count
- **Conversion Rate**: Purchase completion percentage
- **Average Session**: Mean session duration

### Advanced Tracking
- **Heatmap Data**: Click coordinates and frequency
- **Scroll Depth**: Percentage of page scrolled
- **Rage Clicks**: Rapid successive clicks indicating frustration
- **Session Flow**: Complete user journey mapping

## 🗄️ Database Schema

### Products Collection
```javascript
{
  name: String,
  description: String,
  price: Number,
  category: String,
  image: String,
  stock: Number,
  rating: Number,
  views: Number,
  createdAt: Date
}
```

### Users Collection
```javascript
{
  sessionId: String,
  name: String,
  email: String,
  cart: [{
    product: ObjectId,
    quantity: Number,
    addedAt: Date
  }],
  totalSpent: Number,
  orders: [ObjectId],
  isActive: Boolean,
  lastActivity: Date,
  createdAt: Date
}
```

### Clickstream Collection
```javascript
{
  sessionId: String,
  userId: ObjectId,
  page: String,
  action: String,
  elementId: String,
  elementText: String,
  timestamp: Date,
  duration: Number,
  coordinates: { x: Number, y: Number },
  scrollDepth: Number,
  viewportSize: { width: Number, height: Number },
  userAgent: String,
  referrer: String,
  metadata: Object
}
```

### Orders Collection
```javascript
{
  sessionId: String,
  userId: ObjectId,
  items: [{
    product: ObjectId,
    quantity: Number,
    price: Number,
    name: String
  }],
  totalAmount: Number,
  status: String,
  paymentMethod: String,
  shippingAddress: Object,
  orderDate: Date,
  deliveryDate: Date
}
```

## 🔧 Configuration

### Environment Variables
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/shopping-analytics

# Analytics Configuration
ANALYTICS_RETENTION_DAYS=90
ENABLE_HEATMAP_TRACKING=true
ENABLE_SCROLL_TRACKING=true
ENABLE_RAGE_CLICK_DETECTION=true
```

### Performance Tuning
- **Database Indexes**: Optimized for query performance
- **Connection Pooling**: Efficient database connections
- **Caching**: Redis integration for session storage
- **Rate Limiting**: API protection against abuse

## 🧪 Testing

### Running Tests
```bash
npm test
```

### API Testing
```bash
# Using curl
curl -X GET http://localhost:3000/api/products

# Using Postman
Import the postman_collection.json file
```

## 📦 Deployment

### Production Setup
1. **Environment Setup**
   ```bash
   export NODE_ENV=production
   export MONGODB_URI=mongodb://production-server/database
   ```

2. **Build Process**
   ```bash
   npm run build
   ```

3. **Process Management**
   ```bash
   # Using PM2
   pm2 start server.js --name shopping-analytics

   # Using Docker
   docker build -t shopping-analytics .
   docker run -p 3000:3000 shopping-analytics
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow ESLint configuration
- Write comprehensive tests
- Update documentation
- Use semantic commit messages

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **BDA Mini Project Team** - Initial development and implementation

## 🙏 Acknowledgments

- Bootstrap for UI components
- Chart.js for data visualization
- Socket.io for real-time features
- MongoDB for data persistence

## 📞 Support

For questions or issues:
- Create an issue in the repository
- Contact the development team
- Check the documentation

---

**Built with ❤️ for advanced e-commerce analytics**
