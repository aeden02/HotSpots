import { useEffect, useRef, useState } from 'react'
import { addEvent } from '../api/API'
import { toISO, todayString } from '../utils/events'

export default function AddEventDialog({ spot, onAdded, onClose }) {
    const dialogRef = useRef(null)
    const [title, setTitle] = useState('')
    const [date, setDate] = useState('')
    const [startTime, setStartTime] = useState('')
    const [endTime, setEndTime] = useState('')
    const [description, setDescription] = useState('')
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    // open the dialog when it first appears
    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog.open) dialog.showModal()
    }, [])

    async function handleSubmit(formEvent) {
        formEvent.preventDefault()
        setError('')
        if (!title.trim() || !date || !startTime || !endTime) {
            setError('Please give the event a title, date, start time, and end time.')
            return
        }
        // "HH:MM" strings sort like the times they stand for, so a plain <= works
        if (endTime <= startTime) {
            setError('The end time must be after the start time.')
            return
        }
        setSaving(true)
        try {
            // the backend wants full date-times; both times are on the picked date
            const { event } = await addEvent(spot.id, { title, description, start: toISO(date, startTime), end: toISO(date, endTime) })
            onAdded(event)
            onClose()
        } catch (err) {
            setError(err.response?.data?.error ?? "Couldn't add this event. Please try again.")
            setSaving(false)
        }
    }

  
    function handleBackdropClick(event) {
        if (event.target === dialogRef.current) onClose()
    }

   
    function handleDialogClose(event) {
        event.stopPropagation()
        onClose()
    }

    return (
        <dialog ref={dialogRef} className="modal" onClose={handleDialogClose} onClick={handleBackdropClick} aria-labelledby="add-event-heading">
            <div className="modal-content">
                <button type="button" className="modal-close" onClick={onClose} aria-label="Close">x</button>
                <h2 id="add-event-heading">Add an event at {spot.title}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <label htmlFor="event-title">Event</label>
                        <input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="form-row">
                        <label htmlFor="event-date">Date</label>
                        <input id="event-date" type="date" min={todayString()} value={date} onChange={(e) => setDate(e.target.value)} />
                    </div>
                    <div className="form-row">
                        <label htmlFor="event-start">Starts</label>
                        <input id="event-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                    </div>
                    <div className="form-row">
                        <label htmlFor="event-end">Ends</label>
                        <input id="event-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                    </div>
                    <div className="form-row">
                        <label htmlFor="event-description">Details</label>
                        <textarea id="event-description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>

                    {error && <p className="form-error">{error}</p>}

                    <div className="form-action flex justify-center gap-2">
                        <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save event'}</button>
                        <button type="button" onClick={onClose}
                            className="bg-white text-primary ring-1 ring-border hover:bg-primary-tint">
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </dialog>
    )
}