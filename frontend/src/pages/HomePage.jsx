import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { generateThemes, getCities, getRecommendedForYou, getSpotsByCity } from '../api/API'
import SpotsMap from '../components/SpotsMap'
import SpotImage from '../components/SpotImage'
import RecommendedSpots from '../components/RecommendedSpots'
import { tagLabel } from '../utils/tags'

export default function HomePage({ user, onCityChange }) {
  const [cities, setCities] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [selected, setSelected] = useState('')
  const [spots, setSpots] = useState([])
  const [themes, setThemes] = useState(null)
  const [themeSource, setThemeSource] = useState('')
  const [activeTheme, setActiveTheme] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [forYou, setForYou] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    getCities()
      .then((data) => {
        setCities(data)
        setSelected(data[0]?.name ?? '')
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  useEffect(() => {
    if (selected) onCityChange?.(selected)
  }, [selected, onCityChange])

  //load citys spots for map and list
  useEffect(() => {
    if (!selected) return
    let ignore = false
    getSpotsByCity(selected).then((data) => { if (!ignore) setSpots(data) })
                            .catch(() => { if (!ignore) setSpots([]) })
    return () => { ignore = true }
  }, [selected])

  //theme collections. ai can take up to a minute. 
  useEffect(() => {
    if (!selected) return
    let ignore = false
    generateThemes(selected).then((data) => { if (!ignore) { setThemes(data.themes); setThemeSource(data.source) } })
                            .catch(() => { if (!ignore) setThemes([]) })
    return () => { ignore = true }
  }, [selected])

  useEffect(() => {
    if (hoveredId) {
      document.getElementById(`spot-${hoveredId}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth'})
    }
  }, [hoveredId])

  useEffect(() => {
    if (!user) return
    let ignore = false
    getRecommendedForYou()
      .then((data) => { if (!ignore) setForYou(data.slice(0, 4)) })
      .catch(() => { if (!ignore) setForYou(null) })
    return () => { ignore = true }
  }, [user])
  
  function handleSubmit(event) {
    event.preventDefault()
    if (selected) navigate(`/cities/${encodeURIComponent(selected)}`)
  }

  //new city = new themes. clear old ones. 
  function pickCity(name){
    setSelected(name)
    setThemes(null)
    setActiveTheme(null)

  }

  if (status === 'loading') {
    return <p className="status">Loading cities…</p>
  }
  if (status === 'error') {
    return <p className="status error">Couldn't load cities. Please refresh to try again.</p>
  }
  if (cities.length === 0) {
    return <p className="status">No cities available yet.</p>
  }

  //back up themes = tag groups
  const shownThemes = (themes ?? []).filter((theme) => theme.name !== 'Untagged spots').slice(0,5)
  const themeName = (theme) => (themeSource === 'tags' ? tagLabel(theme.name) : theme.name)
  const themeDescription = (theme) =>
      themeSource === 'tags' ? `Spots tagged ${tagLabel(theme.name)}.` : theme.description 

  //when theme picked, map and list only show theme spots. 
  const shownSpots = activeTheme ? spots.filter((spot) => activeTheme.spotIds.includes(spot.id)) : spots 


  return (
    <section className="home flex-col gap-8">
      <div className="city-card">
        <h1>Find the spots locals love</h1>
        <p>Pick a city to start exploring.</p>

        <form onSubmit={handleSubmit} className="city-form">
         
          <label htmlFor="city">City</label>

          <select id="city" value={selected} onChange={(e) => pickCity(e.target.value)}>
            {cities.map((city) => (
              <option key={city._id} value={city.name}>{city.name}</option>
            ))}
         </select>
        
         <button type="submit">Explore</button>

       </form>
      </div>

      {user && forYou !== null && (
        forYou.length > 0 ? (
          <RecommendedSpots
            title="Recommended for you"
            spots={forYou}
            wide
            linkTo={(spot) => `/cities/${encodeURIComponent(spot.city)}/spots/${spot.id}`}
          />
        ) : (
          <p className="text-center text-sm text-text-muted">
            Bookmark or open a few spots, and we'll recommend more you might like.
          </p>
        )
      )}

      <div className="w-full">
        <h2 className="mb-3 text-center text-xl font-semibold">Ideas for your day</h2>
        {themes === null ? (
          <p className="text-sm text-center text-text-muted">Finding themes for {selected}... this can take up to a minute</p>
        ) : shownThemes.length === 0 ? (
          <p className="text-sm text-center text-text-muted">No themes for this city yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {shownThemes.map((theme) => {
              const on = activeTheme?.name === theme.name
              return(
                <button
                  key={theme.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActiveTheme(on ? null : theme)}
                  className={on
                      ? 'rounded-xl p-4 text-left'
                      : 'rounded-xl bg-white p-4 text-left text-text ring-1 ring-black/5 hover:bg-primary-tint'}
                >
                  <span className="block font-semibold">{themeName(theme)}</span>
                  <span className="mt-1 block text-sm opacity-80">{themeDescription(theme)}</span>
                  <span className="mt-2 block text-xs opacity-70">{theme.spotIds.length} spots</span>
                </button>
              )
            })}
          </div>
        )}
        {activeTheme && (
          <button type="button" onClick={() => setActiveTheme(null)}
           className="mt-3 bg-white text-primary ring-1 ring-border hover:bg-primary-tint">
            Show all spots
           </button>
        )}
      </div>

      <div className="grid w-full gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SpotsMap spots={shownSpots}  onHover={setHoveredId} />
        </div>

        <ul className="h-96 space-y-3 overflow-y-auto pr-1">
          {shownSpots.length === 0 && <li className="status">No spots in this city yet.</li>}
          {shownSpots.map((spot) => (
            <li key={spot.id} id={`spot-${spot.id}`}>
              <Link to={`/cities/${encodeURIComponent(spot.city)}/spots/${spot.id}`}
                className={`flex items-center gap-3 rounded-xl bg-white p-3 text-inherit no-underline shadow-sm ring-1 ring-black/5 hover:bg-primary-tint ${
                spot.id === hoveredId ? 'bg-primary-ting ring-2 ring-primary' : 'bg-white ring-1 ring-black/5'
                }`} 
              >
                <SpotImage spot={spot} className="h-14 w-14 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{spot.title}</p>
                  {spot.tags?.length > 0 && <p className="text-sm text-text-muted">{tagLabel(spot.tags[0])}</p>}
                </div>
              </Link>            
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}