import axios from "axios"

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, ""),
  withCredentials: true
})

/** @description API service to generate interview report based on user self description, resume and job description
 */
const generateInterviewReport = async (title, jobDescription, selfDescription, resumeFile) => {
  const formData = new FormData()
  formData.append("title", title)
  formData.append("jobDescription", jobDescription)
  formData.append("selfDescription", selfDescription)
  formData.append("resume", resumeFile)

  const response = await api.post("/api/interview/", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  })
  return response.data
}

/** @description API service to get interview report by interviewId
 */

const getInterviewReportById = async (interviewId) => {
  const response = await api.get(`/api/interview/report/${interviewId}`)
  return response.data
}

/** @description API service to get all interview reports of a logged in user
 */
const getAllInterviewReports = async () => {
  const response = await api.get("/api/interview/report")
  return response.data
}

const getInterviewResumePdf = async (interviewId) => {
  const response = await api.post(`/api/interview/resume/pdf/${interviewId}`, null, {
    responseType: "blob"
  })
  return response.data
}

export { generateInterviewReport, getInterviewReportById, getAllInterviewReports, getInterviewResumePdf }