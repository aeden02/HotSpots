# AI — `/api/v1/ai`

| Method & path | Access | What it does |
|---|---|---|
| `POST /ai/tags` | Anyone | Suggests tags for a new spot. Send `{ title, description }`; at least one is needed. |
| `POST /ai/themes` | Anyone | Groups a city's spots into 5 themed collections. Send `{ city }`. |

## Tag suggestions

Returns `{ "tags": [...] }` with up to 3 tags. The AI server has 10 seconds to answer.

**Under the hood:** each of the 12 allowed tags, like `outdoors`, `nightlife` and `history`, has a short written description. The AI server compares the spot's title and description to each tag description using [word meanings](how-ai-works.md#kind-1-word-meanings-word2vec). A tag is suggested only if its score is **at least 0.425** and **at least 60% of the best tag's score**. That way a spot gets one strong tag rather than three weak ones.

## Themes

Returns 5 themed collections, each with a name, a short description and the IDs of the spots in it:

```json
{
  "source": "ai",
  "themes": [
    { "name": "Rainy Day Escapes", "description": "...", "spotIds": ["library-k3x9qa", "..."] }
  ]
}
```

**Under the hood:** the AI server sends the city's spots to [Ollama](how-ai-works.md#kind-2-a-language-model-ollama) and asks for 5 themed collections with original names. It checks the answer: every spot ID must be real, each theme needs at least one spot, and no two themes can share a name.

- If exactly 5 good themes survive, `source` is `"ai"`.
- Otherwise `source` is `"tags"`, and the result is simply **one group per tag**, plus an "Untagged spots" group if needed.

The AI server has up to 65 seconds to answer, because the language model can be slow.
