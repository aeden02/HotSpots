# Itinerary — `/api/v1/itinerary`

| Method & path | Access | What it does |
|---|---|---|
| `POST /itinerary/build` | Anyone | Plans a one-day route through a city. |

Send `{ city, start, end, interests }`. `start` and `end` are 24-hour times like `"09:00"` and `"17:30"`, and `end` must be later than `start`. `interests` is an optional list of tags, like `["outdoors", "history"]`.

You get back a list of **stops**. Each stop has the spot, arrival and leaving times, minutes of travel from the previous stop, and a short reason it was picked. `source` is `"ai"` if the language model helped rank the spots, or `"rules"` if it didn't.

## Under the hood

The AI server:

1. **Decides how long each visit takes**, based on the spot's tags. For example, 45 minutes for food, 75 for outdoors and 90 for arts and culture. Hotels are skipped.
2. **Scores each spot.** A spot gets points for each of your interests it matches. Spots matching your interests are also sent to [Ollama](how-ai-works.md#kind-2-a-language-model-ollama), which picks up to 6 favorites, and those get a small bonus. If Ollama doesn't answer within 20 seconds, the plan is built without it.
3. **Estimates travel time** between spots from the straight-line distance on the map. It assumes roads are about 30% longer than a straight line, an average speed of 30 km/h, and 5 extra minutes for parking.
4. **Builds the route greedily.** From where you are, it repeatedly picks the next stop that gives the most points for the time it costs, counting the visit, the travel and any waiting. It stops when nothing else fits before your end time.
5. **Tries several starting points.** It runs step 4 starting from each of the 8 best spots and keeps whichever full route scores best overall.

The backend gives the AI server 22 seconds in total.
