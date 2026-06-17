import { useEffect, useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, Plus, X, Calendar, Clock, ExternalLink, Trash2, RefreshCw } from "lucide-react"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Badge } from "../components/ui/badge"

interface InterviewEvent {
  id?: number
  company: string
  role: string
  interviewDate: string
  interviewTime: string
  mode: string
  meetingLink?: string
  location?: string
  notes?: string
  status: string
  googleCalendarEventId?: string
}

const EMPTY_FORM: InterviewEvent = {
  company: "",
  role: "",
  interviewDate: "",
  interviewTime: "10:00",
  mode: "Online",
  meetingLink: "",
  location: "",
  notes: "",
  status: "SCHEDULED",
}

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-blue-500",
  COMPLETED: "bg-green-500",
  CANCELLED: "bg-red-400",
}

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"]

type SaveMessage = { type: "success" | "error"; text: string } | null

export default function CalendarPage() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [events, setEvents] = useState<InterviewEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<InterviewEvent | null>(null)
  const [form, setForm] = useState<InterviewEvent>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState<number | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof InterviewEvent, string>>>({})
  const [saveMessage, setSaveMessage] = useState<SaveMessage>(null)

  // Returns the fresh event list so callers can use it immediately
  async function fetchEvents(): Promise<InterviewEvent[]> {
    setLoading(true)
    try {
      const res = await fetch("/api/interview-events", { credentials: "include" })
      if (res.ok) {
        const data: InterviewEvent[] = await res.json()
        setEvents(data)
        return data
      }
    } finally {
      setLoading(false)
    }
    return []
  }

  useEffect(() => { fetchEvents() }, [])

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: (number | null)[] = Array(firstDay).fill(null)
    for (let d = 1; d <= daysInMonth; d++) days.push(d)
    while (days.length % 7 !== 0) days.push(null)
    return days
  }, [year, month])

  const eventsByDate = useMemo(() => {
    const map: Record<string, InterviewEvent[]> = {}
    events.forEach(ev => {
      const key = ev.interviewDate
      if (!map[key]) map[key] = []
      map[key].push(ev)
    })
    return map
  }, [events])

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  function dateStr(day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  }

  function openCreateForm(day: number) {
    setSelectedEvent(null)
    setErrors({})
    setSaveMessage(null)
    setForm({ ...EMPTY_FORM, interviewDate: dateStr(day) })
    setSelectedDate(dateStr(day))
    setShowForm(true)
  }

  function openEditForm(ev: InterviewEvent) {
    setSelectedEvent(ev)
    setErrors({})
    setSaveMessage(null)
    setForm({ ...ev })
    setSelectedDate(ev.interviewDate)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setSelectedEvent(null)
    setSelectedDate(null)
    setErrors({})
    setSaveMessage(null)
  }

  function validate(): boolean {
    const e: Partial<Record<keyof InterviewEvent, string>> = {}
    if (!form.company.trim()) e.company = "Required"
    if (!form.role.trim()) e.role = "Required"
    if (!form.interviewDate) e.interviewDate = "Required"
    if (!form.mode) e.mode = "Required"

    const link = form.meetingLink?.trim()
    if (form.mode === "Online" && !link) {
      e.meetingLink = "Required for online interviews"
    } else if (link && !/^https?:\/\/.+/.test(link)) {
      e.meetingLink = "Must be a valid URL (https://...)"
    }

    if (form.mode === "Offline" && !form.location?.trim()) {
      e.location = "Required for offline interviews"
    }

    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validate()) return
    setSaving(true)
    setSaveMessage(null)
    try {
      const url = selectedEvent?.id ? `/api/interview-events/${selectedEvent.id}` : "/api/interview-events"
      const method = selectedEvent?.id ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      })
      if (res.ok) {
        await fetchEvents()
        setSaveMessage({ type: "success", text: selectedEvent ? "Interview updated." : "Interview created." })
        // Brief success flash then close
        setTimeout(() => closeForm(), 900)
      } else {
        let msg = "Failed to save. Check required fields."
        try { const d = await res.json(); if (d?.error) msg = d.error } catch {}
        setSaveMessage({ type: "error", text: msg })
      }
    } catch {
      setSaveMessage({ type: "error", text: "Network error. Please try again." })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(ev: InterviewEvent) {
    if (!ev.id || !confirm(`Delete interview at ${ev.company}?`)) return
    await fetch(`/api/interview-events/${ev.id}`, { method: "DELETE", credentials: "include" })
    await fetchEvents()
    closeForm()
  }

  async function handleGoogleSync(ev: InterviewEvent) {
    if (!ev.id) return
    setSyncing(ev.id)
    try {
      const res = await fetch(`/api/interview-events/${ev.id}/sync-google`, {
        method: "POST",
        credentials: "include",
      })
      const data = await res.json()
      if (res.ok) {
        // Refresh list and pull the updated event directly from server state
        const fresh = await fetchEvents()
        const refreshed = fresh.find(e => e.id === ev.id)
        setSelectedEvent(refreshed ?? (prev => prev ? { ...prev, googleCalendarEventId: data.googleCalendarEventId } : null) as any)
      } else {
        alert("Sync failed: " + (data.error || "Unknown error"))
      }
    } finally {
      setSyncing(null)
    }
  }

  async function handleGoogleRemove(ev: InterviewEvent) {
    if (!ev.id) return
    setSyncing(ev.id)
    try {
      const res = await fetch(`/api/interview-events/${ev.id}/sync-google`, {
        method: "DELETE",
        credentials: "include",
      })
      if (res.ok) {
        const fresh = await fetchEvents()
        const refreshed = fresh.find(e => e.id === ev.id)
        setSelectedEvent(refreshed ?? (prev => prev ? { ...prev, googleCalendarEventId: undefined } : null) as any)
      }
    } finally {
      setSyncing(null)
    }
  }

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  return (
    <div className="bg-slate-950 min-h-full">
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-50">Interview Calendar</h1>
            <p className="text-sm text-slate-400">Manage and sync your interview schedule</p>
          </div>
          <Button
            onClick={() => openCreateForm(today.getDate())}
            className="bg-teal-600 hover:bg-teal-700 text-white"
          >
            <Plus className="mr-2 size-4" />
            Add Interview
          </Button>
        </div>

        <div className="flex flex-col xl:flex-row gap-6">
          {/* Calendar Grid */}
          <div className="flex-1">
            <Card className="border-slate-700 bg-slate-800/40">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <Button variant="outline" size="sm" onClick={prevMonth}
                    className="border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700">
                    <ChevronLeft className="size-4" />
                  </Button>
                  <CardTitle className="text-slate-50 text-lg">
                    {MONTHS[month]} {year}
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={nextMonth}
                    className="border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700">
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Day headers */}
                <div className="grid grid-cols-7 mb-2">
                  {DAYS.map(d => (
                    <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2">{d}</div>
                  ))}
                </div>
                {/* Calendar cells */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} />
                    const ds = dateStr(day)
                    const dayEvents = eventsByDate[ds] || []
                    const isToday = ds === todayStr
                    return (
                      <div
                        key={ds}
                        onClick={() => openCreateForm(day)}
                        className={`min-h-[80px] rounded-lg p-1.5 cursor-pointer transition-all border
                          ${isToday
                            ? "border-teal-500 bg-teal-900/20"
                            : "border-slate-700 bg-slate-800/30 hover:border-slate-500 hover:bg-slate-700/30"
                          }`}
                      >
                        <div className={`text-xs font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full
                          ${isToday ? "bg-teal-500 text-white" : "text-slate-400"}`}>
                          {day}
                        </div>
                        <div className="space-y-0.5">
                          {dayEvents.slice(0, 2).map(ev => (
                            <div
                              key={ev.id}
                              onClick={e => { e.stopPropagation(); openEditForm(ev) }}
                              className={`text-xs px-1 py-0.5 rounded truncate cursor-pointer text-white
                                ${STATUS_COLORS[ev.status] || "bg-blue-500"}`}
                            >
                              {ev.company}
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-xs text-slate-500 px-1">+{dayEvents.length - 2} more</div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Legend */}
            <div className="flex gap-4 mt-4 flex-wrap">
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <div key={key} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${STATUS_COLORS[key]}`} />
                  <span className="text-xs text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming list sidebar */}
          <div className="xl:w-72">
            <Card className="border-slate-700 bg-slate-800/40">
              <CardHeader>
                <CardTitle className="text-slate-50 text-base flex items-center justify-between">
                  Upcoming Interviews
                  {!loading && (
                    <span className="text-xs font-normal text-slate-400">
                      {events.filter(e => e.status === "SCHEDULED" && e.interviewDate >= todayStr).length} scheduled
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <p className="text-slate-500 text-sm">Loading…</p>
                ) : events.filter(e => e.status === "SCHEDULED" && e.interviewDate >= todayStr)
                    .sort((a, b) => a.interviewDate.localeCompare(b.interviewDate))
                    .slice(0, 10)
                    .map(ev => (
                  <div
                    key={ev.id}
                    onClick={() => openEditForm(ev)}
                    className="p-3 rounded-lg bg-slate-700/40 border border-slate-700 cursor-pointer hover:border-teal-500/40 transition-all"
                  >
                    <p className="text-sm font-semibold text-slate-100">{ev.company}</p>
                    <p className="text-xs text-slate-400">{ev.role}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="size-3 text-teal-400" />
                      <span className="text-xs text-slate-400">{ev.interviewDate}</span>
                      {ev.interviewTime && (
                        <>
                          <Clock className="size-3 text-teal-400" />
                          <span className="text-xs text-slate-400">{ev.interviewTime}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <Badge className={`text-xs text-white border-0 ${STATUS_COLORS[ev.status]}`}>
                        {STATUS_LABELS[ev.status]}
                      </Badge>
                      {ev.googleCalendarEventId ? (
                        <span className="text-xs text-teal-400">📅 Synced</span>
                      ) : (
                        <button
                          onClick={e => { e.stopPropagation(); handleGoogleSync(ev) }}
                          disabled={syncing === ev.id}
                          className="text-xs text-slate-400 hover:text-teal-400 flex items-center gap-1 disabled:opacity-50"
                        >
                          {syncing === ev.id ? <RefreshCw className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
                          Sync
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {!loading && events.filter(e => e.status === "SCHEDULED" && e.interviewDate >= todayStr).length === 0 && (
                  <p className="text-slate-500 text-sm text-center py-4">No upcoming interviews</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modal Overlay */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={closeForm}>
          <div
            className="w-full max-w-lg bg-slate-900 rounded-xl border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
              <h2 className="text-lg font-bold text-slate-50">
                {selectedEvent ? "Edit Interview" : "Add Interview"}
              </h2>
              <button onClick={closeForm} className="text-slate-400 hover:text-white">
                <X className="size-5" />
              </button>
            </div>

            {/* Save message banner */}
            {saveMessage && (
              <div className={`mx-6 mt-4 px-4 py-2 rounded-lg text-sm font-medium
                ${saveMessage.type === "success"
                  ? "bg-green-900/40 border border-green-700 text-green-300"
                  : "bg-red-900/40 border border-red-700 text-red-300"}`}>
                {saveMessage.text}
              </div>
            )}

            {/* Form */}
            <div className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="Company *" error={errors.company}>
                  <input
                    value={form.company}
                    onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                    placeholder="e.g. Google"
                    className={inputClass(!!errors.company)}
                  />
                </Field>
                <Field label="Role *" error={errors.role}>
                  <input
                    value={form.role}
                    onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                    placeholder="e.g. SDE Intern"
                    className={inputClass(!!errors.role)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Date *" error={errors.interviewDate}>
                  <input
                    type="date"
                    value={form.interviewDate}
                    onChange={e => setForm(f => ({ ...f, interviewDate: e.target.value }))}
                    className={inputClass(!!errors.interviewDate)}
                  />
                </Field>
                <Field label="Time">
                  <input
                    type="time"
                    value={form.interviewTime}
                    onChange={e => setForm(f => ({ ...f, interviewTime: e.target.value }))}
                    className={inputClass(false)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Mode *" error={errors.mode}>
                  <select
                    value={form.mode}
                    onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}
                    className={inputClass(!!errors.mode)}
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </Field>
                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className={inputClass(false)}
                  >
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </Field>
              </div>

              {(form.mode === "Online" || form.mode === "Hybrid") && (
                <Field label={`Meeting Link${form.mode === "Online" ? " *" : ""}`} error={errors.meetingLink}>
                  <input
                    value={form.meetingLink || ""}
                    onChange={e => setForm(f => ({ ...f, meetingLink: e.target.value }))}
                    placeholder="https://meet.google.com/..."
                    className={inputClass(!!errors.meetingLink)}
                  />
                </Field>
              )}

              {(form.mode === "Offline" || form.mode === "Hybrid") && (
                <Field label={`Location${form.mode === "Offline" ? " *" : ""}`} error={errors.location}>
                  <input
                    value={form.location || ""}
                    onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    placeholder="Office address"
                    className={inputClass(!!errors.location)}
                  />
                </Field>
              )}

              <Field label="Notes">
                <textarea
                  value={form.notes || ""}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any additional notes..."
                  rows={3}
                  className={inputClass(false) + " resize-none"}
                />
              </Field>
            </div>

            {/* Google Calendar Sync section (only on edit) */}
            {selectedEvent?.id && (
              <div className="px-6 py-3 border-t border-slate-700 bg-slate-800/40">
                <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wide">Google Calendar</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {selectedEvent.googleCalendarEventId ? (
                      <>
                        <span className="text-xs text-teal-400 font-medium">✓ Synced</span>
                        <a
                          href="https://calendar.google.com/calendar/r"
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-slate-400 hover:text-teal-400 flex items-center gap-1"
                        >
                          <ExternalLink className="size-3" /> View
                        </a>
                      </>
                    ) : (
                      <span className="text-xs text-slate-500">Not synced</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={syncing === selectedEvent.id}
                      onClick={() => handleGoogleSync(selectedEvent)}
                      className="border-slate-600 text-slate-200 hover:bg-slate-700 text-xs h-7"
                    >
                      {syncing === selectedEvent.id ? (
                        <RefreshCw className="size-3 mr-1 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3 mr-1" />
                      )}
                      {selectedEvent.googleCalendarEventId ? "Re-sync" : "Sync to Google"}
                    </Button>
                    {selectedEvent.googleCalendarEventId && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={syncing === selectedEvent.id}
                        onClick={() => handleGoogleRemove(selectedEvent)}
                        className="border-red-700 text-red-400 hover:bg-red-900/30 text-xs h-7"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-700">
              <div>
                {selectedEvent && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(selectedEvent)}
                    className="border-red-700 text-red-400 hover:bg-red-900/30"
                  >
                    <Trash2 className="size-4 mr-1" /> Delete
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={closeForm}
                  className="border-slate-600 text-slate-300 hover:bg-slate-800">
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSave} disabled={saving}
                  className="bg-teal-600 hover:bg-teal-700 text-white">
                  {saving ? "Saving…" : selectedEvent ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function inputClass(hasError: boolean) {
  return `w-full px-3 py-2 rounded-lg bg-slate-800 border text-slate-50 text-sm placeholder-slate-500
    focus:outline-none focus:ring-1 ${hasError
      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
      : "border-slate-600 focus:border-teal-500 focus:ring-teal-500"}`
}
