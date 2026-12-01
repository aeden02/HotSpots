import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { test, expect, vi, beforeEach } from 'vitest'
import HomePage from './HomePage'
import { generateThemes, getRecommendedForYou } from '../api/API'

// Fake API: one city with three spots, and the AI makes two themes unless a test says otherwise.
vi.mock('../api/API', () => ({
  getCities: vi.fn(async () => [{ _id: '1', name: 'Fort Smith' }]),
  getSpotsByCity: vi.fn(async () => [
    { id: 'museum', title: 'History Museum', city: 'Fort Smith', tags: ['history'] },
    { id: 'cafe', title: 'Corner Cafe', city: 'Fort Smith', tags: ['food-and-drink'] },
    { id: 'park', title: 'River Park', city: 'Fort Smith', tags: ['outdoors'] },
  ]),
  generateThemes: vi.fn(async () => ({
    source: 'ai',
    themes: [
      { name: 'Coffee and History', description: 'A slow morning downtown.', spotIds: ['museum', 'cafe'] },
      { name: 'Fresh Air', description: 'Get outside.', spotIds: ['park'] },
    ],
  })),
  getRecommendedForYou: vi.fn(async () => []), 
}))

// Leaflet can't draw a real map in the test browser, so stand in fake map that says how many pins it got.
vi.mock('../components/SpotsMap', () => ({ 
    default: ({ spots, onHover }) =>(
        <div>
            <p>{spots.length} pins</p> 
            <button type="button" onMouseOver={() => onHover('cafe')}>pin cafe</button>
        </div>
    ), 
 }))


Element.prototype.scrollIntoView = vi.fn()


beforeEach(() => {
  vi.clearAllMocks()
})

function renderHome(user) {
  render(<MemoryRouter><HomePage user={ user } /></MemoryRouter>)
}

test('shows the themes the AI made for the city', async () => {
  renderHome()
  expect(await screen.findByText('Coffee and History')).toBeTruthy()
  expect(screen.getByText('A slow morning downtown.')).toBeTruthy()
  expect(screen.getByText('2 spots')).toBeTruthy()
  expect(generateThemes).toHaveBeenCalledWith('Fort Smith')
})

test('clicking a theme shows only its spots, and Show all spots brings them back', async () => {
  renderHome()
  fireEvent.click(await screen.findByRole('button', { name: /Coffee and History/ }))

  expect(screen.getByText('2 pins')).toBeTruthy()
  expect(screen.getByText('Corner Cafe')).toBeTruthy()
  expect(screen.queryByText('River Park')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Show all spots' }))
  expect(screen.getByText('3 pins')).toBeTruthy()
  expect(screen.getByText('River Park')).toBeTruthy()
})

test('backup tag themes get readable names, and untagged spots are skipped', async () => {
  generateThemes.mockResolvedValueOnce({
    source: 'tags',
    themes: [
      { name: 'food-and-drink', description: 'Explore spots tagged food-and-drink.', spotIds: ['cafe'] },
      { name: 'Untagged spots', description: 'Explore spots without tags.', spotIds: ['park'] },
    ],
  })
  renderHome()

  expect(await screen.findByRole('button', { name: /^Food & drink/ })).toBeTruthy()
  expect(screen.getByText('Spots tagged Food & drink.')).toBeTruthy()
  expect(screen.queryByText('Untagged spots')).toBeNull()
})

test('when themes fail, says so and still shows the spots', async () => {
  generateThemes.mockRejectedValueOnce({ response: { status: 503 } })
  renderHome()

  expect(await screen.findByText('No themes for this city yet.')).toBeTruthy()
  expect(screen.getByText('History Museum')).toBeTruthy()
})

test('hovering a pin highlights its spot in the list and scrolls to it', async () => {
  renderHome()
  await screen.findByText('Corner Cafe')

  fireEvent.mouseOver(screen.getByRole('button', { name: 'pin cafe' }))

  expect(screen.getByText('Corner Cafe').closest('a').className).toContain('ring-primary')
  expect(screen.getByText('History Museum').closest('a').className).not.toContain('ring-primary')
  expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
})

const member =  { username: 'demo', city: 'Fort Smith' }

test('a signed-in user sees spots recommended for them', async () => {
  getRecommendedForYou.mockResolvedValueOnce([
    { id: 'trail', title: 'Riverfront Trail', city: 'Fort Smith', tags: ['outdoors'] },
  ])
  renderHome(member)

  expect(await screen.findByText('Recommended for you')).toBeTruthy()
  expect(screen.getByText('Riverfront Trail').closest('a').getAttribute('href'))
    .toBe('/cities/Fort%20Smith/spots/trail')
})


test('a new user with no history sees a hint instead', async () => {
  renderHome(member) // the fake API returns [] by default

  expect(await screen.findByText(/Bookmark or open a few spots/)).toBeTruthy()
  expect(screen.queryByText('Recommended for you')).toBeNull()
})


test('visitors do not get recommendations', async () => {
  renderHome()
  await screen.findByText('Corner Cafe') // wait for the page to load

  expect(screen.queryByText('Recommended for you')).toBeNull()
  expect(getRecommendedForYou).not.toHaveBeenCalled()
})