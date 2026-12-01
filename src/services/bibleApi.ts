export const BIBLE_TRANSLATIONS = {
  NKJV: {
    id: "63097d2a0a2f7db3-01",
    name: "New King James Version",
    abbreviation: "NKJV",
    language: "English",
  },
  NIV: {
    id: "78a9f6124f344018-01",
    name: "New International Version 2011",
    abbreviation: "NIV 2011",
    language: "English",
  },
  LCV: {
    id: "e0803411baeba3d5-01",
    name: "Lao Contemporary Version 2025",
    abbreviation: "LCV 2025",
    language: "Lao",
  },
  TCB: {
    id: "3f67e6d09c94c02e-01",
    name: "Tagalog Contemporary Bible",
    abbreviation: "TCB",
    language: "Filipino",
  },
} as const;

export type BibleTranslationId = keyof typeof BIBLE_TRANSLATIONS;
export const DEFAULT_BIBLE_TRANSLATION: BibleTranslationId = "NKJV";

export function isBibleTranslationId(
  value: string | null
): value is BibleTranslationId {
  return value !== null && Object.prototype.hasOwnProperty.call(BIBLE_TRANSLATIONS, value);
}

export interface BibleVerse {
  reference: string;
  text: string;
  translation_id: string;
  translation_name: string;
  copyright: string;
  fumsToken?: string;
}

export interface BibleContext {
  previous: BibleVerse | null;
  next: BibleVerse | null;
}

interface ApiBibleResponse {
  data?: {
    id?: string;
    reference?: string;
    content?: string;
    bibleId?: string;
    copyright?: string;
    previous?: { id?: string; bookId?: string } | null;
    next?: { id?: string; bookId?: string } | null;
  };
  meta?: {
    fumsToken?: string;
    fums?: string;
  };
  message?: string;
}

const API_BASE = "https://rest.api.bible/v1/bibles";
const API_KEY = import.meta.env.VITE_API_BIBLE_KEY;

const BOOK_CODES: Record<string, string> = {
  genesis: "GEN",
  exodus: "EXO",
  leviticus: "LEV",
  numbers: "NUM",
  deuteronomy: "DEU",
  joshua: "JOS",
  judges: "JDG",
  ruth: "RUT",
  "1 samuel": "1SA",
  "2 samuel": "2SA",
  "1 kings": "1KI",
  "2 kings": "2KI",
  "1 chronicles": "1CH",
  "2 chronicles": "2CH",
  ezra: "EZR",
  nehemiah: "NEH",
  esther: "EST",
  job: "JOB",
  psalm: "PSA",
  psalms: "PSA",
  proverbs: "PRO",
  ecclesiastes: "ECC",
  "song of solomon": "SNG",
  "song of songs": "SNG",
  isaiah: "ISA",
  jeremiah: "JER",
  lamentations: "LAM",
  ezekiel: "EZK",
  daniel: "DAN",
  hosea: "HOS",
  joel: "JOL",
  amos: "AMO",
  obadiah: "OBA",
  jonah: "JON",
  micah: "MIC",
  nahum: "NAM",
  habakkuk: "HAB",
  zephaniah: "ZEP",
  haggai: "HAG",
  zechariah: "ZEC",
  malachi: "MAL",
  matthew: "MAT",
  mark: "MRK",
  luke: "LUK",
  john: "JHN",
  acts: "ACT",
  romans: "ROM",
  "1 corinthians": "1CO",
  "2 corinthians": "2CO",
  galatians: "GAL",
  ephesians: "EPH",
  philippians: "PHP",
  colossians: "COL",
  "1 thessalonians": "1TH",
  "2 thessalonians": "2TH",
  "1 timothy": "1TI",
  "2 timothy": "2TI",
  titus: "TIT",
  philemon: "PHM",
  hebrews: "HEB",
  james: "JAS",
  "1 peter": "1PE",
  "2 peter": "2PE",
  "1 john": "1JN",
  "2 john": "2JN",
  "3 john": "3JN",
  jude: "JUD",
  revelation: "REV",
};

