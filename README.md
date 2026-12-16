# Interview Master

Interview Master is a full-stack interview-preparation web-app with Gen-AI integration. Add a target role, job description, resume, and self-description to generate a tailored interview report with technical and behavioral questions, skill gaps, a match score, and a preparation plan. Reports are saved to your account, and you can download a generated resume PDF.

## Features

- Email/password registration and sign-in, plus Google sign-in.
- Authenticated, user-specific interview report history.
- AI-generated role-specific interview questions, skill gap analysis, match score, and study plan.
- Resume PDF generation with a single-column, text-focused layout intended to be easier for applicant tracking systems to parse.
- Generated PDF caching per report to avoid repeated AI generation and rendering.
- Ownership checks on report retrieval and PDF downloads.
- Per-user limit of five PDF download requests per 15 minutes (in-memory, per server process).

## Tech stack

- **Frontend:** React, Vite, React Router, Axios, Sass, Google Identity Services.
- **Backend:** Node.js, Express, MongoDB/Mongoose, JWT cookies, Google GenAI SDK, Zod, PDF parsing, Puppeteer.

## Requirements

- Node.js 22 LTS (or a current version compatible with Vite 8 and Mongoose 9) and npm.
- MongoDB, locally or through MongoDB Atlas.
- A Google AI Studio API key for Gemini-powered generation.
- A Google OAuth 2.0 Web client ID for Google sign-in.

## Getting started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd <repository-directory>
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set your values:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Long, random secret used to sign session tokens. |
| `GOOGLE_GENAI_API_KEY` | Yes | Google AI Studio API key used for Gemini requests. |
| `GOOGLE_CLIENT_ID` | Yes for Google sign-in | Google OAuth Web client ID. Must match the frontend client ID. |
| `NODE_ENV` | No | Set to `production` in production to enable secure, cross-site auth cookies. |
| `PUPPETEER_NO_SANDBOX` | No | Set to `true` only if your Linux hosting environment requires Chromium's no-sandbox flags. |

Never commit `.env` files or real API keys, OAuth secrets, database credentials, or JWT secrets.

### 3. Configure the frontend

```bash
cp frontend/.env.example frontend/.env.local
```

Set `VITE_GOOGLE_CLIENT_ID` to the same Google OAuth Web client ID used by the backend. Vite exposes `VITE_` variables to the browser, so only use the public OAuth client ID here—never put private secrets in frontend environment variables.

In Google Cloud Console, configure the OAuth consent screen and add `http://localhost:5173` as an authorized JavaScript origin for local development.

### 4. Install dependencies

```bash
cd backend
npm install
cd ../frontend
npm install
```

### 5. Start the app

Run the backend and frontend in separate terminals from the repository root:

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

The frontend is served at `http://localhost:5173`; the API listens at `http://localhost:3000`.

## Application routes

| Path | Page | Access |
| --- | --- | --- |
| `/login` | Sign in | Public |
| `/register` | Create an account | Public |
| `/` | Interview report generator and report history | Signed in |
| `/interview/:interviewId` | Interview report and resume download | Signed in; report must belong to the current user |

## API overview

The API base URL is `http://localhost:3000` during local development. Authentication uses an HTTP-only cookie; send requests with credentials enabled.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register with username, email, and password. |
| `POST` | `/api/auth/login` | Sign in with email and password. |
| `POST` | `/api/auth/google` | Verify a Google Identity credential and sign in or register. |
| `GET` | `/api/auth/logout` | Sign out and clear the session cookie. |
| `GET` | `/api/auth/get-me` | Get the current signed-in user. |
| `POST` | `/api/interview` | Generate a report; multipart form fields include `title`, `jobDescription`, `selfDescription`, and PDF `resume`. |
| `GET` | `/api/interview/report` | List the signed-in user's reports. |
| `GET` | `/api/interview/report/:interviewId` | Fetch one of the signed-in user's reports. |
| `POST` | `/api/interview/resume/pdf/:interviewReportId` | Download the cached or newly generated resume PDF. |

The backend currently limits uploaded resumes to 3 MB. The PDF endpoint is limited to five requests per authenticated user every 15 minutes. Its default rate-limit storage is in-memory, so multi-instance production deployments should configure a shared store.

## Scripts

Run these from their respective package directories:

### Frontend (`frontend/`)

- `npm run dev` — start the Vite development server.
- `npm run build` — create a production build in `frontend/dist/`.
- `npm run preview` — preview the production build locally.
- `npm run lint` — run ESLint.

### Backend (`backend/`)

- `npm run dev` — start the Express API with Nodemon.

## Production notes

The current development configuration assumes the frontend origin is `http://localhost:5173` and the API is `http://localhost:3000`. Before deployment, update the backend CORS origin and frontend API base URLs for your domains, use HTTPS, configure the matching OAuth authorized origins, and set secure cookie options for your hosting topology. Puppeteer requires Chromium dependencies and sufficient memory; test PDF generation on the actual deployment platform. If the service runs multiple instances, use shared storage for rate limiting.

## Repository layout

```text
backend/
  controllers/     HTTP request handlers
  middlewares/     Authentication and upload middleware
  models/          Mongoose models
  routes/          Express API routes
  services/        AI generation and PDF rendering
  src/             Express app and database connection
frontend/
  src/features/    Authentication and interview UI
```

## License

Made by Rajesh Thapa
