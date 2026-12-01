# Recommend — `/api/v1/recommend`

| Method & path | Access | What it does |
|---|---|---|
| `GET /recommend/similar/:slug` | Anyone | Spots in the same city that are similar to this one. |
| `GET /recommend/forYou` | Logged in | Spots in your home city you might like. |

Both return up to 5 full spots with a `score`, best first. The AI server has 10 seconds to answer.

## Similar spots

The backend gathers every **other** spot in the same city. It describes the current spot using its title, description and tags, then asks the AI server which of the others are closest.

## Recommended for you

The backend looks at the spots you've **bookmarked** and **recently viewed**. Their titles and descriptions together describe your taste, and their tags become your tag set. It then asks the AI server which spots in your home city match. Spots you've already bookmarked or viewed are left out, so you only see new ones.

If you haven't bookmarked or viewed anything yet, you get an empty list.

## Under the hood

The AI server scores each candidate spot two ways:

1. **Meaning:** how close the spot's text is to the description, using [word meanings](how-ai-works.md#kind-1-word-meanings-word2vec).
2. **Shared tags:** the share of tags the two have in common. For example, if together they use 4 different tags and 2 are shared, that's 0.5.

A spot is only considered if it **shares at least one tag** or scores **at least 0.45 on meaning**. Its final score is the meaning score plus 0.3 × the shared-tag share, so a matching tag gives a boost but meaning matters most. The top 5 are returned.
