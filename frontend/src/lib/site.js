// What search engines and link previews are told about the site. Used by the build as well as the pages.

export const SITE_NAME = 'Interview Master'

export const HOME = {
  path: '/',
  title: `AI Mock Interview Practice for Your Job | ${SITE_NAME}`,
  description: 'Paste a job description and your resume. Get the interview questions that team is likely to ask, a mock interview with honest marks, and a daily plan. Free.'
}

export const LOGIN = {
  path: '/login',
  title: `Log in | ${SITE_NAME}`,
  description: 'Log in to Interview Master to carry on with your interview questions, mock interviews and practice plan.'
}

export const REGISTER = {
  path: '/register',
  title: `Create a free account | ${SITE_NAME}`,
  description: 'Create a free Interview Master account. Add a job post and your resume to get likely interview questions, mock interviews and a practice plan.'
}

export const NOT_FOUND = { title: `Page not found | ${SITE_NAME}` }

/** Pages behind the login. Search engines are asked to leave them out. */
export const APP = { title: SITE_NAME }

export const appTitle = (name) => `${name} | ${SITE_NAME}`
