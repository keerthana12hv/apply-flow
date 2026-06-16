import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  Filter,
  RefreshCw,
  Search,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react"

import { getApplications, syncApplications } from "../api"
import type { Application, ApplicationStatus } from "../types"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Separator } from "../components/ui/separator"
import { Skeleton } from "../components/ui/skeleton"

const columns: { status: ApplicationStatus; title: string; icon: React.ElementType }[] = [
  { status: "APPLIED", title: "Applied", icon: BriefcaseBusiness },
  { status: "ONLINE_ASSESSMENT", title: "Online Assessment", icon: Clock3 },
  { status: "INTERVIEW", title: "Interview", icon: CalendarDays },
  { status: "OFFER", title: "Offer", icon: Trophy },
  { status: "REJECTED", title: "Rejected", icon: CircleAlert },
]

const statusLabels: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  ONLINE_ASSESSMENT: "Online Assessment",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  UNKNOWN: "Unknown",
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState<ApplicationStatus | "ALL">("ALL")

  async function loadApplications() {
    try {
      setError(null)
      const data = await getApplications()
      setApplications(data)
    } catch {
      setError("Sync your emails first to see applications")
    } finally {
      setLoading(false)
    }
  }

  // In Dashboard.tsx, modify your sync handler:
async function handleSync() {
  setSyncing(true); // This already sets the "Syncing..." button text
  try {
    await syncApplications();
    await loadApplications(); // Refresh the UI after sync
  } catch (e) {
    console.error("Sync failed", e);
  } finally {
    setSyncing(false);
  }
}

  const handleExport = () => {
    const csv = [
      ["Company", "Role", "Status", "Date", "Confidence", "Calendar", "Email Subject"],
      ...(filteredApps || []).map(app => [
        app.company,
        app.role,
        app.status,
        app.applicationDate || "N/A",
        `${Math.round((app.confidence ?? 0) * 100)}%`,
        app.calendarEventId ? "Yes" : "No",
        app.sourceSubject
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(",")).join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ApplyFlow_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  useEffect(() => {
    loadApplications()
  }, [])

  const filteredApps = useMemo(() => {
    return (applications || []).filter(app => {
      const matchesSearch = app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            app.role.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = filterStatus === "ALL" || app.status === filterStatus
      return matchesSearch && matchesStatus
    })
  }, [applications, searchQuery, filterStatus])

  const stats = useMemo(() => {
    const safeApps = applications || [];
    return {
      total: safeApps.length,
      interviews: safeApps.filter((app) => app.status === "INTERVIEW").length,
      offers: safeApps.filter((app) => app.status === "OFFER").length,
      active: safeApps.filter(
        (app) => app.status !== "REJECTED" && app.status !== "UNKNOWN"
      ).length,
      highConfidence: safeApps.filter((app) => (app.confidence ?? 0) >= 0.85).length,
    }
  }, [applications])

  const getSuccessRate = () => {
    if (stats.total === 0) return 0
    return Math.round(((stats.offers + stats.interviews) / stats.total) * 100)
  }

  return (
    <div className="bg-slate-950 min-h-full">
      <section className="mx-auto max-w-7xl px-6 py-8">
        
        {/* Page Actions (Sync/Export) */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-50">Overview</h1>
            <p className="text-sm text-slate-400">Track and manage your placement pipeline.</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleExport}
              className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
            >
              <Download className="mr-2 size-4" />
              Export
            </Button>
            <Button 
              onClick={handleSync} 
              disabled={syncing}
              size="sm"
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              <RefreshCw className={syncing ? "mr-2 size-4 animate-spin" : "mr-2 size-4"} />
              {syncing ? "Syncing..." : "Sync Emails"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-4 text-sm text-amber-100 backdrop-blur">
            <div className="flex items-start justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)}>
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard title="Total Applications" value={stats.total} icon={BriefcaseBusiness} />
          <StatCard title="Active" value={stats.active} icon={CheckCircle2} />
          <StatCard title="Interviews" value={stats.interviews} icon={CalendarDays} />
          <StatCard title="Offers" value={stats.offers} icon={Trophy} />
          <StatCard title="Success Rate" value={`${getSuccessRate()}%`} icon={TrendingUp} />
        </div>

        <Separator className="mb-8 bg-slate-800" />

        {/* Search & Filter */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 size-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by company or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-50 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filterStatus === "ALL" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("ALL")}
              className={filterStatus === "ALL" ? "bg-teal-600 text-white" : "border-slate-700 text-slate-300 bg-slate-900"}
            >
              <Filter className="mr-2 size-3" />
              All
            </Button>
            {columns.map(col => (
              <Button
                key={col.status}
                variant={filterStatus === col.status ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus(col.status)}
                className={filterStatus === col.status ? "bg-teal-600 text-white" : "border-slate-700 text-slate-300 bg-slate-900"}
              >
                {col.title}
              </Button>
            ))}
          </div>
        </div>

        {/* Kanban Board */}
        {loading ? (
          <div className="grid gap-4 lg:grid-cols-5">
            {columns.map((column) => (
              <Skeleton key={column.status} className="h-80 rounded-lg bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-5">
            {columns.map((column) => {
              const items = (filteredApps || []).filter((app) => app.status === column.status)

              return (
                <section
                  key={column.status}
                  className="group rounded-lg border border-slate-700 bg-slate-800/40 backdrop-blur transition-all hover:border-slate-600"
                >
                  <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <column.icon className="size-4 text-teal-500" />
                      <h2 className="text-sm font-semibold text-slate-200">{column.title}</h2>
                    </div>
                    <Badge className="bg-slate-700 text-slate-300">{items.length}</Badge>
                  </div>

                  <div className="space-y-2 p-4 min-h-96 max-h-96 overflow-y-auto">
                    {items.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-700 px-3 py-8 text-center text-sm text-slate-500">
                        No applications
                      </p>
                    ) : (
                      items.map((application) => (
                        <ApplicationCard 
                          key={application.id} 
                          application={application}
                          onClick={() => navigate(`/applications/${application.id}`)}
                        />
                      ))
                    )}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function StatCard({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) {
  return (
    <Card className="border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 text-slate-50 hover:border-slate-600 transition-all">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-slate-400">{title}</CardTitle>
          <Icon className="size-4 text-teal-400" />
        </div>
      </CardHeader>
      <CardContent>
        <div className={typeof value === 'number' ? "text-3xl font-bold" : "text-2xl font-bold"}>{value}</div>
      </CardContent>
    </Card>
  )
}

function ApplicationCard({ application, onClick }: { application: Application; onClick: () => void }) {
  const getStatusColor = (status: ApplicationStatus) => {
    switch(status) {
      case "INTERVIEW": return "text-purple-400"
      case "OFFER": return "text-green-400"
      case "REJECTED": return "text-red-400"
      case "ONLINE_ASSESSMENT": return "text-yellow-400"
      default: return "text-blue-400"
    }
  }

  return (
    <Card 
      onClick={onClick}
      className="border-slate-700 bg-gradient-to-br from-slate-700/30 to-slate-800/30 text-slate-50 cursor-pointer transition-all hover:from-slate-700/50 hover:to-slate-800/50 hover:border-teal-500/30 group hover:shadow-lg hover:shadow-teal-500/10"
    >
      <CardContent className="space-y-2 p-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold group-hover:text-teal-400 transition">{application.company}</h3>
          <p className="text-xs text-slate-400 line-clamp-1">{application.role}</p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Badge className={`${getStatusColor(application.status)} bg-opacity-20 text-xs border-0`}>
            {statusLabels[application.status]}
          </Badge>
          <span className="text-xs font-semibold text-teal-400">{Math.round((application.confidence ?? 0) * 100)}%</span>
        </div>

        {application.applicationDate && (
          <p className="text-xs text-slate-500">
            📅 {application.applicationDate}
          </p>
        )}

        <p className="line-clamp-1 text-xs text-slate-500">
          {application.sourceSubject}
        </p>
      </CardContent>
    </Card>
  )
}