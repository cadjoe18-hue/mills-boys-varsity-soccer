"use client";

import React, { useState } from "react";
import { CheckCircle2, Palette, Plus, RotateCcw } from "lucide-react";
import { LocationAutocompleteInput } from "@/components/LocationAutocompleteInput";
import { useTeam } from "@/context/TeamContext";

export function SeasonsAndSettings() {
  const {
    state,
    createSeason,
    setActiveSeason,
    toggleSeasonCompleted,
    updateSettings,
    resetDemoData,
    isDemoMode,
  } = useTeam();

  const [newSeasonLabel, setNewSeasonLabel] = useState("");
  const [makeActive, setMakeActive] = useState(true);

  const [teamName, setTeamName] = useState(state.settings.teamName);
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [subtitle, setSubtitle] = useState(state.settings.subtitle);
  const [primaryColor, setPrimaryColor] = useState(state.settings.primaryColor);
  const [homeFieldName, setHomeFieldName] = useState(state.settings.homeFieldName);
  const [homeFieldAddress, setHomeFieldAddress] = useState(state.settings.homeFieldAddress);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleCreateSeason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeasonLabel.trim()) return;
    createSeason(newSeasonLabel.trim(), makeActive);
    setNewSeasonLabel("");
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      teamName: teamName.trim() || "Millis Boys Varsity Soccer",
      schoolName: schoolName.trim() || "Millis High School",
      subtitle: subtitle.trim(),
      primaryColor,
      homeFieldName: homeFieldName.trim(),
      homeFieldAddress: homeFieldAddress.trim(),
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Season Archive Manager */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
          Multi-Season Archive
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Start a new season each school year in one click. Past seasons stay safely archived for visitors.
        </p>

        <form onSubmit={handleCreateSeason} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              New Season Label
            </label>
            <input
              type="text"
              value={newSeasonLabel}
              onChange={(e) => setNewSeasonLabel(e.target.value)}
              placeholder="e.g., 2027–28"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={makeActive}
              onChange={(e) => setMakeActive(e.target.checked)}
              className="h-4 w-4 accent-[#8B2331]"
            />
            Set as Active Default
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#8B2331] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823]"
          >
            <Plus className="h-4 w-4" />
            Create Season
          </button>
        </form>

        <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
          {state.seasons.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">{s.label}</p>
                  {s.isCompleted && (
                    <span className="rounded-full bg-[#8B2331]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200">
                      Season Over
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500">Created {s.createdAt}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    checked={Boolean(s.isCompleted)}
                    onChange={(e) => toggleSeasonCompleted(s.id, e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#8B2331]"
                  />
                  Season Over
                </label>

                {s.isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Active Season
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveSeason(s.id)}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#8B2331] hover:text-[#8B2331] dark:border-zinc-700 dark:text-zinc-300"
                  >
                    Set as Active
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Team Branding Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-[#8B2331]" />
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            Team Branding &amp; Home Field
          </h2>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Team Name
            </label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              School Name
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Hero Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Home Field Name
            </label>
            <input
              type="text"
              value={homeFieldName}
              onChange={(e) => setHomeFieldName(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Home Field Address (type to search)
            </label>
            <LocationAutocompleteInput
              value={homeFieldAddress}
              onChange={setHomeFieldAddress}
              placeholder="Type your home stadium or street address..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Primary Accent Color (Maroon)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-14 cursor-pointer rounded-lg border border-zinc-200 bg-transparent"
              />
              <span className="font-mono text-xs text-zinc-500">{primaryColor}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          {isDemoMode ? (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear All Local Data
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            {savedMsg && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Settings saved!
              </span>
            )}
            <button
              type="submit"
              className="rounded-xl bg-[#8B2331] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823]"
            >
              Save Branding
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
