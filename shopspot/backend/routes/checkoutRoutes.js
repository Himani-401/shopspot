const express = require('express');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const authenticate = require('../middleware/auth');
const { completePaidStripeOrder } = require('../services/stripeOrder');

const router = express.Router();
const STRIPE_MINIMUM_AMOUNT_PAISE = 5000;
router.use(authenticate());

const isValidShippingAddress = (address) => {
  if (!address || typeof address !== 'object') {
    return false;
  }

  const requiredFields = [
    'fullName',
    'email',
    'phone',
    'addressLine1',
    'city',
    'state',
    'postalCode',
  ];

  if (requiredFields.some((field) => typeof address[field] !== 'string' || !address[field].trim())) {
    return false;
  }

  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim());
  const phoneDigits = address.phone.replace(/\D/g, '');
  return emailIsValid && phoneDigits.length >= 8 && phoneDigits.length <= 15;
};

const getStripeSecretKey = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || (process.env.NODE_ENV !== 'production' && !secretKey.startsWith('sk_test_'))) {
    return null;
  }
  return secretKey;
};

const stripeRequest = async (path, secretKey, form) => {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: form ? form.toString() : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();

  if (!response.ok) {
    const message = result.error?.message || 'Stripe request failed';
    throw new Error(message);
  }

  return result;
};

router.post('/sessions', async (req, res) => {
  const secretKey = getStripeSecretKey();
  if (!secretKey) {
    return res.status(503).json({
      message: 'Stripe test mode is not configured. Add a Stripe test secret key to the backend environment.',
    });
  }
  if (process.env.NODE_ENV === 'production' && !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ message: 'Stripe webhook verification is required in production' });
  }

  const address = req.body.shippingAddress;
  if (!isValidShippingAddress(address)) {
    return res.status(400).json({ message: 'Complete valid delivery details are required' });
  }

  const userId = String(req.user.userId);

  try {
    const cart = await Cart.findOne({ userId }).populate('items.productId', 'name price description imageUrl');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const items = [];
    for (const item of cart.items) {
      const product = item.productId;
      if (!product) {
        return res.status(409).json({ message: 'A product in your cart is no longer available' });
      }

      const unitPricePaise = Math.round(Number(product.price) * 100);
      if (!Number.isSafeInteger(unitPricePaise) || unitPricePaise < 0
        || !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        return res.status(409).json({ message: 'A product in your cart has invalid pricing or quantity' });
      }

      items.push({
        productId: product._id,
        name: product.name,
        imageUrl: product.imageUrl,
        unitPricePaise,
        quantity: item.quantity,
      });
    }

    const amountPaise = items.reduce(
      (total, item) => total + item.unitPricePaise * item.quantity,
      0,
    );
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 1) {
      return res.status(409).json({ message: 'The cart total is invalid' });
    }
    if (amountPaise < STRIPE_MINIMUM_AMOUNT_PAISE) {
      return res.status(400).json({
        message: 'Stripe card payments require a cart total of at least ₹50.00. Add another item to continue.',
      });
    }

    const order = new Order({
      userId,
      items,
      shippingAddress: {
        fullName: address.fullName.trim(),
        email: address.email.trim().toLowerCase(),
        phone: address.phone.trim(),
        addressLine1: address.addressLine1.trim(),
        addressLine2: typeof address.addressLine2 === 'string' ? address.addressLine2.trim() : '',
        city: address.city.trim(),
        state: address.state.trim(),
        postalCode: address.postalCode.trim(),
        country: 'India',
      },
      amountPaise,
      currency: 'INR',
    });

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set('success_url', `${frontendUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
    form.set('cancel_url', `${frontendUrl}/checkout?canceled=1`);
    form.set('customer_email', order.shippingAddress.email);
    form.set('client_reference_id', userId);
    form.set('metadata[orderId]', String(order._id));
    form.set('metadata[userId]', userId);
    form.set('payment_method_types[0]', 'card');

    items.forEach((item, index) => {
      form.set(`line_items[${index}][price_data][currency]`, 'inr');
      form.set(`line_items[${index}][price_data][unit_amount]`, String(item.unitPricePaise));
      form.set(`line_items[${index}][price_data][product_data][name]`, item.name);
      form.set(`line_items[${index}][quantity]`, String(item.quantity));
    });

    const session = await stripeRequest('checkout/sessions', secretKey, form);
    if (!session.id || !session.url) {
      throw new Error('Stripe did not return a checkout session URL');
    }

    order.stripeCheckoutSessionId = session.id;
    await order.save();

    res.status(201).json({ checkoutUrl: session.url });
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error.message);
    res.status(500).json({ message: 'Unable to start checkout. Please try again.' });
  }
});

router.get('/sessions/:sessionId', async (req, res) => {
  const secretKey = getStripeSecretKey();
  if (!secretKey) {
    return res.status(503).json({ message: 'Stripe test mode is not configured on the backend' });
  }

  const userId = String(req.user.userId);
  const { sessionId } = req.params;
  if (!sessionId.startsWith('cs_') || sessionId.length > 255) {
    return res.status(400).json({ message: 'Invalid checkout session ID' });
  }

  try {
    const session = await stripeRequest(
      `checkout/sessions/${encodeURIComponent(sessionId)}`,
      secretKey,
    );
    if (session.client_reference_id !== userId || session.metadata?.userId !== userId) {
      return res.status(400).json({ message: 'Stripe session does not match this order' });
    }

    if (session.payment_status !== 'paid') {
      return res.json({ paid: false, status: session.payment_status });
    }

    const orderId = await completePaidStripeOrder(session, userId);
    res.json({ paid: true, orderId });
  } catch (error) {
    console.error('Error confirming Stripe checkout session:', error.message);
    res.status(500).json({ message: 'Unable to confirm payment. Please refresh or contact support.' });
  }
});

module.exports = router;
