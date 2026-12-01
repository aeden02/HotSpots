import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { createSpot, generateSpotTags, getSpotsByCity, rankSpots } from '../api/API'
import MapPicker from '../components/MapPicker'



const DUPLICATE_SCORE = 0.85

// Find spots in the city that look like one being submitted. 
//Uses AI search; if AI down, use exact name match. 
async function findPossibleDuplicates({ title, description, city }){
    try{
        const ranked = await rankSpots({ query: `${title} ${description}`, city })
        return ranked.filter((spot) => spot.score >= DUPLICATE_SCORE).slice(0,3)
    } catch{
        const spots = await getSpotsByCity(city).catch(() => [])
        return spots.filter((spot) => spot.title.trim().toLowerCase() === title.trim().toLowerCase())
    }
}

export default function SubmitSpotPage({ user }){
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [address, setAddress] = useState('')
    const [location, setLocation] = useState(null)
    const [showMap, setShowMap] = useState(false)
    const [error, setError] = useState('')
    const [duplicates, setDuplicates] = useState(null) //null = none to ask about
    const [submitting, setSubmitting] = useState(false)
    const navigate = useNavigate()

    async function handleSubmit(event){
        event.preventDefault()
        setError('')

        if(!title || !description || !address) {
            setError('Please fill in every required field.')
            return
        }

        setSubmitting(true)
        try{
            //look for spots that already exisit
            const matches = await findPossibleDuplicates({ title, description, city: user.city })
            if (matches.length > 0){
                setDuplicates(matches)
                return
            }
            await postSpot()
        } catch (err) {
            setError(err.response?.data?.error ?? 'Something went wrong. Please try again.')
        } finally{
            setSubmitting(false)
        }
    }

    //user saw the look-alike spots and still wants to post 
    async function handlePostAnyway(){
        setError('')
        setSubmitting(true)
        try{
            await postSpot()
        } catch (err) {
            setError(err.response?.data?.error ?? 'Something went wrong. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    async function postSpot(){
        const tags = await generateSpotTags({ title, description }).then((res) => res.tags)
                                                                   .catch(() => []) //ai is down, just post w/o tags. 
        const { id } = await createSpot({ title, description, address, lat: location?.lat, lng: location?.lng, tags })
        navigate(`/cities/${encodeURIComponent(user.city)}/spots/${id}`, { state: { message: 'Your spot is live!' }})
    }

    function handlePick(place){
        setAddress(place.address)
        setLocation({ lat: place.lat, lng: place.lng })
        setShowMap(false)
    }

    //only signed in users can submit spots
    if(!user){
        return(
            <section className="home">
                <div className="city-card">
                    <h1>Submit a spot</h1>
                    <p>Please <Link to="/login">Sign in</Link> to submit a spot.</p>
                </div>
            </section>
        )
    }

    return(
        <section className="home">
            <div className="city-card">
                <h1>Submit a spot!</h1>
                <p>Share a place in {user.city} that visitors should know about.</p>

                <form onSubmit={handleSubmit} className="city-form">
                    <div className="form-row">
                        <label htmlFor="title">Name</label>
                        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>

                    <div className="form-row">
                        <label htmlFor="description">Description</label>
                        <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>

                     <div className="form-row">
                        <label htmlFor="address">Address</label>
                        <div className="address-field"> {/* NEW: input + icon share one grid column */}
                            <input id="address" value={address} onChange={(e) => { setAddress(e.target.value); setLocation(null) }} />
                            <button type="button" className="icon-button" onClick={() => setShowMap(true)} aria-label="Pick on map" title="Pick on map">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                                    <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
                                </svg>
                            </button>
                        </div> {/* closes address-field: easy to forget */}
                    </div>


                    <p>Tags are added automatically from your description. </p>
                    

                    

                    {error && <p className="form-error">{error}</p>}

                    {duplicates ? (
                        <div className="rounded-lg bg-primary-tint p-4 text-left">
                            <p className="font-semibold">Is your spot already here?</p>
                            <ul className="my-2 list-disc pl-5">
                                {duplicates.map((spot) => (
                                    <li key={spot.id}>
                                        <Link to={`/cities/${encodeURIComponent(user.city)}/spots/${spot.id}`} target="_blank">
                                            {spot.title}</Link>
                                        {spot.address && <span className="text-sm text-text-muted"> – {spot.address}</span>}
                                    </li>
                                ))}
                            </ul>
                            <div className="flex gap-2">
                                <button type="button" onClick={handlePostAnyway} disabled={submitting}>Post anyway</button>
                                <button type="button" onClick={() => setDuplicates(null)}
                                    className="bg-white text-primary ring-1 ring-border hover:bg-primary-tint">
                                    Edit my spot
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="form-action">
                            <button type="submit" disabled={submitting}>{submitting ? 'Checking...' : 'Submit spot'}</button>
                        </div>
                    )}
                </form>

                {showMap && <MapPicker onPick={handlePick} onClose={() => setShowMap(false)} />}
            </div>
        </section>
    )
}