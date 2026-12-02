import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import { test, expect, vi } from 'vitest'
import SpotListPage from './SpotListPage'
import SpotDetailModal from '../components/SpotDetailModal'
import { getSimilarSpots, getSpotsByCity } from '../api/API'

// Fake API: 15 spots, so there are 2 pages. Spots 1-5 are history, 6-15 are outdoors.
vi.mock('../api/API', () => {
  const spots = Array.from({ length: 15 }, (_, i) => ({
    id: `spot-${i + 1}`, title: `Spot ${i + 1}`, city: 'Fort Smith',
    description: 'A place.', tags: [i < 5 ? 'history' : 'outdoors'], banner: null,
  }))
  return {
    getSpotsByCity: vi.fn(async () => spots),
    getSpot: vi.fn(async (slug) => spots.find((s) => s.id === slug)),
    getSimilarSpots: vi.fn(async () => []), 
  }
})

//  stand in a fake scrollTo.
window.scrollTo = vi.fn()

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/cities/:city" element={<SpotListPage />}>
          <Route path="spots/:spotId" element={<SpotDetailModal />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

// spot card title = lvl 2 heading. 
const cardCount = () => screen.getAllByRole('heading', { level: 2 }).length

test('shows 12 spots per page and moves between pages', async () => {
  renderAt('/cities/Fort%20Smith')
  expect(await screen.findByText('Page 1 of 2')).toBeTruthy()
  expect(cardCount()).toBe(12)
  expect(screen.getByRole('button', { name: 'Prev' }).disabled).toBe(true)

  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(screen.getByText('Page 2 of 2')).toBeTruthy()
  expect(cardCount()).toBe(3)
  expect(screen.getByText('Spot 13')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Next' }).disabled).toBe(true)
})

test('reads the picked tag from the address', async () => {
  renderAt('/cities/Fort%20Smith?tag=history')
  expect(await screen.findByText('Spot 1')).toBeTruthy()
  expect(screen.queryByText('Spot 6')).toBeNull() // an outdoors spot
  expect(screen.getByRole('button', { name: 'History' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByText(/Page \d of/)).toBeNull() // 5 results fit on one page
})

test('picking a tag goes back to page 1', async () => {
  renderAt('/cities/Fort%20Smith?page=2')
  expect(await screen.findByText('Page 2 of 2')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'History' }))
  expect(screen.getByText('Spot 1')).toBeTruthy()
  expect(screen.queryByText(/Page \d of/)).toBeNull()
})

test("clicking a tag in a spot's pop-up opens the listings filtered by that tag", async () => {
  renderAt('/cities/Fort%20Smith/spots/spot-1')
  fireEvent.click(await screen.findByRole('link', { name: 'History' }))

  expect(screen.getByRole('button', { name: 'History' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByText('Spot 6')).toBeNull()
})

test('the pop-up shows similar spots from the AI', async () => {
  getSimilarSpots.mockResolvedValueOnce([
    { id: 'riverfront-trail', title: 'Riverfront Trail', city: 'Fort Smith', tags: ['outdoors'] },
  ])
  renderAt('/cities/Fort%20Smith/spots/spot-1')

  expect(await screen.findByText('Similar spots')).toBeTruthy()
  expect(screen.getByText('Riverfront Trail')).toBeTruthy()
  expect(getSimilarSpots).toHaveBeenCalledWith('spot-1')
})


test('the pop-up hides similar spots when the AI is down', async () => {
  getSimilarSpots.mockRejectedValueOnce({ response: { status: 503 } })
  renderAt('/cities/Fort%20Smith/spots/spot-1')

  await screen.findByRole('link', { name: 'History' }) // wait for the pop-up to load
  expect(screen.queryByText('Similar spots')).toBeNull()
})

test('shows upcoming events above the spots, and a badge on the spot card', async () => {
  getSpotsByCity.mockResolvedValueOnce([
    {
      id: 'park', title: 'River Park', city: 'Fort Smith', description: 'A park.', tags: [], banner: null,
      events: [
               { _id: 'e1', title: 'Old Market', start: '2000-01-01T15:00:00.000Z', end: '2000-01-01T18:00:00.000Z' },
               { _id: 'e2', title: 'Movie Night', start: '2099-07-05T01:00:00.000Z', end: '2099-07-05T03:00:00.000Z' },
      ],
    },
  ])
  renderAt('/cities/Fort%20Smith')

  expect(await screen.findByText('Upcoming events in Fort Smith')).toBeTruthy()
  expect(screen.getByText('Movie Night')).toBeTruthy()
  expect(screen.queryByText('Old Market')).toBeNull() // past events are hidden
  expect(screen.getByText('1 upcoming event')).toBeTruthy()
})


test('the events row is hidden when no spot has upcoming events', async () => {
  renderAt('/cities/Fort%20Smith')
  await screen.findByText('Page 1 of 2')
  expect(screen.queryByText(/Upcoming events in/)).toBeNull()
})

test('member-submitted spots are listed before OpenStreetMap spots', async () => {
  getSpotsByCity.mockResolvedValueOnce([
    { id: 'osm-1', title: 'Imported Park', city: 'Fort Smith', description: 'A park.', tags: [], banner: null, createdBy: null },
    { id: 'osm-2', title: 'Imported Museum', city: 'Fort Smith', description: 'A museum.', tags: [], banner: null, createdBy: null },
    { id: 'mine', title: 'Local Favorite', city: 'Fort Smith', description: 'A cafe.', tags: [], banner: null, createdBy: 'user-1' },
  ])
  renderAt('/cities/Fort%20Smith')

  await screen.findByText('Local Favorite')
  const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
  expect(titles).toEqual(['Local Favorite', 'Imported Park', 'Imported Museum'])
})