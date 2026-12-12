"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_TEAM_STATE } from "@/data/seed";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { deleteLocalVideoBlob, saveLocalVideoBlob } from "@/lib/video";
import {
  AdminRole,
  AdminUser,
  Match,
  Player,
  Season,
  TeamSettings,
  TeamState,
  VideoClip,
} from "@/types/team";

const STORAGE_KEY = "mills-boys-varsity-soccer-v2";
const THEME_KEY = "mills-soccer-theme";
const ADMIN_SESSION_KEY = "mills-soccer-admin-session";

interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
}

interface TeamContextValue {
  state: TeamState;
  hydrated: boolean;
  isDemoMode: boolean;
  // Theme
  theme: "light" | "dark";
  toggleTheme: () => void;
  // Season selector
  selectedSeasonId: string;
  setSelectedSeasonId: (id: string) => void;
  selectedSeason: Season | undefined;
  activeSeason: Season | undefined;
  // Scoped selectors
  seasonMatches: Match[];
  seasonClips: VideoClip[];
  seasonPlayers: Player[];
  // Auth / Admin Session
  currentAdmin: AdminUser | null;
  authEmail: string | null;
  authLoading: boolean;
  signInAsDemoRole: (role: AdminRole) => void;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpAccount: (name: string, email: string, password: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  // Match mutations
  addMatch: (match: Omit<Match, "id">) => Promise<void>;
  updateMatch: (id: string, updates: Partial<Match>) => Promise<void>;
  deleteMatch: (id: string) => Promise<void>;
  bulkImportMatches: (seasonId: string, rows: Omit<Match, "id" | "seasonId">[]) => Promise<number>;
  // Clip mutations
  addClip: (clip: Omit<VideoClip, "id">, file?: File | null) => Promise<void>;
  updateClip: (id: string, updates: Partial<VideoClip>) => Promise<void>;
  deleteClip: (id: string) => Promise<void>;
  // Player mutations (Super Admin)
  addPlayer: (player: Omit<Player, "id">) => Promise<void>;
  updatePlayer: (id: string, updates: Partial<Player>) => Promise<void>;
  deletePlayer: (id: string) => Promise<void>;
  // Season mutations (Super Admin)
  createSeason: (label: string, makeActive: boolean) => Promise<void>;
  setActiveSeason: (id: string) => Promise<void>;
  toggleSeasonCompleted: (id: string, isCompleted: boolean) => Promise<void>;
  // Settings mutations (Super Admin)
  updateSettings: (updates: Partial<TeamSettings>) => Promise<void>;
  // Admin management (Super Admin)
  inviteAdmin: (admin: Omit<AdminUser, "id" | "addedAt" | "status">) => Promise<void>;
  updateAdminRole: (id: string, role: AdminRole) => Promise<void>;
  removeAdmin: (id: string) => Promise<void>;
  resetDemoData: () => void;
}

const TeamContext = createContext<TeamContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Row mappers between Postgres snake_case and TypeScript camelCase
function mapSeasonRow(r: Record<string, unknown>): Season {
  return {
    id: String(r.id),
    label: String(r.label),
    isActive: Boolean(r.is_active),
    isCompleted: Boolean(r.is_completed),
    createdAt: String(r.created_at || "").slice(0, 10),
  };
}

function mapMatchRow(r: Record<string, unknown>): Match {
  return {
    id: String(r.id),
    seasonId: String(r.season_id),
    opponent: String(r.opponent),
    date: String(r.date),
    time: String(r.time || "16:00"),
    location: String(r.location || ""),
    homeAway: (r.home_away as Match["homeAway"]) || "Home",
    competition: (r.competition as Match["competition"]) || "League",
    status: (r.status as Match["status"]) || "Upcoming",
    millsScore: r.mills_score === null || r.mills_score === undefined ? null : Number(r.mills_score),
    opponentScore:
      r.opponent_score === null || r.opponent_score === undefined ? null : Number(r.opponent_score),
    notes: r.notes ? String(r.notes) : undefined,
  };
}

function mapClipRow(r: Record<string, unknown>): VideoClip {
  return {
    id: String(r.id),
    seasonId: String(r.season_id),
    matchId: r.match_id ? String(r.match_id) : null,
    title: String(r.title),
    description: r.description ? String(r.description) : undefined,
    category: (r.category as VideoClip["category"]) || "Highlights",
    sourceType: (r.source_type as VideoClip["sourceType"]) || "other",
    url: String(r.url || ""),
    fileName: r.file_name ? String(r.file_name) : undefined,
    duration: r.duration ? String(r.duration) : undefined,
    date: String(r.date),
    playerIds: Array.isArray(r.player_ids) ? r.player_ids.map(String) : [],
    featured: Boolean(r.featured),
    uploadedBy: String(r.uploaded_by || "Team Admin"),
  };
}

function mapPlayerRow(r: Record<string, unknown>): Player {
  return {
    id: String(r.id),
    seasonId: String(r.season_id),
    firstName: String(r.first_name),
    lastInitial: String(r.last_initial || "").trim().slice(0, 1).toUpperCase(),
    jerseyNumber: Number(r.jersey_number),
    position: (r.position as Player["position"]) || "MID",
    gradYear: Number(r.grad_year),
    isCaptain: Boolean(r.is_captain),
  };
}

function mapAdminRow(r: Record<string, unknown>): AdminUser {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    role: (r.role as AdminRole) || "editor",
    title: String(r.title || "Team Staff"),
    status: (r.status as AdminUser["status"]) || "active",
    addedAt: String(r.created_at || "").slice(0, 10),
  };
}

