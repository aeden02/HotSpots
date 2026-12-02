// US 11: helpers for spot events.
// Every event has a start and an end (ISO date-time strings from the backend, e.g. "2026-12-05T00:30:00.000Z").

export function eventStart(item) {
    return new Date(item.start)
}

export function eventEnd(item) {
    return new Date(item.end)
}

// Events that haven't ended yet (so one happening right now still shows), soonest first.
// Events saved before start/end existed are skipped.
export function upcomingEvents(events = [], now = new Date()) {
    return events
        .filter((item) => item.start && item.end && eventEnd(item) >= now)
        .sort((a, b) => eventStart(a) - eventStart(b))
}

// "Sat, Dec 5"
function formatDay(when) {
    return when.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

// "6:30 PM". Newer browsers and Node put a narrow no-break space before AM/PM; use a normal space instead.
function formatTime(when) {
    return when.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace('\u202f', ' ')
}


// If an event runs past midnight, the end gets its own day: "Sat, Dec 5 · 10:00 PM – Sun, Dec 6 · 1:00 AM"
export function formatEventWhen(item) {
    const start = eventStart(item)
    const end = eventEnd(item)
    const startText = `${formatDay(start)} · ${formatTime(start)}`
    if (formatDay(start) === formatDay(end)) return `${startText} – ${formatTime(end)}`
    return `${startText} – ${formatDay(end)} · ${formatTime(end)}`
}

// "1 upcoming event" / "3 upcoming events", or '' when there are none
export function upcomingLabel(events) {
    const count = upcomingEvents(events).length
    if (count === 0) return ''
    return `${count} upcoming event${count === 1 ? '' : 's'}`
}

// Today as "YYYY-MM-DD" in local time, so the date picker can't pick a day that has passed.
export function todayString(now = new Date()) {
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${now.getFullYear()}-${month}-${day}`
}

// Turn the form's local date ("2026-12-05") and time ("18:30") into the ISO string the backend wants.
export function toISO(date, time) {
    return new Date(`${date}T${time}`).toISOString()
}