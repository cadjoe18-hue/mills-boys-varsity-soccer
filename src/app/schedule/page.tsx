"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  ExternalLink,
  Film,
  MapPin,
  Search,
} from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import {
  calculateRecord,
  downloadIcsFile,
  formatMatchDate,
  formatMatchTime,
  generateMatchesIcs,
  getGoogleMapsDirectionsUrl,
  getMatchResultBadge,
} from "@/lib/schedule-utils";

type StatusFilter = "All" | "Upcoming" | "Final";

export default function SchedulePage() {
  const { state, selectedSeason, seasonMatches, seasonClips } = useTeam();
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [query, setQuery] = useState("");

  const record = useMemo(() => calculateRecord(seasonMatches), [seasonMatches]);

  const clipCountByMatch = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of seasonClips) {
      if (c.matchId) map[c.matchId] = (map[c.matchId] || 0) + 1;
    }
    return map;
  }, [seasonClips]);

  const filteredMatches = useMemo(() => {
    return seasonMatches.filter((m) => {
      if (filter !== "All" && m.status !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${m.opponent} ${m.location} ${m.competition} ${m.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [seasonMatches, filter, query]);

  const handleExportFullSeason = () => {
    if (seasonMatches.length === 0) return;
    const ics = generateMatchesIcs(
      seasonMatches,
      `${state.settings.teamName} (${selectedSeason?.label || "Season"})`
    );
    downloadIcsFile(
      ics,
      `millis-boys-varsity-soccer-${(selectedSeason?.label || "season").replace(/[^a-z0-9]+/gi, "-")}`
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#8B2331] dark:text-rose-300">
            {selectedSeason?.label} Season · Record {record.wins}-{record.losses}-{record.ties}
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Schedule &amp; Results
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Game dates, locations, final scores, and linked match film.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportFullSeason}
          disabled={seasonMatches.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8B2331] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#6B1823] disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export Season Calendar (.ics)
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {(["All", "Upcoming", "Final"] as StatusFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                filter === tab
                  ? "bg-[#8B2331] text-white"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {tab === "Final" ? "Completed" : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search opponent or field..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-[#8B2331] focus:ring-2 focus:ring-[#8B2331]/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Matches List */}
      <div className="mt-6 space-y-3">
        {filteredMatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <Calendar className="mx-auto h-8 w-8 text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              No matches found
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Try changing your filter or switch seasons in the top navigation bar.
            </p>
          </div>
        ) : (
          filteredMatches.map((match) => {
            const result = getMatchResultBadge(match);
            const clipCount = clipCountByMatch[match.id] || 0;

            return (
              <div
                key={match.id}
                className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 md:flex-row md:items-center md:justify-between"
              >
                {/* Date + Match Info */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex shrink-0 flex-row items-center gap-2 sm:w-32 sm:flex-col sm:items-start sm:gap-0.5">
                    <span className="text-sm font-bold text-zinc-900 dark:text-white">
                      {formatMatchDate(match.date)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <Clock className="h-3 w-3" />
                      {formatMatchTime(match.time)}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                          match.homeAway === "Home"
                            ? "bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {match.homeAway}
                      </span>
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                        {match.competition}
                      </span>
                      {match.status === "Postponed" && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                          Postponed
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1 text-lg font-extrabold text-zinc-900 dark:text-white">
                      {match.homeAway === "Away" ? "@ " : "vs "}
                      {match.opponent}
                    </h2>

                    <a
                      href={getGoogleMapsDirectionsUrl(match.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                      title="Get exact directions in Google Maps"
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {match.location}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    {match.notes && (
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                        {match.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Side: Score / Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800 md:justify-end md:border-t-0 md:pt-0">
                  {match.status === "Final" && result ? (
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                          result === "W"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                            : result === "L"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        }`}
                      >
                        {result}
                      </span>
                      <span className="text-xl font-black text-zinc-900 dark:text-white">
                        {match.millsScore} – {match.opponentScore}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsFile(
                          generateMatchesIcs([match], state.settings.teamName),
                          `millis-vs-${match.opponent.toLowerCase().replace(/\s+/g, "-")}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#8B2331] hover:text-[#8B2331] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add to Calendar
                    </button>
                  )}

                  {clipCount > 0 && (
                    <Link
                      href={`/clips?match=${match.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331]/10 px-3 py-1.5 text-xs font-semibold text-[#8B2331] hover:bg-[#8B2331]/20 dark:bg-[#8B2331]/30 dark:text-rose-200"
                    >
                      <Film className="h-3.5 w-3.5" />
                      {clipCount} {clipCount === 1 ? "Clip" : "Clips"}
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
