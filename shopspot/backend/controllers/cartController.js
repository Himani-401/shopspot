const Cart = require("../models/Cart");

const getCartItems = async (req, res) => {
  const { userId } = req.params;
  try {
    const cart = await Cart.findOne({ userId }).populate("items.productId", "name price description imageUrl");
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }
    res.status(200).json({ items: cart.items });
  } catch (error) {
    console.error("Error fetching cart items:", error);
    res.status(500).json({ message: "Error fetching cart items" });
  }
};

const updateCartItem = async (req, res) => {
  const userId = String(req.user.userId);
  const { productId, action, quantity } = req.body;

  if (!productId || !action) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  if (!["increase", "decrease", "update", "remove"].includes(action)) {
    return res.status(400).json({ message: "Invalid action" });
  }

  if (action === "update" && (!Number.isInteger(Number(quantity)) || Number(quantity) < 1)) {
    return res.status(400).json({ message: "Quantity must be a positive integer" });
  }

  try {
    const cart = await Cart.findOne({ userId });

    const itemIndex = cart
      ? cart.items.findIndex(item => item.productId.toString() === productId)
      : -1;

    if (itemIndex === -1) {
      return res.status(400).json({ message: "Product not in cart" });
    }

    const productInCart = cart.items[itemIndex];
    switch (action) {
      case "increase":
        productInCart.quantity += 1;
        break;

      case "decrease":
        productInCart.quantity = Math.max(productInCart.quantity - 1, 1); // Ensure quantity doesn't go below 1
        break;

      case "update":
        productInCart.quantity = Number(quantity);
        break;

      case "remove":
        cart.items.splice(itemIndex, 1);
        break;
    }

    // Save the updated cart
    await cart.save();

    // Populate the product details for the updated items
    const updatedCart = await Cart.findOne({ userId }).populate("items.productId", "name price description imageUrl");

    res.status(200).json({
      success: true,
      message: "Cart updated successfully",
      cartItems: updatedCart.items,
    });
  } catch (error) {
    console.error("Error updating cart item:", error);
    res.status(500).json({ message: "Error updating cart item" });
  }
};


module.exports = { getCartItems, updateCartItem };
