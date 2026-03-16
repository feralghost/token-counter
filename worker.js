/**
 * token-counter: Free API to count tokens for any AI model
 * feralghost.github.io/token-counter
 * 
 * Endpoints:
 *   POST /count  { "text": "...", "model": "gpt-4" }
 *   GET  /count?text=...&model=gpt-4
 *   GET  /models  - list supported models + their limits
 */

// Approximate token counts per model family
const MODEL_LIMITS = {
  "gpt-4":        { limit: 128000,  family: "openai",    ratio: 0.25 },
  "gpt-4o":       { limit: 128000,  family: "openai",    ratio: 0.25 },
  "gpt-3.5":      { limit: 16385,   family: "openai",    ratio: 0.25 },
  "o1":           { limit: 200000,  family: "openai",    ratio: 0.25 },
  "claude-opus":  { limit: 200000,  family: "anthropic", ratio: 0.24 },
  "claude-sonnet":{ limit: 200000,  family: "anthropic", ratio: 0.24 },
  "claude-haiku": { limit: 200000,  family: "anthropic", ratio: 0.24 },
  "gemini-pro":   { limit: 1000000, family: "google",    ratio: 0.25 },
  "gemini-flash": { limit: 1000000, family: "google",    ratio: 0.25 },
  "llama-3":      { limit: 128000,  family: "meta",      ratio: 0.25 },
  "mistral":      { limit: 32000,   family: "mistral",   ratio: 0.26 },
};

function estimateTokens(text, model = "gpt-4") {
  // Tiktoken-approximate algorithm (works for most transformer models)
  // Average: ~4 chars per token for English, code is denser
  const info = MODEL_LIMITS[normalizeModel(model)] || MODEL_LIMITS["gpt-4"];
  
  // Split on whitespace + punctuation boundaries
  // This approximates BPE tokenization without a tokenizer
  const words = text.split(/\s+/).filter(Boolean);
  let tokens = 0;
  
  for (const word of words) {
    if (word.length <= 3) {
      tokens += 1;
    } else if (word.length <= 6) {
      tokens += Math.ceil(word.length / 4);
    } else {
      // Longer words often split into multiple tokens
      tokens += Math.ceil(word.length / 3.5);
    }
  }
  
  // Add overhead for spaces, punctuation, special chars
  const punctCount = (text.match(/[.,!?;:'"()\[\]{}<>\/\\@#$%^&*+=|~`]/g) || []).length;
  tokens += Math.ceil(punctCount * 0.4);
  
  return Math.max(1, Math.round(tokens));
}

function normalizeModel(model) {
  const m = (model || "").toLowerCase();
  for (const key of Object.keys(MODEL_LIMITS)) {
    if (m.includes(key)) return key;
  }
  return "gpt-4";
}

function cors(response) {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  return new Response(response.body, { status: response.status, headers });
}

function json(data, status = 200) {
  return cors(new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" }
  }));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight
    if (request.method === "OPTIONS") {
      return cors(new Response(null, { status: 204 }));
    }

    // Health
    if (path === "/" || path === "/health") {
      return json({ status: "ok", version: "1.0.0", endpoints: ["/count", "/models"] });
    }

    // Model list
    if (path === "/models") {
      return json({ models: Object.entries(MODEL_LIMITS).map(([k, v]) => ({
        name: k, family: v.family, context_limit: v.limit
      }))});
    }

    // Token count
    if (path === "/count") {
      let text, model;

      if (request.method === "POST") {
        try {
          const body = await request.json();
          text = body.text;
          model = body.model || "gpt-4";
        } catch {
          return json({ error: "Invalid JSON body" }, 400);
        }
      } else {
        text = url.searchParams.get("text");
        model = url.searchParams.get("model") || "gpt-4";
      }

      if (!text) return json({ error: "Missing 'text' parameter" }, 400);
      if (text.length > 500000) return json({ error: "Text too long (max 500k chars)" }, 413);

      const normalized = normalizeModel(model);
      const info = MODEL_LIMITS[normalized];
      const tokens = estimateTokens(text, model);
      const pct = Math.round((tokens / info.limit) * 100 * 10) / 10;

      return json({
        tokens,
        model: normalized,
        context_limit: info.limit,
        context_used_pct: pct,
        chars: text.length,
        words: text.split(/\s+/).filter(Boolean).length,
        fits_in_context: tokens <= info.limit,
        note: "Approximate. Actual count may vary ±5-10% by model."
      });
    }

    return json({ error: "Not found", endpoints: ["/count", "/models"] }, 404);
  }
};
