import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Building2, 
  CalendarDays, 
  Mail, 
  Target,
  Trophy,
  CheckCircle2,
  Clock3,
  CircleAlert
} from "lucide-react";

import { getApplications } from "../api";
import type { Application, ApplicationStatus } from "../types";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";
import { Skeleton } from "../components/ui/skeleton";

const statusLabels: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  ONLINE_ASSESSMENT: "Online Assessment",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  UNKNOWN: "Unknown",
};

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchApplicationDetails() {
      try {
        setLoading(true);
        const allApps = await getApplications();
        const foundApp = allApps.find((app: Application) => app.id === Number(id));
        
        if (foundApp) {
          setApplication(foundApp);
        } else {
          setError("Application not found.");
        }
      } catch (err) {
        setError("Failed to load application details.");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchApplicationDetails();
    }
  }, [id]);

  const getStatusIcon = (status: ApplicationStatus) => {
    switch(status) {
      case "APPLIED": return <CheckCircle2 className="size-5 text-blue-400" />;
      case "ONLINE_ASSESSMENT": return <Clock3 className="size-5 text-yellow-400" />;
      case "INTERVIEW": return <CalendarDays className="size-5 text-purple-400" />;
      case "OFFER": return <Trophy className="size-5 text-green-400" />;
      case "REJECTED": return <CircleAlert className="size-5 text-red-400" />;
      default: return <Target className="size-5 text-slate-400" />;
    }
  };

  const getStatusColor = (status: ApplicationStatus) => {
    switch(status) {
      case "INTERVIEW": return "text-purple-400 border-purple-400/30 bg-purple-400/10";
      case "OFFER": return "text-green-400 border-green-400/30 bg-green-400/10";
      case "REJECTED": return "text-red-400 border-red-400/30 bg-red-400/10";
      case "ONLINE_ASSESSMENT": return "text-yellow-400 border-yellow-400/30 bg-yellow-400/10";
      default: return "text-blue-400 border-blue-400/30 bg-blue-400/10";
    }
  };

  if (loading) {
    return (
      <div className="min-h-full bg-slate-950 p-8 space-y-6">
        <Skeleton className="h-8 w-32 bg-slate-800" />
        <Skeleton className="h-32 w-full bg-slate-800" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 md:col-span-2 bg-slate-800" />
          <Skeleton className="h-64 bg-slate-800" />
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="min-h-full bg-slate-950 p-8 flex flex-col items-center justify-center">
        <div className="text-slate-400 mb-4">{error || "Something went wrong."}</div>
        <Button onClick={() => navigate("/dashboard")} variant="outline" className="border-slate-700 bg-slate-800 text-slate-200">
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-950 p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Navigation */}
        <button 
          onClick={() => navigate("/dashboard")}
          className="flex items-center text-sm font-medium text-slate-400 hover:text-teal-400 transition-colors"
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to Dashboard
        </button>

        {/* RESTORED: Header Card with Company Name and Role */}
        <Card className="border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800 text-slate-50 shadow-xl">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-slate-800 rounded-lg border border-slate-700">
                    <Building2 className="size-8 text-teal-400" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">{application.company}</h1>
                    <p className="text-lg text-slate-400">{application.role}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge className={`px-4 py-1.5 text-sm font-semibold border ${getStatusColor(application.status)}`}>
                  <span className="flex items-center gap-2">
                    {getStatusIcon(application.status)}
                    {statusLabels[application.status]}
                  </span>
                </Badge>
                <span className="text-sm text-slate-500 font-medium">
                  ID: {application.id}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Main Column (2/3 width) */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Gemini Context Section */}
            <Card className="border-slate-800 bg-slate-900/50 text-slate-50">
              <CardHeader className="pb-3 border-b border-slate-800">
                <CardTitle className="text-lg flex items-center gap-2 text-slate-200">
                  <Target className="size-5 text-teal-400" />
                  Gemini Extraction Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                
                {/* Confidence Bar */}
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-slate-400">AI Confidence Score</span>
                    <span className="text-sm font-bold text-teal-400">{Math.round((application.confidence ?? 0) * 100)}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-1000"
                      style={{ width: `${(application.confidence ?? 0) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Confidence represents how accurately the AI believes it parsed the email data.
                  </p>
                </div>

                <Separator className="bg-slate-800" />

                {/* Source Email Data */}
                <div>
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-3">Source Information</h3>
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                    <div className="flex items-start gap-3">
                      <Mail className="size-5 text-slate-500 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-slate-300">Email Subject</p>
                        <p className="text-sm text-slate-400 line-clamp-2">{application.sourceSubject}</p>
                      </div>
                    </div>
                  </div>
                </div>

              </CardContent>
            </Card>
          </div>

          {/* Sidebar Column (1/3 width) */}
          <div className="space-y-6">
            
            {/* CORRECTED: Quick Facts Card with Time Slots */}
            <Card className="border-slate-800 bg-slate-900/50 text-slate-50">
              <CardHeader className="pb-3 border-b border-slate-800">
                <CardTitle className="text-lg text-slate-200">Quick Facts</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Event Date</p>
                  <p className="text-sm font-medium text-slate-200 flex items-center gap-2">
                    <CalendarDays className="size-4 text-teal-500" />
                    {application.applicationDate || "Not detected"}
                  </p>
                </div>

                {/* The Time Slot logic properly placed here */}
                {(application.startTime || application.endTime) && (
                  <>
                    <Separator className="bg-slate-800" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Time Slot</p>
                      <p className="text-sm font-medium text-slate-200 flex items-center gap-2">
                        <Clock3 className="size-4 text-teal-500" />
                        {application.startTime || "TBD"} {application.endTime ? `to ${application.endTime}` : ''}
                      </p>
                    </div>
                  </>
                )}

                <Separator className="bg-slate-800" />

                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Calendar Sync</p>
                  <div className="flex items-center gap-2">
                    {application.calendarEventId ? (
                      <Badge className="bg-teal-500/10 text-teal-400 border border-teal-500/20">Synced to Google Calendar</Badge>
                    ) : (
                      <Badge variant="outline" className="text-slate-400 border-slate-700">Not Synced</Badge>
                    )}
                  </div>
                </div>

              </CardContent>
            </Card>

            {/* Actions Card */}
            <Card className="border-slate-800 bg-slate-900/50 text-slate-50">
              <CardContent className="pt-6">
                <Button 
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                  onClick={() => window.open(`https://mail.google.com/mail/u/0/#all/${application.emailId}`, '_blank')}
                >
                  <Mail className="size-4 mr-2" />
                  View Original Email
                </Button>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}