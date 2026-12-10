const express = require('express');
const Product = require('../models/Product');

const router = express.Router();
const categoryByRoute = {
  tshirts: 'T-Shirts',
  tops: 'Tops',
  trousers: 'Trousers',
};

Object.entries(categoryByRoute).forEach(([route, category]) => {
  router.get(`/${route}`, async (req, res) => {
    try {
      const products = await Product.find({
        category: new RegExp(`^${category}$`, 'i'),
      });
      res.json(products.map((product) => ({
        ...product.toObject(),
        id: product._id.toString(),
        src: product.imageUrl,
      })));
    } catch (error) {
      console.error(`Error fetching thrift ${category}:`, error.message);
      res.status(500).json({ message: 'Unable to load thrift products' });
    }
  });
});

module.exports = router;
