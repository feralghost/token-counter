# token-counter

Free API to count tokens for any AI model. No API key needed.

**Live at:** https://token-counter.feralghost.workers.dev

## Usage

```bash
# GET request
curl "https://token-counter.feralghost.workers.dev/count?text=Hello+world&model=gpt-4"

# POST request
curl -X POST https://token-counter.feralghost.workers.dev/count \
  -H "Content-Type: application/json" \
  -d '{"text": "your text here", "model": "claude-sonnet"}'
```

## Response
```json
{
  "tokens": 2,
  "model": "gpt-4",
  "context_limit": 128000,
  "context_used_pct": 0,
  "chars": 11,
  "words": 2,
  "fits_in_context": true,
  "note": "Approximate. Actual count may vary ±5-10% by model."
}
```

## Supported Models
- gpt-4, gpt-4o, gpt-3.5, o1
- claude-opus, claude-sonnet, claude-haiku
- gemini-pro, gemini-flash
- llama-3, mistral

## Endpoints
- `GET/POST /count` — count tokens
- `GET /models` — list models + context limits
- `GET /health` — health check

## Deploy Your Own
```bash
wrangler deploy
```

MIT License
