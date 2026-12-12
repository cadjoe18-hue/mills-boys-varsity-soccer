import { HomeAway, Match, MatchCompetition, MatchStatus } from "@/types/team";

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
  goalsFor: number;
  goalsAgainst: number;
}

export function calculateRecord(matches: Match[]): TeamRecord {
  return matches.reduce<TeamRecord>(
    (acc, m) => {
      if (m.status !== "Final" || m.millsScore === null || m.opponentScore === null) {
        return acc;
      }
      acc.goalsFor += m.millsScore;
      acc.goalsAgainst += m.opponentScore;
      if (m.millsScore > m.opponentScore) acc.wins += 1;
      else if (m.millsScore < m.opponentScore) acc.losses += 1;
      else acc.ties += 1;
      return acc;
    },
    { wins: 0, losses: 0, ties: 0, goalsFor: 0, goalsAgainst: 0 }
  );
}

export function getMatchResultBadge(match: Match): "W" | "L" | "T" | null {
  if (match.status !== "Final" || match.millsScore === null || match.opponentScore === null) {
    return null;
  }
  if (match.millsScore > match.opponentScore) return "W";
  if (match.millsScore < match.opponentScore) return "L";
  return "T";
}

export function formatMatchDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function getGoogleMapsDirectionsUrl(location: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location.trim())}`;
}

export function formatMatchTime(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr ?? "0");
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function formatIcsDateTime(dateStr: string, timeStr: string, addHours = 0): string {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const [h, mi] = timeStr.split(":").map(Number);
  const dt = new Date(y, (mo || 1) - 1, d || 1, (h || 16) + addHours, mi || 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

export function generateMatchesIcs(matches: Match[], teamName = "Mills Boys Varsity Soccer"): string {
  const events = matches.map((m) => {
    const start = formatIcsDateTime(m.date, m.time, 0);
    const end = formatIcsDateTime(m.date, m.time, 2);
    const prefix = m.homeAway === "Away" ? "@" : "vs";
    const summary = `${teamName} ${prefix} ${m.opponent}`;
    const desc = [
      `Competition: ${m.competition}`,
      `Type: ${m.homeAway}`,
      m.notes ? `Notes: ${m.notes}` : "",
    ]
      .filter(Boolean)
      .join("\\n");

    return [
      "BEGIN:VEVENT",
      `UID:${m.id}@millsboyssoccer`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `LOCATION:${escapeIcsText(m.location)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mills Boys Varsity Soccer//Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(teamName)}`,
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SCHEDULE_CSV_TEMPLATE = `date,time,opponent,home_away,location,competition,status,mills_score,opponent_score,notes
2027-01-12,16:00,San Mateo High,Home,Mills Varsity Field,League,Upcoming,,,Senior Night warm-up
2027-01-15,15:30,Burlingame High,Away,Burlingame Stadium,League,Upcoming,,,Bus departs 2:15 PM
2027-01-19,16:00,Aragon High,Home,Mills Varsity Field,League,Upcoming,,,`;

export function downloadCsvTemplate(): void {
  const blob = new Blob([SCHEDULE_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mills-soccer-schedule-template.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedCsvResult {
  matches: Omit<Match, "id" | "seasonId">[];
  errors: string[];
}

export function parseScheduleCsv(csvText: string): ParsedCsvResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { matches: [], errors: ["CSV must include a header row and at least one game row."] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const idx = (name: string) => headers.indexOf(name);

  const dateIdx = idx("date");
  const opponentIdx = idx("opponent");
  if (dateIdx === -1 || opponentIdx === -1) {
    return {
      matches: [],
      errors: ['CSV must include at least "date" and "opponent" columns.'],
    };
  }

  const timeIdx = idx("time");
  const homeAwayIdx = idx("home_away");
  const locationIdx = idx("location");
  const compIdx = idx("competition");
  const statusIdx = idx("status");
  const millsIdx = idx("mills_score");
  const oppIdx = idx("opponent_score");
  const notesIdx = idx("notes");

  const matches: Omit<Match, "id" | "seasonId">[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const date = cols[dateIdx] || "";
    const opponent = cols[opponentIdx] || "";
    if (!date || !opponent) {
      errors.push(`Row ${i + 1}: Missing date or opponent.`);
      continue;
    }

    const rawHomeAway = (cols[homeAwayIdx] || "Home").toLowerCase();
    const homeAway: HomeAway =
      rawHomeAway.startsWith("a") ? "Away" : rawHomeAway.startsWith("n") ? "Neutral" : "Home";

    const rawComp = (cols[compIdx] || "League").toLowerCase();
    const competition: MatchCompetition = rawComp.includes("non")
      ? "Non-League"
      : rawComp.includes("tour")
      ? "Tournament"
      : rawComp.includes("play")
      ? "Playoff"
      : "League";

    const millsScoreRaw = millsIdx >= 0 ? cols[millsIdx] : "";
    const oppScoreRaw = oppIdx >= 0 ? cols[oppIdx] : "";
    const millsScore = millsScoreRaw !== "" && !Number.isNaN(Number(millsScoreRaw)) ? Number(millsScoreRaw) : null;
    const opponentScore = oppScoreRaw !== "" && !Number.isNaN(Number(oppScoreRaw)) ? Number(oppScoreRaw) : null;

    const rawStatus = (cols[statusIdx] || "").toLowerCase();
    let status: MatchStatus = "Upcoming";
    if (rawStatus.includes("post")) status = "Postponed";
    else if (rawStatus.includes("final") || (millsScore !== null && opponentScore !== null)) {
      status = "Final";
    }

    matches.push({
      date,
      time: (timeIdx >= 0 && cols[timeIdx]) || "16:00",
      opponent,
      homeAway,
      location: (locationIdx >= 0 && cols[locationIdx]) || (homeAway === "Home" ? "Mills Varsity Field" : `${opponent} Field`),
      competition,
      status,
      millsScore,
      opponentScore,
      notes: notesIdx >= 0 ? cols[notesIdx] || undefined : undefined,
    });
  }

  return { matches, errors };
}
