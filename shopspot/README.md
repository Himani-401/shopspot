# ShopSpot

ShopSpot is a React/Vite storefront with an Express/MongoDB backend. Product prices are stored and charged in INR.

## Run locally

1. Install frontend dependencies from the project root: `npm install`.
2. Install backend dependencies: `npm --prefix backend install`.
3. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
4. Create a Stripe account, use test mode, and set your Stripe secret test key (`sk_test_...`) as `STRIPE_SECRET_KEY` in `backend/.env`. Without this key checkout is disabled; it will not report a fake successful payment.
5. To test webhooks locally, run Stripe CLI's `stripe listen --forward-to localhost:5001/api/checkout/webhook` and set its displayed signing secret (`whsec_...`) as `STRIPE_WEBHOOK_SECRET`. In production, configure Stripe to send `checkout.session.completed` and `checkout.session.async_payment_succeeded` events to `/api/checkout/webhook`.
6. Start the backend: `npm run dev:backend`.
7. In another terminal, start the frontend: `npm run dev`.

The backend connects to MongoDB before it starts listening. The frontend defaults to `http://localhost:5001`; set `VITE_API_BASE_URL` in the root environment (see `.env.example`) if the backend runs elsewhere. The backend's `FRONTEND_URL` must match the browser origin.

## Production deployment

- Deploy the frontend as a static Vite build (`npm run build`) and the backend as a Node.js service (`npm start` in `backend`).
- Configure `VITE_API_BASE_URL` to the public backend origin at frontend build time. Configure `FRONTEND_URL`, `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` in the backend hosting provider's secret/environment settings.
- Use HTTPS, restrict MongoDB network access, and use Stripe live credentials only after completing Stripe's production onboarding and payment verification. Local development rejects live Stripe keys; production should use a live secret key.
- Test card (Stripe test mode only): `4242 4242 4242 4242`, any future expiry date, any three-digit CVC, and any postal code.
- Never commit `.env` files or expose `JWT_SECRET`, database credentials, or Stripe secrets. The backend env file was previously tracked in this repository; rotate any credentials that were ever stored there before making the repository public. Removing it from the current Git index does not erase it from prior Git history.
- Contact form submissions are stored in MongoDB; email delivery is not configured.

## Checks

- Frontend production build: `npm run build`
- Backend lint: `npx eslint backend`
