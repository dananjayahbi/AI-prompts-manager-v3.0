export function countLines(text: string): number {
  if (!text) return 0;
  return text.split("\n").length;
}

export function countWords(text: string): number {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

export function countCharacters(text: string): number {
  return text.length;
}

export function getEditorStats(text: string) {
  return {
    lines: countLines(text),
    words: countWords(text),
    characters: countCharacters(text),
  };
}
