"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Film, Search, ShieldCheck, Users } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { PlayerPosition } from "@/types/team";

const POSITIONS: ("All" | PlayerPosition)[] = ["All", "GK", "DEF", "MID", "FWD"];

const POSITION_LABELS: Record<PlayerPosition, string> = {
  GK: "Goalkeeper",
  DEF: "Defender",
  MID: "Midfielder",
  FWD: "Forward",
};

export default function RosterPage() {
  const { selectedSeason, seasonPlayers, seasonClips } = useTeam();
  const [posFilter, setPosFilter] = useState<"All" | PlayerPosition>("All");
  const [query, setQuery] = useState("");

  const clipCountByPlayer = useMemo(() => {
    const map: Record<string, number> = {};
    for (const clip of seasonClips) {
      for (const pid of clip.playerIds) {
        map[pid] = (map[pid] || 0) + 1;
      }
    }
    return map;
  }, [seasonClips]);

  const filteredPlayers = useMemo(() => {
    return seasonPlayers.filter((p) => {
      if (posFilter !== "All" && p.position !== posFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${p.firstName} ${p.lastInitial} #${p.jerseyNumber} ${p.position} ${p.gradYear}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [seasonPlayers, posFilter, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#8B2331] dark:text-rose-300">
            {selectedSeason?.label} Varsity Squad · {seasonPlayers.length} Players
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Team Roster
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Click any player to jump straight to video clips they&apos;re tagged in.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Privacy-conscious roster (First name &amp; last initial only)
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {POSITIONS.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPosFilter(pos)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                posFilter === pos
                  ? "bg-[#8B2331] text-white"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              {pos === "All" ? "All Positions" : pos}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, #, or year..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-[#8B2331] focus:ring-2 focus:ring-[#8B2331]/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Roster Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <Users className="mx-auto h-9 w-9 text-zinc-400" />
          <p className="mt-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            No players found
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlayers.map((player) => {
            const clipCount = clipCountByPlayer[player.id] || 0;
            return (
              <div
                key={player.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#8B2331] text-lg font-black text-white shadow-xs">
                    {player.jerseyNumber}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate text-base font-bold text-zinc-900 dark:text-white">
                        {player.firstName} {player.lastInitial}.
                      </h2>
                      {player.isCaptain && (
                        <span
                          title="Team Captain"
                          className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        >
                          <Award className="h-3 w-3" />C
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {POSITION_LABELS[player.position]} · Class of {player.gradYear}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/clips?player=${player.id}`}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    clipCount > 0
                      ? "bg-[#8B2331]/10 text-[#8B2331] hover:bg-[#8B2331]/20 dark:bg-[#8B2331]/30 dark:text-rose-200"
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  {clipCount}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
