const Cart = require('../models/Cart');
const Order = require('../models/Order');

const completePaidStripeOrder = async (session, expectedUserId) => {
  const orderId = session.metadata?.orderId;
  const userId = String(expectedUserId);

  if (!orderId
    || session.client_reference_id !== userId
    || session.metadata?.userId !== userId
    || session.payment_status !== 'paid') {
    throw new Error('Stripe session ownership or payment status is invalid');
  }

  const order = await Order.findOne({
    _id: orderId,
    userId,
    stripeCheckoutSessionId: session.id,
  });
  if (!order
    || session.amount_total !== order.amountPaise
    || session.currency !== 'inr') {
    throw new Error('Stripe session does not match the stored order');
  }

  const paymentIntentId = typeof session.payment_intent === 'string'
    ? session.payment_intent
    : session.payment_intent?.id;
  if (!paymentIntentId) {
    throw new Error('Stripe did not return a payment intent for the paid order');
  }

  const paidOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: 'pending' },
    { $set: { paymentStatus: 'paid', stripePaymentIntentId: paymentIntentId } },
    { new: true },
  );

  if (!paidOrder) {
    const currentOrder = await Order.findById(order._id);
    if (currentOrder?.paymentStatus !== 'paid'
      || currentOrder.stripePaymentIntentId !== paymentIntentId) {
      throw new Error('Order payment status could not be confirmed');
    }
  }

  await Cart.updateOne({ userId }, { $set: { items: [] } });
  return String(order._id);
};

module.exports = { completePaidStripeOrder };
