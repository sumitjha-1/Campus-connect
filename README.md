# CampusConnect

> **Connect. Discover. Grow Together.**

CampusConnect is a campus-focused platform designed for **students, alumni, and administrators** of Gautam Buddha University. It brings campus services, opportunities, student interactions, and updates into one centralized platform.

## Live Demo

🌐 **[CampusConnect](https://campusconnect-frontend-xllg.onrender.com/)**

💻 **[GitHub Repository](https://github.com/sumitjha-1/Campus-connect)**

## Demo Account

You can explore CampusConnect using the demo account:

- **Email:** `emailfinder2.01@gmail.com`
- **Password:** `testuser@1`

> This account is provided for demonstration purposes. Please avoid entering personal or sensitive information.

---

## Features

### Students
- Student registration, email OTP, and verification
- Lost & Found reports and claims
- Student-to-student marketplace
- Jobs and internship opportunities
- Campus assistance and help requests
- Travel coordination, notes, and borrowing
- Campus events and notices
- Messaging, notifications, and saved posts
- AI-powered assistance and recommendations

### Alumni
- Alumni directory and community participation
- Share career opportunities and job posts
- Alumni contributions and posts
- Connect with current students
- Support students through career guidance and opportunities

### Administrators
- Student verification and approval
- Administrative management tools
- Manage platform workflows
- Job-related administration
- Audit logs for selected activities

### AI Features
- Gemini-powered Lost & Found claim evaluation
- AI-assisted matching and recommendations
- AI assistance in selected platform features
- Structured validation of AI responses

---

## Application Pages

### Public Pages
- **Home (`/`)** – Landing page, project overview, features, solutions, testimonials, and contact section.
- **Events (`/events`)** – Browse campus events and notices.
- **Login (`/login`)** – User authentication.
- **Register (`/register`)** – Create a new account.
- **Forgot Password (`/forgot-password`)** – Password recovery.

### Student & Verified User Pages
- **Lost & Found (`/lost-and-found`)** – Report lost/found items, submit claims, search listings, and view campus locations.
- **Marketplace (`/marketplace`)** – Buy, sell, and browse student listings.
- **Jobs & Alumni (`/jobs-alumni`)** – Explore jobs, internships, alumni posts, and career opportunities.
- **Campus Assistance (`/campus-assistance`)** – Request or offer help, notes, borrowing, travel, and study assistance.
- **Inbox (`/inbox`)** – Chat and communicate with other users.
- **Account (`/account`)** – Manage profile, student verification, and account details.
- **Change Password (`/change-password`)** – Update account password.

### Admin Pages
- **Admin Dashboard (`/admin`)** – Student verification and administrative management.
- **Jobs Administration (`/admin/jobs`)** – Manage job-related administrative operations.

### Additional Page
- **Lost & Found AI Calibration (`/lf-calibrate`)** – Internal calibration interface for Lost & Found matching.

---

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, React Router, JavaScript |
| UI | CSS, Lucide React |
| Maps | Leaflet |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| AI | Google Gemini API |
| Image Storage | ImageKit |
| Email | Nodemailer, SMTP |
| Validation | Zod |
| Utilities | Cheerio, node-cron |
| Security | JWT, CSRF, Helmet, CORS, Rate Limiting |

---

## Architecture

```text
React + Vite Frontend
        │
        │ HTTP / JSON + Cookies
        ▼
Express REST API
        │
        ├── Authentication
        ├── Validation & Security
        ├── Controllers
        ├── Services
        └── Scheduled Tasks
        │
        ▼
MongoDB + Mongoose

External Services:
Gemini AI · ImageKit · SMTP · GBU Website
```

---

## Project Structure

```text
CampusConnect/
├── frontend/
│   └── React application
│
└── backend/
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

---

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB
- Gemini API key
- ImageKit account
- SMTP credentials

### 1. Clone the Repository

```bash
git clone https://github.com/sumitjha-1/Campus-connect.git
cd Campus-connect
```

### 2. Install Dependencies

```bash
cd frontend
npm install

cd ../backend
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory:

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

> Never commit your `.env` file or credentials.

### 4. Start the Backend

```bash
cd backend
npm run dev
```

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

Open the local URL provided by Vite.

---

## API Modules

| API | Purpose |
|---|---|
| `/api/auth` | Authentication and sessions |
| `/api/verification` | Student verification |
| `/api/admin` | Admin operations |
| `/api/lost-found` | Lost & Found |
| `/api/market` | Marketplace |
| `/api/help` | Campus assistance |
| `/api/events` | Events and notices |
| `/api/jobs` | Jobs and internships |
| `/api/alumni` | Alumni directory |
| `/api/alumni-posts` | Alumni posts |
| `/api/conversations` | Messaging |
| `/api/notifications` | Notifications |
| `/api/saved` | Saved items |

---

## Security

- Password hashing
- JWT authentication and refresh-token handling
- Secure cookies
- CSRF protection
- Restricted CORS
- Helmet security headers
- Rate limiting
- Request validation and sanitization
- Role-based authorization
- Audit logging

---

## Scheduled Tasks

- Event and notice synchronization at startup and every six hours
- Saved-event reminders at 8:00 AM IST
- Notifications for relevant event updates

Set `EVENT_SYNC=off` to disable synchronization tasks.

---

## Author

**Sumit Jha**  
B.Tech Information Technology  
Gautam Buddha University

---

*Built to make campus life more connected, accessible, and organized.*
