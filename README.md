# CampusHub

CampusHub is a full-stack academic resource and study management platform built with **Node.js**, **Express**, **MongoDB (Mongoose)**, and two frontend interfaces: a **static HTML/CSS/JavaScript frontend** served directly by Express and a **React + Vite single-page application** (`client/`).

It enables students, faculty, and administrators to organize semester subjects, share and download study notes/documents, manage personal bookmarks, and track platform activity.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Environment Variables](#environment-variables)
  - [Running the Backend & Static Frontend](#running-the-backend--static-frontend)
  - [Running the React + Vite Frontend](#running-the-react--vite-frontend)
- [Database Models](#database-models)
- [API Reference](#api-reference)
- [CLI Scripts, Demos & Testing](#cli-scripts-demos--testing)
- [Security & File Upload Controls](#security--file-upload-controls)

---

## Features

- **Authentication & Role-Based Access Control (RBAC)**
  - Student signup (with year/semester consistency validation), login, profile management, and password updates.
  - Password hashing with `bcryptjs` (12 salt rounds) via Mongoose pre-save hooks and stateless JWT authentication.
  - Three roles (`student`, `faculty`, `admin`): public signup is restricted to `student`; roles can be updated via the `set-role` CLI script.
- **Subjects & Curriculum Management**
  - Filterable, searchable, and sortable course catalog by semester, department, keyword, or course code.
  - Subject creation and editing restricted to `faculty` and `admin`; deletion restricted to `admin` (cascades to related notes and bookmarks).
- **Study Notes & File Attachments**
  - Browse, search, paginate, and filter notes by subject, author, or unit with public-or-owner visibility enforcement.
  - Upload study materials (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.txt`, `.doc`, `.docx`, `.ppt`, `.pptx`) alongside note metadata, toggle likes, and track download counts.
- **Chunked File Streaming**
  - Downloads are streamed in 64 KB chunks via Node.js `stream/promises` `pipeline` with path-traversal protection and authorization checks.
- **Personal Bookmarks**
  - Toggle and manage bookmarks on notes or subjects, backed by unique partial compound indexes to prevent duplicates.
- **AI Study Assistant API**
  - Authenticated `/api/v1/assistant` endpoint supporting OpenAI-compatible Chat Completions providers (configured via `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY`).
  - *Note:* In both frontends' dashboard views, the **EASYLEARN AI** card is currently rendered as an upcoming/disabled UI placeholder.
- **Activity Logging & Runtime Diagnostics**
  - Custom `EventEmitter` (`CampusActivityEmitter`) asynchronously records HTTP requests, signups, logins, and uploads to `server/logs/activities.log`.
  - Health and curriculum inspection endpoints (`/api/health` and `/api/topics`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js (ESM), Express 4, Mongoose 9, MongoDB |
| **Auth & Validation** | `jsonwebtoken`, `bcryptjs`, `express-validator`, `cors`, `morgan` |
| **File Handling** | `multer` (memory storage + magic-byte validation), `fs/promises`, Node.js Streams |
| **React Frontend (`client/`)** | React 18, React Router DOM 6, Vite 5 |
| **Static Frontend (root)** | HTML5, CSS3, Vanilla JavaScript (`CampusAPI` client) |
| **Testing** | Node.js built-in test runner (`node:test`), integration test script, Postman collection |

---

## Project Structure

```text
CampusHub/
├── index(1).html                # Static landing page (served at /)
├── login.html / signup.html     # Static auth pages
├── dashboard.html               # Static student dashboard
├── subjects.html                # Static subjects directory
├── subject-details.html         # Static subject detail & notes view
├── notes.html                   # Static notes & upload page
├── bookmarks.html               # Static bookmarks page
├── settings.html                # Static profile & password settings page
├── css/                         # Stylesheets for static pages (shared by React overrides)
├── js/                          # Vanilla JS page controllers and CampusAPI client (js/api.js)
│
├── client/                      # React + Vite SPA
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js           # Dev server on :5173 with /api proxy to :5000
│   └── src/
│       ├── App.jsx              # React Router routes
│       ├── context/AuthContext.jsx
│       ├── services/api.js      # Fetch-based CampusAPI client
│       ├── components/          # DashboardLayout, Sidebar, Topbar, SubjectCard, SubjectList
│       ├── pages/               # Home, Login, Signup, Dashboard, Subjects, SubjectDetails, Notes, Bookmarks, Settings
│       └── styles/              # react-overrides.css, subjects-page.css
│
└── server/                      # Express REST API & Node.js backend
    ├── server.js                # Main entry point (API + static frontend serving)
    ├── package.json
    ├── .env.example             # Environment variable template
    ├── config/
    │   ├── env.js               # dotenv configuration & production guards
    │   └── db.js                # MongoDB connection & reconnect lifecycle
    ├── models/                  # Mongoose schemas: User, Subject, Note, Bookmark, Resource
    ├── controllers/             # authController, subjectController, noteController, bookmarkController, resourceController
    ├── routes/                  # auth, subject, note, bookmark, resource, assistant routers
    ├── middleware/              # authMiddleware, authRateLimit, dbCheck, errorMiddleware, uploadMiddleware, validator
    ├── events/                  # activityEmitter.js (EventEmitter audit logger)
    ├── utils/                   # appError, catchAsync, fileSystem, jwt, pathHelper, streamHelper
    ├── scripts/                 # seed.js, set-role.js, demo-db.js, start-local-db.js
    ├── demo/                    # node-core-demo.js, raw-http.js
    ├── tests/
    │   ├── regression.test.js   # Unit/regression tests (node:test)
    │   ├── api-test.js          # End-to-end HTTP integration test suite
    │   └── postman/             # Postman collection & environment JSONs
    ├── uploads/                 # Uploaded study files (UUID-named)
    └── logs/                    # Activity audit logs (activities.log)
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended, ES Modules & native `fetch` required)
- **MongoDB** (local MongoDB instance on `127.0.0.1:27017` or a MongoDB Atlas connection string)

### Environment Variables

Copy `server/.env.example` to `server/.env` and configure as needed:

```bash
cp server/.env.example server/.env
```

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Runtime environment (`development` or `production`) |
| `PORT` | `5000` | Port for the Express server |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/campushub` | MongoDB connection URI (required in production) |
| `JWT_SECRET` | Random ephemeral secret in dev | Secret key for signing JWTs (required in production, min 32 chars) |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration duration |
| `MAX_FILE_SIZE_MB` | `10` | Maximum allowed upload file size in MB |
| `FRONTEND_ORIGIN` | *(blank)* | Allowed CORS origin; leave blank for same-origin hosting |
| `AI_BASE_URL` | *(blank)* | Optional OpenAI-compatible base URL (including version path) |
| `AI_MODEL` | *(blank)* | Optional model identifier for `/api/v1/assistant` |
| `AI_API_KEY` | *(blank)* | Optional API key for `/api/v1/assistant` |

### Running the Backend & Static Frontend

```bash
cd server
npm install

# Optional: seed initial subjects (CS501, 24CAI0303, CS502, CS503) in development
npm run seed

# Start in development mode (with nodemon) or production mode
npm run dev
# or: npm start
```

Once running:
- **Static Frontend:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`
- **Curriculum Topics Index:** `http://localhost:5000/api/topics`

### Running the React + Vite Frontend

In a separate terminal (with the backend server running on port `5000`):

```bash
cd client
npm install
npm run dev
```

- **React App:** `http://localhost:5173` (Vite proxies `/api/*` requests to `http://localhost:5000`).
- **Production Build:** `npm run build` (outputs to `client/dist/`).

---

## Database Models

- **`User`** (`server/models/User.js`): `name`, `username`, `university`, `age`, `email` (unique), `password` (`select: false`, bcrypt hashed), `role` (`student` | `faculty` | `admin`), `department`, `semester` (1–8), virtual `year`, `avatar` (HTTPS URL), `isActive`.
- **`Subject`** (`server/models/Subject.js`): `code` (unique, uppercase), `name`, `department`, `semester` (1–8), `credits` (1–6), `description`, `color`, `tags`.
- **`Note`** (`server/models/Note.js`): `title`, `description`, `subject` (ref `Subject`), `author` (ref `User`), `unit` (1–10), `fileUrl`, `fileName`, `fileSize`, `fileType`, `downloadCount`, `likes` (`User[]`), `tags`, `isPublic`.
- **`Bookmark`** (`server/models/Bookmark.js`): `user` (ref `User`), `note` (ref `Note`), `subject` (ref `Subject`), `folder`, with unique partial indexes per `(user, note)` and `(user, subject)`.
- **`Resource`** (`server/models/Resource.js`): `owner` (ref `User`), `fileName` (unique), `originalName`, `fileSize`, `mimetype`.

---

## API Reference

All REST API endpoints are prefixed with `/api/v1` (except system routes under `/api`).

### System
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime, Node/V8 runtime, memory usage, and MongoDB readiness (`200` healthy / `503` degraded) |
| `GET` | `/api/topics` | Public | Implemented course phases and backend topic mapping |

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/signup` | Public (rate-limited) | Register a new `student` account and return JWT |
| `POST` | `/login` | Public (rate-limited) | Authenticate with email and password and return JWT |
| `GET` | `/me` | Authenticated | Get the current user's profile |
| `PATCH` | `/updateMe` | Authenticated | Update allowed profile fields (`name`, `username`, `email`, `university`, `age`, `department`, `semester`, `avatar`) |
| `PATCH` | `/updatePassword` | Authenticated | Change password after verifying `currentPassword` |

### Subjects (`/api/v1/subjects`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | List subjects (supports `semester`, `department`, `search`, `sort`) |
| `GET` | `/:identifier` | Public | Get a single subject by MongoDB ID or course `code`, plus public notes count |
| `POST` | `/` | `faculty`, `admin` | Create a new subject |
| `PATCH` | `/:id` | `faculty`, `admin` | Update an existing subject |
| `DELETE` | `/:id` | `admin` | Delete a subject and its associated notes and bookmarks |

### Notes (`/api/v1/notes`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public / Optional Auth | List public notes (plus the logged-in user's private notes) with pagination, filtering (`subject`, `author`, `unit`, `search`), and sorting |
| `GET` | `/:id` | Public / Optional Auth | Get a single public or owned note |
| `POST` | `/` | `faculty`, `admin` | Create a text note |
| `POST` | `/with-file` | `faculty`, `admin` | Create a note with a multipart `file` upload |
| `PATCH` | `/:id` | Author or `admin` | Update editable note fields (`title`, `description`, `unit`, `tags`, `isPublic`) |
| `DELETE` | `/:id` | Author or `admin` | Delete a note, its bookmarks, and any attached file/resource |
| `POST` | `/:id/like` | Authenticated | Toggle like on an accessible note |

### Resources (`/api/v1/resources`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Authenticated | List resources owned by current user (or all resources for `admin`) |
| `POST` | `/upload` | `faculty`, `admin` | Upload a study file (`multipart/form-data` field `file`) |
| `GET` | `/download/:fileName` | Owner, `faculty`/`admin`, or public note | Stream file download by filename and increment download count |
| `GET` | `/:id/download` | Owner, `faculty`/`admin`, or public note | Stream file download by Resource/Note ID |
| `GET` | `/info/:fileName` | Owner, `faculty`/`admin`, or public note | Inspect file stats and metadata |
| `GET` | `/:id/info` & `/:id` | Owner, `faculty`/`admin`, or public note | Inspect file stats and metadata by ID |

### Bookmarks (`/api/v1/bookmarks`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Authenticated | Get the current user's bookmarks with populated note/subject details |
| `POST` | `/toggle` | Authenticated | Bookmark or unbookmark a `noteId` or `subjectId` |
| `DELETE` | `/:id` | Authenticated | Remove a bookmark owned by the current user |

### AI Study Assistant (`/api/v1/assistant`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/` | Authenticated | Send 1–20 chat messages to the configured OpenAI-compatible provider |

---

## CLI Scripts, Demos & Testing

Run from inside the `server/` directory:

```bash
# Promote or change a user's role (student | faculty | admin)
npm run set-role -- user@example.com admin

# Seed development subjects
npm run seed

# Run unit & regression tests (Node test runner)
npm test

# Run full HTTP API integration tests (spins up test server on port 5011)
npm run test:api

# Educational Node.js core & database demos
npm run demo:core    # Event loop, buffers, streams, path, EventEmitter
npm run demo:http    # Raw Node.js http.createServer demo on port 5050
npm run demo:db      # Mongoose validation & CRUD demo
```

Postman test assets are located in `server/tests/postman/`:
- `CampusHub.postman_collection.json`
- `CampusHub.postman_environment.json`

---

## Security & File Upload Controls

- **Rate Limiting:** `/api/v1/auth/signup` and `/api/v1/auth/login` limit each IP to 50 attempts per 15 minutes (`server/middleware/authRateLimit.js`).
- **Input & Payload Hardening:** Request validation via `express-validator`, JSON body object checks, `X-Content-Type-Options: nosniff`, `x-powered-by` disabled, and explicit field allowlisting on updates.
- **Magic-Byte Upload Verification:** `validStudyFile` (`server/middleware/uploadMiddleware.js`) verifies file signatures (PDF header, PNG/JPEG magic bytes, UTF-8 text validation without null bytes, OLE compound doc/ppt headers, and OOXML zip structure for `.docx`/`.pptx`) alongside file extension and MIME type.
- **Database Fail-Fast:** `checkDbConnection` returns `503 Service Unavailable` immediately when MongoDB is disconnected rather than letting requests hang.
