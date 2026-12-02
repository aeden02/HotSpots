import { render, screen, fireEvent } from '@testing-library/react'
import { test, expect, vi, beforeEach } from 'vitest'
import SpotEvents from './SpotEvents'
import { addEvent, deleteEvent } from '../api/API'
import { toISO } from '../utils/events'

// Fake API: adding returns the new event the way the backend does, deleting just works.
vi.mock('../api/API', () => ({
  addEvent: vi.fn(async (slug, body) => ({ event: { _id: 'new-1', ...body, createdBy: 'me' } })),
  deleteEvent: vi.fn(async () => ({ message: 'Event deleted.' })),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

const me = { _id: 'me', username: 'sam' }          // posted this spot
const someoneElse = { _id: 'bob', username: 'bob' } // did not

// A spot posted by "me", with one past event and two upcoming ones, listed out of order on purpose.
const spot = {
  id: 'park', title: 'River Park', createdBy: 'me',
  events: [
    { _id: 'e1', title: 'Old Market', start: toISO('2000-01-01', '09:00'), end: toISO('2000-01-01', '12:00'), createdBy: 'me' },
    { _id: 'e2', title: 'Late Concert', start: toISO('2099-07-04', '20:00'), end: toISO('2099-07-04', '22:00'), createdBy: 'bob' },
    { _id: 'e3', title: 'Early Yoga', start: toISO('2099-07-04', '07:30'), end: toISO('2099-07-04', '08:30'), createdBy: 'me' },
  ],
}

function renderEvents(user, onEventsChange = vi.fn()) {
  render(<SpotEvents spot={spot} user={user} onEventsChange={onEventsChange} />)
  return onEventsChange
}

// open the dialog and fill it in
function fillForm({ title = 'Trivia Night', date = '2099-08-01', start = '18:30', end = '20:00' } = {}) {
  fireEvent.click(screen.getByRole('button', { name: '+ Add an event' }))
  fireEvent.change(screen.getByLabelText('Event'), { target: { value: title } })
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: date } })
  fireEvent.change(screen.getByLabelText('Starts'), { target: { value: start } })
  fireEvent.change(screen.getByLabelText('Ends'), { target: { value: end } })
}

test('shows only upcoming events, soonest first, with their date and times', () => {
  renderEvents(null)
  expect(screen.queryByText('Old Market')).toBeNull()
  const titles = screen.getAllByRole('listitem').map((li) => li.querySelector('p').textContent)
  expect(titles).toEqual(['Early Yoga', 'Late Concert'])
  expect(screen.getByText('Sat, Jul 4 · 7:30 AM – 8:30 AM')).toBeTruthy()
})

test('visitors see the events but no add button and no delete buttons', () => {
  renderEvents(null)
  expect(screen.queryByRole('button', { name: '+ Add an event' })).toBeNull()
  expect(screen.queryByRole('button', { name: /^Delete/ })).toBeNull()
})

test("a signed-in user who didn't post the spot gets no add button on it", () => {
  renderEvents(someoneElse)
  expect(screen.queryByRole('button', { name: '+ Add an event' })).toBeNull()
  // but can still delete the event they made
  expect(screen.getByRole('button', { name: 'Delete Late Concert' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Delete Early Yoga' })).toBeNull()
})

test('any signed-in user can add events to a spot from OpenStreetMap (no author)', () => {
  render(<SpotEvents spot={{ ...spot, createdBy: null }} user={someoneElse} onEventsChange={vi.fn()} />)
  expect(screen.getByRole('button', { name: '+ Add an event' })).toBeTruthy()
})

test('visitors get no add button on a spot from OpenStreetMap either', () => {
  render(<SpotEvents spot={{ ...spot, createdBy: null }} user={null} onEventsChange={vi.fn()} />)
  expect(screen.queryByRole('button', { name: '+ Add an event' })).toBeNull()
})

test("the spot's author can delete any event on it", () => {
  renderEvents(me)
  expect(screen.getByRole('button', { name: 'Delete Early Yoga' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Delete Late Concert' })).toBeTruthy()
})

test('the dialog opens from "+ Add an event" and Cancel closes it', () => {
  renderEvents(me)
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: '+ Add an event' }))
  expect(screen.getByRole('dialog', { name: 'Add an event at River Park' })).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('saving an event sends the date and times, passes the new list up, and closes the dialog', async () => {
  const onEventsChange = renderEvents(me)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }))

  await vi.waitFor(() => expect(onEventsChange).toHaveBeenCalled())
  expect(addEvent).toHaveBeenCalledWith('park', {
    title: 'Trivia Night', description: '', start: toISO('2099-08-01', '18:30'), end: toISO('2099-08-01', '20:00'),
  })
  expect(onEventsChange.mock.calls[0][0].map((item) => item._id)).toEqual(['e1', 'e2', 'e3', 'new-1'])
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('a missing field shows a message and sends nothing', () => {
  renderEvents(me)
  fireEvent.click(screen.getByRole('button', { name: '+ Add an event' }))
  fireEvent.change(screen.getByLabelText('Event'), { target: { value: 'Trivia Night' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }))

  expect(screen.getByText('Please give the event a title, date, start time, and end time.')).toBeTruthy()
  expect(addEvent).not.toHaveBeenCalled()
})

test('an end time before the start time shows a message and sends nothing', () => {
  renderEvents(me)
  fillForm({ start: '18:30', end: '17:00' })
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }))

  expect(screen.getByText('The end time must be after the start time.')).toBeTruthy()
  expect(addEvent).not.toHaveBeenCalled()
})

test("shows the backend's message when saving fails (like an overlapping event), and keeps the dialog open", async () => {
  addEvent.mockRejectedValueOnce({ response: { status: 409, data: { error: 'This spot already has an event during that time.' } } })
  renderEvents(me)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }))

  expect(await screen.findByText('This spot already has an event during that time.')).toBeTruthy()
  expect(screen.getByRole('dialog')).toBeTruthy()
})

test('deleting an event removes it from the list', async () => {
  const onEventsChange = renderEvents(me)
  fireEvent.click(screen.getByRole('button', { name: 'Delete Early Yoga' }))

  await vi.waitFor(() => expect(onEventsChange).toHaveBeenCalled())
  expect(deleteEvent).toHaveBeenCalledWith('park', 'e3')
  expect(onEventsChange.mock.calls[0][0].map((item) => item._id)).toEqual(['e1', 'e2'])
})