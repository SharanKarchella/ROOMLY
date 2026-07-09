export interface StyleDefinition {
  slug: string;
  name: string;
  category: string;
  description: string;
  promptTemplate: string;
  negativePrompt: string;
  accentColor: string;
}

export interface RoomTypeDefinition {
  slug: string;
  name: string;
  icon: string;
}

export const STYLES: StyleDefinition[] = [
  {
    slug: 'modern',
    name: 'Modern',
    category: 'Contemporary',
    description: 'Clean lines, neutral tones, minimal clutter',
    promptTemplate:
      'Transform this room into a modern contemporary style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply clean lines, neutral palette of whites, grays, and beige, sleek low-profile furniture, hidden storage, statement lighting, and minimal decor. The room should feel airy, sophisticated, and uncluttered.',
    negativePrompt:
      'ornate, decorative trim, heavy drapes, antique furniture, cluttered, busy patterns, dark walls, low ceilings',
    accentColor: '#6B7280',
  },
  {
    slug: 'scandinavian',
    name: 'Scandinavian',
    category: 'Contemporary',
    description: 'Warm whites, natural wood, cozy textures',
    promptTemplate:
      'Transform this room into a Scandinavian hygge style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply a warm white and light beige palette, pale natural wood furniture with tapered legs, soft wool throws and knit cushions, minimal but warm lighting, potted greenery, and functional simple decor. The room should feel cozy, warm, and inviting.',
    negativePrompt:
      'dark colors, heavy ornate furniture, loud patterns, maximalist, cold industrial, chrome, overly minimal',
    accentColor: '#D4A574',
  },
  {
    slug: 'minimalist',
    name: 'Minimalist',
    category: 'Contemporary',
    description: 'Pure, uncluttered, intentional',
    promptTemplate:
      'Transform this room into a pure minimalist style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply an all-white or monochromatic palette, only essential furniture pieces, maximum negative space, hidden storage, no decorative accessories except one focal element, and simple recessed lighting. Every object serves a purpose. The room should feel zen, serene, and spacious.',
    negativePrompt:
      'clutter, decorations, patterns, multiple colors, ornate details, plants, rugs, art on walls, busy textures',
    accentColor: '#E5E7EB',
  },
  {
    slug: 'industrial',
    name: 'Industrial',
    category: 'Bold',
    description: 'Exposed brick, raw metals, urban edge',
    promptTemplate:
      'Transform this room into an industrial loft style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply exposed brick or concrete walls, dark metal pipe shelving, raw wood and steel furniture, Edison bulb pendant lights, concrete floors or dark wood planks, leather accents, and vintage industrial details. The room should feel urban, raw, and characterful.',
    negativePrompt:
      'pastel colors, floral patterns, delicate furniture, carpets, ornate details, white walls, clean modern lines',
    accentColor: '#374151',
  },
  {
    slug: 'japandi',
    name: 'Japandi',
    category: 'Contemporary',
    description: 'Japanese-Scandinavian blend, warm and zen',
    promptTemplate:
      'Transform this room into a Japandi style — a fusion of Japanese minimalism and Scandinavian warmth. Keep the exact room structure, walls, windows, doors, and floor layout. Apply a warm earthy palette of clay, sage, warm wood tones and charcoal, low-profile natural wood furniture with clean lines, wabi-sabi textures like handmade ceramics and linen, restrained greenery, and soft diffused lighting. The room should feel grounded, calm, and artisanal.',
    negativePrompt:
      'bright colors, ornate details, maximalist, plastic materials, chrome, Western traditional furniture, cluttered shelves',
    accentColor: '#92816A',
  },
  {
    slug: 'coastal',
    name: 'Coastal',
    category: 'Relaxed',
    description: 'Breezy blues, natural textures, beachy light',
    promptTemplate:
      'Transform this room into a coastal beach house style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply a palette of soft whites, sandy beige, sky blue and ocean teal, weathered whitewashed wood furniture, natural rattan and wicker accents, sheer linen curtains, seagrass rugs, striped textiles, and soft natural light. The room should feel breezy, relaxed, and sun-washed.',
    negativePrompt:
      'dark colors, heavy furniture, urban industrial, formal, velvet, gold accents, ornate patterns',
    accentColor: '#60A5FA',
  },
  {
    slug: 'bohemian',
    name: 'Bohemian',
    category: 'Eclectic',
    description: 'Layered textures, warm earth tones, global flair',
    promptTemplate:
      'Transform this room into a bohemian eclectic style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply rich warm tones of terracotta, burnt orange, deep purple and golden yellow, layered patterned rugs and textiles, macramé wall hangings, hanging plants, collected global objects, low seating with floor cushions, and warm ambient candle-like lighting. The room should feel lived-in, adventurous, and artistic.',
    negativePrompt:
      'bare walls, cold colors, minimalist, modern clean lines, sparse, white walls, formal furniture',
    accentColor: '#D97706',
  },
  {
    slug: 'luxury',
    name: 'Luxury',
    category: 'Bold',
    description: 'Rich materials, dramatic palette, opulent details',
    promptTemplate:
      'Transform this room into a luxury high-end interior design style. Keep the exact room structure, walls, windows, doors, and floor layout. Apply a dramatic palette of deep navy, emerald, or charcoal with gold and brass accents, plush velvet upholstery, marble surfaces, statement chandelier lighting, bespoke millwork or paneled walls, thick area rugs, silk or velvet drapes, and curated art. The room should feel glamorous, sophisticated, and indulgent.',
    negativePrompt:
      'cheap materials, flat colors, minimal, plain walls, plastic, fluorescent lighting, casual furniture',
    accentColor: '#B45309',
  },
];

export const ROOM_TYPES: RoomTypeDefinition[] = [
  { slug: 'living-room', name: 'Living Room', icon: '🛋️' },
  { slug: 'bedroom', name: 'Bedroom', icon: '🛏️' },
  { slug: 'kitchen', name: 'Kitchen', icon: '🍳' },
  { slug: 'bathroom', name: 'Bathroom', icon: '🚿' },
  { slug: 'dining-room', name: 'Dining Room', icon: '🪑' },
  { slug: 'home-office', name: 'Home Office', icon: '💻' },
];

export function getStyleBySlug(slug: string): StyleDefinition | undefined {
  return STYLES.find((s) => s.slug === slug);
}

export function getRoomTypeBySlug(slug: string): RoomTypeDefinition | undefined {
  return ROOM_TYPES.find((r) => r.slug === slug);
}

export function buildPrompt(styleSlug: string, roomTypeSlug: string, customPrompt?: string): string {
  const style = getStyleBySlug(styleSlug);
  if (!style) throw new Error(`Unknown style: ${styleSlug}`);

  let prompt = style.promptTemplate.replace(/this room/g, `this ${getRoomTypeBySlug(roomTypeSlug)?.name.toLowerCase() ?? 'room'}`);

  if (customPrompt?.trim()) {
    prompt += ` Additionally: ${customPrompt.trim()}`;
  }

  return prompt;
}
