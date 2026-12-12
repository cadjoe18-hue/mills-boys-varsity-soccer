"use client";

import React, { useState } from "react";
import { CalendarPlus, Check, Download, ExternalLink, FileSpreadsheet, MapPin, Pencil, Trash2, Upload } from "lucide-react";
import { LocationAutocompleteInput } from "@/components/LocationAutocompleteInput";
import { useTeam } from "@/context/TeamContext";
import {
  downloadCsvTemplate,
  formatMatchDate,
  formatMatchTime,
  getGoogleMapsDirectionsUrl,
  parseScheduleCsv,
} from "@/lib/schedule-utils";
import { HomeAway, Match, MatchCompetition } from "@/types/team";

export function ScheduleManager() {
  const {
    selectedSeasonId,
    selectedSeason,
    seasonMatches,
    state,
    addMatch,
    updateMatch,
    deleteMatch,
    bulkImportMatches,
  } = useTeam();

  const [tab, setTab] = useState<"single" | "csv">("single");

  // Single match state
  const [opponent, setOpponent] = useState("");
  const [date, setDate] = useState("2027-01-12");
  const [time, setTime] = useState("16:00");
  const [homeAway, setHomeAway] = useState<HomeAway>("Home");
  const [location, setLocation] = useState(state.settings.homeFieldName);
  const [competition, setCompetition] = useState<MatchCompetition>("League");
  const [notes, setNotes] = useState("");
  const [singleMsg, setSingleMsg] = useState<string | null>(null);

  // CSV import state
  const [csvText, setCsvText] = useState("");
  const [csvPreview, setCsvPreview] = useState<Omit<Match, "id" | "seasonId">[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvMsg, setCsvMsg] = useState<string | null>(null);

  // Inline score editor map
  const [scoreDrafts, setScoreDrafts] = useState<
    Record<string, { mills: string; opp: string }>
  >({});

  // Inline location editor map
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [locationDraft, setLocationDraft] = useState("");

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opponent.trim() || !date) return;
    addMatch({
      seasonId: selectedSeasonId,
      opponent: opponent.trim(),
      date,
      time,
      homeAway,
      location: location.trim() || (homeAway === "Home" ? state.settings.homeFieldName : `${opponent} Field`),
      competition,
      status: "Upcoming",
      millsScore: null,
      opponentScore: null,
      notes: notes.trim() || undefined,
    });
    setOpponent("");
    setNotes("");
    setSingleMsg("Match added to schedule!");
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    const parsed = parseScheduleCsv(text);
    setCsvPreview(parsed.matches);
    setCsvErrors(parsed.errors);
    setCsvMsg(null);
  };

  const handleParseText = () => {
    const parsed = parseScheduleCsv(csvText);
    setCsvPreview(parsed.matches);
    setCsvErrors(parsed.errors);
    setCsvMsg(null);
  };

  const handleConfirmImport = async () => {
    if (csvPreview.length === 0) return;
    const count = await bulkImportMatches(selectedSeasonId, csvPreview);
    setCsvPreview([]);
    setCsvText("");
    setCsvErrors([]);
    setCsvMsg(`Imported ${count} matches into ${selectedSeason?.label}!`);
  };

  const saveScore = (m: Match) => {
    const draft = scoreDrafts[m.id];
    const millsVal = draft?.mills ?? (m.millsScore !== null ? String(m.millsScore) : "");
    const oppVal = draft?.opp ?? (m.opponentScore !== null ? String(m.opponentScore) : "");
    if (millsVal === "" || oppVal === "") return;
    updateMatch(m.id, {
      millsScore: Number(millsVal),
      opponentScore: Number(oppVal),
      status: "Final",
    });
  };

  return (
    <div className="space-y-8">
      {/* Add or Bulk Import Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Add or Import Schedule ({selectedSeason?.label})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Enter matches one by one or upload an entire season from a CSV spreadsheet.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setTab("single")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === "single" ? "bg-[#8B2331] text-white" : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Single Match
            </button>
            <button
              type="button"
              onClick={() => setTab("csv")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === "csv" ? "bg-[#8B2331] text-white" : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Bulk CSV Import
            </button>
          </div>
        </div>

        {tab === "single" ? (
          <form onSubmit={handleAddSingle} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Opponent *
              </label>
              <input
                type="text"
                required
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                placeholder="e.g., Burlingame High"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Kickoff Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Home / Away
              </label>
              <select
                value={homeAway}
                onChange={(e) => {
                  const val = e.target.value as HomeAway;
                  setHomeAway(val);
                  if (val === "Home") setLocation(state.settings.homeFieldName);
                }}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="Home">Home</option>
                <option value="Away">Away</option>
                <option value="Neutral">Neutral</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Competition
              </label>
              <select
                value={competition}
                onChange={(e) => setCompetition(e.target.value as MatchCompetition)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="League">League</option>
                <option value="Non-League">Non-League</option>
                <option value="Tournament">Tournament</option>
                <option value="Playoff">Playoff</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Location / Field (type to search addresses)
              </label>
              <LocationAutocompleteInput
                value={location}
                onChange={setLocation}
                placeholder="Type school, stadium, or street address..."
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Notes (Bus time, Senior Night, etc.)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note for parents and players"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-3">
              {singleMsg ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {singleMsg}
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#8B2331] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823]"
              >
                <CalendarPlus className="h-4 w-4" />
                Add Match
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-800/60">
              <p className="text-xs text-zinc-600 dark:text-zinc-300">
                Need the right column format? Download our starter CSV template, fill it in Excel or Google Sheets, and upload it below.
              </p>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Download className="h-3.5 w-3.5" />
                Download CSV Template
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Upload .csv File
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFile}
                className="w-full rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B2331] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Or Paste CSV Rows Directly
              </label>
              <textarea
                rows={4}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="date,time,opponent,home_away,location,competition&#10;2027-01-12,16:00,Norton High,Home,Millis High School,League"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={handleParseText}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Upload className="h-3.5 w-3.5" />
                Preview CSV Rows
              </button>
            </div>

            {csvErrors.length > 0 && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {csvErrors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            {csvPreview.length > 0 && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Ready to import {csvPreview.length} matches:
                  </p>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6B1823]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Confirm &amp; Import All
                  </button>
                </div>
                <ul className="space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                  {csvPreview.map((m, i) => (
                    <li key={i}>
                      {m.date} {m.time} · {m.homeAway} · Millis {m.homeAway === "Away" ? "@" : "vs"} <strong>{m.opponent}</strong> ({m.location})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {csvMsg && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {csvMsg}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Existing Matches + Quick Score Entry */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-base font-bold text-zinc-900 dark:text-white">
          Season Matches &amp; Quick Score Entry ({seasonMatches.length})
        </h3>
        <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
          {seasonMatches.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">No matches scheduled yet.</p>
          ) : (
            seasonMatches.map((m) => {
              const draft = scoreDrafts[m.id] || {
                mills: m.millsScore !== null ? String(m.millsScore) : "",
                opp: m.opponentScore !== null ? String(m.opponentScore) : "",
              };

              return (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">
                      Millis {m.homeAway === "Away" ? "@" : "vs"} {m.opponent}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>
                        {formatMatchDate(m.date)} · {formatMatchTime(m.time)} · {m.status}
                      </span>
                      {editingLocationId === m.id ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <LocationAutocompleteInput
                            value={locationDraft}
                            onChange={setLocationDraft}
                            placeholder="Type field or address..."
                            compact
                            className="w-72"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (locationDraft.trim()) {
                                updateMatch(m.id, { location: locationDraft.trim() });
                              }
                              setEditingLocationId(null);
                            }}
                            className="rounded-lg bg-[#8B2331] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#6B1823]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLocationId(null)}
                            className="rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <span>·</span>
                          <a
                            href={getGoogleMapsDirectionsUrl(m.location)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                            title="Get Google Maps directions"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            {m.location}
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLocationId(m.id);
                              setLocationDraft(m.location);
                            }}
                            title="Edit location"
                            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                            Edit
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-zinc-500">Millis</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={draft.mills}
                      onChange={(e) =>
                        setScoreDrafts((prev) => ({
                          ...prev,
                          [m.id]: { ...draft, mills: e.target.value },
                        }))
                      }
                      aria-label={`Millis score vs ${m.opponent}`}
                      className="w-14 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-center text-xs font-bold dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <span className="text-xs text-zinc-400">–</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={draft.opp}
                      onChange={(e) =>
                        setScoreDrafts((prev) => ({
                          ...prev,
                          [m.id]: { ...draft, opp: e.target.value },
                        }))
                      }
                      aria-label={`${m.opponent} score`}
                      className="w-14 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-center text-xs font-bold dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <button
                      type="button"
                      onClick={() => saveScore(m)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Save Score
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMatch(m.id)}
                      aria-label="Delete match"
                      className="rounded-lg border border-zinc-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-zinc-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
