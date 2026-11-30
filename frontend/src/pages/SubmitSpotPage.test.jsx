import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation, useParams } from 'react-router'
import { test, expect, vi, beforeEach } from 'vitest'
import SubmitSpotPage from './SubmitSpotPage'
import { createSpot, generateSpotTags, getSpotsByCity, rankSpots } from '../api/API'

// Fake API so tests don't need a running backend.
// By default: no similar spots, no tags, and posting works.
vi.mock('../api/API', () => ({
  createSpot: vi.fn(async () => ({ message: 'Spot created.', id: 'new-spot-abc123' })),
  generateSpotTags: vi.fn(async () => ({ tags: [] })),
  rankSpots: vi.fn(async () => []),
  getSpotsByCity: vi.fn(async () => []),
}))

//map isnt needed in tests. 
vi.mock('../components/MapPicker', () => ({ default: () => null }))

const member = { username: 'sam', city: 'Fort Smith' }

beforeEach(() => {
  vi.clearAllMocks()
})

// Stand-in for the spot page, so tests can see where the user was sent and with what message.
function SpotStub() {
  const { spotId } = useParams()
  const location = useLocation()
  return <p>{spotId}: {location.state?.message}</p>
}

function renderPage(user) {
  render(
    <MemoryRouter initialEntries={['/submit']}>
      <Routes>
        <Route path="/submit" element={<SubmitSpotPage user={user} />} />
        <Route path="/cities/:city/spots/:spotId" element={<SpotStub />} />
      </Routes>
    </MemoryRouter>
  )
}

function fillForm() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Fort Smith Coffee Co.' } })
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Quiet cafe for studying.' } })
  fireEvent.change(screen.getByLabelText('Address'), { target: { value: '100 Garrison Ave' } })
}

test('asks you to sign in when nobody is signed in', () => {
  renderPage(null)
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy()
})

test('shows a message when required fields are empty', async () => {
  renderPage(member)
  fireEvent.click(screen.getByRole('button', { name: 'Submit spot' }))
  expect(await screen.findByText(/fill in every required field/i)).toBeTruthy()
})

test('posts a new spot with AI tags and takes you to it', async () => {
  generateSpotTags.mockResolvedValueOnce({ tags: ['food-and-drink'] })
  renderPage(member)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Submit spot' }))

  expect(await screen.findByText('new-spot-abc123: Your spot is live!')).toBeTruthy()
  expect(createSpot).toHaveBeenCalledWith({
    title: 'Fort Smith Coffee Co.',
    description: 'Quiet cafe for studying.',
    address: '100 Garrison Ave',
    lat: undefined,
    lng: undefined,
    tags: ['food-and-drink'],
  })
})

test('asks first when a very similar spot already exists, then posts anyway', async () => {
  rankSpots.mockResolvedValueOnce([
    { id: 'coffee-co', title: 'Fort Smith Coffee Co', address: '100 Garrison Ave', score: 0.95 },
    { id: 'park', title: 'River Park', score: 0.2 },
  ])
  renderPage(member)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Submit spot' }))

  expect(await screen.findByText('Is your spot already here?')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Fort Smith Coffee Co' })).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'River Park' })).toBeNull() // low score: not a duplicate
  expect(createSpot).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'Post anyway' }))
  expect(await screen.findByText('new-spot-abc123: Your spot is live!')).toBeTruthy()
})

test('when AI search is down, still catches a spot with the exact same name', async () => {
  rankSpots.mockRejectedValueOnce({ response: { status: 503 } })
  getSpotsByCity.mockResolvedValueOnce([{ id: 'coffee-co', title: 'fort smith coffee co.' }])
  renderPage(member)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Submit spot' }))

  expect(await screen.findByText('Is your spot already here?')).toBeTruthy()
  expect(createSpot).not.toHaveBeenCalled()
})

test('still posts the spot without tags when AI tagging is down', async () => {
  generateSpotTags.mockRejectedValueOnce({ response: { status: 503 } })
  renderPage(member)
  fillForm()
  fireEvent.click(screen.getByRole('button', { name: 'Submit spot' }))

  expect(await screen.findByText('new-spot-abc123: Your spot is live!')).toBeTruthy()
  expect(createSpot).toHaveBeenCalledWith(expect.objectContaining({ tags: [] }))
})