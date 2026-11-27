/**
 * Converts an assistant reply (Markdown) into text that sounds natural when
 * spoken: no symbols read aloud, prices and ratings phrased for speech, and
 * long lists shortened with a pointer to the full answer on screen.
 */
export function toSpeakable(markdown: string, maxChars = 650): string {
  const sentences = markdown
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^([-*_])(\s*\1){2,}$/.test(line)) // drop horizontal rules
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, "") // headings
        .replace(/^[-*•]\s+/, "") // bullets
        .replace(/^\d+[.)]\s+/, "") // numbered items
        .replace(/(\*\*|__|`)/g, "")
        .replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|[.,!?]|$)/g, "$1$2"),
    )
    .map(speakNumbers)
    .map((line) => (/[.!?:]\)?$/.test(line) ? line.replace(/:$/, ".") : `${line}.`));

  let spoken = "";
  for (const sentence of sentences) {
    if (spoken && (spoken + " " + sentence).length > maxChars) {
      return `${spoken} I've put the full details on screen.`;
    }
    spoken = spoken ? `${spoken} ${sentence}` : sentence;
  }
  return spoken;
}

function speakNumbers(line: string): string {
  return (
    line
      // "Paneer Tikka - Rs 330" -> "Paneer Tikka, 330 rupees"
      .replace(/\s+[-–—]\s+(?=(?:rs\.?|inr|₹)\s*\d)/gi, ", ")
      .replace(/(?:rs\.?|inr)\s*(\d[\d,]*)/gi, "$1 rupees")
      .replace(/₹\s*(\d[\d,]*)/g, "$1 rupees")
      .replace(/(\d+)\s*\/\s*10\b/g, "$1 out of 10")
      // Menu spice levels are on a 0-10 scale (backend/tools.py).
      .replace(
        /\b(spice level):?\s*(\d+)\b(?!\s*out of)/gi,
        (_, label: string, level: string) => `${label} ${level} out of 10`,
      )
      .replace(/\bkcal\b/gi, "calories")
      .replace(/\s*&\s*/g, " and ")
      .replace(/\s+/g, " ")
      .trim()
  );
}
