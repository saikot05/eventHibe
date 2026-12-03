# EventHive 🎉

**Event & Ticket Booking Platform (REST API)**

![Node.js](https://img.shields.io/badge/Node.js-22.x-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![Express](https://img.shields.io/badge/Express-5.x-lightgrey)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg%20driver-blue)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black)

## Table of Contents

- [Overview](#overview)
- [Live Deployment](#live-deployment)
- [Features](#features)
- [User Roles & Permissions](#user-roles--permissions)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Setup Instructions](#setup-instructions)
- [Authentication](#authentication)
- [API Documentation](#api-documentation)
- [Business Rules](#business-rules)
- [Response Format & Status Codes](#response-format--status-codes)
- [Deployment](#deployment)
- [Author](#author)

## Overview

EventHive is a modular backend platform for managing community events and ticket reservations with seat-count inventory. Organizers create and manage events, attendees browse events, book tickets, and manage their bookings. The API uses JWT authentication, role-based access control, raw parameterized SQL with the native `pg` driver (no ORM), Zod request validation, and a centralized error-handling middleware built around a custom `AppError` class.

## Live Deployment

- **Live API:** https://event-hibe.vercel.app
- **GitHub Repository:** https://github.com/saikot05/eventHibe
- **Interview Videos (Google Drive folder):** https://drive.google.com/drive/folders/1TSFkFuGLkEJJlzSij5Cqgf3flr_COBBs?usp=sharing
  - JWT Authentication Flow
  - Role-Based Authorization
## Features

- User registration and login with bcrypt password hashing and JWT authentication
- Role-based access control (`attendee` and `organizer`)
- Organizer-only event creation, update, and deletion (ownership enforced)
- Public event browsing with case-insensitive search on title and description
- Ticket booking with automatic price calculation and seat validation
- Atomic booking and cancellation using database transactions and row-level locks
- Seat inventory kept consistent on booking, cancellation, and event updates
- Request validation with Zod and a consistent error response format
- Database-level integrity with `CHECK`, `UNIQUE`, `NOT NULL`, and foreign key constraints

## User Roles & Permissions

| Role | Allowed Actions |
| ---- | --------------- |
| `attendee` | Register and log in, browse and search events, book tickets, view own bookings, cancel own bookings |
| `organizer` | Everything an attendee can do (except booking tickets for their own events, which returns `403`), plus create, update, and delete their own events |

## Tech Stack

| Technology | Details |
| ---------- | ------- |
| Node.js | 22.x (LTS) |
| TypeScript | Latest stable, `strict: true` |
| Express | 5.x, feature-based modular architecture (route, controller, service) |
| PostgreSQL | Native `pg` Pool, raw parameterized queries (`$1, $2`), no ORM |
| bcrypt | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT generation and verification |
| Zod | Request validation through a custom validation middleware |
| Vercel | Backend deployment |
| NeonDB | Hosted PostgreSQL database |

## Project Structure

```
EventHive/
├─ src/
│  ├─ app.ts                     # Express app, middleware, routes
│  ├─ server.ts                  # DB initialization and server start
│  ├─ config/
│  │  └─ index.ts                # Environment configuration
│  ├─ db/
│  │  └─ index.ts                # pg Pool and table initialization (initDB)
│  ├─ middleware/
│  │  ├─ auth.middleware.ts      # verifyToken, authorizedRoles
│  │  ├─ validateRequest.ts      # Zod validation middleware
│  │  └─ globalErrorHandler.ts   # Centralized error handler
│  ├─ modules/
│  │  ├─ auth/                   # route, controller, service, validation, interface
│  │  ├─ event/                  # route, controller, service, validation, interface
│  │  └─ booking/                # route, controller, service, validation, interface
│  ├─ types/
│  │  └─ express.d.ts            # req.user type declaration
│  └─ utils/
│     ├─ appError.ts             # Custom AppError class
│     ├─ jwtHelpers.ts           # Token generate and verify
│     └─ sendResponse.ts         # Standard success response helper
├─ .env.example
├─ .gitignore
├─ package.json
├─ tsconfig.json
├─ tsup.config.ts
├─ vercel.json
└─ README.md
```

Each request flows through **route → (auth / validation middleware) → controller → service → PostgreSQL**. Services hold the business logic and all SQL.

## Database Schema

Tables are created automatically by `initDB()` in `src/db/index.ts`.

### users

| Column | Type | Constraints |
| ------ | ---- | ----------- |
| id | SERIAL | PRIMARY KEY |
| name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(150) | UNIQUE, NOT NULL |
| password | TEXT | NOT NULL (hashed, never returned) |
| role | VARCHAR(20) | NOT NULL, DEFAULT `'attendee'`, CHECK in (`attendee`, `organizer`) |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() |

### events

| Column | Type | Constraints |
| ------ | ---- | ----------- |
| id | SERIAL | PRIMARY KEY |
| title | VARCHAR(200) | NOT NULL |
| description | TEXT | NOT NULL |
| category | VARCHAR(50) | NOT NULL |
| date | TIMESTAMP | NOT NULL |
| location | VARCHAR(255) | NOT NULL |
| total_seats | INT | NOT NULL, CHECK `total_seats > 0` |
| available_seats | INT | NOT NULL, CHECK `available_seats >= 0 AND available_seats <= total_seats` |
| price | NUMERIC(10,2) | NOT NULL, CHECK `price >= 0` |
| organizer_id | INT | NOT NULL, REFERENCES `users(id)` |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() |

### bookings

| Column | Type | Constraints |
| ------ | ---- | ----------- |
| id | SERIAL | PRIMARY KEY |
| event_id | INT | NOT NULL, REFERENCES `events(id)` ON DELETE CASCADE |
| attendee_id | INT | NOT NULL, REFERENCES `users(id)` |
| tickets_booked | INT | NOT NULL, CHECK `tickets_booked > 0` |
| total_price | NUMERIC(10,2) | NOT NULL |
| status | VARCHAR(20) | NOT NULL, DEFAULT `'confirmed'`, CHECK in (`confirmed`, `cancelled`) |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() |

> `created_at` and `updated_at` are set automatically on insert. `updated_at` is refreshed (`updated_at = NOW()`) in every UPDATE query: event update, booking cancellation, and seat changes during booking and cancellation.

## Setup Instructions

### Prerequisites

- Node.js 22.x (LTS)
- A PostgreSQL database (for example NeonDB)
- Git

### Installation

```bash
git clone https://github.com/saikot05/eventHibe.git
cd eventHibe
npm install
```

### Environment Variables

Create a `.env` file in the project root (or add the variables in the Vercel dashboard) based on `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```

| Variable | Description |
| -------- | ----------- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | Token expiry (for example `7d`) |
| `PORT` | Server port (defaults to `5000` if not set) |

### Database Setup

No manual step is needed. The `users`, `events`, and `bookings` tables are created with `CREATE TABLE IF NOT EXISTS` when the server starts.

### Run the Project

```bash
npm run dev   # development (tsx watch)
npm start     # production
```

The API runs at `http://localhost:5000` by default.

## Authentication

Protected endpoints expect the JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- **JWT payload:** `{ "id": <user id>, "role": "<role>" }`
- Missing, malformed, expired, or invalid token returns `401 Unauthorized`.
- Valid token with the wrong role returns `403 Forbidden`.
- After verification, the decoded payload (`id`, `role`) is attached to `req.user`, typed through `src/types/express.d.ts`.
- For endpoints with an `:id`, the resource is checked first (`404`), then ownership or permission (`403`).

## API Documentation

Base URL: `https://event-hibe.vercel.app`

| # | Method | Endpoint | Access |
| - | ------ | -------- | ------ |
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer only |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer (owner) |
| 7 | DELETE | `/api/v1/events/:id` | Organizer (owner) |
| 8 | POST | `/api/v1/bookings` | Attendee or organizer |
| 9 | GET | `/api/v1/bookings` | Any authenticated user |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Authenticated booking owner |

### Authentication Module

#### 1. User Registration

`POST /api/v1/auth/signup` (Public)

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Success response (`201 Created`):

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure, `409` email already registered.

#### 2. User Login

`POST /api/v1/auth/login` (Public)

Request body:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure, `401` invalid email or password (the same message is used for both cases).

### Events Module

#### 3. Create Event

`POST /api/v1/events` (Organizer only)

Header: `Authorization: Bearer <JWT_TOKEN>`

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

Success response (`201 Created`):

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

`organizer_id` is taken from the JWT (`req.user.id`), never from the request body. `available_seats` is initialized equal to `total_seats`.

Errors: `400` validation failure, `401` missing or invalid token, `403` caller is not an organizer.

#### 4. Get All Events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` (Public)

`search` is optional: a case-insensitive partial match (`ILIKE`) on title or description. Without it, all events are returned, newest first (`created_at` descending).

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

An empty result returns `200` with `"data": []`.

#### 5. Get Single Event

`GET /api/v1/events/:id` (Public)

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found.

#### 6. Update Event

`PATCH /api/v1/events/:id` (Organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one is required). Only the fields present in the body are changed.

Request body:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body, or `total_seats` below tickets already sold; `401` missing or invalid token; `403` not the owner; `404` event not found.

#### 7. Delete Event

`DELETE /api/v1/events/:id` (Organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings, `401` missing or invalid token, `403` not the owner, `404` event not found.

### Bookings Module

#### 8. Book Event Tickets

`POST /api/v1/bookings` (Attendee or organizer)

Header: `Authorization: Bearer <JWT_TOKEN>`

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Success response (`201 Created`):

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats, or event already passed; `401` missing or invalid token; `403` organizer booking their own event; `404` event not found.

#### 9. Get User Bookings

`GET /api/v1/bookings` (Any authenticated user)

Header: `Authorization: Bearer <JWT_TOKEN>`

Returns only the bookings of the logged-in user, newest first.

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty list returns `200` with `"data": []`. Errors: `401` missing or invalid token.

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` (Authenticated user who owns the booking)

Header: `Authorization: Bearer <JWT_TOKEN>`

Success response (`200 OK`):

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already started, `401` missing or invalid token, `403` booking belongs to another user, `404` booking not found, `409` booking already cancelled.

## Business Rules

**Update event (seat adjustment)**

- The confirmed tickets already sold are counted (`SUM(tickets_booked)` of confirmed bookings).
- When `total_seats` is updated, `available_seats = new_total_seats - sold`. If the result is negative, the request is rejected with `400`.
- If `total_seats` is not part of the request, `available_seats` stays unchanged.
- Changing `price` affects only future bookings. Existing bookings keep their original `total_price`.

**Delete event**

- An event with any confirmed booking cannot be deleted (`400`).
- Remaining cancelled bookings are removed together with the event (cascade delete).

**Book tickets** (checked in this order)

1. Event not found: `404`
2. The organizer is booking their own event: `403`
3. Event date has already passed: `400`
4. `available_seats < tickets_booked`: `400`
5. `total_price = event.price * tickets_booked`
6. Seats are decremented and the booking is inserted with status `confirmed`, inside one database transaction with a row lock (`FOR UPDATE`)

**Cancel booking** (checked in this order)

1. Booking not found: `404`
2. Booking belongs to another user: `403`
3. Booking already cancelled: `409`
4. Event date has already passed: `400`
5. Status is set to `cancelled` and `tickets_booked` is added back to `available_seats`, inside one database transaction

## Response Format & Status Codes

Success response:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Event not found"
}
```

Validation error response (includes the `errors` array):

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

All errors pass through one centralized 4-parameter error-handling middleware that uses a custom `AppError` class. Stack traces and raw SQL errors are never sent to the client.

| Status | Meaning |
| ------ | ------- |
| `200` | Successful GET, PATCH, DELETE |
| `201` | Successful POST that creates a resource |
| `400` | Validation failure, invalid input, insufficient seats, event already passed, `total_seats` lower than tickets sold, deletion blocked by confirmed bookings |
| `401` | Missing, malformed, expired, or invalid JWT |
| `403` | Insufficient role, organizer booking their own event, or accessing a resource owned by another user |
| `404` | Resource not found |
| `409` | Duplicate email or conflicting state (for example, booking already cancelled) |
| `500` | Unexpected server or database failure (generic message only) |

## Deployment

- **Backend:** deployed on Vercel (configuration in `vercel.json`). Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `PORT` in the Vercel project settings, using `.env.example` as the template.
- **Database:** PostgreSQL hosted on NeonDB. Its connection string is provided through `DATABASE_URL`.

## Author

**Md Saikot Islam** - [github.com/saikot05](https://github.com/saikot05)