function mapSettingsRow(r: Record<string, unknown>): TeamSettings {
  return {
    teamName: String(r.team_name || INITIAL_TEAM_STATE.settings.teamName),
    schoolName: String(r.school_name || INITIAL_TEAM_STATE.settings.schoolName),
    subtitle: String(r.subtitle || INITIAL_TEAM_STATE.settings.subtitle),
    primaryColor: String(r.primary_color || INITIAL_TEAM_STATE.settings.primaryColor),
    logoUrl: String(r.logo_url || INITIAL_TEAM_STATE.settings.logoUrl),
    homeFieldName: String(r.home_field_name || INITIAL_TEAM_STATE.settings.homeFieldName),
    homeFieldAddress: String(r.home_field_address || ""),
  };
}

export function TeamProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TeamState>(INITIAL_TEAM_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(
    INITIAL_TEAM_STATE.seasons[0].id
  );

  // Auth state
  const [demoAdminId, setDemoAdminId] = useState<string | null>(null);
  const [liveAdmin, setLiveAdmin] = useState<AdminUser | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  const loadSupabaseData = useCallback(async (includeAdmins = false) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const [settingsRes, seasonsRes, matchesRes, clipsRes, playersRes] = await Promise.all([
      supabase.from("team_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("seasons").select("*").order("created_at", { ascending: false }),
      supabase.from("matches").select("*").order("date", { ascending: true }),
      supabase.from("video_clips").select("*").order("date", { ascending: false }),
      supabase.from("players").select("*").order("jersey_number", { ascending: true }),
    ]);

    let admins: AdminUser[] = [];
    if (includeAdmins) {
      const adminsRes = await supabase
        .from("admin_users")
        .select("*")
        .order("created_at", { ascending: true });
      if (adminsRes.data) {
        admins = adminsRes.data.map((r) => mapAdminRow(r as Record<string, unknown>));
      }
    }

    const seasons =
      seasonsRes.data && seasonsRes.data.length > 0
        ? seasonsRes.data.map((r) => mapSeasonRow(r as Record<string, unknown>))
        : INITIAL_TEAM_STATE.seasons;

    setState((prev) => ({
      settings: settingsRes.data
        ? mapSettingsRow(settingsRes.data as Record<string, unknown>)
        : prev.settings,
      seasons,
      matches: (matchesRes.data || []).map((r) => mapMatchRow(r as Record<string, unknown>)),
      clips: (clipsRes.data || []).map((r) => mapClipRow(r as Record<string, unknown>)),
      players: (playersRes.data || []).map((r) => mapPlayerRow(r as Record<string, unknown>)),
      admins: includeAdmins ? admins : prev.admins,
    }));

    setSelectedSeasonId((curr) => {
      if (seasons.some((s) => s.id === curr)) return curr;
      return (seasons.find((s) => s.isActive) || seasons[0]).id;
    });
  }, []);

  const syncLiveSession = useCallback(
    async (displayName?: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) return;

      setAuthLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData.session?.user;
        if (!user || !user.email) {
          setAuthEmail(null);
          setLiveAdmin(null);
          await loadSupabaseData(false);
          return;
        }

        setAuthEmail(user.email);
        const { data: claimed } = await supabase.rpc("claim_admin_access", {
          display_name: displayName || (user.user_metadata?.name as string) || null,
        });

        if (claimed) {
          setLiveAdmin(mapAdminRow(claimed as Record<string, unknown>));
          await loadSupabaseData(true);
        } else {
          setLiveAdmin(null);
          await loadSupabaseData(false);
        }
      } finally {
        setAuthLoading(false);
      }
    },
    [loadSupabaseData]
  );

  // Initial hydration (Supabase live mode OR local demo mode)
  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      syncLiveSession().finally(() => setHydrated(true));
      if (supabase) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(() => {
          syncLiveSession();
        });
        return () => subscription.unsubscribe();
      }
      return;
    }

    // Local fallback mode (when Supabase env vars are not set yet)
    try {
      window.localStorage.removeItem("mills-boys-varsity-soccer-v1");
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TeamState;
        if (parsed && Array.isArray(parsed.seasons) && parsed.seasons.length > 0) {
          setState(parsed);
          const active = parsed.seasons.find((s) => s.isActive) || parsed.seasons[0];
          setSelectedSeasonId(active.id);
        }
      }
      const savedAdmin = window.localStorage.getItem(ADMIN_SESSION_KEY);
      if (savedAdmin) setDemoAdminId(savedAdmin);
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, [syncLiveSession]);

  // Persist local state when in Demo Mode
  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  // Apply dynamic team primary color CSS variable
  useEffect(() => {
    if (typeof document !== "undefined" && state.settings.primaryColor) {
      document.documentElement.style.setProperty("--team-maroon", state.settings.primaryColor);
    }
  }, [state.settings.primaryColor]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_KEY, next);
      return next;
    });
  };

  const currentAdmin = useMemo(() => {
    if (isSupabaseConfigured) return liveAdmin;
    return state.admins.find((a) => a.id === demoAdminId) || null;
  }, [liveAdmin, state.admins, demoAdminId]);

  const signInAsDemoRole = (role: AdminRole) => {
    if (isSupabaseConfigured) return;
    const match = state.admins.find((a) => a.role === role) || state.admins[0];
    if (match) {
      setDemoAdminId(match.id);
      window.localStorage.setItem(ADMIN_SESSION_KEY, match.id);
    }
  };

  const signInWithPassword = async (email: string, password: string): Promise<AuthResult> => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const found = state.admins.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (!found) {
        return {
          ok: false,
          error: "Email not found in local mode. Connect Supabase in .env.local for real accounts.",
        };
      }
      setDemoAdminId(found.id);
      window.localStorage.setItem(ADMIN_SESSION_KEY, found.id);
      return { ok: true };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    await syncLiveSession();
    return { ok: true };
  };

  const signUpAccount = async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthResult> => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        ok: false,
        error: "Connect Supabase in .env.local first to create real accounts.",
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { name: name.trim() },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data.session) {
      await syncLiveSession(name.trim());
      return { ok: true, message: "Account created and signed in!" };
    }

    return {
      ok: true,
      message:
        "Account created! Check your email inbox for a confirmation link, then sign in.",
    };
  };

  const sendPasswordReset = async (email: string): Promise<AuthResult> => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: "Password reset requires Supabase to be connected." };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/admin`,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, message: "Password reset email sent! Check your inbox." };
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
      setLiveAdmin(null);
      setAuthEmail(null);
      return;
    }
    setDemoAdminId(null);
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  };

  const refreshData = async () => {
    if (isSupabaseConfigured) {
      await loadSupabaseData(Boolean(liveAdmin));
    }
  };

  const activeSeason = useMemo(
    () => state.seasons.find((s) => s.isActive) || state.seasons[0],
    [state.seasons]
  );

  const selectedSeason = useMemo(
    () => state.seasons.find((s) => s.id === selectedSeasonId) || activeSeason,
    [state.seasons, selectedSeasonId, activeSeason]
  );

  const seasonMatches = useMemo(
    () =>
      state.matches
        .filter((m) => m.seasonId === selectedSeasonId)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [state.matches, selectedSeasonId]
  );

  const seasonClips = useMemo(
    () =>
      state.clips
        .filter((c) => c.seasonId === selectedSeasonId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.clips, selectedSeasonId]
  );

  const seasonPlayers = useMemo(
    () =>
      state.players
        .filter((p) => p.seasonId === selectedSeasonId)
        .sort((a, b) => a.jerseyNumber - b.jerseyNumber),
    [state.players, selectedSeasonId]
  );

  // --- Mutations ---
  const addMatch = async (match: Omit<Match, "id">) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("matches")
        .insert({
          season_id: match.seasonId,
          opponent: match.opponent,
          date: match.date,
          time: match.time,
          location: match.location,
          home_away: match.homeAway,
          competition: match.competition,
          status: match.status,
          mills_score: match.millsScore,
          opponent_score: match.opponentScore,
          notes: match.notes || null,
        })
        .select()
        .single();
      if (!error && data) {
        setState((prev) => ({
          ...prev,
          matches: [...prev.matches, mapMatchRow(data as Record<string, unknown>)],
        }));
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      matches: [...prev.matches, { ...match, id: makeId("m") }],
    }));
  };

  const updateMatch = async (id: string, updates: Partial<Match>) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.opponent !== undefined) payload.opponent = updates.opponent;
      if (updates.date !== undefined) payload.date = updates.date;
      if (updates.time !== undefined) payload.time = updates.time;
      if (updates.location !== undefined) payload.location = updates.location;
      if (updates.homeAway !== undefined) payload.home_away = updates.homeAway;
      if (updates.competition !== undefined) payload.competition = updates.competition;
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.millsScore !== undefined) payload.mills_score = updates.millsScore;
      if (updates.opponentScore !== undefined) payload.opponent_score = updates.opponentScore;
      if (updates.notes !== undefined) payload.notes = updates.notes;

      const { error } = await supabase.from("matches").update(payload).eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  };

  const deleteMatch = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("matches").delete().eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      matches: prev.matches.filter((m) => m.id !== id),
      clips: prev.clips.map((c) => (c.matchId === id ? { ...c, matchId: null } : c)),
    }));
  };

  const bulkImportMatches = async (
    seasonId: string,
    rows: Omit<Match, "id" | "seasonId">[]
  ): Promise<number> => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("matches")
        .insert(
          rows.map((r) => ({
            season_id: seasonId,
            opponent: r.opponent,
            date: r.date,
            time: r.time,
            location: r.location,
            home_away: r.homeAway,
            competition: r.competition,
            status: r.status,
            mills_score: r.millsScore,
            opponent_score: r.opponentScore,
            notes: r.notes || null,
          }))
        )
        .select();
      if (!error && data) {
        const mapped = data.map((d) => mapMatchRow(d as Record<string, unknown>));
        setState((prev) => ({ ...prev, matches: [...prev.matches, ...mapped] }));
        return mapped.length;
      }
      return 0;
    }

    const created: Match[] = rows.map((row) => ({
      ...row,
      id: makeId("m"),
      seasonId,
    }));
    setState((prev) => ({
      ...prev,
      matches: [...prev.matches, ...created],
    }));
    return created.length;
  };

  const addClip = async (clip: Omit<VideoClip, "id">, file?: File | null) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      let finalUrl = clip.url;
      let fileName = clip.fileName;

      if (file) {
        const ext = file.name.split(".").pop() || "mp4";
        const path = `${clip.seasonId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: uploadErr } = await supabase.storage.from("clips").upload(path, file, {
          contentType: file.type || "video/mp4",
          upsert: false,
        });
        if (uploadErr) throw uploadErr;
        const { data: pub } = supabase.storage.from("clips").getPublicUrl(path);
        finalUrl = pub.publicUrl;
        fileName = file.name;
      }

      const { data, error } = await supabase
        .from("video_clips")
        .insert({
          season_id: clip.seasonId,
          match_id: clip.matchId || null,
          title: clip.title,
          description: clip.description || null,
          category: clip.category,
          source_type: clip.sourceType,
          url: finalUrl,
          file_name: fileName || null,
          duration: clip.duration || null,
          date: clip.date,
          player_ids: clip.playerIds,
          featured: Boolean(clip.featured),
          uploaded_by: clip.uploadedBy,
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setState((prev) => ({
          ...prev,
          clips: [mapClipRow(data as Record<string, unknown>), ...prev.clips],
        }));
      }
      return;
    }

    const id = makeId("c");
    let localFileKey: string | undefined;
    let fileName: string | undefined;

    if (file) {
      localFileKey = `video-${id}`;
      fileName = file.name;
      await saveLocalVideoBlob(localFileKey, file);
    }

    const newClip: VideoClip = {
      ...clip,
      id,
      localFileKey,
      fileName: fileName || clip.fileName,
    };

    setState((prev) => ({
      ...prev,
      clips: [newClip, ...prev.clips],
    }));
  };

  const updateClip = async (id: string, updates: Partial<VideoClip>) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.featured !== undefined) payload.featured = updates.featured;
      if (updates.matchId !== undefined) payload.match_id = updates.matchId;
      if (updates.playerIds !== undefined) payload.player_ids = updates.playerIds;
      const { error } = await supabase.from("video_clips").update(payload).eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  };

  const deleteClip = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("video_clips").delete().eq("id", id);
      if (error) return;
    } else {
      const target = state.clips.find((c) => c.id === id);
      if (target?.localFileKey) {
        await deleteLocalVideoBlob(target.localFileKey);
      }
    }

    setState((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c.id !== id),
    }));
  };

  const addPlayer = async (player: Omit<Player, "id">) => {
    const lastInitial = player.lastInitial.trim().slice(0, 1).toUpperCase();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("players")
        .insert({
          season_id: player.seasonId,
          first_name: player.firstName,
          last_initial: lastInitial,
          jersey_number: player.jerseyNumber,
          position: player.position,
          grad_year: player.gradYear,
          is_captain: Boolean(player.isCaptain),
        })
        .select()
        .single();
      if (!error && data) {
        setState((prev) => ({
          ...prev,
          players: [...prev.players, mapPlayerRow(data as Record<string, unknown>)],
        }));
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      players: [...prev.players, { ...player, lastInitial, id: makeId("p") }],
    }));
  };

  const updatePlayer = async (id: string, updates: Partial<Player>) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.firstName !== undefined) payload.first_name = updates.firstName;
      if (updates.lastInitial !== undefined)
        payload.last_initial = updates.lastInitial.trim().slice(0, 1).toUpperCase();
      if (updates.jerseyNumber !== undefined) payload.jersey_number = updates.jerseyNumber;
      if (updates.position !== undefined) payload.position = updates.position;
      if (updates.gradYear !== undefined) payload.grad_year = updates.gradYear;
      if (updates.isCaptain !== undefined) payload.is_captain = updates.isCaptain;
      const { error } = await supabase.from("players").update(payload).eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === id
          ? {
              ...p,
              ...updates,
              lastInitial:
                updates.lastInitial !== undefined
                  ? updates.lastInitial.trim().slice(0, 1).toUpperCase()
                  : p.lastInitial,
            }
          : p
      ),
    }));
  };

  const deletePlayer = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("players").delete().eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== id),
      clips: prev.clips.map((c) => ({
        ...c,
        playerIds: c.playerIds.filter((pid) => pid !== id),
      })),
    }));
  };

  const createSeason = async (label: string, makeActive: boolean) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      if (makeActive) {
        await supabase.from("seasons").update({ is_active: false }).neq("label", "");
      }
      const { data, error } = await supabase
        .from("seasons")
        .insert({ label: label.trim(), is_active: makeActive })
        .select()
        .single();
      if (!error && data) {
        const created = mapSeasonRow(data as Record<string, unknown>);
        setState((prev) => ({
          ...prev,
          seasons: [
            created,
            ...prev.seasons.map((s) => (makeActive ? { ...s, isActive: false } : s)),
          ],
        }));
        if (makeActive) setSelectedSeasonId(created.id);
      }
      return;
    }

    const newSeason: Season = {
      id: makeId("season"),
      label: label.trim(),
      isActive: makeActive,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      seasons: [
        newSeason,
        ...prev.seasons.map((s) => (makeActive ? { ...s, isActive: false } : s)),
      ],
    }));
    if (makeActive) setSelectedSeasonId(newSeason.id);
  };

  const setActiveSeason = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from("seasons").update({ is_active: false }).neq("id", id);
      await supabase.from("seasons").update({ is_active: true }).eq("id", id);
    }

    setState((prev) => ({
      ...prev,
      seasons: prev.seasons.map((s) => ({ ...s, isActive: s.id === id })),
    }));
    setSelectedSeasonId(id);
  };

  const toggleSeasonCompleted = async (id: string, isCompleted: boolean) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("seasons")
        .update({ is_completed: isCompleted })
        .eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      seasons: prev.seasons.map((s) => (s.id === id ? { ...s, isCompleted } : s)),
    }));
  };

  const updateSettings = async (updates: Partial<TeamSettings>) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.teamName !== undefined) payload.team_name = updates.teamName;
      if (updates.schoolName !== undefined) payload.school_name = updates.schoolName;
      if (updates.subtitle !== undefined) payload.subtitle = updates.subtitle;
      if (updates.primaryColor !== undefined) payload.primary_color = updates.primaryColor;
      if (updates.logoUrl !== undefined) payload.logo_url = updates.logoUrl;
      if (updates.homeFieldName !== undefined) payload.home_field_name = updates.homeFieldName;
      if (updates.homeFieldAddress !== undefined)
        payload.home_field_address = updates.homeFieldAddress;
      const { error } = await supabase.from("team_settings").update(payload).eq("id", 1);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  };

  const inviteAdmin = async (admin: Omit<AdminUser, "id" | "addedAt" | "status">) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("admin_users")
        .insert({
          name: admin.name,
          email: admin.email.trim().toLowerCase(),
          role: admin.role,
          title: admin.title,
          status: "invited",
        })
        .select()
        .single();
      if (!error && data) {
        setState((prev) => ({
          ...prev,
          admins: [...prev.admins, mapAdminRow(data as Record<string, unknown>)],
        }));
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      admins: [
        ...prev.admins,
        {
          ...admin,
          id: makeId("adm"),
          status: "invited",
          addedAt: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
  };

  const updateAdminRole = async (id: string, role: AdminRole) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("admin_users").update({ role }).eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      admins: prev.admins.map((a) => (a.id === id ? { ...a, role } : a)),
    }));
  };

  const removeAdmin = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("admin_users").delete().eq("id", id);
      if (error) return;
    }

    setState((prev) => ({
      ...prev,
      admins: prev.admins.filter((a) => a.id !== id),
    }));
    if ((!isSupabaseConfigured && demoAdminId === id) || (isSupabaseConfigured && liveAdmin?.id === id)) {
      await signOut();
    }
  };

  const resetDemoData = () => {
    setState(INITIAL_TEAM_STATE);
    const active =
      INITIAL_TEAM_STATE.seasons.find((s) => s.isActive) || INITIAL_TEAM_STATE.seasons[0];
    setSelectedSeasonId(active.id);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <TeamContext.Provider
      value={{
        state,
        hydrated,
        isDemoMode: !isSupabaseConfigured,
        theme,
        toggleTheme,
        selectedSeasonId,
        setSelectedSeasonId,
        selectedSeason,
        activeSeason,
        seasonMatches,
        seasonClips,
        seasonPlayers,
        currentAdmin,
        authEmail,
        authLoading,
        signInAsDemoRole,
        signInWithPassword,
        signUpAccount,
        sendPasswordReset,
        signOut,
        refreshData,
        addMatch,
        updateMatch,
        deleteMatch,
        bulkImportMatches,
        addClip,
        updateClip,
        deleteClip,
        addPlayer,
        updatePlayer,
        deletePlayer,
        createSeason,
        setActiveSeason,
        toggleSeasonCompleted,
        updateSettings,
        inviteAdmin,
        updateAdminRole,
        removeAdmin,
        resetDemoData,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const ctx = useContext(TeamContext);
  if (!ctx) {
    throw new Error("useTeam must be used inside TeamProvider");
  }
  return ctx;
}
