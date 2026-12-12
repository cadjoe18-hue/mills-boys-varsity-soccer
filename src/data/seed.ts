import { TeamState } from "@/types/team";

export const INITIAL_TEAM_STATE: TeamState = {
  settings: {
    teamName: "Mills Boys Varsity Soccer",
    schoolName: "Mills High School",
    subtitle: "Official Team Hub — Schedules, Match Film & Highlights",
    primaryColor: "#8B2331",
    logoUrl: "/mills-logo.png",
    homeFieldName: "Mills Varsity Field",
    homeFieldAddress: "",
  },
  seasons: [
    {
      id: "season-2026-27",
      label: "2026–27",
      isActive: true,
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
      email: "coach@mills-soccer.org",
      role: "super_admin",
      title: "Head Coach",
      status: "active",
      addedAt: "2026-09-01",
    },
    {
      id: "adm-2",
      name: "Varsity Captain",
      email: "captain@mills-soccer.org",
      role: "editor",
      title: "Team Captain",
      status: "active",
      addedAt: "2026-09-01",
    },
  ],
};
