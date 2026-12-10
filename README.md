# Apartment Management System (Skyline Residency)

Full-stack **React + Express + Supabase PostgreSQL + Socket.IO** Apartment Management System structured in a modular MVC layout and configured for deployment on **Vercel**.

## Architecture & Project Structure

```text
├── package.json                 # Root scripts (concurrently dev, build, seed, test)
├── vercel.json                  # Vercel Services config (Vite frontend + Express backend)
├── render.yaml                  # Render deployment blueprint
├── railway.json                 # Railway deployment config
├── server/                      # CommonJS Node.js + Express 5 + PostgreSQL (pg) backend
│   ├── src/
│   │   ├── app.js               # Express setup, Helmet, CORS, Compression, Swagger, Routes
│   │   ├── server.js            # HTTP server + Socket.IO + graceful shutdown
│   │   ├── socket.js            # JWT-authenticated Socket.IO rooms
│   │   ├── config/              # db.js (Supabase PostgreSQL pool), swagger.js
│   │   ├── events/              # appEvents.js (Node EventEmitter -> Notifications + Socket.IO)
│   │   ├── middleware/          # auth, RBAC role, express-validator, Multer, rateLimiter, errorHandler
│   │   ├── models/              # PostgreSQL repositories (User, Apartment, Complaint, MaintenanceBill, Visitor, Announcement, AmenityBooking, Notification)
│   │   ├── services/            # weatherService.js (OpenWeather/Open-Meteo), receiptService.js (fs/path)
│   │   ├── controllers/         # Business logic per resource
│   │   ├── routes/              # Modular REST routes + Swagger JSDoc annotations
│   │   └── utils/               # logger.js (Winston), seeder.js
│   ├── docs/                    # Postman collection JSON
│   ├── tests/                   # Node test runner integration checks
│   ├── uploads/                 # Multer uploads & generated receipts
│   └── logs/                    # Winston combined.log & error.log
└── client/                      # ES Modules React 19 + Vite frontend
    └── src/
        ├── api/                 # Axios client + resource API modules
        ├── context/             # AuthContext & NotificationContext
        ├── components/          # Layout, ProtectedRoute, NotificationBell, WeatherWidget
        └── pages/               # Dashboard, Apartments, Complaints, Bills, Visitors, Amenities, Announcements, Users, Profile, StatusPage
```

## Quick Start

1. Configure `server/.env` with your **Supabase PostgreSQL** connection string (`DATABASE_URL`) and `JWT_SECRET` (see `server/.env.example`).
2. Install dependencies:
   ```bash
   npm run install-all
   ```
3. Seed sample data into Supabase (Admin, Staff, 2 Residents, 4 Apartments, Bills, Complaints, Visitors, Notices):
   ```bash
   npm run seed
   ```
4. Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev
   ```
5. Explore API Docs & Testing:
   - **Swagger UI**: `/api/docs`
   - **Health Check**: `/api/health`
   - **Postman Collection**: `server/docs/Apartment-Management-System.postman_collection.json`
   - **Automated Tests**: `npm test`

## Demo Credentials (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@skyline.com` | `Skyline@123` |
| Staff | `staff@skyline.com` | `Skyline@123` |
| Resident (A-101) | `aarav@skyline.com` | `Skyline@123` |
| Resident (A-102) | `priya@skyline.com` | `Skyline@123` |
