import { getInterviewReportById, getAllInterviewReports, generateInterviewReport, getInterviewResumePdf } from "../services/interview.api";
import { useCallback, useContext, useState } from "react";
import { InterviewContext } from "../interview.context";

export const useInterview = () => {
  const context = useContext(InterviewContext);
  if (!context) {
    throw new Error("useInterview must be used within an InterviewProvider");
  }
  const { loading, report, reports, setLoading, setReport, setReports } = context;
  const [historyLoading, setHistoryLoading] = useState(false);
  const [resumePdfLoading, setResumePdfLoading] = useState(false);

  const generateReport = async (title, jobDescription, selfDescription, resumeFile) => {
    setLoading(true);
    try {
      const response = await generateInterviewReport(title, jobDescription, selfDescription, resumeFile);
      setReport(response.data);
      return response.data;
    } catch (error) {
      console.error("Error generating interview report:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  const getReportById = useCallback(async (interviewId) => {
    setLoading(true);
    try {
      const response = await getInterviewReportById(interviewId);
      setReport(response.data);
      return response.data;
    } catch (error) {
      console.error("Error fetching interview report by ID:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setReport]);

  const getAllReports = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const response = await getAllInterviewReports();
      const reportList = Array.isArray(response.data) ? response.data : [];
      setReports(reportList);
      return reportList;
    } catch (error) {
      console.error("Error fetching all interview reports:", error);
      throw error;
    } finally {
      setHistoryLoading(false);
    }
  }, [setReports]);

  const getResumePdf = useCallback(async (interviewId) => {
    setResumePdfLoading(true);
    let objectUrl;
    let anchor;
    try {
      const pdfBlob = await getInterviewResumePdf(interviewId);
      objectUrl = URL.createObjectURL(pdfBlob);
      anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "resume.pdf";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      window.alert("Your ATS resume download has started.");
    } catch (error) {
      let message = error.response?.data?.message;
      if (error.response?.data instanceof Blob) {
        try {
          const body = JSON.parse(await error.response.data.text());
          message = body.message;
        } catch {
          // Use the generic message below if the response isn't JSON.
        }
      }
      const friendlyMessage = message || "Unable to generate your ATS resume. Please try again.";
      window.alert(friendlyMessage);
      throw new Error(friendlyMessage, { cause: error });
    } finally {
      anchor?.remove();
      if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setResumePdfLoading(false);
    }
  }, []);

  return {
    loading,
    historyLoading,
    resumePdfLoading,
    report,
    reports,
    generateReport,
    getReportById,
    getAllReports,
    getResumePdf
  }
}
