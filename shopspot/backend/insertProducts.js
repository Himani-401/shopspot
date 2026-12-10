

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const Product = require('./models/Product');

const products = [
  {
    name: "Gaming Laptop",
    price: 1500,
    description: "A high-performance laptop with top-tier graphics for gaming.",
    category: "Electronics",
    imageUrl: "laptop.jpg"
  },
  {
    name: "Wireless Headphones",
    price: 250,
    description: "Noise-cancelling wireless headphones with Bluetooth connectivity.",
    category: "Electronics",
    imageUrl: "headphones.jpg"
  },
  {
    name: "Smartphone",
    price: 799,
    description: "A flagship smartphone with a powerful camera and long battery life.",
    category: "Electronics",
    imageUrl: "phone.jpg"
  },
  {
    name: "Sports Watch",
    price: 199,
    description: "A smart sports watch with heart-rate monitoring and fitness tracking.",
    category: "Wearables",
    imageUrl: "watch.jpg"
  },
  {
    name: "Bluetooth Speaker",
    price: 100,
    description: "Portable Bluetooth speaker with clear sound and long-lasting battery.",
    category: "Electronics",
    imageUrl: "speaker.jpg"
  },
  {
    name: "Yoga Mat",
    price: 30,
    description: "Non-slip yoga mat for comfortable and secure yoga sessions.",
    category: "Fitness",
    imageUrl: "mat.jpg"
  },
  {
    name: "LED Desk Lamp",
    price: 50,
    description: "Adjustable LED desk lamp with multiple light modes and a USB charging port.",
    category: "Home",
    imageUrl: "lamp.jpg"
  },
  {
    name: "Electric Kettle",
    price: 40,
    description: "Quick-boiling electric kettle with auto shut-off function.",
    category: "Home Appliances",
    imageUrl: "kettle.jpg"
  },
  {
    name: "Leather Wallet",
    price: 40,
    description: "Premium leather wallet with multiple compartments for cards and cash.",
    category: "Accessories",
    imageUrl: "wallet.jpg"
  },
  {
    name: "Portable Charger",
    price: 25,
    description: "Compact and powerful portable charger for smartphones and tablets.",
    category: "Accessories",
    imageUrl: "charger.jpg"
  }
];

const insertProducts = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is required to seed products');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    await Product.insertMany(products);
    console.log('Products inserted successfully');
  } catch (error) {
    console.error('Error inserting products:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

insertProducts();
