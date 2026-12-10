import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./Checkout.css";
import { apiUrl, getAuthHeaders, productImageUrl } from "../config/api";

const initialShippingAddress = {
  fullName: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
};

const stripeMinimumAmount = 50;
const formatPrice = (price) => `₹${Number(price || 0).toFixed(2)}`;

function Checkout() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [shippingAddress, setShippingAddress] = useState(initialShippingAddress);
  const [searchParams] = useSearchParams();

  const totalPrice = cartItems.reduce(
    (total, item) => total + (item.productId?.price || 0) * item.quantity,
    0,
  );
  const belowStripeMinimum = totalPrice > 0 && totalPrice < stripeMinimumAmount;

  useEffect(() => {
    let active = true;

    fetch(apiUrl("/api/cart"), { headers: getAuthHeaders() })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to load your cart");
        }
        return data;
      })
      .then((data) => {
        if (active) setCartItems(data.items || []);
      })
      .catch((fetchError) => {
        if (active) setError(fetchError.message || "Unable to load your cart");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAddressChange = (event) => {
    const { name, value } = event.target;
    setShippingAddress((current) => ({ ...current, [name]: value }));
  };

  const startStripeCheckout = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(apiUrl("/api/checkout/sessions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ shippingAddress }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to start secure checkout");
      }
      if (!data.checkoutUrl) {
        throw new Error("Stripe did not return a checkout link");
      }

      window.location.assign(data.checkoutUrl);
    } catch (checkoutError) {
      setError(checkoutError.message || "Checkout could not be started");
      setIsSubmitting(false);
    }
  };

  if (!loading && cartItems.length === 0) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <p className="checkout-eyebrow">CHECKOUT</p>
          <h1>{error ? "We couldn't load your cart" : "Your cart is empty"}</h1>
          <p>{error || "Add a product to your cart before checking out."}</p>
          <Link to="/shop" className="checkout-primary-link">Browse the collection</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-shell">
        <header className="checkout-header">
          <Link to="/cart" className="checkout-back-link">← Back to cart</Link>
          <p className="checkout-eyebrow">ALMOST YOURS</p>
          <h1>Checkout</h1>
          <p>Just the delivery details, then your order is on its way.</p>
          <div className="checkout-steps" aria-label="Checkout progress">
            <span className="checkout-step complete"><b>1</b> Cart</span>
            <span className="checkout-step active"><b>2</b> Delivery</span>
            <span className="checkout-step"><b>3</b> Payment</span>
          </div>
        </header>

        {searchParams.get("canceled") === "1" && (
          <p className="checkout-banner" role="status">
            Payment was canceled. Your cart is safe; you can try again whenever you're ready.
          </p>
        )}

        {error && <p className="checkout-banner error" role="alert">{error}</p>}

        <div className="checkout-layout">
          <form id="checkout-form" className="checkout-form" onSubmit={startStripeCheckout}>
            <section className="checkout-panel">
              <div className="checkout-panel-heading">
                <span className="checkout-section-number">01</span>
                <div>
                  <h2>Delivery details</h2>
                  <p>Where should we send your order?</p>
                </div>
              </div>

              <div className="checkout-fields">
                <label className="checkout-field checkout-field-wide">
                  Full name
                  <input
                    name="fullName"
                    autoComplete="name"
                    value={shippingAddress.fullName}
                    onChange={handleAddressChange}
                    required
                    maxLength="120"
                  />
                </label>
                <label className="checkout-field">
                  Email address
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={shippingAddress.email}
                    onChange={handleAddressChange}
                    required
                    maxLength="254"
                  />
                </label>
                <label className="checkout-field">
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={shippingAddress.phone}
                    onChange={handleAddressChange}
                    required
                    maxLength="24"
                  />
                </label>
                <label className="checkout-field checkout-field-wide">
                  Street address
                  <input
                    name="addressLine1"
                    autoComplete="address-line1"
                    value={shippingAddress.addressLine1}
                    onChange={handleAddressChange}
                    required
                    maxLength="200"
                  />
                </label>
                <label className="checkout-field checkout-field-wide">
                  Apartment, suite, etc. <span>(optional)</span>
                  <input
                    name="addressLine2"
                    autoComplete="address-line2"
                    value={shippingAddress.addressLine2}
                    onChange={handleAddressChange}
                    maxLength="200"
                  />
                </label>
                <label className="checkout-field">
                  City
                  <input
                    name="city"
                    autoComplete="address-level2"
                    value={shippingAddress.city}
                    onChange={handleAddressChange}
                    required
                    maxLength="100"
                  />
                </label>
                <label className="checkout-field">
                  State
                  <input
                    name="state"
                    autoComplete="address-level1"
                    value={shippingAddress.state}
                    onChange={handleAddressChange}
                    required
                    maxLength="100"
                  />
                </label>
                <label className="checkout-field">
                  Postal code
                  <input
                    name="postalCode"
                    autoComplete="postal-code"
                    value={shippingAddress.postalCode}
                    onChange={handleAddressChange}
                    required
                    maxLength="16"
                  />
                </label>
              </div>
            </section>

            <section className="checkout-panel checkout-payment-panel">
              <span className="checkout-section-number">02</span>
              <div>
                <h2>Secure payment</h2>
                <p>You’ll enter your card details on Stripe’s secure checkout page.</p>
              </div>
              <div className="stripe-lockup" aria-label="Secure checkout by Stripe">
                <span className="stripe-lock" aria-hidden="true">⌑</span>
                <span>SECURE CHECKOUT</span>
                <strong>stripe</strong>
              </div>
              <p className="stripe-test-note">
                Testing with a Stripe test key? Use <strong>4242 4242 4242 4242</strong>, any future expiry date,
                any 3-digit CVC, and any postal code. Test cards work only in Stripe test mode.
              </p>
            </section>
          </form>

          <aside className="checkout-order-card">
            <div className="checkout-order-heading">
              <div>
                <p className="checkout-eyebrow">YOUR ORDER</p>
                <h2>Order summary</h2>
              </div>
              <span>{cartItems.length} {cartItems.length === 1 ? "item" : "items"}</span>
            </div>

            {loading ? (
              <p className="checkout-loading">Loading your order...</p>
            ) : (
              <div className="checkout-order-items">
                {cartItems.map((item) => {
                  if (!item.productId) return null;
                  return (
                    <article className="checkout-order-item" key={item.productId._id}>
                      <img src={productImageUrl(item.productId.imageUrl)} alt="" />
                      <div>
                        <h3>{item.productId.name}</h3>
                        <p>Qty {item.quantity}</p>
                      </div>
                      <strong>{formatPrice(item.productId.price * item.quantity)}</strong>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="checkout-order-totals">
              <div><span>Subtotal</span><span>{formatPrice(totalPrice)}</span></div>
              <div><span>Delivery</span><span className="checkout-free">Free</span></div>
              <div className="checkout-grand-total"><strong>Total</strong><strong>{formatPrice(totalPrice)}</strong></div>
            </div>

            {belowStripeMinimum && (
              <p className="checkout-minimum-note" role="status">
                Stripe requires an order total of at least ₹50. Add another item to continue.
              </p>
            )}
            <button
              type="submit"
              form="checkout-form"
              className="checkout-pay-button"
              disabled={loading || cartItems.length === 0 || belowStripeMinimum || isSubmitting}
              onClick={(event) => {
                const form = event.currentTarget.form;
                if (form && !form.checkValidity()) {
                  form.reportValidity();
                }
              }}
            >
              {isSubmitting ? "Connecting to Stripe..." : <>Continue to payment <span aria-hidden="true">→</span></>}
            </button>
            <div className="checkout-privacy">
              <span aria-hidden="true">✓</span>
              <p>Your card details are handled by Stripe and never stored by ShopSpot.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default Checkout;
