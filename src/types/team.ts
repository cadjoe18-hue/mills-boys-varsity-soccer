export type AdminRole = "super_admin" | "editor";

export type HomeAway = "Home" | "Away" | "Neutral";
export type MatchCompetition = "League" | "Non-League" | "Tournament" | "Playoff";
export type MatchStatus = "Upcoming" | "Final" | "Postponed";

export type ClipCategory = "Goals" | "Saves" | "Highlights" | "Full Game";
export type ClipSourceType = "youtube" | "hudl" | "veo" | "gdrive" | "upload" | "other";

export type PlayerPosition = "GK" | "DEF" | "MID" | "FWD";

export interface Season {
  id: string;
  label: string; // e.g., "2026–27"
  isActive: boolean;
  isCompleted?: boolean;
  createdAt: string;
}

export interface Match {
  id: string;
  seasonId: string;
  opponent: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "16:00" (24h)
  location: string;
  homeAway: HomeAway;
  competition: MatchCompetition;
  status: MatchStatus;
  millsScore: number | null;
  opponentScore: number | null;
  notes?: string;
}

export interface VideoClip {
  id: string;
  seasonId: string;
  matchId: string | null;
  title: string;
  description?: string;
  category: ClipCategory;
  sourceType: ClipSourceType;
  url: string;
  localFileKey?: string;
  fileName?: string;
  duration?: string;
  date: string; // YYYY-MM-DD
  playerIds: string[];
  featured?: boolean;
  uploadedBy: string;
}

export interface Player {
  id: string;
  seasonId: string;
  firstName: string;
  lastInitial: string; // single letter, e.g. "R"
  jerseyNumber: number;
  position: PlayerPosition;
  gradYear: number;
  isCaptain?: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title: string; // e.g. "Head Coach", "Team Captain"
  status: "active" | "invited";
  addedAt: string;
}

export interface TeamSettings {
  teamName: string;
  schoolName: string;
  subtitle: string;
  primaryColor: string;
  logoUrl: string;
  homeFieldName: string;
  homeFieldAddress: string;
}

export interface TeamState {
  settings: TeamSettings;
  seasons: Season[];
  matches: Match[];
  clips: VideoClip[];
  players: Player[];
  admins: AdminUser[];
}
