# LMS Platform API

This repository now ships with a fuller LMS backend built around:

- `React + Vite` frontend
- `Express + Prisma` backend
- `PostgreSQL` in Docker
- Docker-managed upload storage for course thumbnails, lesson videos, and class notes
- `SSLCommerz` hosted checkout support with a local mock checkout fallback

## What Was Added

- richer course data: subtitle, language, requirements, promo video, thumbnail metadata
- instructor media uploads:
  - `POST /api/uploads/thumbnail`
  - `POST /api/uploads/video`
  - `POST /api/uploads/note`
- stricter publishing rules:
  - a publishable course must include lesson video content and class notes
- payment workflow:
  - `POST /api/payments/sslcommerz/init`
  - `ALL /api/payments/sslcommerz/success`
  - `ALL /api/payments/sslcommerz/fail`
  - `ALL /api/payments/sslcommerz/cancel`
  - `ALL /api/payments/sslcommerz/ipn`
- local development payment fallback:
  - `GET /api/payments/mock/:paymentId/hosted-checkout`
- admin and instructor analytics now use real payment records instead of placeholder revenue math

## Docker Setup

Start the full stack:

```bash
docker compose up --build
```

The backend container now:

- waits for PostgreSQL
- runs `prisma db push` on start
- serves uploads from `/uploads`
- stores uploaded files in the named Docker volume `backend_uploads`

Services:

- frontend: [http://localhost:5173](http://localhost:5173)
- backend: [http://localhost:4000](http://localhost:4000)
- health: [http://localhost:4000/api/health](http://localhost:4000/api/health)
- postgres: `localhost:5434`

Seed demo data:

```bash
docker compose exec backend npm run db:seed
```

Demo accounts from the seed:

- student: `student@lms.com / password123`
- instructor: `instructor@lms.com / password123`
- admin: `admin@lms.com / password123`

## Payment Notes

By default, `docker-compose.yml` enables:

- `SSLCOMMERZ_MODE=sandbox`
- `SSLCOMMERZ_MOCK_MODE=true`

That means local checkout is fully testable without exposing your laptop to the internet. The checkout page redirects to a mock hosted payment page, which then completes or cancels the payment and creates enrollments in the database.

To switch to real SSLCommerz sandbox or live checkout:

1. set `SSLCOMMERZ_MOCK_MODE=false`
2. provide a real `SSLCOMMERZ_STORE_ID`
3. provide a real `SSLCOMMERZ_STORE_PASSWORD`
4. set `PUBLIC_BACKEND_URL` to a publicly reachable HTTPS URL so SSLCommerz can call the success, fail, cancel, and IPN endpoints

## Core API Areas

- auth: `/api/auth/*`
- users: `/api/users/*`
- courses: `/api/courses/*`
- lessons: `/api/lessons/*`
- enrollments: `/api/enrollments/*`
- progress: `/api/progress/*`
- certificates: `/api/certificates/*`
- instructor: `/api/instructor/*`
- admin: `/api/admin/*`
- payments: `/api/payments/*`
- uploads: `/api/uploads/*`

## Main Authoring Flow

1. instructor logs in
2. instructor uploads thumbnail, lesson video, and lesson notes through `/api/uploads/*`
3. frontend receives Docker-backed asset URLs and metadata
4. frontend submits the course to `/api/courses`
5. backend validates that the course has the required learning assets before publishing

## Main Purchase Flow

1. student adds courses to cart
2. checkout calls `POST /api/payments/sslcommerz/init`
3. backend creates a payment record and redirects to SSLCommerz or the local mock checkout
4. successful payment marks the payment as `PAID`
5. backend auto-creates enrollments for the purchased courses

## Useful Endpoints To Smoke Test

```bash
curl http://localhost:4000/api/health
```

```bash
curl http://localhost:4000/api/courses
```

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@lms.com","password":"password123"}'
```
