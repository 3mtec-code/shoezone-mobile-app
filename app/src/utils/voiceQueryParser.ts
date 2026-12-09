export interface ParsedVoiceSearch {
  query: string;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

const AMHARIC_TO_ENGLISH_MAP: Array<[RegExp, string]> = [
  [/የሩጫ|ሩጫ/g, 'running'],
  [/የተራራ|ተራራ/g, 'trail'],
  [/ቦት|ቸልሲ/g, 'boot'],
  [/የወንዶች|ወንዶች/g, 'men'],
  [/የሴቶች|ሴቶች/g, 'women'],
  [/ስኒከር|ካዡዋል/g, 'casual'],
  [/ፎርማል|መደበኛ|ሎፈር/g, 'formal'],
  [/ጥቁር/g, 'black'],
  [/ነጭ/g, 'white'],
  [/ሰማያዊ/g, 'blue'],
  [/አረንጓዴ/g, 'mint'],
  [/ቀይ/g, 'red'],
  [/ጫማ/g, ''],
];

export function parseVoiceQuery(rawSpeech: string): ParsedVoiceSearch {
  let text = rawSpeech.trim();
  let maxPrice: number | undefined;
  let sort: 'newest' | 'price_asc' | 'price_desc' | undefined;

  // Detect English/Amharic price ceiling e.g. "under 4000" or "ከ 4000 በታች"
  const underMatch = /(?:under|below|less than)\s+(\d{3,6})/i.exec(text);
  if (underMatch) {
    maxPrice = Number(underMatch[1]);
    text = text.replace(underMatch[0], '');
  }

  const amUnderMatch = /ከ\s*(\d{3,6})\s*በታች/.exec(text);
  if (amUnderMatch) {
    maxPrice = Number(amUnderMatch[1]);
    text = text.replace(amUnderMatch[0], '');
  }

  // Detect sort intent
  if (/cheapest|lowest|cheap|ርካሽ/i.test(text)) {
    sort = 'price_asc';
    text = text.replace(/cheapest|lowest|cheap|ርካሽ/gi, '');
  } else if (/newest|latest|new|አዲስ/i.test(text)) {
    sort = 'newest';
    text = text.replace(/newest|latest|አዲስ/gi, '');
  }

  let normalized = text.toLowerCase();
  for (const [pattern, replacement] of AMHARIC_TO_ENGLISH_MAP) {
    normalized = normalized.replace(pattern, replacement);
  }

  normalized = normalized
    .replace(/\b(shoes|shoe|sneakers|for|show me|find|search|please)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    query: normalized,
    maxPrice,
    sort,
  };
}
