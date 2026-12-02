# Trucklink frontend

React + Vite frontend for the Transport Load Booking Platform.

## Setup

```powershell
npm install
```

## Run frontend and API

From the project root, start the API in one terminal:

```powershell
cd backend
npm install
npm run dev
```

In a second terminal, start the frontend:

```powershell
cd frontend
npm run dev
```

Vite proxies `/api` requests to `http://127.0.0.1:3000`. The dashboard checks
`GET /api/health` and `GET /api/auth/me` on startup. Users can register as
shippers or transporters and sign in; authenticated sessions use an HttpOnly
cookie. Start PostgreSQL, apply `backend/db/schema.sql` in TablePlus, configure
the backend `.env`, then start the backend before using the frontend.

Shippers can create loads and choose the required truck type. Transporters can
maintain their profile and fleet, search open loads, and send quotes with a
matching available truck. Shippers can review and accept an offer. Accepting
creates a confirmed booking and scheduled trip. If the database was created
with the earlier STEP 04 schema, run
`backend/db/migrations/001_required_truck_type.sql` in TablePlus first.

The transporter can review confirmed bookings and post trip status, location,
optional coordinates, and notes. Shippers can see the same booking details and
tracking timeline. If bookings were created before STEP 09, run
`backend/db/migrations/002_backfill_booking_trips.sql` in TablePlus. Tracking
updates are manually entered; continuous device GPS tracking is not enabled.

Admin registration is not public. To enable the admin dashboard, register a
shipper account and promote it in TablePlus using the `Admin access` query in
`backend/README.md`. The dashboard includes platform counts, searchable users,
recent bookings, and transporter verification status management.

For static QR payments, place your merchant QR image at
`frontend/public/payment-qr.png` and set
`VITE_PAYMENT_QR_IMAGE_URL=/payment-qr.png` in `frontend/.env` (see
`.env.example`), then restart Vite. Existing databases must run
`backend/db/migrations/003_payments_notifications.sql` after the earlier trip
migrations. Shippers submit a transaction reference; an admin manually confirms
or rejects it. Notifications are in-app only; email and automatic gateway
verification are not configured.

## Build

```powershell
npm run build
```
