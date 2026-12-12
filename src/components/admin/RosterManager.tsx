"use client";

import React, { useState } from "react";
import { Award, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { PlayerPosition } from "@/types/team";

export function RosterManager() {
  const { selectedSeasonId, selectedSeason, seasonPlayers, addPlayer, updatePlayer, deletePlayer } =
    useTeam();

  const [firstName, setFirstName] = useState("");
  const [lastInitial, setLastInitial] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("MID");
  const [gradYear, setGradYear] = useState("2027");
  const [isCaptain, setIsCaptain] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastInitial.trim() || !jerseyNumber) return;
    addPlayer({
      seasonId: selectedSeasonId,
      firstName: firstName.trim(),
      lastInitial: lastInitial.trim().slice(0, 1).toUpperCase(),
      jerseyNumber: Number(jerseyNumber),
      position,
      gradYear: Number(gradYear) || 2027,
      isCaptain,
    });
    setFirstName("");
    setLastInitial("");
    setJerseyNumber("");
    setIsCaptain(false);
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Add Player ({selectedSeason?.label})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Super Admin only. Privacy-conscious: stores First Name + Last Initial only (no photos).
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy-Safe Format
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              First Name *
            </label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g., Mateo"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Last Initial *
            </label>
            <input
              type="text"
              required
              maxLength={1}
              value={lastInitial}
              onChange={(e) => setLastInitial(e.target.value.toUpperCase())}
              placeholder="R"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm uppercase outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Jersey # *
            </label>
            <input
              type="number"
              required
              min={0}
              max={99}
              value={jerseyNumber}
              onChange={(e) => setJerseyNumber(e.target.value)}
              placeholder="10"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Position
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as PlayerPosition)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="GK">GK</option>
              <option value="DEF">DEF</option>
              <option value="MID">MID</option>
              <option value="FWD">FWD</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Grad Year
            </label>
            <input
              type="number"
              min={2024}
              max={2035}
              value={gradYear}
              onChange={(e) => setGradYear(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={isCaptain}
              onChange={(e) => setIsCaptain(e.target.checked)}
              className="h-4 w-4 rounded accent-[#8B2331]"
            />
            Mark as Team Captain
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#8B2331] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823]"
          >
            <UserPlus className="h-4 w-4" />
            Add Player
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-base font-bold text-zinc-900 dark:text-white">
          Current Roster ({seasonPlayers.length})
        </h3>
        <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
          {seasonPlayers.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8B2331] text-xs font-black text-white">
                  {p.jerseyNumber}
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {p.firstName} {p.lastInitial}.
                  </p>
                  <p className="text-xs text-zinc-500">
                    {p.position} · Class of {p.gradYear}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updatePlayer(p.id, { isCaptain: !p.isCaptain })}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    p.isCaptain
                      ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                      : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  <Award className="h-3.5 w-3.5" />
                  {p.isCaptain ? "Captain" : "Make Captain"}
                </button>
                <button
                  type="button"
                  onClick={() => deletePlayer(p.id)}
                  aria-label="Remove player"
                  className="rounded-lg border border-zinc-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-zinc-700 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
