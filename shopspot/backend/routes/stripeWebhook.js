const crypto = require('crypto');
const { completePaidStripeOrder } = require('../services/stripeOrder');

const parseStripeSignature = (header) => {
  const values = {};
  for (const part of (header || '').split(',')) {
    const separator = part.indexOf('=');
    if (separator > 0) {
      const key = part.slice(0, separator);
      const value = part.slice(separator + 1);
      values[key] = values[key] ? [...values[key], value] : [value];
    }
  }
  return values;
};

const stripeWebhook = async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(503).json({ message: 'Stripe webhook signing secret is not configured' });
  }

  const signature = parseStripeSignature(req.headers['stripe-signature']);
  const timestamp = Number(signature.t?.[0]);
  if (!Number.isSafeInteger(timestamp)
    || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300
    || !Buffer.isBuffer(req.body)) {
    return res.status(400).json({ message: 'Invalid Stripe webhook signature' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${req.body.toString('utf8')}`)
    .digest();
  const validSignature = (signature.v1 || []).some((value) => {
    if (!/^[a-f0-9]{64}$/i.test(value)) return false;
    const suppliedSignature = Buffer.from(value, 'hex');
    return expectedSignature.length === suppliedSignature.length
      && crypto.timingSafeEqual(expectedSignature, suppliedSignature);
  });

  if (!validSignature) {
    return res.status(400).json({ message: 'Invalid Stripe webhook signature' });
  }

  let event;
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.status(400).json({ message: 'Invalid Stripe webhook payload' });
  }

  if (event.type !== 'checkout.session.completed'
    && event.type !== 'checkout.session.async_payment_succeeded') {
    return res.json({ received: true });
  }

  const session = event.data?.object;
  if (session?.payment_status !== 'paid') {
    return res.json({ received: true });
  }

  try {
    await completePaidStripeOrder(session, session.metadata?.userId);
    return res.json({ received: true });
  } catch (error) {
    console.error('Error processing Stripe webhook:', error.message);
    return res.status(500).json({ message: 'Unable to process Stripe payment event' });
  }
};

module.exports = stripeWebhook;
