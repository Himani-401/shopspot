const crypto = require('crypto');
const test = require('node:test');
const assert = require('node:assert/strict');
const stripeWebhook = require('../routes/stripeWebhook');

const webhookSecret = 'whsec_local_test_secret';

const createRequest = (payload, timestamp, signature) => {
  const body = Buffer.from(JSON.stringify(payload));
  const digest = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${body.toString('utf8')}`)
    .digest('hex');
  return {
    body,
    headers: {
      'stripe-signature': `t=${timestamp},v1=${signature || digest}`,
    },
  };
};

const createResponse = () => ({
  statusCode: 200,
  payload: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.payload = payload;
    return this;
  },
});

test('acknowledges a correctly signed event that does not require order processing', async () => {
  const previousSecret = process.env.STRIPE_WEBHOOK_SECRET;
  process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;

  try {
    const request = createRequest({ type: 'customer.created' }, Math.floor(Date.now() / 1000));
    const response = createResponse();
    await stripeWebhook(request, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.payload, { received: true });
  } finally {
    if (previousSecret === undefined) {
      delete process.env.STRIPE_WEBHOOK_SECRET;
    } else {
      process.env.STRIPE_WEBHOOK_SECRET = previousSecret;
    }
  }
});

test('rejects a webhook with an invalid signature', async () => {
  const previousSecret = process.env.STRIPE_WEBHOOK_SECRET;
  process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;

  try {
    const request = createRequest(
      { type: 'customer.created' },
      Math.floor(Date.now() / 1000),
      '0'.repeat(64),
    );
    const response = createResponse();
    await stripeWebhook(request, response);

    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.payload, { message: 'Invalid Stripe webhook signature' });
  } finally {
    if (previousSecret === undefined) {
      delete process.env.STRIPE_WEBHOOK_SECRET;
    } else {
      process.env.STRIPE_WEBHOOK_SECRET = previousSecret;
    }
  }
});
