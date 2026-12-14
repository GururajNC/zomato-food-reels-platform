# 🍜 Food Reels — Zomato-style food video platform

A full-stack **MERN** app where restaurants ("food partners") post short food videos and
customers scroll a vertical reel feed, like / save / comment, follow partners, and **order the
dish straight from the reel**. Partners get a studio to upload reels, track engagement and
manage incoming orders.

**Stack:** React 19 · Vite · React Router · Axios — Node.js · Express 5 · Mongoose 9 —
MongoDB Atlas · Cloudinary · JWT (httpOnly cookie) — Vercel (frontend) · Render (backend)

---

## Table of contents
- [Features](#features)
- [Architecture](#architecture)
- [Key flows](#key-flows)
- [Data model](#data-model)
- [Order lifecycle](#order-lifecycle)
- [Project structure](#project-structure)
- [API reference](#api-reference)
- [Frontend routes](#frontend-routes)
- [Running locally](#running-locally)
- [Environment variables](#environment-variables)
- [Deployment](#deployment)
- [Known limitations & roadmap](#known-limitations--roadmap)

---

## Features

**Customers**
- Vertical, auto-playing reel feed of every partner's dishes (views counted per reel)
- Like, save, and comment on reels; read customer reviews and ratings
- Follow / unfollow food partners, with live follower counts
- Order from a reel (quantity, address, phone, note) and track status under **My orders**
- Rate and review an order once it is completed
- Profile with name, bio and photo; list of liked and saved reels
- In-app notifications when an order's status changes

**Food partners**
- Register / log in to a separate partner account
- Upload video reels with name, description and price (stored on Cloudinary)
- Dashboard with reel, engagement and order metrics
- Incoming orders panel: accept → preparing → out for delivery → completed, or reject
- In-app notifications for every new order
- Public partner profile page with their reels and followers

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React 19 SPA<br/>(Vite, React Router, Axios)"]
    end

    subgraph Vercel["Vercel"]
        Static["Static build<br/>index.html + assets<br/>SPA rewrite: vercel.json"]
    end

    subgraph Render["Render (Node.js web service)"]
        API["Express 5 API<br/>CORS · cookie-parser · multer"]
        MW["Auth middleware<br/>JWT cookie → user / foodPartner"]
        CTRL["Controllers<br/>auth · food · social · orders<br/>partner · notifications"]
        API --> MW --> CTRL
    end

    subgraph Cloud["Managed services"]
        DB[("MongoDB Atlas<br/>Mongoose models")]
        CDN[("Cloudinary<br/>videos & profile photos")]
    end

    UI -- "loads app" --> Static
    UI -- "REST /api/* + httpOnly cookie<br/>(VITE_API_URL)" --> API
    CTRL -- "read / write" --> DB
    CTRL -- "upload_stream" --> CDN
    UI -- "streams video by URL" --> CDN
```

- The **frontend** is a static single-page app. It talks to the backend only through
  `API_URL` (`frontend/src/config.js`), which comes from `VITE_API_URL` at build time and
  falls back to `http://localhost:3000`.
- The **backend** is a stateless Express server. Sessions are JWTs (7-day expiry) in an
  `httpOnly` cookie named `token`; each token carries a `role` (`user` or `foodPartner`)
  and the middleware rejects tokens of the wrong role.
- **Media** never lives on the server: uploads are buffered in memory by `multer`, streamed to
  Cloudinary, and only the returned `secure_url` is stored in MongoDB. Browsers play videos
  directly from Cloudinary's CDN.
- **Notifications** are stored in MongoDB and the frontend polls them every 15 seconds.

---

## Key flows

### Sign in

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React app
    participant API as Express API
    participant DB as MongoDB

    U->>FE: Submit email + password
    FE->>API: POST /api/auth/user/login (withCredentials)
    API->>DB: Find user by email
    API->>API: bcrypt.compare(password, hash)
    API-->>FE: 200 + Set-Cookie: token=JWT (httpOnly, 7 days)
    Note over FE,API: Every later request sends the cookie automatically
    FE->>API: GET /api/auth/user/me
    API->>API: Verify JWT and role = "user"
    API-->>FE: { id, name, email, bio, profilePhoto }
```

### Partner posts a reel → customer orders it

```mermaid
sequenceDiagram
    actor P as Food partner
    actor C as Customer
    participant FE as React app
    participant API as Express API
    participant CL as Cloudinary
    participant DB as MongoDB

    P->>FE: Choose video, name, description, price
    FE->>API: POST /api/food (multipart/form-data)
    API->>CL: upload_stream(video buffer)
    CL-->>API: secure_url
    API->>DB: Create food { name, video: url, price, foodPartner }
    API-->>FE: 201 item created

    C->>FE: Scrolls feed
    FE->>API: GET /api/food
    API-->>FE: Reels + partner name and city
    FE->>CL: Stream video
    C->>FE: Order (quantity, address, phone)
    FE->>API: POST /api/food/orders
    API->>DB: Create order (price snapshot) + partner notification
    P->>FE: Mark order "accepted"
    FE->>API: PATCH /api/food-partner/orders/:id/status
    API->>DB: Update status + customer notification
```

---

## Data model

```mermaid
erDiagram
    USER ||--o{ LIKE : gives
    USER ||--o{ SAVEFOOD : saves
    USER ||--o{ COMMENT : writes
    USER ||--o{ PARTNERFOLLOW : follows
    USER ||--o{ ORDER : places
    USER ||--o{ NOTIFICATION : receives
    FOODPARTNER ||--o{ FOOD : posts
    FOODPARTNER ||--o{ PARTNERFOLLOW : "followed by"
    FOODPARTNER ||--o{ ORDER : fulfils
    FOODPARTNER ||--o{ NOTIFICATION : receives
    FOOD ||--o{ LIKE : has
    FOOD ||--o{ SAVEFOOD : has
    FOOD ||--o{ COMMENT : has
    FOOD ||--o{ ORDER : "ordered as"
    ORDER ||--o{ NOTIFICATION : triggers

    USER {
        string fullName
        string email
        string password "bcrypt hash"
        string profilePhoto "Cloudinary URL"
        string bio
    }
    FOODPARTNER {
        string name
        string email
        string password "bcrypt hash"
        string phone
        string city
        string address
    }
    FOOD {
        string name
        string video "Cloudinary URL"
        string description
        number price
        number likeCount
        number saveCount
        number commentsCount
        number viewsCount
        number ratingAverage
        number ratingCount
    }
    ORDER {
        string itemName
        number quantity
        number unitPrice
        number amount
        string deliveryAddress
        string phone
        string note
        string status
        number rating
        string reviewText
    }
    COMMENT {
        string body
    }
    NOTIFICATION {
        string message
        boolean read
    }
    LIKE {
        objectId user
        objectId food
    }
    SAVEFOOD {
        objectId user
        objectId food
    }
    PARTNERFOLLOW {
        objectId user
        objectId foodPartner
    }
```

---

## Order lifecycle

```mermaid
stateDiagram-v2
    [*] --> placed: customer orders from a reel
    placed --> accepted: partner
    placed --> rejected: partner
    accepted --> preparing: partner
    preparing --> out_for_delivery: partner
    out_for_delivery --> completed: partner
    completed --> completed: customer adds rating + review
    rejected --> [*]
    completed --> [*]
```

Each status change creates a notification for the customer; each new order creates one for the
partner. (The API lets a partner set any of the partner statuses directly; the diagram shows the
intended order. `cancelled` exists in the schema but nothing sets it yet.)

---

## Project structure

```
zomato-food-reels-platform/
├── backend/
│   ├── server.js                 # Connect to MongoDB, then listen on PORT (default 3000)
│   ├── .env.example
│   └── src/
│       ├── app.js                # Express app: JSON, cookies, CORS, route mounting
│       ├── db/db.js              # Mongoose connection
│       ├── middlerware/          # JWT auth for users and food partners
│       ├── routes/               # auth, food, food-partner, notification routers
│       ├── controller/           # Request handlers
│       ├── models/               # Mongoose schemas (see data model)
│       └── services/             # Cloudinary upload helper
├── frontend/
│   ├── vercel.json               # SPA rewrite so deep links work on refresh
│   ├── .env.example
│   └── src/
│       ├── config.js             # API_URL from VITE_API_URL
│       ├── routes/appRouter.jsx  # All page routes
│       ├── pages/                # Auth pages, general/ (customer), food-partner/
│       ├── components/           # BottomNav, NotificationPanel
│       └── styles/
├── videos/                       # Sample reels for testing uploads (git-ignored)
├── DEPLOYMENT.md                 # Step-by-step Render + Vercel guide
└── README.md
```

---

## API reference

Base URL: `http://localhost:3000` locally. 🔒U = user cookie required, 🔒P = partner cookie required.

### Auth — `/api/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/user/register` | — | Create a customer account, set session cookie |
| POST | `/user/login` | — | Log in a customer |
| GET | `/user/logout` | — | Clear session cookie |
| GET | `/user/me` | 🔒U | Current customer profile |
| PATCH | `/user/profile` | 🔒U | Update name, bio, photo (multipart `photo`, image ≤ 5 MB) |
| GET | `/user/likes` | 🔒U | Reels the customer liked |
| POST | `/foodpartner/register` | — | Create a partner account |
| POST | `/foodpartner/login` | — | Log in a partner |
| GET | `/foodpartner/logout` | — | Clear session cookie |
| GET | `/foodpartner/me` | 🔒P | Current partner |

### Food & social — `/api/food`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | Reel feed (with partner name and city) |
| POST | `/` | 🔒P | Upload a reel (multipart `video`, `name`, `description`, `price`) |
| POST | `/like` | 🔒U | Toggle like `{ foodId }` |
| POST | `/save` | 🔒U | Toggle save `{ foodId }` |
| GET | `/save` | 🔒U | Saved reels |
| POST | `/orders` | 🔒U | Place an order `{ foodId, quantity, deliveryAddress, phone, note }` |
| GET | `/orders` | 🔒U | Customer's order history |
| PATCH | `/orders/:orderId/review` | 🔒U | Rate / review a completed order |
| GET | `/:foodId/comments` | — | List comments |
| POST | `/:foodId/comments` | 🔒U | Add a comment `{ body }` |
| POST | `/:foodId/view` | — | Count a view |
| GET | `/:foodId/reviews` | — | List ratings and reviews |

### Food partners — `/api/food-partner`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/:id` | — | Public partner profile and reels |
| GET | `/followers/:id` | — | Follower count |
| GET | `/follow-status/:id` | 🔒U | Whether the customer follows this partner |
| POST | `/follow/:id` | 🔒U | Toggle follow |
| GET | `/dashboard` | 🔒P | Partner metrics |
| GET | `/orders` | 🔒P | Incoming orders |
| PATCH | `/orders/:id/status` | 🔒P | Set status `{ status }` |

### Notifications — `/api/notifications`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/user` | 🔒U | Customer notifications |
| PATCH | `/user/:id/read` | 🔒U | Mark one as read |
| GET | `/partner` | 🔒P | Partner notifications |
| PATCH | `/partner/:id/read` | 🔒P | Mark one as read |

---

## Frontend routes

| Path | Page |
|---|---|
| `/` | Reel feed |
| `/user/register`, `/user/login` | Customer auth |
| `/user/profile` | Customer profile, likes |
| `/user/orders` | Customer orders and reviews |
| `/saved` | Saved reels |
| `/food-partner/register`, `/food-partner/login` | Partner auth |
| `/createfoodpartner` | Partner studio: upload reel, dashboard, incoming orders |
| `/food-partner/:id` | Public partner profile |

---

## Running locally

**Prerequisites:** Node.js 20+, a MongoDB database (Atlas or local), a Cloudinary account.

```bash
git clone https://github.com/GururajNC/zomato-food-reels-platform.git
cd zomato-food-reels-platform

# Backend → http://localhost:3000
cd backend
cp .env.example .env        # fill in MONGODB_URI, JWT_TOKEN, Cloudinary keys
npm install
npm start

# Frontend → http://localhost:5173 (new terminal)
cd frontend
npm install
npm run dev
```

Using Atlas? Add your IP under **Network Access**, or the backend will fail to connect.

---

## Environment variables

**Backend** (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_TOKEN` | ✅ | Secret used to sign session tokens |
| `CLOUDINARY_CLOUD_NAME` | ✅ | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | ✅ | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | ✅ | Cloudinary API secret |
| `NODE_ENV` | prod | `production` → cookies become `Secure; SameSite=None` for cross-domain use |
| `CLIENT_URL` | prod | Allowed frontend origin(s), comma-separated (e.g. your Vercel URL) |
| `PORT` | — | Port to listen on (default `3000`; set automatically by Render) |

**Frontend** (`frontend/.env`, or Vercel project settings)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | prod | Backend URL, no trailing slash (default `http://localhost:3000`) |

---

## Deployment

```mermaid
flowchart LR
    GH["GitHub repo<br/>main branch"] -- "auto-deploy frontend/" --> V["Vercel<br/>VITE_API_URL"]
    GH -- "auto-deploy backend/" --> R["Render web service<br/>NODE_ENV, CLIENT_URL, secrets"]
    V -- "HTTPS + cookie" --> R
    R --> A[("MongoDB Atlas<br/>allow 0.0.0.0/0")]
    R --> C[("Cloudinary")]
```

Frontend on **Vercel**, backend on **Render**. Full step-by-step guide:
**[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Known limitations & roadmap

- [ ] Payments: orders are requests to the partner; no online payment yet
- [ ] Customers can't cancel an order (`cancelled` status is unused)
- [ ] Partners can't edit or delete reels
- [ ] Feed loads every reel at once; add pagination / infinite scroll
- [ ] Order status transitions aren't enforced server-side
- [ ] Safari blocks cross-site cookies: use a custom domain for frontend + API
  (e.g. `app.example.com` and `api.example.com`) so logins persist in every browser
- [ ] Automated tests
