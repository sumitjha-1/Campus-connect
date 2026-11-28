# CampusConnect

> **Connect. Discover. Grow Together.**

CampusConnect is a campus-focused platform for Gautam Buddha University students, bringing student services, opportunities, campus updates, and community interactions into one verified platform.

## Live Demo

**[Visit CampusConnect](https://campusconnect-frontend-xllg.onrender.com/)**

---

## Features

- **Student Authentication & Verification:** Registration, email OTP, student verification, role-based access, and account management.
- **Lost & Found:** Report lost/found items, add images and locations, submit claims, and use AI-assisted claim evaluation.
- **Campus Marketplace:** Browse and post student-to-student listings with images, categories, pricing, and messaging.
- **Jobs & Alumni:** Explore internships/jobs, alumni directory, posts, resume support, and AI-assisted recommendations.
- **Campus Assistance:** Request or offer help, notes, borrowing, travel coordination, and other student support.
- **Events & Notices:** Browse campus events and notices, save events, and receive reminders.
- **Messaging & Notifications:** Conversations, unread indicators, in-app notifications, and email notifications.
- **AI Integration:** Gemini-powered claim scoring, assistants, matching, discovery, and recommendations in selected features.
- **Admin Tools:** Student verification, management workflows, and audit logging.
- **Responsive UI:** Light/dark themes, interactive maps, and mobile-friendly layouts.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, React Router, JavaScript, Context API, CSS |
| UI & Maps | Lucide React, Leaflet |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| AI | Google Gemini API |
| Image Storage | ImageKit |
| Email | Nodemailer / SMTP |
| Validation & Utilities | Zod, Cheerio, node-cron |
| Security | JWT, CSRF protection, Helmet, CORS, rate limiting |

## Architecture

```text
React + Vite Frontend
        │
        │ HTTP / JSON + Cookies
        ▼
Express REST API
        │
        ├── Authentication & Validation
        ├── Controllers & Services
        └── Scheduled Tasks
        │
        ▼
MongoDB + Mongoose

External Services:
Gemini AI · ImageKit · SMTP · Official GBU Website
```

## Project Structure

```text
CampusConnect/
├── frontend/    # React application
└── backend/     # Express API and services
    └── src/
        ├── config/
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        ├── services/
        ├── validators/
        ├── utils/
        ├── app.js
        └── server.js
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB (local or Atlas)
- Gemini API key
- ImageKit account
- SMTP credentials for email

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd CampusConnect
```

### 2. Install dependencies

```bash
cd frontend
npm install

cd ../backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside `backend/`:

```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string

JWT_ACCESS_SECRET=your_secret
OTP_SECRET=your_secret

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint

SMTP_HOST=your_smtp_host
SMTP_PORT=465
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
MAIL_FROM=your_verified_sender

EVENT_SYNC=on
```

> Do not commit your `.env` file or any credentials.

### 4. Run the backend

```bash
cd backend
npm run dev
```

### 5. Run the frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

Open the URL provided by Vite, usually `http://localhost:5173`.

## API Modules

| API | Purpose |
|---|---|
| `/api/auth` | Registration, login, OTP, password reset, sessions |
| `/api/verification` | Student verification |
| `/api/admin` | Admin operations |
| `/api/lost-found` | Lost & Found reports and claims |
| `/api/market` | Marketplace |
| `/api/help` | Campus assistance |
| `/api/events` | Events and notices |
| `/api/jobs` | Jobs and internships |
| `/api/alumni` | Alumni directory and posts |
| `/api/conversations` | Messaging |
| `/api/notifications` | Notifications |
| `/api/saved` | Saved items |

## Security

CampusConnect includes security controls such as:

- Password hashing and JWT-based authentication
- Refresh-token handling
- Secure cookies
- CSRF protection
- Restricted CORS
- Helmet security headers
- Rate limiting
- Request validation and sanitization
- Role-based authorization
- Audit logging
- Private verification details for Lost & Found claims

## Scheduled Tasks

When event synchronization is enabled:

- Event and notice sync runs at startup and every six hours.
- Saved-event reminders are scheduled daily at **8:00 AM IST**.
- New event/notice updates may trigger notifications.

Set `EVENT_SYNC=off` to disable synchronization tasks.

## Author

**Sumit Jha**  
B.Tech Information Technology  
Gautam Buddha University

---

*Built to make campus life more connected, accessible, and organized.*