function createPassageId(reference: string): string {
  const normalized = reference.trim().replace(/\s+/g, " ");
  const match = normalized.match(
    /^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/
  );

  if (!match) {
    throw new Error(`Unsupported Scripture reference: ${reference}`);
  }

  const [, bookName, chapter, startVerse, endVerse] = match;
  const bookCode = BOOK_CODES[bookName.toLowerCase()];

  if (!bookCode) {
    throw new Error(`Unknown Bible book: ${bookName}`);
  }

  const firstVerseId = `${bookCode}.${chapter}.${startVerse}`;
  if (!endVerse || endVerse === startVerse) return firstVerseId;

  return `${firstVerseId}-${bookCode}.${chapter}.${endVerse}`;
}

export async function getBibleVerse(
  reference: string,
  translationId: BibleTranslationId = DEFAULT_BIBLE_TRANSLATION
): Promise<BibleVerse> {
  const translation = BIBLE_TRANSLATIONS[translationId];
  const passageId = createPassageId(reference);

  const params = new URLSearchParams({
    "content-type": "text",
    "use-org-id": "true",
    "include-notes": "false",
    "include-titles": "false",
    "include-chapter-numbers": "false",
    "include-verse-numbers": "false",
  });

  const passageUrl = `${API_BASE}/${translation.id}/passages/${encodeURIComponent(passageId)}?${params.toString()}`;
  
  let response = await fetch(passageUrl, {
    headers: {
      "api-key": API_KEY || "",
    }
  });

  let result = (await response.json().catch(() => null)) as ApiBibleResponse | null;

  // FALLBACK: If the passage endpoint fails with 404 (common with Psalms in NIV),
  // try the verse endpoint instead.
  if (!response.ok && response.status === 404) {
    const verseUrl = `${API_BASE}/${translation.id}/verses/${encodeURIComponent(passageId)}?${params.toString()}`;
    
    response = await fetch(verseUrl, {
      headers: {
        "api-key": API_KEY || "",
      }
    });
    
    result = (await response.json().catch(() => null)) as ApiBibleResponse | null;
  }

  if (!response.ok) {
    throw new Error(
      `API.Bible error (${response.status}): ${result?.message || response.statusText}`
    );
  }

  if (!result?.data?.content) {
    throw new Error(`No Scripture content returned for ${reference}.`);
  }

  // Text responses can prefix verse text with markers such as [1].
  const cleanText = cleanVerseText(result.data.content);

  return {
    reference: result.data.reference || reference,
    text: cleanText,
    translation_id: result.data.bibleId || translation.id,
    translation_name: `${translation.name} (${translation.abbreviation})`,
    copyright: result.data.copyright || "",
    fumsToken: result.meta?.fumsToken || result.meta?.fums,
  };
}

interface PassageBounds {
  firstVerseId: string;
  lastVerseId: string;
}

function getPassageBounds(reference: string): PassageBounds {
  const normalized = reference.trim().replace(/\s+/g, " ");
  const match = normalized.match(
    /^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/
  );

  if (!match) {
    throw new Error(`Unsupported Scripture reference: ${reference}`);
  }

  const [, bookName, chapter, firstVerse, lastVerse] = match;
  const bookCode = BOOK_CODES[bookName.toLowerCase()];

  if (!bookCode) {
    throw new Error(`Unknown Bible book: ${bookName}`);
  }

  const firstVerseId = `${bookCode}.${chapter}.${firstVerse}`;
  const lastVerseId = `${bookCode}.${chapter}.${lastVerse || firstVerse}`;

  return { firstVerseId, lastVerseId };
}

function cleanVerseText(content: string): string {
  return content.replace(/\[\d+[a-z]?\]\s*/gi, "").trim();
}

