# CampusHub

CampusHub keeps the existing HTML/CSS frontend and Express/Mongoose backend. Open the website through Express, not by opening HTML files directly or through an editor preview. No frontend build step is required.

## Installed on this computer

The **free MongoDB Community Server 8.0.34** is installed per user at C:/Users/paart/AppData/Local/CampusHub/MongoDB. It listens only on 127.0.0.1:27017. Database files live in its data/ directory outside OneDrive; the log is mongod.log. This ZIP installation does not create a Windows service.

server/.env is configured for the campushub database and contains a generated persistent JWT signing secret. The file is ignored by Git. Do not overwrite it with .env.example.

From server/, run **npm run dev** or **npm start**. Both commands first check MongoDB and start this local installation in the background if necessary. To start only the database, run **npm run db:start**. No paid MongoDB product, Atlas account, or subscription is used.

## Setup on another Windows computer

Use Node.js 20.19+ (or a supported newer LTS). Dependencies are in the server directory.

1. Install **MongoDB Community Server**, not just Compass, using the official Windows installer. Select **Install MongoD as a Service**. Compass is an optional database GUI, not a replacement for the server.
   Official instructions: https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-windows/
2. Start the MongoDB service if it is stopped. In an Administrator PowerShell:

   ~~~powershell
   Start-Service MongoDB
   ~~~

   This command works after installing MongoDB as a service with its default name. If you chose manual installation, run mongod with the data directory you configured instead.
3. From the project directory:

   ~~~powershell
   cd server
   npm install
   Copy-Item .env.example .env
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ~~~

   Put the generated value in JWT_SECRET inside .env. Do not paste it in frontend code or commit it. The default MONGO_URI targets a local service at 127.0.0.1:27017. The database is created when records are first saved.
4. Optionally seed reference subjects into your development database:

   ~~~powershell
   npm run seed
   ~~~

   Seeding inserts missing subjects only. It does not delete records, create default accounts, or create fictitious uploaded files. It is disabled in production. Register your own student account through Signup. Faculty/admin roles must be assigned by a trusted database administrator; public signup cannot assign them.
5. Start the application:

   ~~~powershell
   npm run dev
   ~~~

   Open **http://localhost:5000/**. For regular startup use npm start. If port 5000 is occupied, stop the other server or configure PORT and use that port in the URL.

### Atlas alternative (no local MongoDB installation)

Create an Atlas cluster, create a database user, allow your application's IP in Network Access, and copy the driver URI into server/.env as MONGO_URI. Use your actual credentials, URL-encode special password characters, and select the campushub database in the URI. Do not allow every IP merely to bypass connection troubleshooting.
Official instructions: https://www.mongodb.com/docs/atlas/driver-connection/

### Environment variables

| Variable | Purpose |
| --- | --- |
| MONGO_URI | Local MongoDB or your actual Atlas URI; required in production |
| JWT_SECRET | Persistent signing secret; minimum 32 characters in production |
| JWT_EXPIRES_IN | Token lifetime; defaults to 7d |
| PORT | Website/API port; defaults to 5000 |
| NODE_ENV | development or production |
| MAX_FILE_SIZE_MB | Maximum upload size; defaults to 10 |
| FRONTEND_ORIGIN | Optional single allowed frontend origin for separate hosting; leave blank for same-origin hosting |
| AI_BASE_URL, AI_MODEL, AI_API_KEY | Optional OpenAI-compatible Chat Completions provider configuration |

Without JWT_SECRET, development generates an ephemeral secret and warns that sessions expire on restart. Production refuses to start without required secrets and database configuration. MongoDB connection failures do not prevent serving public pages; database-dependent APIs return 503 and the server retries initial connection every 10 seconds. GET /api/health returns 200 when MongoDB is connected and 503 otherwise.

## Features and access

