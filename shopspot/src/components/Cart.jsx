import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Cart.css";
import { apiUrl, getAuthHeaders, productImageUrl } from "../config/api";

const formatPrice = (price) => `₹${Number(price || 0).toFixed(2)}`;

function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState("");

  const totalPrice = cartItems.reduce(
    (total, item) => total + (item.productId?.price || 0) * item.quantity,
    0,
  );

  useEffect(() => {
    let active = true;

    fetch(apiUrl("/api/cart"), { headers: getAuthHeaders() })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch cart");
        }
        return data;
      })
      .then((data) => {
        if (active) {
          setCartItems(data.items || []);
        }
      })
      .catch((error) => {
        if (active) {
          console.error("Error fetching cart items:", error);
          setNotification(error.message || "Failed to load cart items.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const updateCartItem = async (productId, action) => {
    setNotification("");
    try {
      const response = await fetch(apiUrl("/api/cart/update"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ productId, action }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Error updating cart item");
      }

      setCartItems(data.cartItems || []);
    } catch (error) {
      console.error("Error updating cart:", error);
      setNotification(error.message || "Failed to update cart");
    }
  };

  return (
    <main className="cart-container">
      <section className="cart-main">
        <div className="cart-heading">
          <p className="cart-eyebrow">YOUR SELECTION</p>
          <h1>Your cart</h1>
          <p>Review your pieces before heading to secure checkout.</p>
        </div>
        {notification && <p className="notification" role="alert">{notification}</p>}

        {loading ? (
          <p className="cart-message">Loading your cart...</p>
        ) : cartItems.length > 0 ? (
          <div className="cart-items">
            {cartItems.map((item) => {
              if (!item.productId) return null;

              return (
                <article key={item.productId._id} className="cart-item">
                  <Link to={`/product/${item.productId._id}`} className="cart-product-link">
                    <img
                      src={productImageUrl(item.productId.imageUrl)}
                      alt={item.productId.name}
                      className="cart-item-image"
                    />
                  </Link>
                  <div className="cart-item-details">
                    <Link to={`/product/${item.productId._id}`} className="cart-product-link">
                      <h2>{item.productId.name}</h2>
                    </Link>
                    <p>{item.productId.description}</p>
                    <strong>{formatPrice(item.productId.price)}</strong>
                    <div className="quantity-control">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.productId.name} quantity`}
                        onClick={() => updateCartItem(item.productId._id, "decrease")}
                      >
                        −
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.productId.name} quantity`}
                        onClick={() => updateCartItem(item.productId._id, "increase")}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="remove-button"
                      onClick={() => updateCartItem(item.productId._id, "remove")}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cart-empty">
            <span className="cart-empty-icon" aria-hidden="true">♡</span>
            <h2>Your cart is waiting for something special</h2>
            <p>Explore the collection and find a piece you love.</p>
            <Link to="/shop" className="cart-continue-button">Browse the collection</Link>
          </div>
        )}
      </section>

      <aside className="order-summary">
        <p className="cart-eyebrow">THE TOTAL</p>
        <h2>Order summary</h2>
        <div className="summary-item">
          <span>Subtotal</span>
          <span>{formatPrice(totalPrice)}</span>
        </div>
        <div className="summary-item">
          <span>Delivery</span>
          <span className="free-delivery">Free</span>
        </div>
        <div className="summary-item total">
          <strong>Total</strong>
          <strong>{formatPrice(totalPrice)}</strong>
        </div>
        <Link
          to="/checkout"
          className={`checkout-button${loading || cartItems.length === 0 ? " disabled" : ""}`}
          aria-disabled={loading || cartItems.length === 0}
          onClick={(event) => {
            if (loading || cartItems.length === 0) event.preventDefault();
          }}
        >
          Continue to checkout <span aria-hidden="true">→</span>
        </Link>
        <p className="checkout-note">Secure card payment powered by Stripe.</p>
        <div className="cart-trust-note">
          <span aria-hidden="true">✓</span>
          <p>Your payment details are entered securely on Stripe.</p>
        </div>
      </aside>
    </main>
  );
}

export default Cart;
