import { useEffect, useMemo, useState } from "react"
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  Filter,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from "lucide-react"

import { getApplications, syncApplications } from "@/api"
import type { Application, ApplicationStatus } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"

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

function App() {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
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

  async function handleSync() {
    try {
      setSyncing(true)
      setError(null)
      await syncApplications()
      await new Promise(r => setTimeout(r, 1000))
      const data = await getApplications()
      setApplications(data)
    } catch {
      setError("Sync failed. Make sure you're logged in.")
    } finally {
      setSyncing(false)
    }
  }

  const handleExport = () => {
    const csv = [
      ["Company", "Role", "Status", "Date", "Confidence", "Calendar", "Email Subject"],
      ...filteredApps.map(app => [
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
    return applications.filter(app => {
      const matchesSearch = app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           app.role.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = filterStatus === "ALL" || app.status === filterStatus
      return matchesSearch && matchesStatus
    })
  }, [applications, searchQuery, filterStatus])

  const stats = useMemo(() => {
    return {
      total: applications.length,
      interviews: applications.filter((app) => app.status === "INTERVIEW").length,
      offers: applications.filter((app) => app.status === "OFFER").length,
      active: applications.filter(
        (app) => app.status !== "REJECTED" && app.status !== "UNKNOWN"
      ).length,
      highConfidence: applications.filter((app) => (app.confidence ?? 0) >= 0.85).length,
    }
  }, [applications])

  const getSuccessRate = () => {
    if (stats.total === 0) return 0
    return Math.round(((stats.offers + stats.interviews) / stats.total) * 100)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-teal-700 text-slate-950 shadow-lg">
                <Zap className="size-5 font-bold" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">ApplyFlow</h1>
                <p className="text-xs text-slate-400">
                  Placement Pipeline Manager
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleExport}
              className="border-slate-700 hover:bg-slate-800"
            >
              <Download className="size-4" />
              Export
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/logout'}
              className="border-slate-700 hover:bg-slate-800"
            >
              <LogOut className="size-4" />
              Logout
            </Button>
            <Button 
              onClick={handleSync} 
              disabled={syncing}
              className="bg-teal-600 hover:bg-teal-700"
            >
              <RefreshCw className={syncing ? "size-4 animate-spin" : "size-4"} />
              {syncing ? "Syncing..." : "Sync"}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-6 py-8">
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
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-50 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filterStatus === "ALL" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("ALL")}
              className={filterStatus === "ALL" ? "bg-emerald-600" : "border-slate-700"}
            >
              <Filter className="size-3" />
              All
            </Button>
            {columns.map(col => (
              <Button
                key={col.status}
                variant={filterStatus === col.status ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus(col.status)}
                className={filterStatus === col.status ? "bg-emerald-600" : "border-slate-700"}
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
              const items = filteredApps.filter((app) => app.status === column.status)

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
                          onSelect={() => setSelectedApp(application)}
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

      {/* Email Details Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-2xl border-slate-700 bg-slate-900 text-slate-50">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3 bg-gradient-to-r from-slate-800 to-slate-900">
              <div>
                <CardTitle className="text-2xl">{selectedApp.company}</CardTitle>
                <p className="text-sm text-slate-400 mt-1">{selectedApp.role}</p>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="size-6" />
              </button>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Status</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-400">{statusLabels[selectedApp.status]}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Confidence</p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                        style={{ width: `${(selectedApp.confidence ?? 0) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold">{Math.round((selectedApp.confidence ?? 0) * 100)}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Application Date</p>
                  <p className="mt-1 text-sm font-semibold">{selectedApp.applicationDate || "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Calendar Event</p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedApp.calendarEventId ? "✅ Synced" : "⏳ Pending"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Source Email</p>
                <div className="rounded-lg bg-slate-800/50 p-3 text-sm text-slate-300 border border-slate-700">
                  <p className="flex items-center gap-2 mb-2"><Mail className="size-4 text-emerald-400" />{selectedApp.sourceSubject}</p>
                  <p className="text-xs text-slate-500">ID: {selectedApp.emailId}</p>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button 
                  variant="outline"
                  onClick={() => setSelectedApp(null)}
                  className="flex-1 border-slate-700 hover:bg-slate-800"
                >
                  Close
                </Button>
                <Button 
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => {
                    setSelectedApp(null)
                    handleSync()
                  }}
                >
                  Refresh Data
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  )
}

function StatCard({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) {
  return (
    <Card className="border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 text-slate-50 hover:border-slate-600 transition-all">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-slate-400">{title}</CardTitle>
          <Icon className="size-4 text-emerald-400" />
        </div>
      </CardHeader>
      <CardContent>
        <div className={typeof value === 'number' ? "text-3xl font-bold" : "text-2xl font-bold"}>{value}</div>
      </CardContent>
    </Card>
  )
}

function ApplicationCard({ application, onSelect }: { application: Application; onSelect: () => void }) {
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
      onClick={onSelect}
      className="border-slate-700 bg-gradient-to-br from-slate-700/30 to-slate-800/30 text-slate-50 cursor-pointer transition-all hover:from-slate-700/50 hover:to-slate-800/50 hover:border-emerald-500/30 group hover:shadow-lg hover:shadow-emerald-500/10"
    >
      <CardContent className="space-y-2 p-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold group-hover:text-emerald-400 transition">{application.company}</h3>
          <p className="text-xs text-slate-400 line-clamp-1">{application.role}</p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Badge className={`${getStatusColor(application.status)} bg-opacity-20 text-xs`}>
            {statusLabels[application.status]}
          </Badge>
          <span className="text-xs font-semibold text-emerald-400">{Math.round((application.confidence ?? 0) * 100)}%</span>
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

export default App