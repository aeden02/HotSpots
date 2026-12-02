import { test, expect } from 'vitest'
import { formatEventWhen, toISO, todayString, upcomingEvents, upcomingLabel } from './events'

// local times, written the same way the form builds them
const at = (date, time) => toISO(date, time)

const now = new Date('2026-12-01T12:00')
const events = [
  { _id: 'past', title: 'Last year', start: at('2025-12-01', '10:00'), end: at('2025-12-01', '11:00') },
  { _id: 'ended-this-morning', title: 'This morning', start: at('2026-12-01', '09:00'), end: at('2026-12-01', '10:00') },
  { _id: 'happening-now', title: 'Lunch market', start: at('2026-12-01', '11:00'), end: at('2026-12-01', '14:00') },
  { _id: 'later', title: 'Next week', start: at('2026-12-08', '18:00'), end: at('2026-12-08', '20:00') },
  { _id: 'soon', title: 'Tonight', start: at('2026-12-01', '19:30'), end: at('2026-12-01', '21:00') },
  { _id: 'old', title: 'Saved before start/end existed' },
]

test('upcomingEvents hides ended and undated events, keeps ones happening now, soonest first', () => {
  expect(upcomingEvents(events, now).map((item) => item._id)).toEqual(['happening-now', 'soon', 'later'])
})

test('upcomingEvents works when a spot has no events field', () => {
  expect(upcomingEvents(undefined, now)).toEqual([])
})

test('formatEventWhen shows the day with the start and end times', () => {
  expect(formatEventWhen({ start: at('2099-07-04', '19:30'), end: at('2099-07-04', '21:00') })).toBe('Sat, Jul 4 · 7:30 PM – 9:00 PM')
})

test('formatEventWhen gives the end its own day when an event runs past midnight', () => {
  expect(formatEventWhen({ start: at('2099-07-04', '22:00'), end: at('2099-07-05', '01:00') }))
    .toBe('Sat, Jul 4 · 10:00 PM – Sun, Jul 5 · 1:00 AM')
})

test('toISO turns a local date and time into the same moment as an ISO string', () => {
  expect(new Date(toISO('2026-12-05', '18:30')).getTime()).toBe(new Date('2026-12-05T18:30').getTime())
  expect(toISO('2026-12-05', '18:30')).toMatch(/Z$/)
})

test('upcomingLabel counts only upcoming events', () => {
  expect(upcomingLabel([{ start: at('2099-01-01', '10:00'), end: at('2099-01-01', '11:00') }])).toBe('1 upcoming event')
  expect(upcomingLabel([
    { start: at('2099-01-01', '10:00'), end: at('2099-01-01', '11:00') },
    { start: at('2099-01-02', '10:00'), end: at('2099-01-02', '11:00') },
  ])).toBe('2 upcoming events')
  expect(upcomingLabel([{ start: at('2000-01-01', '10:00'), end: at('2000-01-01', '11:00') }])).toBe('')
})

test('todayString gives the local date as YYYY-MM-DD', () => {
  expect(todayString(new Date('2026-03-05T23:30'))).toBe('2026-03-05')
})