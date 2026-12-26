# Interview Master

Interview Master helps you practice for a specific job. Paste a job post and add your resume, and it writes the questions you're likely to face, plays the interviewer, scores your answers and plans the days you have left.

## Features

- **Free preview:** paste a job post on the home page and see three questions it leads to, before signing up.
- **Reports:** match score, strengths, skill gaps with next steps, technical and behavioral questions, and a preparation plan sized to your interview date.
- **Question practice:** rate your confidence, bookmark, take notes, filter, and ask for more questions on a topic.
- **Flashcards:** drag cards left or right, tap a button or use the keyboard, starting with the questions you know least.
- **Mock interviews:** type or speak each answer and get a score, your own words marked up (keep, vague, cut) and a stronger version. Scores feed back into your question confidence.
- **Documents:** a tailored, ATS-friendly resume PDF and an editable cover letter in three tones.
- **Jobs:** see every job as a list or on a drag-and-drop board from saved to offer.
- **Today:** the question to practice next, tasks from your plan, practice streak, 12-week activity and mock score trend.
- **Account:** email or Google sign-in, a code by email to confirm each address once, saved resume, uploaded resumes you can open again, light and dark themes, password change and full account deletion.

Spoken answers are recorded in the browser and written down by Gemini, so they work in Chrome, Edge, Brave, Firefox and Safari. Recordings can be up to 5 minutes and aren't stored. Questions are read out by the browser's own voice, or by Gemini in browsers without one, such as Brave and Chrome on Linux. Browsers only allow the microphone on HTTPS or `localhost`.

## Tech stack

- **Frontend:** React, Vite, React Router, Axios, Sass, Lucide icons, Google Identity Services.
- **Backend:** Node.js, Express, MongoDB/Mongoose, JWT cookies, Google GenAI SDK, Nodemailer, Zod, PDF parsing, Puppeteer.

## Requirements

- Node.js 22 LTS (or a current version compatible with Vite 8 and Mongoose 9) and npm.
- MongoDB, locally or through MongoDB Atlas.
- A Google AI Studio API key for Gemini-powered generation.
- A Google OAuth 2.0 Web client ID for Google sign-in.
- A mail server (SMTP) to send sign-in codes. Without one, development prints the codes in the backend's terminal.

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
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | In production | Mail server that sends the sign-in codes, and its login. |
| `SMTP_PORT` | No | Defaults to `587`. Use `465` for a server that expects TLS from the start. |
| `MAIL_FROM` | In production | Sender, such as `"Interview Master <you@example.com>"`. The mail server must allow this address. |
| `FRONTEND_URL` | In production | Address of the deployed frontend. Requests from other sites are refused, except from localhost outside production. |
| `PORT` | No | API port. Defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` in production to enable secure, cross-site auth cookies. |
| `PUPPETEER_NO_SANDBOX` | No | Set to `true` only if your Linux hosting environment requires Chromium's no-sandbox flags. |

For Gmail, use `smtp.gmail.com`, your address, and an [app password](https://support.google.com/accounts/answer/185833), not your normal password. Render's free plan blocks ports 25, 465 and 587, so use a provider that accepts another port there, such as Brevo (`smtp-relay.brevo.com`) on `2525`.

Never commit `.env` files or real API keys, OAuth secrets, database credentials, or JWT secrets.

### 3. Configure the frontend

```bash
cp frontend/.env.example frontend/.env.local
```

Set `VITE_GOOGLE_CLIENT_ID` to the same Google OAuth Web client ID used by the backend. Set `VITE_API_URL` to the API's address if it isn't `http://localhost:3000`. Vite exposes `VITE_` variables to the browser, so only use the public OAuth client ID here—never put private secrets in frontend environment variables.

In Google Cloud Console, configure the OAuth consent screen and add both `http://localhost` and `http://localhost:5173` as authorized JavaScript origins for local development. Google refuses the sign-in button on any address that isn't listed.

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
| `/` | Landing page | Public |
| `/login`, `/register` | Sign in and sign up | Public |
| `/app` | Today | Signed in |
| `/app/new` | Add a job | Signed in |
| `/app/reports` | Jobs as a list, or a board with `?view=board` | Signed in |
| `/app/reports/:reportId` | One job's report: overview, questions, plan, resume and letter | Owner |
| `/app/reports/:reportId/flashcards` | Flashcards | Owner |
| `/app/mock`, `/app/mock/:sessionId` | Mock interviews | Owner |
| `/app/settings` | Profile, theme, password, account deletion | Signed in |

Links from the first version (`/interview/:id`) redirect to the matching report.

## API overview

