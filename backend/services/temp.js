// temp.js
// Sample test data for trying out the Gemini interview-report service
// without uploading a real PDF each time.

const resume = `
RAHUL SHARMA
Full Stack Developer
Email: rahul.sharma@example.com | Phone: +977-98XXXXXXXX
GitHub: github.com/rahulsharma | LinkedIn: linkedin.com/in/rahulsharma
Location: Biratnagar, Nepal

SUMMARY
Full stack developer with 1.5 years of experience building web applications
using the MERN stack. Comfortable with REST API design, authentication flows,
and deploying apps to the cloud. Eager to work on scalable, user-focused products.

SKILLS
- Languages: JavaScript (ES6+), HTML5, CSS3, SQL
- Frontend: React, React Router, Redux Toolkit, Tailwind CSS, Vite
- Backend: Node.js, Express.js, REST APIs, JWT authentication
- Databases: MongoDB, Mongoose, MySQL
- Tools: Git, GitHub, Postman, Docker (basic), VS Code

EXPERIENCE
Junior Full Stack Developer — TechNova Pvt. Ltd. (Jan 2025 – Present)
- Built and maintained 4 client-facing dashboards using React and Node.js.
- Designed REST APIs with Express and MongoDB, reducing average response time by 30%.
- Implemented JWT-based auth with HTTP-only cookies and role-based access control.
- Collaborated with designers and QA to ship features in 2-week sprints.

Web Development Intern — CodeCraft Nepal (Jun 2024 – Dec 2024)
- Developed reusable React components and integrated third-party APIs.
- Fixed 40+ UI and API bugs and wrote basic unit tests with Jest.

PROJECTS
Expense Tracker (MERN)
- Full stack app with auth, charts, and monthly reports.
- Deployed frontend on Vercel and backend on Render.

Real-Time Chat App
- Built with Socket.io, React, and Express; supports private rooms and typing indicators.

EDUCATION
B.Sc. in Computer Science and Information Technology
Tribhuvan University (2020 – 2024)
`;

const selfDescription = `
  I am a full stack developer who enjoys building clean, practical web apps.
  I want to move into a role where I can work on larger systems and learn more
  about system design, testing, and cloud deployment. I learn quickly and like
  taking ownership of features end to end.
`;

const jobDescription = `
Software Engineer (Full Stack) — Remote

We are looking for a Software Engineer to join our product team.

Responsibilities:
- Build and maintain features across our React frontend and Node.js backend.
- Design scalable REST APIs and work with MongoDB and PostgreSQL.
- Write clean, tested, and well-documented code.
- Participate in code reviews and architecture discussions.
- Collaborate with product managers and designers.

Requirements:
- 2+ years of experience with JavaScript/TypeScript, React, and Node.js.
- Solid understanding of REST API design and authentication.
- Experience with SQL and NoSQL databases.
- Familiarity with Docker and CI/CD pipelines.
- Good communication skills and a team-player attitude.

Nice to have:
- Experience with TypeScript, AWS, or GCP.
- Knowledge of system design and caching (Redis).
- Experience integrating AI/LLM APIs.
`;

module.exports = { resume, selfDescription, jobDescription };
