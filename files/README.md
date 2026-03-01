# ΧΡΥΣΟΒΟΥΛΛΟΝ — The Reward Forge

A Byzantine-style reward badge generator. Complete a task, choose your archetype,
and strike your achievement into an AI-generated gold solidus coin.

---

## Stack

| Layer       | Technology                                      |
|-------------|--------------------------------------------------|
| Framework   | Astro 4 (`output: server`)                       |
| Runtime     | Cloudflare Workers (via `@astrojs/cloudflare`)   |
| AI Model    | Cloudflare Workers AI — `flux-1-schnell`         |
| Frontend    | Plain HTML + Vanilla JS (no framework)           |
| Styling     | Pure CSS (custom properties, no Tailwind)        |

---

## Project Structure

```
rewards-app/
├── astro.config.mjs        — Astro + Cloudflare adapter config
├── wrangler.toml           — Workers binding declarations
├── tsconfig.json
└── src/
    ├── env.d.ts            — Cloudflare AI type declarations
    └── pages/
        ├── index.astro     — UI: Byzantine reward form
        └── api/
            └── generate.ts — POST: prompt builder + Workers AI call
                              GET:  returns character definitions (JSON)
```

---

## Local Development

```bash
npm install

# Start dev server with Workers AI proxied via wrangler
npm run dev
```

> The `platformProxy: { enabled: true }` in `astro.config.mjs` means `env.AI`
> is available locally via `wrangler` — you must be logged in:
> `npx wrangler login`

---

## Deploy

```bash
npm run build
npx wrangler pages deploy ./dist
```

The `[ai]` binding in `wrangler.toml` is automatically provisioned for
Cloudflare Pages projects — no additional setup required in the dashboard.

---

## The Five Archetypes

| ID            | Title       | Domain                              |
|---------------|-------------|--------------------------------------|
| `imperator`   | Imperator   | Leadership, command, governance      |
| `strategos`   | Strategos   | Strategy, planning, competition      |
| `logothetes`  | Logothetes  | Research, learning, scholarship      |
| `chrysourges` | Chrysourges | Craft, creation, technical mastery   |
| `droungarios` | Droungarios | Exploration, discovery, navigation   |

---

## How the Prompt Engine Works

Each badge generation builds a structured prompt in `generate.ts` that specifies:

1. **Physical medium** — macro photograph of a hammered gold solidus
2. **Obverse** — archetype figure, iconography, Byzantine hieratic style
3. **Inner inscription ring** — the task title in Greek majuscules
4. **Outer inscription ring** — truncated task description in Latin capitals
5. **Reverse** — character-specific reverse symbol + difficulty + date
6. **Lighting & texture** — raking light, warm antique gold tones, velvet background

The prompt is layered like the coin itself: centre → rings → rim → reverse.

---

## API Reference

### `POST /api/generate`

**Body (JSON):**
```json
{
  "taskTitle": "Completed the Quarterly Campaign",
  "taskDescription": "Planned and executed a full Q3 marketing strategy...",
  "characterId": "strategos",
  "difficulty": "master"
}
```

**Response:** `image/png` binary stream (the generated coin)

**Headers returned:**
- `X-Character` — selected archetype ID
- `X-Task` — URL-encoded task title

---

### `GET /api/generate`

Returns the full character definitions object as JSON — useful for building
dynamic character selectors or mobile clients.

---

## Customisation Notes

- **Swap the AI model** in `generate.ts` — replace `@cf/black-forest-labs/flux-1-schnell`
  with `@cf/stabilityai/stable-diffusion-xl-base-1.0` for different aesthetics
- **Add KV storage** — uncomment the `kv_namespaces` block in `wrangler.toml` and
  store generated coins indexed by user/task for a gallery view
- **Extend character archetypes** — the `CHARACTERS` object in `generate.ts` is the
  single source of truth; add entries there and matching cards in `index.astro`
