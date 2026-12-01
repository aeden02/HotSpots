# How the AI features work

Five features use AI: search, tag suggestions, themes, the itinerary planner, and recommendations. The backend doesn't do any AI work itself. It hands the work to a **separate Python program** (the "AI server", in the `ai/` folder) and passes the answer back to the website.

```
Website  ──►  Backend (Express)  ──►  AI server (Python, port 8000)  ──►  Ollama (optional)
```

When you start the backend, it starts the AI server for you automatically. In Docker, the AI server runs in its own container instead, and the `AI_URL` setting tells the backend where to find it.

Every AI route follows the same pattern:

1. Check the request.
2. Load the relevant spots from the database.
3. Send only the fields the AI needs, like title, description and tags.
4. Wait for an answer, but only for a limited time.
5. Swap the IDs the AI returned for the full spot records, and drop any ID that doesn't match a real spot.
6. If the AI server is down or too slow, return `503`, so the website can show a fallback instead of hanging.

The AI server uses two different kinds of AI.

## Kind 1: Word meanings (Word2Vec)

Used by **[search](rank.md)**, **[tag suggestions](ai.md#tag-suggestions)** and **[recommendations](recommend.md)**. It's fast, taking well under a second, and runs entirely on the AI server.

The AI server loads **Word2Vec**, a model trained by Google on news articles. It gives every English word a list of 300 numbers, called a *vector*. Words with similar meanings get similar numbers, so "coffee" and "espresso" end up close together, while "coffee" and "bowling" are far apart.

To compare two pieces of text:

1. Remove filler words like "the" and "a".
2. Look up the vector for each remaining word, and **average them** into one vector that stands for the whole text.
3. Measure how closely the two averages point in the same direction. This is called *cosine similarity*. The result is a **score**, where higher means closer in meaning. In practice, a score around 0.45 or higher means a decent match.

This is why searching "somewhere to read" can find a library even though the word "library" isn't in the search.

## Kind 2: A language model (Ollama)

Used by **[themes](ai.md#themes)** and the **[itinerary planner](itinerary.md)**. It's slower, taking seconds to tens of seconds.

**Ollama** is a program that runs a small chatbot-style language model on the same computer (by default `qwen2.5:3b`). The AI server sends it the spots and an instruction, plus a strict description of the exact JSON shape the answer must have. That forces the model to answer in a form the code can read, instead of free text.

Language models can make things up, so the AI server **double-checks every answer**. It throws away spot IDs that don't exist, duplicates and empty results. If Ollama isn't running, is too slow, or gives a bad answer, both features fall back to a simpler rule-based result instead of failing.
