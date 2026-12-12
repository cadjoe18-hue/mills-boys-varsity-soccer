"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Calendar, Film, Play, RotateCcw, Search, User } from "lucide-react";
import { VideoPlayerModal } from "@/components/VideoPlayerModal";
import { useTeam } from "@/context/TeamContext";
import { formatMatchDate } from "@/lib/schedule-utils";
import { getSourceLabel, getYouTubeThumbnail } from "@/lib/video";
import { ClipCategory, VideoClip } from "@/types/team";

const CATEGORIES: ("All" | ClipCategory)[] = [
  "All",
  "Goals",
  "Saves",
  "Highlights",
  "Full Game",
];

function ClipsContent() {
  const searchParams = useSearchParams();
  const initialPlayer = searchParams.get("player") || "";
  const initialMatch = searchParams.get("match") || "";

  const { state, selectedSeason, seasonClips, seasonMatches, seasonPlayers } = useTeam();

  const [category, setCategory] = useState<"All" | ClipCategory>("All");
  const [matchFilter, setMatchFilter] = useState<string>(initialMatch);
  const [playerFilter, setPlayerFilter] = useState<string>(initialPlayer);
  const [query, setQuery] = useState("");
  const [activeClip, setActiveClip] = useState<VideoClip | null>(null);

  const filteredClips = useMemo(() => {
    return seasonClips.filter((clip) => {
      if (category !== "All" && clip.category !== category) return false;
      if (matchFilter && clip.matchId !== matchFilter) return false;
      if (playerFilter && !clip.playerIds.includes(playerFilter)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const match = clip.matchId
          ? state.matches.find((m) => m.id === clip.matchId)
          : null;
        const taggedNames = state.players
          .filter((p) => clip.playerIds.includes(p.id))
          .map((p) => `${p.firstName} ${p.lastInitial} #${p.jerseyNumber}`)
          .join(" ");
        const hay = `${clip.title} ${clip.description || ""} ${clip.category} ${
          match?.opponent || ""
        } ${taggedNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [seasonClips, category, matchFilter, playerFilter, query, state.matches, state.players]);

  const hasActiveFilters =
    category !== "All" || matchFilter !== "" || playerFilter !== "" || query.trim() !== "";

  const clearFilters = () => {
    setCategory("All");
    setMatchFilter("");
    setPlayerFilter("");
    setQuery("");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <span className="text-xs font-bold uppercase tracking-wider text-[#8B2331] dark:text-rose-300">
          {selectedSeason?.label} Season · {seasonClips.length} Clips
        </span>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          Video Clips &amp; Match Film
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Search and filter highlights, goals, saves, and full games by match or player.
        </p>
      </div>

      {/* Controls */}
      <div className="mt-6 space-y-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                category === cat
                  ? "bg-[#8B2331] text-white shadow-xs"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search + Match + Player Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, opponent, or player..."
              className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-[#8B2331] focus:ring-2 focus:ring-[#8B2331]/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <select
            value={matchFilter}
            onChange={(e) => setMatchFilter(e.target.value)}
            aria-label="Filter by match"
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 outline-none focus:border-[#8B2331] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="">All Matches</option>
            {seasonMatches.map((m) => (
              <option key={m.id} value={m.id}>
                {formatMatchDate(m.date)} · Millis {m.homeAway === "Away" ? "@" : "vs"} {m.opponent}
              </option>
            ))}
          </select>

          <select
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            aria-label="Filter by player"
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 outline-none focus:border-[#8B2331] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="">All Players</option>
            {seasonPlayers.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.jerseyNumber} {p.firstName} {p.lastInitial}. ({p.position})
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Showing <strong className="text-zinc-900 dark:text-white">{filteredClips.length}</strong>{" "}
              matching {filteredClips.length === 1 ? "clip" : "clips"}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#8B2331] hover:underline dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Grid */}
      {filteredClips.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <Film className="mx-auto h-9 w-9 text-zinc-400" />
          <p className="mt-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            No clips match your filters
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Clear your filters or switch seasons in the top navigation bar.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClips.map((clip) => {
            const thumb = getYouTubeThumbnail(clip.url);
            const match = clip.matchId
              ? state.matches.find((m) => m.id === clip.matchId)
              : null;
            const taggedPlayers = state.players.filter((p) =>
              clip.playerIds.includes(p.id)
            );

            return (
              <div
                key={clip.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#8B2331]/40 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => setActiveClip(clip)}
                  className="relative aspect-video w-full overflow-hidden bg-zinc-900 text-left"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={clip.title}
                      className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#8B2331]/80 to-zinc-900 p-4 text-center">
                      <Film className="h-9 w-9 text-white/70" />
                      <span className="mt-1.5 text-xs font-semibold text-white/80">
                        {getSourceLabel(clip.sourceType)}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/40">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8B2331] text-white shadow-lg transition-transform group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </div>
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {clip.category}
                  </span>
                  {clip.duration && (
                    <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-mono text-white">
                      {clip.duration}
                    </span>
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => setActiveClip(clip)}
                      className="text-left"
                    >
                      <h2 className="line-clamp-2 text-sm font-bold text-zinc-900 group-hover:text-[#8B2331] dark:text-white dark:group-hover:text-rose-300">
                        {clip.title}
                      </h2>
                    </button>
                    {clip.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                        {clip.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Calendar className="h-3 w-3 shrink-0" />
                        {match
                          ? `Millis ${match.homeAway === "Away" ? "@" : "vs"} ${match.opponent}`
                          : formatMatchDate(clip.date)}
                      </span>
                      <span className="shrink-0 font-semibold">
                        {getSourceLabel(clip.sourceType)}
                      </span>
                    </div>

                    {taggedPlayers.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {taggedPlayers.slice(0, 4).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPlayerFilter(p.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-[#8B2331]/10 hover:text-[#8B2331] dark:bg-zinc-800 dark:text-zinc-300"
                          >
                            <User className="h-2.5 w-2.5" />#{p.jerseyNumber} {p.firstName}{" "}
                            {p.lastInitial}.
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VideoPlayerModal clip={activeClip} onClose={() => setActiveClip(null)} />
    </div>
  );
}

export default function ClipsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-500 sm:px-6">
          Loading clips...
        </div>
      }
    >
      <ClipsContent />
    </Suspense>
  );
}