function toBibleVerse(
  data: NonNullable<ApiBibleResponse["data"]>,
  meta: ApiBibleResponse["meta"],
  translationId: BibleTranslationId,
  fallbackReference: string
): BibleVerse {
  const translation = BIBLE_TRANSLATIONS[translationId];

  return {
    reference: data.reference || fallbackReference,
    text: cleanVerseText(data.content || ""),
    translation_id: data.bibleId || translation.id,
    translation_name: `${translation.name} (${translation.abbreviation})`,
    copyright: data.copyright || "",
    fumsToken: meta?.fumsToken || meta?.fums,
  };
}

async function fetchSingleVerseDetails(
  translationId: BibleTranslationId,
  verseId: string,
  useOrgId: boolean
): Promise<ApiBibleResponse> {
  const translation = BIBLE_TRANSLATIONS[translationId];
  const params = new URLSearchParams({
    "content-type": "text",
    "include-notes": "false",
    "include-titles": "false",
    "include-chapter-numbers": "false",
    "include-verse-numbers": "false",
  });

  if (useOrgId) params.set("use-org-id", "true");

  const url = `${API_BASE}/${translation.id}/verses/${encodeURIComponent(verseId)}?${params.toString()}`;
  const response = await fetch(url, {
    headers: {
      "api-key": API_KEY || "",
    }
  });
  
  const result = (await response.json().catch(() => null)) as ApiBibleResponse | null;

  if (!response.ok) {
    throw new Error(
      `API.Bible context error (${response.status}): ${result?.message || response.statusText}`
    );
  }

  if (!result?.data) {
    throw new Error(`No verse information returned for ${verseId}.`);
  }

  return result;
}

/**
 * Retrieves the single verse immediately before and after a scheduled passage.
 * API.Bible supplies previous/next IDs for each verse, which also handles
 * chapter and book boundaries and translation-specific versification.
 */
export async function getBibleContext(
  reference: string,
  translationId: BibleTranslationId = DEFAULT_BIBLE_TRANSLATION
): Promise<BibleContext> {
  const { firstVerseId, lastVerseId } = getPassageBounds(reference);

  const firstPromise = fetchSingleVerseDetails(translationId, firstVerseId, false);
  const lastPromise =
    firstVerseId === lastVerseId
      ? firstPromise
      : fetchSingleVerseDetails(translationId, lastVerseId, false);

  const [firstResult, lastResult] = await Promise.all([firstPromise, lastPromise]);
  const previousCandidate = firstResult.data?.previous?.id;
  const nextCandidate = lastResult.data?.next?.id;

  // API.Bible may point to a book introduction (for example GEN.intro.0)
  // before Genesis 1:1. Only display actual numbered Bible verses.
  const isVerseId = (id: string | undefined): id is string =>
    Boolean(id && /^[A-Z0-9]{3}\.\d+\.\d+[a-z]?$/i.test(id));

  const previousId = isVerseId(previousCandidate) ? previousCandidate : undefined;
  const nextId = isVerseId(nextCandidate) ? nextCandidate : undefined;

  const [previousResult, nextResult] = await Promise.all([
    previousId
      ? fetchSingleVerseDetails(translationId, previousId, false)
      : Promise.resolve(null),
    nextId
      ? fetchSingleVerseDetails(translationId, nextId, false)
      : Promise.resolve(null),
  ]);

  const previous = previousResult?.data?.content
    ? toBibleVerse(
        previousResult.data,
        previousResult.meta,
        translationId,
        previousId || "Previous verse"
      )
    : null;

  const next = nextResult?.data?.content
    ? toBibleVerse(
        nextResult.data,
        nextResult.meta,
        translationId,
        nextId || "Next verse"
      )
    : null;

  return { previous, next };
}

declare global {
  interface Window {
    fums?: (command: string, token: string) => void;
  }
}

export function reportBibleView(verse: BibleVerse | null): void {
  if (!verse?.fumsToken || typeof window === "undefined") return;
  window.fums?.("trackView", verse.fumsToken);
}