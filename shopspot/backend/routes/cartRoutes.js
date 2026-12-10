// routes/cartRoutes.js
const express = require('express');
const router = express.Router();
const { updateCartItem } = require("../controllers/cartController");
const Cart = require('../models/Cart');  
const mongoose = require('mongoose');
const Product = require('../models/Product');
const authenticate = require('../middleware/auth');

router.use(authenticate());

router.post("/add", async (req, res) => {
  const userId = String(req.user.userId);
  const { productId, quantity } = req.body;

  if (!productId) {
    return res.status(400).json({ message: "productId is required" });
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return res.status(400).json({ message: "Invalid productId" });
  }

  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
    return res.status(400).json({ message: "Quantity must be a positive integer" });
  }

  try {
    const productExists = await Product.exists({ _id: productId });
    if (!productExists) {
      return res.status(404).json({ message: "Product not found" });
    }

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }

    const productIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (productIndex > -1) {
      cart.items[productIndex].quantity += Number(quantity);
    } else {
      cart.items.push({ productId, quantity: Number(quantity) });
    }

    await cart.save();
    res.status(200).json({ success: true, message: "Product added to cart" });
  } catch (error) {
    console.error("Error adding product to cart:", error);
    res.status(500).json({ success: false, message: "Failed to add product to cart" });
  }
});

router.get("/", async (req, res) => {
  try {
    const userId = String(req.user.userId);
    const cart = await Cart.findOne({ userId }).populate("items.productId", "name price description imageUrl");
    if (!cart) {
      return res.status(200).json({ items: [] });
    }
    res.status(200).json(cart);
  } catch (error) {
    console.error("Error fetching cart:", error);
    res.status(500).json({ message: "Error fetching cart" });
  }
});



router.post("/update", updateCartItem);

module.exports = router;
