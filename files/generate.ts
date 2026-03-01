import type { APIRoute } from 'astro';

// ──────────────────────────────────────────────────────────────────────────────
// CHARACTER ARCHETYPES — Byzantine court titles with symbolic iconography
// ──────────────────────────────────────────────────────────────────────────────
const CHARACTERS = {
  imperator: {
    id: 'imperator',
    title: 'Imperator',
    subtitle: 'The Emperor',
    symbol: 'a crowned emperor holding a labarum staff and orb',
    virtues: 'sovereignty, command, divine authority',
    iconography: 'double-headed eagle halo, jeweled crown, imperial robes with loros',
    reverseSymbol: 'a cross potent on steps with IC XC NI KA inscription',
  },
  strategos: {
    id: 'strategos',
    title: 'Strategos',
    subtitle: 'The General',
    symbol: 'an armored general holding a spear and shield',
    virtues: 'strategy, valor, disciplined conquest',
    iconography: 'plumed helmet, scaled armor (klivanion), military saints flanking',
    reverseSymbol: 'crossed swords over a battle standard with a nimbus',
  },
  logothetes: {
    id: 'logothetes',
    title: 'Logothetes',
    subtitle: 'The Scholar',
    symbol: 'a robed scholar holding an open codex and quill',
    virtues: 'wisdom, knowledge, illuminated learning',
    iconography: 'academic vestments, scrolls at feet, celestial nimbus of stars',
    reverseSymbol: 'an open book with a radiant chi-rho monogram above it',
  },
  chrysourges: {
    id: 'chrysourges',
    title: 'Chrysourges',
    subtitle: 'The Goldsmith',
    symbol: 'a master craftsman holding a hammer and intricate artifact',
    virtues: 'mastery, precision, creative excellence',
    iconography: 'artisan apron over fine robes, tools of craft, forge fire nimbus',
    reverseSymbol: 'a radiant jeweled reliquary cross with gemstone inlays',
  },
  droungarios: {
    id: 'droungarios',
    title: 'Droungarios',
    subtitle: 'The Navigator',
    symbol: 'an admiral holding a map scroll and compass rose',
    virtues: 'exploration, discovery, courageous navigation',
    iconography: 'naval cloak over armor, sea waves at base, star compass nimbus',
    reverseSymbol: 'a Byzantine dromon ship under a guiding star constellation',
  },
} as const;

type CharacterId = keyof typeof CHARACTERS;

// ──────────────────────────────────────────────────────────────────────────────
// PROMPT BUILDER — constructs a layered, art-historically grounded prompt
// ──────────────────────────────────────────────────────────────────────────────
function buildCoinPrompt(
  taskTitle: string,
  taskDescription: string,
  characterId: CharacterId,
  difficulty: string,
  date: string
): string {
  const char = CHARACTERS[characterId];

  // Truncate descriptions to keep prompt focused
  const titleShort = taskTitle.slice(0, 60);
  const descShort = taskDescription.slice(0, 120);

  return `
Photorealistic macro photograph of an ancient Byzantine gold solidus coin, freshly minted, 
resting on dark aged velvet. The coin is a masterwork of 10th-century Constantinople imperial 
minting, struck in 24-karat hammered gold with deep relief engravings and subtle patina.

OBVERSE (front face):
Central figure: ${char.symbol}, depicted in full Byzantine hieratic style — 
flat frontal pose, rigid formalism, elongated proportions. 
Iconographic details: ${char.iconography}.
The figure radiates divine authority with a golden nimbus (halo) behind their head.
Above the figure in raised Greek letters: "+${char.title.toUpperCase()}+"
Below the figure in raised Latin: "${char.subtitle.toUpperCase()}"

INNER RING — achievement inscription:
Raised text following the coin's curve reads in Greek majuscules:
"${titleShort.toUpperCase()}"
This ring is separated from center by a fine beaded border (grenetis).

OUTER RING — contextual description:
Raised abbreviated Latin text curves around outer edge:
"${descShort.slice(0, 80).toUpperCase()}"
Separated by a second beaded grenetis border, then a smooth rim.

REVERSE (back face, partially visible at coin's edge, coin shown at slight 3/4 angle):
${char.reverseSymbol}.
Outer inscription: "DIFFICULTY:${difficulty.toUpperCase()} · ${date}"

PHYSICAL DETAILS:
- Coin diameter: ~20mm, realistic numismatic proportions
- Depth of relief: deeply struck, casting dramatic micro-shadows
- Gold color: warm antique gold (#C5A028) with lighter high-relief gleam (#F0D060) 
  and shadow recesses in dark amber (#6B4A00)
- Surface: slightly uneven hammered texture visible under magnification
- Lighting: dramatic raking light from upper-left to emphasize relief depth
- Background: dark burgundy aged velvet with faint textile weave texture

STYLE: ultra-detailed numismatic photography, macro lens, museum-quality coin documentation, 
Byzantine art historical accuracy, no modern elements, no photographic artifacts.
`.trim();
}

// ──────────────────────────────────────────────────────────────────────────────
// API ROUTE
// ──────────────────────────────────────────────────────────────────────────────
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const env = (locals as App.Locals).runtime.env;

    if (!env.AI) {
      return new Response(
        JSON.stringify({ error: 'AI binding not available. Ensure wrangler.toml has [ai] configured.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json() as {
      taskTitle?: string;
      taskDescription?: string;
      characterId?: string;
      difficulty?: string;
    };

    const { taskTitle, taskDescription, characterId, difficulty } = body;

    // Validation
    if (!taskTitle || !taskDescription || !characterId) {
      return new Response(
        JSON.stringify({ error: 'taskTitle, taskDescription, and characterId are required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!Object.keys(CHARACTERS).includes(characterId)) {
      return new Response(
        JSON.stringify({ error: `Invalid characterId. Choose from: ${Object.keys(CHARACTERS).join(', ')}` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    }).toUpperCase();

    const prompt = buildCoinPrompt(
      taskTitle,
      taskDescription,
      characterId as CharacterId,
      difficulty || 'standard',
      today
    );

    // Call Cloudflare Workers AI — Flux Schnell for fast quality generation
    const aiResponse = await env.AI.run(
      '@cf/black-forest-labs/flux-1-schnell' as Parameters<Ai['run']>[0],
      {
        prompt,
        num_steps: 8,  // Flux schnell works well at 4-8 steps
      } as unknown as Parameters<Ai['run']>[1]
    ) as ReadableStream | ArrayBuffer | { image: string };

    // Handle different response shapes from Workers AI
    let imageData: ArrayBuffer | ReadableStream;

    if (aiResponse instanceof ReadableStream) {
      imageData = aiResponse;
    } else if (aiResponse instanceof ArrayBuffer) {
      imageData = aiResponse;
    } else if (typeof aiResponse === 'object' && 'image' in aiResponse) {
      // Some models return base64 — decode it
      const base64 = (aiResponse as { image: string }).image;
      const binaryStr = atob(base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
      imageData = bytes.buffer;
    } else {
      throw new Error('Unexpected AI response format');
    }

    return new Response(imageData, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-store',
        'X-Character': characterId,
        'X-Task': encodeURIComponent(taskTitle),
      },
    });

  } catch (err) {
    console.error('[generate] Error:', err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

// Export characters for use on the frontend
export const GET: APIRoute = async () => {
  return new Response(
    JSON.stringify({ characters: CHARACTERS }),
    { headers: { 'Content-Type': 'application/json' } }
  );
};
