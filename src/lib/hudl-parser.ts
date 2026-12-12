import { ClipCategory, HomeAway, Match, MatchCompetition } from "@/types/team";
import { detectClipSource } from "@/lib/video";

export interface HudlParsedMatch extends Omit<Match, "id" | "seasonId"> {
  rawLine?: string;
}

export interface HudlParsedClip {
  title: string;
  url: string;
  category: ClipCategory;
  matchId: string | null;
  date: string;
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseFlexibleDate(text: string, fallbackYear = 2026): string | null {
  // YYYY-MM-DD
  const iso = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return `${iso[1]}-${pad2(Number(iso[2]))}-${pad2(Number(iso[3]))}`;
  }

  // MM/DD/YYYY or MM/DD/YY or MM/DD
  const slash = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slash) {
    const m = Number(slash[1]);
    const d = Number(slash[2]);
    let y = fallbackYear;
    if (slash[3]) {
      y = slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3]);
    }
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // "Sep 12, 2026" or "Oct 8" or "Thu, Sep 12"
  const named = text.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?\b/i
  );
  if (named) {
    const m = MONTH_MAP[named[1].toLowerCase().slice(0, 4)] || MONTH_MAP[named[1].toLowerCase().slice(0, 3)];
    const d = Number(named[2]);
    const y = named[3] ? Number(named[3]) : fallbackYear;
    if (m && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  return null;
}

function parseFlexibleTime(text: string): string {
  const m = text.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i);
  if (!m) return "16:00";
  let h = Number(m[1]);
  const min = Number(m[2]);
  const mer = (m[3] || "").toLowerCase();
  if (mer === "pm" && h < 12) h += 12;
  if (mer === "am" && h === 12) h = 0;
  return `${pad2(h)}:${pad2(min)}`;
}

function parseScore(text: string): { millsScore: number; opponentScore: number } | null {
  // Matches "W 3-1", "L 1-2", "T 2-2", "W, 3 - 0", or plain "3-1"
  const m = text.match(/\b([WLT])?[\s,]*(\d{1,2})\s*[-–:]\s*(\d{1,2})\b/i);
  if (!m) return null;
  const letter = (m[1] || "").toUpperCase();
  const a = Number(m[2]);
  const b = Number(m[3]);
  // Guard against matching times like 4:00
  if (text.match(new RegExp(`\\b${a}:${pad2(b)}\\s*(am|pm)`, "i"))) return null;

  if (letter === "W") {
    return { millsScore: Math.max(a, b), opponentScore: Math.min(a, b) };
  }
  if (letter === "L") {
    return { millsScore: Math.min(a, b), opponentScore: Math.max(a, b) };
  }
  return { millsScore: a, opponentScore: b };
}

