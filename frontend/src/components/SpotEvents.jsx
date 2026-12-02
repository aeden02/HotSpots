import { useState } from 'react'
import { deleteEvent } from '../api/API'
import { formatEventWhen, upcomingEvents } from '../utils/events'
import AddEventDialog from './AddEventDialog'


// The event's creator or the spot's creator can delete an event (same rule as the backend).
export default function SpotEvents({ spot, user, onEventsChange }) {
    const [adding, setAdding] = useState(false)
    const [error, setError] = useState('')

    const allEvents = spot.events ?? []
    const upcoming = upcomingEvents(allEvents) // past events are hidden

    // is the signed-in user the one who posted this spot? (spots imported from OpenStreetMap any signed in user can add)
    const isSpotAuthor = Boolean(user && spot.createdBy && spot.createdBy === user._id)
    const canAdd = isSpotAuthor || Boolean(user && !spot.createdBy)
    const canDelete = (item) => user && (item.createdBy === user._id || isSpotAuthor)

    async function handleDelete(eventId) {
        setError('')
        try {
            await deleteEvent(spot.id, eventId)
            onEventsChange(allEvents.filter((item) => item._id !== eventId))
        } catch (err) {
            setError(err.response?.data?.error ?? "Couldn't delete this event. Please try again.")
        }
    }

    return (
        <section className="mt-6 w-full">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Upcoming events</h3>
                {canAdd && (
                    <button type="button" onClick={() => setAdding(true)}>+ Add an event</button>
                )}
            </div>

            {upcoming.length === 0 ? (
                <p className="text-sm text-text-muted">No upcoming events here.</p>
            ) : (
                <ul className="grid gap-2">
                    {upcoming.map((item) => (
                        <li key={item._id} className="flex items-start justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-black/5">
                            <div>
                                <p className="font-semibold">{item.title}</p>
                                <p className="text-sm text-primary">{formatEventWhen(item)}</p>
                                {item.description && <p className="text-sm text-text-muted">{item.description}</p>}
                            </div>
                            {canDelete(item) && (
                                <button type="button" onClick={() => handleDelete(item._id)} aria-label={`Delete ${item.title}`}>
                                    Delete
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {error && <p className="form-error">{error}</p>}

          
            {adding && (
                <AddEventDialog
                    spot={spot}
                    onAdded={(event) => onEventsChange([...allEvents, event])}
                    onClose={() => setAdding(false)}
                />
            )}
        </section>
    )
}