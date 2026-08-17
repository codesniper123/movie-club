// Languages present in the movie spreadsheet, keyed by the ISO 639-1 code
// TMDb uses for `original_language`. Add more as your friend circle expands.
export const LANGUAGES: { code: string; name: string }[] = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ta", name: "Tamil" },
  { code: "ml", name: "Malayalam" },
  { code: "te", name: "Telugu" },
  { code: "kn", name: "Kannada" },
  { code: "mr", name: "Marathi" },
  { code: "bn", name: "Bengali" },
  { code: "gu", name: "Gujarati" },
  { code: "as", name: "Assamese" },
  { code: "ne", name: "Nepali" },
  { code: "ko", name: "Korean" },
  { code: "ja", name: "Japanese" },
  { code: "fr", name: "French" },
];

export function languageName(code?: string | null): string {
  if (!code) return "Unknown";
  return LANGUAGES.find((l) => l.code === code)?.name ?? code.toUpperCase();
}