function cleanOpponentName(raw: string): string {
  return raw
    .replace(/^(vs\.?|@|at)\s+/i, "")
    .replace(/\b(home|away|neutral|varsity|boys|soccer|final)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseHudlScheduleText(
  rawText: string,
  defaultHomeField = "Mills Varsity Stadium"
): HudlParsedMatch[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const results: HudlParsedMatch[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip obvious header lines
    if (/^(date|opponent|team|schedule|game)/i.test(line) && /opponent|result|score/i.test(line)) {
      continue;
    }

    // Split by tab first (Hudl web table copy/paste or Excel), else comma
    const cols = line.includes("\t")
      ? line.split("\t").map((c) => c.trim()).filter(Boolean)
      : line.includes(",")
      ? line.split(",").map((c) => c.trim()).filter(Boolean)
      : [line];

    let date = parseFlexibleDate(line);

    // If a date is alone on a line (multi-line Hudl card copy/paste), combine with next 1-2 lines
    let combined = line;
    if (date && cols.length === 1 && i + 1 < lines.length && !parseFlexibleDate(lines[i + 1])) {
      combined = `${line} \t ${lines[i + 1]}`;
      if (i + 2 < lines.length && !parseFlexibleDate(lines[i + 2])) {
        combined += ` \t ${lines[i + 2]}`;
        i += 2;
      } else {
        i += 1;
      }
    }

    if (!date) {
      date = parseFlexibleDate(combined);
    }

    const parts = combined.includes("\t")
      ? combined.split("\t").map((c) => c.trim()).filter(Boolean)
      : combined.includes(",")
      ? combined.split(",").map((c) => c.trim()).filter(Boolean)
      : [combined];

    // Detect Home / Away
    let homeAway: HomeAway = "Home";
    if (/(^|\s)(@|at\s|away\b)/i.test(combined)) {
      homeAway = "Away";
    } else if (/\bneutral\b/i.test(combined)) {
      homeAway = "Neutral";
    }

    // Detect Score
    const score = parseScore(combined);

    // Detect Time
    const time = parseFlexibleTime(combined);

    // Detect Competition
    let competition: MatchCompetition = "League";
    if (/playoff|tournament|state|section|ccs|miaa/i.test(combined)) {
      competition = /tournament/i.test(combined) ? "Tournament" : "Playoff";
    } else if (/non-?league|scrimmage|friendly/i.test(combined)) {
      competition = "Non-League";
    }

    // Find opponent cell
    let opponent = "";
    for (const part of parts) {
      if (parseFlexibleDate(part) && part.length < 18) continue;
      if (/^\d{1,2}:\d{2}\s*(am|pm)?$/i.test(part)) continue;
      if (/^[WLT]?[\s,]*\d{1,2}\s*[-–]\s*\d{1,2}$/i.test(part)) continue;
      if (/^(home|away|neutral|final|upcoming|league|non-league)$/i.test(part)) continue;

      const cleaned = cleanOpponentName(part);
      if (cleaned.length >= 2) {
        opponent = cleaned;
        break;
      }
    }

    // Fallback: strip date and score from single line
    if (!opponent) {
      const stripped = combined
        .replace(/\b(20\d{2}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/g, "")
        .replace(
          /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:,?\s*20\d{2})?\b/gi,
          ""
        )
        .replace(/\b[WLT]?[\s,]*\d{1,2}\s*[-–]\s*\d{1,2}\b/gi, "")
        .replace(/\b\d{1,2}:\d{2}\s*(am|pm)?\b/gi, "");
      opponent = cleanOpponentName(stripped);
    }

    if (!opponent) continue;

    results.push({
      date: date || new Date().toISOString().slice(0, 10),
      time,
      opponent,
      homeAway,
      location: homeAway === "Home" ? defaultHomeField : `${opponent} Field`,
      competition,
      status: score ? "Final" : "Upcoming",
      millsScore: score ? score.millsScore : null,
      opponentScore: score ? score.opponentScore : null,
      rawLine: line,
    });
  }

  return results;
}

export function parseHudlClipsText(rawText: string): HudlParsedClip[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const clips: HudlParsedClip[] = [];
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const urlMatch = line.match(/https?:\/\/[^\s,]+/i);

    if (urlMatch) {
      const url = urlMatch[0].trim();
      let title = line
        .replace(url, "")
        .replace(/[\t|,]+/g, " ")
        .trim();

      // If previous line had no URL and wasn't already used, treat it as title
      if (!title && i > 0 && !/https?:\/\//i.test(lines[i - 1])) {
        title = lines[i - 1];
      }

      if (!title) {
        const source = detectClipSource(url);
        title =
          source === "hudl"
            ? `Hudl Highlight #${clips.length + 1}`
            : `Team Clip #${clips.length + 1}`;
      }

      const lower = title.toLowerCase();
      let category: ClipCategory = "Highlights";
      if (lower.includes("goal") || lower.includes("pk") || lower.includes("free kick")) {
        category = "Goals";
      } else if (lower.includes("save") || lower.includes("gk") || lower.includes("keeper")) {
        category = "Saves";
      } else if (lower.includes("full") || lower.includes("game") || lower.includes("match")) {
        category = "Full Game";
      }

      clips.push({
        title,
        url,
        category,
        matchId: null,
        date: parseFlexibleDate(title) || today,
      });
    }
  }

  return clips;
}
