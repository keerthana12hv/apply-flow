import React, { useEffect, useState } from 'react';
import 'react-big-calendar/lib/css/react-big-calendar.css';

export default function CalendarPage() {
    const [events, setEvents] = useState<any[]>([]);

    useEffect(() => {
        // Fetch your clean, aggregated application data from the backend
        fetch('/api/applications')
            .then(res => res.json())
            .then(data => {
                // Filter only interviews and sort by date
                const interviews = data
                    .filter((app: any) => app.status === 'INTERVIEW' && app.applicationDate)
                    .sort((a: any, b: any) => new Date(a.applicationDate).getTime() - new Date(b.applicationDate).getTime());
                setEvents(interviews);
            });
    }, []);

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Upcoming Interviews</h1>
            <div className="grid gap-4">
                {events.map((event: any) => (
                    <div key={event.id} className="p-4 bg-gray-800 rounded-lg shadow-md border-l-4 border-blue-500">
                        <h2 className="text-xl font-semibold">{event.company}</h2>
                        <p>Role: {event.role}</p>
                        <p>Date: {event.applicationDate} | Time: {event.startTime || '10:00'}</p>
                    </div>
                ))}
                {events.length === 0 && <p>No upcoming interviews synced yet.</p>}
            </div>
        </div>
    );
}