The API base URL is `http://localhost:3000/api` during local development. Authentication uses an HTTP-only cookie; send requests with credentials enabled.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check. |
| `POST` | `/auth/register`, `/auth/login`, `/auth/google`, `/auth/logout` | Start and end sessions. |
| `POST` | `/auth/verify`, `/auth/verify/resend` | Finish a sign-up or first login with the `id` it returned and the emailed `code`, or send a new code. |
| `GET` | `/auth/get-me` | Current user. |
| `PATCH` | `/auth/me` | Update name, username or description, or remove the saved resume. |
| `PUT` | `/auth/password` | Change or set a password. |
| `DELETE` | `/auth/me` | Delete the account and everything it owns. |
| `POST` | `/preview` | Three likely questions from a `jobDescription`, for the home page. No account needed, and nothing is saved. |
| `GET` | `/dashboard` | Next steps, streak, activity and mock scores. |
| `POST` | `/interview` | Create a report. Multipart form: `title`, `jobDescription`, and one of `resume` (PDF), `resumeText` or `useSavedResume`. Optional: `company`, `interviewDate`, `selfDescription`, `remember`. |
| `GET` | `/interview/report` | List reports with progress. |
| `GET`, `PATCH`, `DELETE` | `/interview/report/:id` | Read, edit or delete a report. |
| `PATCH` | `/interview/report/:id/question` | Save confidence, bookmark or note. |
| `PATCH` | `/interview/report/:id/task` | Tick or untick a plan task. |
| `POST` | `/interview/report/:id/questions` | Add up to four more questions. |
| `POST`, `PUT` | `/interview/report/:id/cover-letter` | Write a letter, or save edits to it. |
| `GET` | `/interview/report/:id/resume`, `/interview/resume/saved` | The name and text of an uploaded resume. Add `/file` for the PDF. |
| `POST` | `/interview/resume/pdf/:id` | Download the tailored resume. |
| `GET`, `POST` | `/mock` | List or start mock interviews. |
| `GET`, `DELETE` | `/mock/:id` | Read or delete a mock interview. |
| `GET` | `/mock/:id/question/:index/speech` | A question read out, as a WAV file. |
| `POST` | `/mock/transcribe` | Write down a recorded answer. Multipart form: `audio`. |
| `POST` | `/mock/:id/answer`, `/mock/:id/finish` | Score an answer, or finish. |

Limits per user: 20 AI generations an hour, 60 scored and 60 spoken answers an hour, 60 questions read out an hour, and 5 resume downloads every 15 minutes. Sign-in and sign-up allow 30 attempts per IP address every 15 minutes. A sign-in code works for 10 minutes and 5 tries, and an address gets up to 5 codes an hour. The free preview allows 5 a day per IP address and 200 a day for the whole site. Uploaded resumes can be up to 1 MB. The PDF is stored in MongoDB until nothing uses it, and only its owner can open it. Counts are kept in memory, so deployments with several instances need a shared store.

## Scripts

Run these from their respective package directories:

### Frontend (`frontend/`)

- `npm run dev` — start the Vite development server.
- `npm run build` — create a production build in `frontend/dist/`. `scripts/prerender.js` then writes the home page's content into its HTML, gives each public page its own title and link preview, and adds `robots.txt` and `sitemap.xml`.
- `npm run preview` — preview the production build locally.
- `npm run lint` — run ESLint.

### Backend (`backend/`)

- `npm run dev` — start the Express API with Nodemon.
- `npm start` — start it without Nodemon.
- `npm test` — run the tests. The ones that need a database only run with `TEST_MONGO_URI`, a database name with `test` in it. They create their own databases from that name and delete them afterwards.

## Production notes

Set `NODE_ENV=production` and `FRONTEND_URL` on the backend, and `VITE_API_URL` when building the frontend. Serve both over HTTPS, because production cookies are `Secure` and `SameSite=None`, and add your frontend's address to the OAuth client's authorized origins. Puppeteer needs Chromium's system libraries and enough memory, so test a resume download on the real host.

Set `SITE_URL` when building the frontend if its address isn't `https://interviewmaster.trajesh.com.np`. Search engines and link previews are given this address. `frontend/vercel.json` sends each path to its page and answers unknown ones with a 404, so a new top-level route needs a line there. Titles and descriptions are in `frontend/src/lib/site.js`.

## Repository layout

```text
backend/
  controllers/     HTTP request handlers
  middlewares/     Authentication, validation, uploads, rate limits, errors
  models/          Mongoose models
  routes/          Routes and request schemas
  services/        Gemini calls, prompts, resume reading and PDF rendering
  src/             Express app and database connection
  test/            Tests
  utils/           Shared helpers
frontend/scripts/  Finishes the build: page HTML, robots.txt, sitemap.xml
frontend/src/
  auth/            Session state and the signed-in guard
  lib/             API client, data loading, formatting, theme, motion, voice input
  pages/           One file or folder per page
  styles/          Color and type tokens, then Sass by area
  ui/              Question cards, the deck, piles, forms, dialogs, toasts
```

## License

Made by Rajesh Thapa
