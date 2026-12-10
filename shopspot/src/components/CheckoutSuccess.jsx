import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiUrl, getAuthHeaders } from "../config/api";
import "./CheckoutSuccess.css";

function CheckoutSuccess() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("checking");
  const [orderId, setOrderId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const confirmPayment = async () => {
      if (!sessionId) {
        setStatus("error");
        setError("The Stripe checkout session ID is missing.");
        return;
      }

      setStatus("checking");
      setError("");

      try {
        const response = await fetch(
          apiUrl(`/api/checkout/sessions/${encodeURIComponent(sessionId)}`),
          { headers: getAuthHeaders() },
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to confirm this payment");
        }

        if (active && data.paid) {
          setOrderId(data.orderId);
          setStatus("paid");
        } else if (active) {
          setStatus("pending");
        }
      } catch (confirmationError) {
        if (active) {
          setError(confirmationError.message || "Unable to confirm this payment");
          setStatus("error");
        }
      }
    };

    confirmPayment();
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);

  return (
    <main className="checkout-result-page">
      <section className={`checkout-result-card ${status}`}>
        <div className="checkout-result-mark" aria-hidden="true">
          {status === "paid" ? "✓" : status === "checking" ? "..." : "!"}
        </div>
        <p className="checkout-eyebrow">SHOPSPOT ORDER</p>
        {status === "checking" && (
          <>
            <h1>Confirming your payment</h1>
            <p>Stripe is securely confirming the payment. This usually takes just a moment.</p>
          </>
        )}
        {status === "paid" && (
          <>
            <h1>Thank you for your order</h1>
            <p>Your payment is confirmed. We’re getting your pieces ready.</p>
            {orderId && <p className="checkout-result-order">Order reference: {orderId}</p>}
            <Link to="/shop" className="checkout-primary-link">Continue shopping</Link>
          </>
        )}
        {status === "pending" && (
          <>
            <h1>Payment is still processing</h1>
            <p>Your cart has not been cleared. Check the payment status again in a moment.</p>
            <button type="button" className="checkout-primary-link" onClick={() => setAttempt((value) => value + 1)}>
              Check payment again
            </button>
          </>
        )}
        {status === "error" && (
          <>
            <h1>We couldn't confirm the payment</h1>
            <p role="alert">{error}</p>
            <button type="button" className="checkout-primary-link" onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </button>
            <Link to="/cart" className="checkout-result-cart-link">Return to cart</Link>
          </>
        )}
      </section>
    </main>
  );
}

export default CheckoutSuccess;
