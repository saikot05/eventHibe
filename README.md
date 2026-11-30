# EventHive 🚀

![Node.js](https://img.shields.io/badge/Node.js-22.x-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![Express](https://img.shields.io/badge/Express-5.x-lightgrey)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13%2B-blue)
![JWT](https://img.shields.io/badge/JWT-authentication-orange)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black)

## Overview
EventHive is a backend platform for managing community events and ticket bookings. It provides role‑based access for attendees and organizers, seat‑count inventory, and secure JWT authentication.

## Live Deployment
- **Live API**: https://event-hibe.vercel.app
- **GitHub**: https://github.com/saikot05/eventHibe
- **Interview Video**: [ADD INTERVIEW VIDEO LINK HERE]

## Features
- User registration & login with bcrypt password hashing
- Organizer‑only event creation, update, and deletion
- Public event browsing with optional search
- Atomic ticket booking with seat validation
- Booking history per user and cancellation handling
- Centralized error handling with consistent response format

## Tech Stack
| Technology | Version |
|------------|---------|
| Node.js    | 22.x (LTS) |
| TypeScript | 5.x (strict mode) |
| Express    | 5.3.0 |
| PostgreSQL | via `pg` native driver |
| bcrypt     | ^6.0.0 |
| jsonwebtoken | ^9.0.3 |
| Zod        | ^4.6.7 |
| Vercel     | Deployment platform |

## Architecture & Project Structure
```
EventHive/
├─ src/
│  ├─ config/                # env config (index.ts)
│  ├─ db/                    # pg Pool and DB init
│  ├─ middleware/            # auth, validation, error handling
│  ├─ modules/
│  │   ├─ auth/              # route, controller, service, validation
│  │   ├─ event/             # route, controller, service, validation
│  │   └─ booking/           # route, controller, service, validation
│  ├─ types/                 # Express Request augmentation
│  └─ utils/                 # helpers (sendResponse, appError, jwtHelpers)
├─ .env.example               # environment variable template
├─ README.md                  # this file
├─ package.json
└─ tsconfig.json
```
The code follows a layered pattern: **route → controller → service** (repository layer not used).

## Database Schema
Implemented via `src/db/index.ts`:
- **users**
  - `id SERIAL PK`
  - `name VARCHAR(100) NOT NULL`
  - `email VARCHAR(150) UNIQUE NOT NULL`
  - `password TEXT NOT NULL`
  - `role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee','organizer'))`
  - `created_at TIMESTAMP DEFAULT NOW()`
  - `updated_at TIMESTAMP DEFAULT NOW()`
- **events**
  - `id SERIAL PK`
  - `title VARCHAR(200) NOT NULL`
  - `description TEXT NOT NULL`
  - `category VARCHAR(50) NOT NULL`
  - `date TIMESTAMP NOT NULL`
  - `location VARCHAR(255) NOT NULL`
  - `total_seats INT NOT NULL CHECK (total_seats > 0)`
  - `available_seats INT NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats)`
  - `price NUMERIC(10,2) NOT NULL CHECK (price >= 0)`
  - `organizer_id INT NOT NULL REFERENCES users(id)`
  - `created_at TIMESTAMP DEFAULT NOW()`
  - `updated_at TIMESTAMP DEFAULT NOW()`
- **bookings**
  - `id SERIAL PK`
  - `event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE`
  - `attendee_id INT NOT NULL REFERENCES users(id)`
  - `tickets_booked INT NOT NULL CHECK (tickets_booked > 0)`
  - `total_price NUMERIC(10,2) NOT NULL`
  - `status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled'))`
  - `created_at TIMESTAMP DEFAULT NOW()`
  - `updated_at TIMESTAMP DEFAULT NOW()`
> **Note:** `updated_at` is only set on INSERT; the code does not have a trigger to refresh it on UPDATE operations (event updates, booking cancellations, seat changes).

## Getting Started
### Prerequisites
- Node.js 22.x (LTS)
- PostgreSQL database
- Git

### Installation
```bash
git clone https://github.com/saikot05/eventHibe.git
cd eventHibe
npm install
```
### Environment Variables
Create a `.env` file (or add variables in Vercel dashboard) based on `.env.example`:
| Variable | Description |
|----------|-------------|
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret key for signing JWTs |
| JWT_EXPIRES_IN | JWT expiration (e.g., `7d`) |
| PORT | Server listening port (default 3000) |
| NODE_ENV | `development` or `production` (optional) |

### Database Setup
```bash
node -e "require('./src/db').initDB()"   # runs CREATE TABLE IF NOT EXISTS statements
```
### Running the Application
```bash
npm run dev   # starts with tsx watch (development)
npm start      # runs compiled code (production)
```

## Authentication & Authorization
- **JWT payload** contains only `{ id, role }` (see `src/utils/jwtHelpers.ts`).
- **Header formats accepted**:
  - `Authorization: Bearer <token>`
  - `Authorization: <token>` (token without Bearer prefix)
- Missing/invalid/expired token → **401 Unauthorized**.
- Valid token but insufficient role → **403 Forbidden**.
- For routes with `:id`, the service checks existence first (404) then permission (403).

## API Documentation
### Summary
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST   | /api/v1/auth/signup | Register a new user | Public |
| POST   | /api/v1/auth/login  | Login and obtain JWT | Public |
| POST   | /api/v1/events      | Create an event | Organizer only |
| GET    | /api/v1/events      | List events (optional search) | Public |
| GET    | /api/v1/events/:id  | Get single event with organizer | Public |
| PATCH  | /api/v1/events/:id  | Update owned event | Organizer (owner) |
| DELETE | /api/v1/events/:id  | Delete owned event | Organizer (owner) |
| POST   | /api/v1/bookings    | Book tickets | Authenticated |
| GET    | /api/v1/bookings    | List own bookings | Authenticated |
| PATCH  | /api/v1/bookings/:id/cancel | Cancel a booking | Owner |

### Detailed Endpoints
#### 1. **POST /api/v1/auth/signup**
- **Headers:** None
- **Body (JSON):**
```json
{ "name": "John Doe", "email": "john@example.com", "password": "Secret123", "role": "organizer" }
```
- **Success (201):**
```json
{ "success": true, "message": "User registered successfully", "data": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": "organizer", "created_at": "2026-11-15T09:00:00.000Z", "updated_at": "2026-11-15T09:00:00.000Z" } }
```
- **Errors:** 400 validation, 409 duplicate email.

#### 2. **POST /api/v1/auth/login**
- **Headers:** None
- **Body:**
```json
{ "email": "john@example.com", "password": "Secret123" }
```
- **Success (200):**
```json
{ "success": true, "message": "Login successful", "data": { "token": "<jwt>", "user": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": "organizer" } } }
```
- **Errors:** 400 validation, 401 invalid credentials (same message for email or password).

#### 3. **POST /api/v1/events**
- **Headers:** `Authorization: Bearer <jwt>` (or token alone)
- **Body:**
```json
{ "title": "Tech Talk", "description": "...", "category": "tech", "date": "2026-12-10T10:00:00.000Z", "location": "Online", "total_seats": 50, "price": 1500.00 }
```
- **Success (201):**
```json
{ "success": true, "message": "Event created successfully", "data": { "id": 1, "title": "Tech Talk", "description": "...", "category": "tech", "date": "2026-12-10T10:00:00.000Z", "location": "Online", "total_seats": 50, "available_seats": 50, "price": "1500.00", "organizer_id": 1, "created_at": "...", "updated_at": "..." } }
```
- **Errors:** 400 validation, 401 missing/invalid token, 403 non‑organizer.

#### 4. **GET /api/v1/events**
- **Headers:** None
- **Query (optional):** `?search=keyword`
- **Success (200):**
```json
{ "success": true, "message": "Events retrieved successfully", "data": [ /* array of event objects */ ] }
```
- Empty result → `data: []`.

#### 5. **GET /api/v1/events/:id**
- **Headers:** None
- **Success (200):**
```json
{ "success": true, "message": "Event retrieved successfully", "data": { "id": 1, "title": "...", "organizer": { "id": 1, "name": "John Doe", "email": "john@example.com" }, "created_at": "...", "updated_at": "..." } }
```
- **Errors:** 400 invalid id, 404 not found.

#### 6. **PATCH /api/v1/events/:id**
- **Headers:** `Authorization: Bearer <jwt>`
- **Body:** any subset of updatable fields, e.g.
```json
{ "title": "New Title", "total_seats": 60 }
```
- **Success (200):**
```json
{ "success": true, "message": "Event updated successfully", "data": { /* updated event */ } }
```
- **Errors:** 400 (validation, empty body, or total_seats < sold tickets), 401, 403 (not owner), 404.

#### 7. **DELETE /api/v1/events/:id**
- **Headers:** `Authorization: Bearer <jwt>`
- **Success (200):**
```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```
- **Errors:** 400 (confirmed bookings exist), 401, 403, 404.

#### 8. **POST /api/v1/bookings**
- **Headers:** `Authorization: Bearer <jwt>`
- **Body:**
```json
{ "event_id": 1, "tickets_booked": 2 }
```
- **Success (201):**
```json
{ "success": true, "message": "Tickets booked successfully", "data": { "id": 1, "event_id": 1, "attendee_id": 2, "tickets_booked": 2, "total_price": "3000.00", "status": "confirmed", "created_at": "...", "updated_at": "..." } }
```
- **Errors:** 400 (validation, event passed, insufficient seats), 401, 403 (organizer booking own event), 404.

#### 9. **GET /api/v1/bookings**
- **Headers:** `Authorization: Bearer <jwt>`
- **Success (200):**
```json
{ "success": true, "message": "Bookings retrieved successfully", "data": [ { "id": 1, "event": { "id": 1, "title": "...", "date": "...", "location": "..." }, "tickets_booked": 2, "total_price": "3000.00", "status": "confirmed", "created_at": "..." } ] }
```
- Empty list → `data: []`.

#### 10. **PATCH /api/v1/bookings/:id/cancel**
- **Headers:** `Authorization: Bearer <jwt>`
- **Success (200):**
```json
{ "success": true, "message": "Booking cancelled successfully", "data": { "id": 1, "event_id": 1, "attendee_id": 2, "tickets_booked": 2, "total_price": "3000.00", "status": "cancelled", "created_at": "...", "updated_at": "..." } }
```
- **Errors:** 404 not found, 403 not owner, 409 already cancelled, 400 event already started, 401.

## Business Rules
- **Event seat adjustment:** When `total_seats` changes, `available_seats` is recalculated as `new_total - soldConfirmed`. Update fails if result would be negative.
- **Event deletion:** Blocked if any confirmed bookings exist; cancelled bookings cascade‑delete.
- **Booking validation:** Organizer cannot book own event; event must be future; enough seats required; all actions performed inside a DB transaction (row‑level lock via `FOR UPDATE`).
- **Cancellation:** Cannot cancel after event start; seats are returned to `available_seats`; operation atomic.

## Error Handling
All errors are sent with the shape:
```json
{ "success": false, "message": "<msg>", "errors": [{ "field": "...", "message": "..." }] }
```
- Validation failures → **400**
- Authentication/authorization → **401 / 403**
- Not found → **404**
- Conflict (duplicate email, already cancelled) → **409**
- Unexpected server errors → **500** with generic message (no stack trace).

## Deployment
- Deploy to Vercel (the project includes a `vercel.json` if present). Set the environment variables in the Vercel dashboard using the placeholders from `.env.example`.
- The PostgreSQL instance can be hosted on Neon, Supabase, or any compatible service; provide its connection string via `DATABASE_URL`.

## Author
[Md Saikot Islam] – https://github.com/saikot05