- Signup/login authenticate against MongoDB with bcrypt password hashes and signed JWTs. There is no offline success fallback. Login uses email. Signup stores the display handle; Year and Semester are both editable and synchronized. The backend validates their consistency.
- Authenticated pages verify the session; logout clears application tokens and cached identity. Backend endpoints independently enforce authentication.
- Subjects are database records. The development seed provides initial subjects. Existing bundled curriculum units are retained as reference material when subject codes match; they are not presented as database resources.
- Notes support create, edit, delete, optional file attachment, visibility, and bookmarks. Notes default to private. Other users can read explicitly public study material, but cannot edit it. Lists show at most the latest 100 notes; API pagination remains available.
- Bookmarks persist per user and target a real note or subject. Bookmarks are not arbitrary external URLs. Private notes are checked when bookmarking and populating saved items.
- Resources lists your own uploads. Uploads use randomized server filenames, a size limit, MIME/extension/content checks, and stored ownership metadata. Downloads stream from the server after authentication and ownership/public-note checks. Legacy files without ownership metadata must be uploaded again; they are not exposed publicly.
- Settings persists name, username, email, university, optional age, department and semester through the API. Updated email addresses are used for subsequent login; duplicate/invalid email changes are rejected. Password updates verify the current password and save a bcrypt hash. Notification delivery and account deletion remain unavailable and marked accordingly.
- AI Assistant now calls the backend and preserves conversation messages. The original assistant was a simulated frontend chat with no provider configured. Configure all three AI variables for an OpenAI-compatible provider. Missing configuration, provider errors and timeout failures produce errors, not fabricated replies. Source text can be pasted through + Insert. PDF extraction is unavailable and marked accordingly; files are not automatically read by AI.
- Calendar, community and other unimplemented navigation items are marked unavailable. The homepage contains explicitly labeled illustrative resource examples.

## Static hosting and routes

The homepage remains index(1).html to preserve existing links. Both / and /index(1).html work; /index.html redirects to /. Known HTML pages and css/js directories are served explicitly. Backend sources, .env, logs, uploads and dependencies are not static public files. Files are downloaded only through the protected resources API.

API groups: /api/v1/auth, /api/v1/subjects, /api/v1/notes, /api/v1/bookmarks, /api/v1/resources, /api/v1/assistant. System endpoints: /api/health and /api/topics.

## Verification

From server/:

~~~powershell
npm test
npm run test:api
~~~

The HTTP suite starts its own server on port 5011. It checks all pages/assets, sensitive-file blocking, validation, unauthenticated guards and database status. If MongoDB is disconnected it explicitly reports persistence tests as BLOCKED. When connected it creates uniquely named test accounts and tests notes, bookmarks, ownership and upload/download bytes. Run against a dedicated development/test database; test records are retained, and existing records are never deleted. Set TEST_BASE_URL to test an already-running server instead.

The node:test suite checks password hashing, JWT tampering, failure handling in frontend authentication, private-note query scope, immutable note fields and public role assignment. Controller tests use isolated method stubs; they are not evidence of database persistence.

On 26 October 2026, after installing Community Server: **86 HTTP/integration checks and 10 focused regression tests passed**. The connected tests verified real signup/login, duplicate accounts, invalid credentials, persisted note create/read/update, bookmarks, two-user privacy checks, validated uploads, byte-for-byte streaming downloads, and rejection of spoofed files. Integration fixtures live in campushub_integration, separate from the application database. Browser navigation confirmed homepage Login/Signup, Login/Signup cross-links, Back/Forward navigation and unauthenticated Dashboard redirection. Browser checks also verified editable signup Year/Semester, login, profile saving and reloading persisted profile fields. Live AI provider credentials are not configured.

## Before production

Configure MongoDB and persistent secrets, rerun real-database tests, configure and test AI if required, use HTTPS, and back up both MongoDB and uploaded files. JWTs are stored in browser storage under the existing strategy; logout clears the browser session but does not revoke previously issued tokens. For multiple server instances use a shared authentication rate limiter and shared durable upload storage. Upload signatures reject basic spoofing; they are not malware scanning or full Office-document parsing.

If upgrading an existing database with the old Bookmark user_1_note_1 sparse index, a trusted administrator must review and replace that index with the schema's partial unique note and subject indexes. No index or data is automatically dropped. Review any pre-existing elevated accounts created under the old public-signup vulnerability.

Profile-field follow-up (26 October 2026): username, email, university and optional age are editable and persist to MongoDB. Signup Year and Semester synchronize in both directions. 86 database/API checks and 10 regression tests passed. Browser verification used only the separate integration database.
