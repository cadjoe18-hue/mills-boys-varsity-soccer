import { TeamState } from "@/types/team";

export const INITIAL_TEAM_STATE: TeamState = {
  settings: {
    teamName: "Millis Boys Varsity Soccer",
    schoolName: "Millis High School",
    subtitle: "Official Team Hub — Schedules, Match Film & Highlights",
    primaryColor: "#8B2331",
    logoUrl: "/mills-logo.png",
    homeFieldName: "Millis High School",
    homeFieldAddress: "245 Plain Street, Millis, MA 02054",
  },
  seasons: [
    {
      id: "season-2026-27",
      label: "2026–27",
      isActive: true,
      isCompleted: false,
      createdAt: "2026-09-01",
    },
  ],
  players: [],
  matches: [],
  clips: [],
  admins: [
    {
      id: "adm-1",
      name: "Head Coach",
      email: "coach@millis-soccer.org",
      role: "super_admin",
      title: "Head Coach",
      status: "active",
      addedAt: "2026-09-01",
    },
    {
      id: "adm-2",
      name: "Varsity Captain",
      email: "captain@millis-soccer.org",
      role: "editor",
      title: "Team Captain",
      status: "active",
      addedAt: "2026-09-01",
    },
  ],
};
