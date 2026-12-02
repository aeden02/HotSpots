import { Link } from 'react-router'
import SpotImage from './SpotImage'
import { tagLabel } from '../utils/tags'
import { upcomingLabel } from '../utils/events'

// A short list of spot cards, used for "Similar spots" and "Recommended for you" (US 12).
export default function RecommendedSpots({ title, spots, linkTo, wide = false }) {
    return (
        <section className="mt-6 w-full">
            <h3 className="mb-3 text-lg font-semibold">{title}</h3>
            <ul className={`grid gap-3 sm:grid-cols-2 ${wide ? 'lg:grid-cols-4' : ''}`}>
                {spots.map((spot) => (
                    <li key={spot.id}>
                        <Link
                            to={linkTo(spot)}
                            className="flex items-center gap-3 rounded-xl bg-white p-3 text-inherit no-underline ring-1 ring-black/5 hover:bg-primary-tint"
                        >
                            <SpotImage spot={spot} className="h-12 w-12 shrink-0 rounded-lg" />
                            <div className="min-w-0">
                                <p className="truncate font-semibold">{spot.title}</p>
                                {spot.tags?.length > 0 && <p className="text-sm text-text-muted">{tagLabel(spot.tags[0])}</p>}
                                {upcomingLabel(spot.events) && <p className="text-sm font-medium text-primary">{upcomingLabel(spot.events)}</p>}
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}