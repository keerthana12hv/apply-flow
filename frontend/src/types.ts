export type ApplicationStatus =
  | "APPLIED"
  | "ONLINE_ASSESSMENT"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED"
  | "UNKNOWN"

export type Application = {
  id: number
  company: string
  role: string
  status: ApplicationStatus
  applicationDate: string | null
  emailId: string
  sourceSubject: string
  confidence: number
  calendarEventId: string | null
  createdAt: string
  updatedAt: string
}