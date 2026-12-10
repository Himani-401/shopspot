const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const app = express();

dotenv.config({ path: path.join(__dirname, '.env') });

// Routes
const authRoutes = require('./routes/auth');
const blogRoutes = require('./routes/blog');
const cartRoutes = require('./routes/cartRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');
const stripeWebhook = require('./routes/stripeWebhook');
const contactRoutes = require('./routes/contact');
const thriftRoutes = require('./routes/thrift');

// Middleware
// Models
const Product = require('./models/Product');

// Initialize environment variables
const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
const mongoURI = process.env.MONGODB_URI;
const PORT = process.env.PORT || 5001; // Dynamically use the port defined in the environment or default to 5001

if (!mongoURI) {
  throw new Error('MONGODB_URI is required to start the backend');
}

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required to start the backend');
}

// CORS Configuration
app.use(cors({
  origin: frontendOrigin,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.post('/api/checkout/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

// Parse JSON requests
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api', thriftRoutes);

// Static file serving (images)
app.use('/images', express.static(path.join(__dirname, 'images')));

// Categories endpoint
app.get("/api/categories", async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    res.json(categories);
  } catch (err) {
    console.error("Error fetching categories:", err);
    res.status(500).json({ message: "Failed to fetch categories", error: err.message });
  }
});

// Products endpoint
app.get("/api/products", async (req, res) => {
  const { category } = req.query;
  try {
    const query = category ? { category } : {};
    const products = await Product.find(query);
    res.json(products);
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ message: "Failed to fetch products", error: err.message });
  }
});

// Product details endpoint
app.get("/api/products/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }

  try {
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    console.error("Error fetching product details:", err);
    res.status(500).json({ message: 'Error fetching product details', error: err.message });
  }
});

// Health check
app.get('/', (req, res) => {
  res.send('Backend is running!');
});

// Global error handling middleware
app.use((err, req, res, _next) => {
  console.error('Unexpected error:', err.stack);
  res.status(500).json({
    message: 'Something went wrong. Please try again later.',
    error: err.message,
  });
});

// MongoDB connection and server start
const connectToDatabase = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected');
    startServer();
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);  // Exit the process with failure code
  }
};

// Server start function
let server;
const startServer = () => {
  server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

// Graceful shutdown handler
const gracefulShutdown = async () => {
  console.log('Received signal to terminate, closing HTTP server...');

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await mongoose.connection.close();  // Gracefully close the MongoDB connection
    console.log('MongoDB connection closed');
  } catch (error) {
    console.error('Error during MongoDB disconnection:', error);
  } finally {
    process.exit(0);
  }
};

// Handle termination signals (SIGINT, SIGTERM) for graceful shutdown
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Start the server
connectToDatabase();
